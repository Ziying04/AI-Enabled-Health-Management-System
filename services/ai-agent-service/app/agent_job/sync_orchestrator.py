import ollama, requests, json, re, logging, httpx, asyncio, os, time, traceback
from datetime import datetime
from app.agent_job.handle_records import generate_snowball_summary
from app.agent_job.handle_tracker import generate_weekly_tracker_insights

from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_unsummarized_messages
from app.agent_job.chat_engine import update_master_summary_background

logging.basicConfig(level=logging.INFO)

USER_PROFILE_SERVICE_URL = os.getenv("USER_PROFILE_SERVICE_URL", "http://host.docker.internal:8000/profile")
HABIT_TRACKER_SERVICE_URL_Habit = os.getenv("HABIT_TRACKER_SERVICE_URL_Habit", "http://habit-tracker-service:8000/habits")

# In-flight guard: tracks which user IDs already have a background job running.
# This prevents duplicate LLM calls when the frontend polls every ~5 seconds
# but the snowball/tracker job takes 15–30 seconds to complete.
_clinical_in_flight: set[int] = set()
_tracker_in_flight: set[int] = set()
_chat_summary_in_flight: set[int] = set() 


async def _run_snowball_and_release(user_id: int, current_summary: str, recent_chunks: int):
    """Wrapper that removes the user from the in-flight set when done."""
    try:
        await generate_snowball_summary(user_id, current_summary, recent_chunks)
    finally:
        _clinical_in_flight.discard(user_id)
        logging.info(f"Clinical in-flight lock released for user {user_id}")


async def _run_tracker_and_release(user_id: int, tracker_summary: str):
    """Wrapper that removes the user from the in-flight set when done."""
    try:
        await generate_weekly_tracker_insights(user_id, tracker_summary)
    finally:
        _tracker_in_flight.discard(user_id)
        logging.info(f"Tracker in-flight lock released for user {user_id}")


async def _run_chat_summary_and_release(user_id: int):
    try:
        await update_master_summary_background(user_id)
    finally:
        _chat_summary_in_flight.discard(user_id)
        logging.info(f"Chat summary in-flight lock released for user {user_id}")


#pipeline 1: event trigger to check if summary outdated then trigger snowball summary generation
async def check_and_trigger_sync(db: AsyncSession, user_id: int, token: str, background_tasks) -> dict:
    try:
        # 1. Ask Profile Service for the dirty flag
        async with httpx.AsyncClient(timeout=5.0) as client:
            headers = {"Authorization": f"Bearer {token}"}
            response = await client.get(f"{USER_PROFILE_SERVICE_URL}/", headers=headers)
            response.raise_for_status()
            profile_data = response.json()

        # 2. Check the lock FIRST!
        if profile_data.get("is_processing_records") == True:
            return {
                "status": "locked", 
                "message": "Still reading your newly uploaded files. Please wait a moment...",
                "is_ready": False
            }
            
        # 3. Make the decision
        status_msg = "ready"
        is_ready = True
        
        if profile_data.get("is_clinical_outdated") == True:
            if user_id in _clinical_in_flight:
                # Job is already running — just report syncing, don't fire another
                logging.info(f"Snowball already in-flight for user {user_id}, skipping duplicate dispatch.")
                status_msg = "syncing"
                is_ready = False
            else:
                current_summary = profile_data.get("clinical_summary", "")
                recent_chunks = profile_data.get("recent_chunk_count", 20)

                _clinical_in_flight.add(user_id)
                background_tasks.add_task(_run_snowball_and_release, user_id, current_summary, recent_chunks)
                
                logging.info(f"Dispatched snowball background task for user {user_id}")
                
                status_msg = "syncing"
                is_ready = False
            
        # 4. Tracker Insights Check (Over 7 days, or manually flagged outdated)
        is_tracker_outdated = profile_data.get("is_tracker_outdated")
        last_tracker_sync_str = profile_data.get("tracker_summary_updated_at")
        
        needs_tracker_sync = is_tracker_outdated
        if not needs_tracker_sync and last_tracker_sync_str:
            try:
                clean_str = last_tracker_sync_str.replace("Z", "+00:00")
                last_sync_date = datetime.fromisoformat(clean_str)
                last_sync_date = last_sync_date.replace(tzinfo=None)
                
                if (datetime.utcnow() - last_sync_date).days >= 7:
                    needs_tracker_sync = True
            except Exception as e:
                logging.error(f"Failed to parse tracker_summary_updated_at {last_tracker_sync_str}: {e}")
                needs_tracker_sync = True
        elif not needs_tracker_sync and not last_tracker_sync_str:
            needs_tracker_sync = True
            
        if needs_tracker_sync:
            if user_id in _tracker_in_flight:
                logging.info(f"Tracker insights already in-flight for user {user_id}, skipping duplicate dispatch.")
                status_msg = "syncing"
            else:
                _tracker_in_flight.add(user_id)
                background_tasks.add_task(_run_tracker_and_release, user_id, profile_data.get("tracker_summary", ""))
                logging.info(f"Dispatched tracker background task for user {user_id}")
                status_msg = "syncing"

        # 5. Check for unsummarized chat messages
        # only run this if Ollama isn't already busy syncing the big stuff
        if is_ready: 
            unsummarized = await get_unsummarized_messages(db, user_id)
            if len(unsummarized) >= 10:
                if user_id not in _chat_summary_in_flight:
                    _chat_summary_in_flight.add(user_id)
                    background_tasks.add_task(_run_chat_summary_and_release, user_id)
                    logging.info(f"Dispatched silent chat summary task for user {user_id}")
            
        return {"status": status_msg, "is_ready": is_ready}

    except Exception as e:
        logging.error(f"Failed to check sync status: {e}")
        raise ValueError("Could not communicate with Profile Service")


