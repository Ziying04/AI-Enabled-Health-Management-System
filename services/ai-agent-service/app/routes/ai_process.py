import os, logging, json, re, time
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks, Query
from app.deps import get_current_user_id, oauth2
from app.chroma import get_record_by_id

from app.agent_job.sync_orchestrator import check_and_trigger_sync, compile_smart_habits_suggestions
from app.agent_job.handle_records import process_record, delete_record_from_chroma, fetch_chroma_records, nuke_profile_summary, set_processing_lock
from app.agent_job.chat_engine import handle_user_query, update_master_summary_background
from app.agent_job.handle_llm import call_ollama

from sqlalchemy.ext.asyncio import AsyncSession
from app.database import save_chat_message, get_unsummarized_messages, get_chat_history, get_db, AsyncSessionLocal, update_message_content
import asyncio


router = APIRouter()

# ---------------------------------------------------------------------------
# In-memory cache for background-generated smart suggestions
# key: user_id  →  dict with "suggestions" and "generated_at"
# ---------------------------------------------------------------------------
_suggestions_cache: dict[int, dict | None] = {}
_suggestions_in_flight: set[int] = set()
_chat_in_flight: set[int] = set()

def _is_cache_valid(user_id: int, max_age_seconds=86400) -> bool:
    cache_entry = _suggestions_cache.get(user_id)
    if not cache_entry or cache_entry.get("suggestions") is None:
        return False
    return (time.time() - cache_entry.get("generated_at", 0)) < max_age_seconds