async def compile_smart_habits_suggestions(user_id: int, token: str, exclude_names: list[str] = None) -> str:
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            headers = {"Authorization": f"Bearer {token}"}
            response = await client.get(f"{USER_PROFILE_SERVICE_URL}/", headers=headers)
            response.raise_for_status()
            profile_data = response.json()

            health_goals = profile_data.get("health_goals", "No health goals specified.")
            clinical_summary = profile_data.get("clinical_summary", "No medical history available.")
            tracker_summary = profile_data.get("tracker_summary", "No recent lifestyle data available.")

            # Fetch existing templates to prevent duplicate suggestions
            existing_templates = []
            try:
                habits_resp = await client.get(f"{HABIT_TRACKER_SERVICE_URL_Habit}/internal/{user_id}/weekly-summary")
                if habits_resp.status_code == 200:
                    habits_data = habits_resp.json()
                    existing_templates = [h.get("name") for h in habits_data.get("habits", []) if h.get("name")]
            except Exception as e:
                logging.warning(f"Orchestrator Warning: Failed to fetch existing habits for user {user_id}: {e}")

            all_excludes = set(exclude_names or [])
            all_excludes.update(existing_templates)

            # Build exclusion instruction
            exclusion_block = ""
            if len(all_excludes) > 0:
                names_list = ", ".join(f'"{n}"' for n in all_excludes)
                exclusion_block = f"\nIMPORTANT: Do NOT suggest any of these habits (they are already active or discarded): {names_list}. Suggest completely different habits instead."

            # Build context block
            if health_goals and health_goals.strip():
                context_block = f"[HEALTH GOALS]: {health_goals}\n[CLINICAL HISTORY]: {clinical_summary}\n[RECENT LIFESTYLE]: {tracker_summary}\n\n(Prioritize the user's HEALTH GOALS when making suggestions, while keeping their clinical history and lifestyle in mind.)"
            else:
                context_block = f"[CLINICAL HISTORY]: {clinical_summary}\n[RECENT LIFESTYLE]: {tracker_summary}"

            prompt = f"""You are an expert clinical AI. Analyze the user's health context and suggest exactly 3 habits they can follow to improve their health. Habits can cover from nutritions intake, daily workouts, simple stretches, or what you can think of.

{context_block}
{exclusion_block}

CRITICAL INSTRUCTIONS:
- Return ONLY a valid JSON array of exactly 3 objects. No markdown, no code blocks, no extra text.
- Each object MUST have ALL of these exact keys:
  - "name" (string): short habit name, e.g. "Morning Walk"
  - "description" (string): 1-2 sentences describing what the habit involves
  - "reason" (string): 1 sentence explaining WHY this habit is recommended based on the user's data
  - "frequency" (string): one of "daily", "weekly", or "monthly"
  - "target_value" (integer): numeric goal
  - "unit" (string): unit of measure, e.g. "minutes", "cups", "steps", "hours"
  - "icon" (string): a single relevant emoji, e.g. "🚶", "💧", "🥗", "😴", "🧘"
  - "color" (string): one of "bg-blue-500", "bg-green-500", "bg-purple-500", "bg-orange-500", "bg-red-500", "bg-indigo-500", "bg-teal-500", "bg-pink-500"

Example format:
[
  {{"name": "Morning Walk", "description": "A brisk walk each morning to boost energy and cardiovascular health.", "reason": "Your wearable data shows consistently low step counts this week.", "frequency": "daily", "target_value": 30, "unit": "minutes", "icon": "🚶", "color": "bg-green-500"}}
]"""
            return prompt

    except Exception as e:
        print(f"Orchestrator Error: Failed to fetch profile context for user {user_id}: {e}")
        raise ValueError("Could not fetch user profile context.")