@router.post("/process/{record_id}")
async def process_record_endpoint(
    background_tasks: BackgroundTasks,
    record_id: int,
    user_id: int = Depends(get_current_user_id),
    token: str = Depends(oauth2)
):
    try:
        print("User ID:", user_id)
        # Push the heavy semantic LLM processing to the background!
        background_tasks.add_task(process_record, record_id, user_id, token)
        
        # Return immediately so the user's frontend doesn't hang.
        return {"status": "processing_in_background", "record_id": record_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
        
@router.get("/chat/history")
async def get_history(
    limit: int = 15,
    user_id: int = Depends(get_current_user_id),
    token: str = Depends(oauth2),
    db: AsyncSession = Depends(get_db)
):
    try:
        history = await get_chat_history(db, user_id, limit=limit)
        # Convert timestamp to string if needed
        for msg in history:
            msg['timestamp'] = msg['timestamp'].isoformat() if msg['timestamp'] else None
        return history
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/ask")
async def ask_ai(
    query: str,
    background_tasks: BackgroundTasks,
    record_ids: str | None = None,
    mode: str = "chat",
    user_id: int = Depends(get_current_user_id),
    token: str = Depends(oauth2),
    db: AsyncSession = Depends(get_db)
):
    if user_id in _chat_in_flight:
        raise HTTPException(status_code=429, detail="Resource Locked")
        
    _chat_in_flight.add(user_id)

    try:
        prompt = await handle_user_query(
            db=db,
            user_id=str(user_id), 
            query=query,
            token=token, 
            record_ids=record_ids if record_ids else None,
            mode=mode
        )

        print("--- SENDING PROMPT TO OLLAMA ---")
        print(prompt)

        # Save user query to DB
        await save_chat_message(db, user_id, "user", query)

        # Call Ollama with dynamic max_tokens based on the mode
        if mode == "recommendation":
            answer = await call_ollama(prompt, max_tokens=600)
        else:
            answer = await call_ollama(prompt, max_tokens=300)
        
        # Save assistant answer to DB
        if mode == "recommendation":
            parsed = _parse_recommendation_response(answer)
            if parsed:
                final_content = json.dumps(parsed)
                await save_chat_message(db, user_id, "assistant", final_content, mode=mode)
                return {
                    "query": query, 
                    "answer": parsed["answer"], 
                    "recommendations": parsed["recommendations"], 
                    "type": "recommendation"
                }
            else:
                # Save raw on fail
                await save_chat_message(db, user_id, "assistant", answer, mode=mode)
                return {"query": query, "answer": answer}
        else:
            await save_chat_message(db, user_id, "assistant", answer)
            return {"query": query, "answer": answer}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:        
        _chat_in_flight.discard(user_id)
    
async def _run_llm_and_save(message_id: int, user_id: str, prompt: str, mode: str, token: str):
    try:
        try:
            async with AsyncSessionLocal() as db:
                if mode == "recommendation":
                    answer = await call_ollama(prompt, max_tokens=600, response_format="json")
                else:
                    answer = await call_ollama(prompt, max_tokens=300)
                
                if mode == "recommendation":
                    parsed = _parse_recommendation_response(answer)
                    if parsed:
                        final_content = json.dumps(parsed)
                        await update_message_content(db, message_id, final_content, "done")
                    else:
                        logging.error(f"Failed to parse recommendations. Raw answer: {answer}")
                        await update_message_content(db, message_id, answer, "done")
                else:
                    await update_message_content(db, message_id, answer, "done")
                    
                # Trigger background summarizer if needed
                unsummarized = await get_unsummarized_messages(db, int(user_id))
                if len(unsummarized) > 10:
                    asyncio.create_task(update_master_summary_background(int(user_id)))
        except Exception as e:
            logging.error(f"Background LLM task failed: {e}")
            async with AsyncSessionLocal() as db:
                await update_message_content(db, message_id, "I'm sorry, I encountered an error while generating a response.", "error")
    finally:
        _chat_in_flight.discard(int(user_id))
        logging.info(f"Released async chat lock for user {user_id}")

@router.post("/ask/async")
async def ask_ai_async(
    query: str,
    background_tasks: BackgroundTasks,
    record_ids: str | None = None,
    mode: str = "chat",
    user_id: int = Depends(get_current_user_id),
    token: str = Depends(oauth2),
    db: AsyncSession = Depends(get_db)
):
    if user_id in _chat_in_flight:
        raise HTTPException(status_code=429, detail="Resource Locked")
        
    _chat_in_flight.add(user_id)

    try:
        prompt = await handle_user_query(
            db=db,
            user_id=str(user_id), 
            query=query,
            token=token, 
            record_ids=record_ids if record_ids else None,
            mode=mode
        )

        print("--- SAVING PENDING MSG AND STARTING BACKGROUND TASK ---")

        # Save user query to DB
        await save_chat_message(db, user_id, "user", query, status="done", mode=mode)

        # Save placeholder for assistant
        pending_id = await save_chat_message(db, user_id, "assistant", "", status="pending", mode=mode)

        # Kick off background task
        background_tasks.add_task(_run_llm_and_save, pending_id, str(user_id), prompt, mode, token)

        return {"status": "pending", "pending_message_id": pending_id}

    except Exception as e:
        _chat_in_flight.discard(user_id)
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/delete/{record_id}")
def delete_record_data(
    record_id: int,
    background_tasks: BackgroundTasks, 
    is_edit: bool = False,
    user_id: str = Depends(get_current_user_id)
):
    try:
        # 1. Delete the specific chunks from ChromaDB 
        result = delete_record_from_chroma(str(record_id), str(user_id))
        
        # 2. Only nuke the summary if it's a permanent deletion
        if not is_edit:
            background_tasks.add_task(nuke_profile_summary, int(user_id))
        else:
            logging.info(f"Record {record_id} is being edited. Skipping summary nuke.")
        
        # 3. Return your exact original result
        return result
        
    except Exception as e:
        # Added a quick log so you can see the error in your Docker terminal
        logging.error(f"Failed to delete record {record_id} for user {user_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/chromaRecords")
def get_chroma_records(
    user_id: str = Depends(get_current_user_id)
):
    try:
        #records = get_chroma_record_by_id(str(record_id), str(user_id))
        records = fetch_chroma_records(str(user_id))
        return records
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/sync-context")
async def sync_ai_context(
    background_tasks: BackgroundTasks,
    user_id: int = Depends(get_current_user_id),
    token: str = Depends(oauth2),
    db: AsyncSession = Depends(get_db)
):
    """Endpoint for React to check if the AI context is up to date."""
    try:
        # Let the 'Brain' handle all the logic
        result = await check_and_trigger_sync(db,user_id, token, background_tasks)
        
        return result

    except ValueError as e:
        raise HTTPException(status_code=500, detail=str(e))
    

@router.patch("/process-lock/{user_id}")
async def toggle_processing_lock(user_id: int, is_processing: bool):
    """Endpoint for Health Record Service to lock/unlock the user's chat."""
    try:
        result = await set_processing_lock(user_id, is_processing)
        return result
        
    except ValueError as e:
        raise HTTPException(status_code=500, detail=str(e))


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
_FALLBACK_SUGGESTIONS = [
    {"name": "Drink Water", "description": "Stay hydrated throughout the day.", "reason": "Hydration supports nearly every bodily function.", "frequency": "daily", "target_value": 8, "unit": "cups", "icon": "💧", "color": "bg-blue-500"},
    {"name": "Daily Stretch", "description": "A short stretching routine to improve flexibility and reduce tension.", "reason": "Regular stretching improves posture and reduces injury risk.", "frequency": "daily", "target_value": 10, "unit": "minutes", "icon": "🧘", "color": "bg-purple-500"},
    {"name": "Evening Walk", "description": "A relaxing walk after dinner to aid digestion and clear the mind.", "reason": "Light activity after meals supports metabolic health.", "frequency": "daily", "target_value": 20, "unit": "minutes", "icon": "🚶", "color": "bg-green-500"},
]

def _extract_suggestions(raw: str) -> list:
    """Try multiple strategies to extract a JSON array from the LLM response."""
    if not raw or not raw.strip():
        raise ValueError("LLM returned an empty response.")

    # Strategy 1: strip common fences and parse directly
    clean = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
    try:
        return json.loads(clean)
    except json.JSONDecodeError:
        pass

    # Strategy 2: find the first '[' ... last ']' and parse that slice
    start = raw.find("[")
    end = raw.rfind("]")
    if start != -1 and end != -1 and end > start:
        try:
            return json.loads(raw[start:end + 1])
        except json.JSONDecodeError:
            pass

    # Strategy 3: regex — grab the outermost JSON array
    match = re.search(r"(\[.*?\])", raw, re.DOTALL)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            pass

    raise ValueError(f"Could not extract JSON array from LLM response. Raw (first 300 chars): {raw[:300]!r}")


def _parse_recommendation_response(answer: str) -> dict | None:
    """Robustly parse the recommendations response from the LLM, returning a dict with keys 'answer' and 'recommendations'."""
    if not answer or not answer.strip():
        return None

    # Strategy 1: Try to parse the entire response as a JSON object (since response_format="json" was requested)
    try:
        # Clean potential markdown wrappers
        clean_ans = answer.strip()
        if clean_ans.startswith("```"):
            clean_ans = re.sub(r"^```(?:json)?\s*|\s*```$", "", clean_ans, flags=re.MULTILINE).strip()
        parsed_answer = json.loads(clean_ans)
        if isinstance(parsed_answer, dict) and "recommendations" in parsed_answer:
            text_justification = parsed_answer.get("answer", "Here are your personalized habit recommendations:")
            suggestions = parsed_answer.get("recommendations", [])
            return {
                "answer": text_justification,
                "recommendations": suggestions
            }
    except Exception as e:
        logging.info(f"Strategy 1 failed to parse complete JSON object: {e}")

    # Strategy 2: Try to find the first '{' and last '}' and parse that slice
    try:
        start_brace = answer.find("{")
        end_brace = answer.rfind("}")
        if start_brace != -1 and end_brace != -1 and end_brace > start_brace:
            parsed_answer = json.loads(answer[start_brace:end_brace + 1])
            if isinstance(parsed_answer, dict) and "recommendations" in parsed_answer:
                text_justification = parsed_answer.get("answer", "Here are your personalized habit recommendations:")
                suggestions = parsed_answer.get("recommendations", [])
                return {
                    "answer": text_justification,
                    "recommendations": suggestions
                }
    except Exception as e:
        logging.info(f"Strategy 2 failed to parse braced JSON object: {e}")

    # Strategy 3: Robust fallback (similar to the sync /ask logic)
    # Extract suggestions list via _extract_suggestions, and get justification from prefix
    try:
        suggestions = _extract_suggestions(answer)
        start_arr = answer.find("[")
        if start_arr != -1:
            text_justification = answer[:start_arr].replace("```json", "").replace("```", "").strip()
            # Clean up any leftover brace characters if the model tried to output a JSON object but failed
            text_justification = re.sub(r'^\s*\{\s*"answer"\s*:\s*"?', "", text_justification)
            text_justification = text_justification.strip().rstrip(',"').strip()
        else:
            text_justification = "Here are your personalized habit recommendations:"
        
        if not text_justification:
            text_justification = "Here are your personalized habit recommendations:"
            
        return {
            "answer": text_justification,
            "recommendations": suggestions
        }
    except Exception as e:
        logging.error(f"Strategy 3 failed to extract recommendations: {e}")

    return None


async def _generate_and_cache(user_id: int, token: str, exclude_names: list[str]):
    """Background task: call LLM, parse result, store in cache."""
    try:
        prompt = await compile_smart_habits_suggestions(user_id, token, exclude_names)
        raw_response = await call_ollama(prompt, max_tokens=350, response_format="json")
        logging.info(f"[SmartSuggestions] Raw LLM response for user {user_id} (first 500 chars): {raw_response[:500]!r}")
        suggestions = json.loads(raw_response)
        
        if not isinstance(suggestions, list):
            suggestions = _FALLBACK_SUGGESTIONS
            
        _suggestions_cache[user_id] = {
            "suggestions": suggestions,
            "generated_at": time.time()
        }
        logging.info(f"[SmartSuggestions] Cached {len(suggestions)} suggestions for user {user_id}.")
    except Exception as e:
        logging.error(f"[SmartSuggestions] Background generation failed for user {user_id}: {e}")
        # Use hardcoded fallbacks so the UI always shows something useful
        _suggestions_cache[user_id] = {
            "suggestions": _FALLBACK_SUGGESTIONS,
            "generated_at": time.time()
        }
    finally:
        _suggestions_in_flight.discard(user_id)


@router.post("/habits/smart-suggestions/background")
async def trigger_background_suggestions(
    background_tasks: BackgroundTasks,
    exclude: Optional[str] = Query(None, description="Comma-separated habit names to exclude"),
    user_id: int = Depends(get_current_user_id),
    token: str = Depends(oauth2),
):
    """Fire-and-forget: start generating suggestions in the background."""
    if user_id in _suggestions_in_flight:
        return {"status": "already_generating"}

    if _is_cache_valid(user_id):
        return {"status": "already_cached"}

    exclude_names = [n.strip() for n in exclude.split(",") if n.strip()] if exclude else []

    # Reset the cache slot so the poll endpoint returns "pending"
    _suggestions_cache[user_id] = None
    _suggestions_in_flight.add(user_id)
    background_tasks.add_task(_generate_and_cache, user_id, token, exclude_names)
    logging.info(f"[SmartSuggestions] Dispatched background task for user {user_id}.")
    return {"status": "generating"}


@router.get("/habits/smart-suggestions/cached")
async def get_cached_suggestions(user_id: int = Depends(get_current_user_id)):
    """Poll endpoint — returns cached suggestions or 'pending' if still generating."""
    if user_id in _suggestions_in_flight:
        return {"status": "pending", "suggestions": []}
        
    cache_entry = _suggestions_cache.get(user_id)
    if cache_entry is None or cache_entry.get("suggestions") is None:
        return {"status": "pending", "suggestions": []}
        
    return {"status": "ready", "suggestions": cache_entry["suggestions"]}


@router.get("/habits/smart-suggestions")
async def get_smart_habit_suggestions(
    exclude: Optional[str] = Query(None, description="Comma-separated habit names to exclude"),
    user_id: int = Depends(get_current_user_id),
    token: str = Depends(oauth2),
):
    """On-demand (synchronous) fetch — used by the Reload button."""
    exclude_names = [n.strip() for n in exclude.split(",") if n.strip()] if exclude else []
    try:
        prompt = await compile_smart_habits_suggestions(user_id, token, exclude_names)
        raw_response = await call_ollama(prompt, max_tokens=600)
        logging.info(f"[SmartSuggestions] Reload raw response (first 500 chars): {raw_response[:500]!r}")
        suggestions = _extract_suggestions(raw_response)
        _suggestions_cache[user_id] = {
            "suggestions": suggestions,
            "generated_at": time.time()
        }
        return {"status": "ready", "suggestions": suggestions}
    except Exception as e:
        logging.error(f"[SmartSuggestions] On-demand fetch failed: {e}")
        _suggestions_cache[user_id] = {
            "suggestions": _FALLBACK_SUGGESTIONS,
            "generated_at": time.time()
        }
        return {"status": "ready", "suggestions": _FALLBACK_SUGGESTIONS}




#not allowed! need pass through the agent to ensure security and proper formatting
@router.get("/chromaRecords/{record_id}")
def get_chroma_record_by_id(
     record_id: str,
    user_id: str = Depends(get_current_user_id)
):
    try:
        #records = get_chroma_record_by_id(str(record_id), str(user_id))
        records = get_record_by_id(str(record_id), str(user_id))
        return records
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    


# @router.post("/classify/{record_id}")
# def analyze_record_class(
#     record_id: str,
#     user_id: str = Depends(get_current_user_id)
# ):
#     try:
#         analysis = process_record(str(record_id), str(user_id))
#         return analysis
#     except Exception as e:
#         raise HTTPException(status_code=500, detail=str(e))
