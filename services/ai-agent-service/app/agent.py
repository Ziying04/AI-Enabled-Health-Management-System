from fastapi import  HTTPException
from app.database import fetch_record_metadata
from app.ocr import extract_text, chunk_text_by_lines, pre_chunk
from app.chroma import add_to_chroma, query_chroma, get_chroma_records, delete_chroma_record, get_record_by_id, get_recent_chroma_chunks
import ollama, requests, json, re, logging, httpx, asyncio, os, time, traceback
from datetime import datetime

logging.basicConfig(level=logging.INFO)

USER_PROFILE_SERVICE_URL = os.getenv("USER_PROFILE_SERVICE_URL", "http://host.docker.internal:8000/profile")

HABIT_TRACKER_SERVICE_URL = os.getenv("HABIT_TRACKER_SERVICE_URL", "http://habit-tracker-service:8000/habits")

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://host.docker.internal:11434")


# --- SYSTEM PROTECTION (SEMAPHORE) ---
# This prevents Ollama from crashing if 20 chunks are sent at once.
# It acts as a queue, only allowing 3 requests to process simultaneously.
MAX_CONCURRENT_CHUNKS = 3
llm_semaphore = asyncio.Semaphore(MAX_CONCURRENT_CHUNKS)


async def call_ollama(prompt: str, model: str = "llama3", response_format: str = None, timeout: int = 120, client: httpx.AsyncClient = None):
    base_url = OLLAMA_BASE_URL
    url = f"{base_url}/api/generate"
    payload = {"model": model, "prompt": prompt}
    
    if response_format:
        payload["format"] = response_format
        
    async def _make_request(c: httpx.AsyncClient):
        res = await c.post(url, json=payload, timeout=timeout)
        res.raise_for_status()
        answer_parts = []
        for line in res.text.strip().split("\n"):
            if line.strip():
                data = json.loads(line)
                if "response" in data:
                    answer_parts.append(data["response"])
        return "".join(answer_parts).strip()

    # If a client is passed (for concurrent batching), use it. 
    # Otherwise, create a temporary one for a single request.
    if client:
        return await _make_request(client)
    else:
        async with httpx.AsyncClient() as new_client:
            return await _make_request(new_client)
        

#Pipeline 1: Hybrid LLM + Traditional Text Splitting for Safe Chunking
async def classify_chunk(text: str, client: httpx.AsyncClient, chunk_index: int) -> str:
    # The semaphore forces chunks to wait in line here if > 3 are processing
    async with llm_semaphore: 
        prompt = f"""
        You are a medical data classifier. 
        Read the following text chunk and identify ALL the medical categories it contains.
        It may contain just one, or it may contain multiple. 
        Choose ONLY from this list:
        - Patient_Info
        - Lab_Result
        - Diagnosis
        - Medication
        - Other

        CRITICAL: Return a valid JSON object with a single key "categories" containing a list of strings. Do not explain your reasoning.
        
        Example 1 (Multiple): {{"categories": ["Patient_Info", "Lab_Result"]}}
        Example 2 (Single): {{"categories": ["Medication"]}}

        Text to classify:
        {text}
        """

        try:
            result_text = await call_ollama(prompt, response_format="json", timeout=120, client=client)
            
            # Debugging to see the LLM's classification
            print(f"--- Chunk {chunk_index} Tagged: {result_text.strip()} ---")
            
            data = json.loads(result_text)
            
            # Extract the array, fallback to ["Other"] if it fails
            tags = data.get("categories", ["Other"])
            if not isinstance(tags, list):
                tags = ["Other"]
            
            # Safety filter: remove any random hallucinated words the LLM tried to sneak in
            valid_tags = ["Patient_Info", "Lab_Result", "Diagnosis", "Medication", "Other"]
            clean_tags = [tag for tag in tags if tag in valid_tags]
            
            # If it hallucinated everything and the list is now empty, default to Other
            if not clean_tags:
                clean_tags = ["Other"]
                
            # Convert the list ["Patient_Info", "Lab_Result"] into a single safe string: "Patient_Info, Lab_Result"
            final_tag_string = ", ".join(clean_tags)
            return final_tag_string
            
        except json.JSONDecodeError:
            print(f"WARNING: JSON decode failed for chunk {chunk_index}. Defaulting to 'Other'.")
            return "Other"
        except Exception as e:
            logging.error(f"Error calling Ollama for chunk classification: {e}")
            return "Other"
        
    
#pipeline 1: prechunking and classification (calling llm)
async def process_document(text: str) -> list[dict]:
    # 1. TRADITIONAL SAFE SPLITTING(chunking)
    pre_chunks = pre_chunk(text, max_words=150, overlap_words=30)
    
    logging.info(f"Document split into {len(pre_chunks)} safe chunks. Starting hybrid tagging...")

    # Open an async HTTP session
    async with httpx.AsyncClient() as client:
        # 2. LLM CONCURRENT TAGGING
        tasks = [classify_chunk(chunk, client, i) for i, chunk in enumerate(pre_chunks)]
        tags = await asyncio.gather(*tasks)
        
    # 3. REASSEMBLE
    all_structured_chunks = []
    for i in range(len(pre_chunks)):
        all_structured_chunks.append({
            "text": pre_chunks[i],
            "type": tags[i]
        })
            
    return all_structured_chunks


#Pipeline 1: The main function that runs the whole process, from fetching the record to saving chunks and flagging the profile summary as outdated
async def chunk_record(record_id: int, requester_id: int):
    try:
        logging.info(f"Starting background processing for record {record_id}...")
        record = await fetch_record_metadata(record_id)

        if (str(record["user_id"]) !=  str(requester_id)):
            raise HTTPException(status_code=403, detail="Not authorized to access this record")
        
        file_path = record["file_path"]
        file_type = record["file_type"]

        # extract text using ocr
        logging.info(f"Starting text extraction for: {file_path}")
        text = extract_text(file_path, file_type)
        logging.info(f"Extraction complete! Found {len(text) if text else 0} characters.")

        # Skip if no text extracted
        if not text or text.strip() == "":
            await set_processing_lock(requester_id, False)
            return {"status": "no text extracted, suspect to be image-only file"}
        
        # Run the Hybrid Pipeline
        structured_chunks = await process_document(text)
        
        final_texts = []
        final_metadata = []
        
        for item in structured_chunks:
            final_texts.append(item["text"])
            final_metadata.append({
                "record_id": str(record_id),
                "user_id": str(requester_id),
                "type": item["type"],
                "created_at": int(time.time())
            })

        if final_texts:
            add_to_chroma(
                record_id=str(record_id), 
                user_id=str(requester_id), 
                chunks=final_texts,
                metadata=final_metadata
            )

            chunk_count = len(final_texts)
            logging.info(f"Successfully saved {chunk_count} safe chunks to ChromaDB.")

            #flag the clinical summary as outdated so it will regenerate on next profile fetch
            await flag_clinical_summary_outdated(requester_id, chunk_count)

            #release the processing lock in the Profile Service 
            await set_processing_lock(requester_id, False)

            return {"status": "ok", "chunks_stored": len(final_texts)}
    
    except Exception as e:
        # 1. FORCE THE TERMINAL TO YELL AT YOU
        print(f"\n❌❌❌ BACKGROUND PROCESSING CRASHED FOR RECORD {record_id} ❌❌❌")
        traceback.print_exc()
        logging.error(f"Chunking failed: {e}")

        # 2. THE EMERGENCY UNLOCK: Don't let the user get stuck!
        try:
            logging.info("Attempting emergency chat unlock...")
            await set_processing_lock(requester_id, False)
        except Exception as unlock_error:
            logging.error(f"Emergency unlock failed: {unlock_error}")

        return {"status": "failed", "detail": str(e)}


async def flag_clinical_summary_outdated(user_id: int, chunk_count: int ):
    """Hits the profile service to flip the dirty flag to True."""
    url = f"{USER_PROFILE_SERVICE_URL}/internal/{user_id}/dirty-flag/clinical"
    try:
        # Timeout is short because this is just a quick DB update!
        async with httpx.AsyncClient(timeout=5.0) as client:
            await client.patch(url, params={"recent_chunk_count": chunk_count})
            logging.info(f"Flipped dirty flag and saved {chunk_count} recent chunks for user {user_id}")
    except Exception as e:
        logging.error(f"Failed to flip dirty flag: {e}")


#pipeline 1: generate snowball summary (LLM)
async def generate_snowball_summary(user_id: int, current_summary: str, dynamic_chunk_count: int = 20):
    """Fetches new Chroma chunks and runs Ollama to update the summary."""
    try:
        # Check if we are Snowballing or Rebuilding
        is_rebuild = not current_summary or current_summary.strip() == ""
        
        if is_rebuild:
            # THE DEEP READ: Fetch up to 100 chunks to get the ENTIRE medical history
            recent_chunks = get_recent_chroma_chunks(user_id=str(user_id), limit=50)
            combined_text = "\n".join(recent_chunks)

            # Notice the prompt explicitly asks to synthesize different types of reports
            prompt = f"""
            You are an expert AI health assistant.
            You are writing a master clinical summary for a patient based on their entire medical history.
            
            Synthesize the following scattered reports into a cohesive, 
            professional medical summary, keep it short and percise (max 4-5 sentences). Do not leave out distinct medical events:
            
            {combined_text}
            """
            
        else:
            # THE SMART SNOWBALL: Fetch the latest chunks to update the existing summary
            recent_chunks = get_recent_chroma_chunks(user_id=str(user_id), limit=dynamic_chunk_count)
            combined_text = "\n".join(recent_chunks)

            prompt = f"""
            You are an expert AI health assistant. 
            Here is the patient's existing master medical summary:
            {current_summary}

            The patient just uploaded new records OR corrected previous records. 
            Seamlessly integrate this new data into the existing summary. 
            
            CRITICAL INSTRUCTION: If the new records contain updated values or corrections for tests/conditions already mentioned, REPLACE the outdated numbers with the new ones. Otherwise, append the new findings without deleting historical context.
            
            Write a concise paragraph, keep it short and precise (max 4-5 sentences).
            
            New/Edited Records:
            {combined_text}
            """

        # 3. Call your local Ollama LLM
        new_summary = await call_ollama(prompt)

        # 4. Save to Profile Service (This also sets is_clinical_outdated to False!)
        async with httpx.AsyncClient(timeout=10.0) as client:
            await client.patch(
                f"{USER_PROFILE_SERVICE_URL}/internal/{user_id}/clinical-summary",
                json={"summary": new_summary}
            )
            logging.info(f"Successfully snowballed summary for user {user_id}")

    except Exception as e:
        logging.error(f"Failed to generate snowball summary: {e}")
        

async def generate_weekly_tracker_insights(user_id: int, current_summary: str = ""):
    try:
        # 1. Fetch raw stats from habit service
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.get(f"{HABIT_TRACKER_SERVICE_URL}/internal/{user_id}/weekly-summary")
            if res.status_code != 200:
                logging.error(f"Failed to fetch weekly stats for user {user_id}")
                return
            stats = res.json().get("summary", "")
            
        # 2. Call Ollama
        prompt = f"""
        You are an expert AI lifestyle and health recommender.
        Here is the user's logged habit and trackable data for the past 7 days:
        {stats}
        
        Based ONLY on this data, write a concise 3-4 sentence lifestyle insight. Note patterns, trends, or areas of improvement (e.g., if water intake is low, if exercise is consistent, etc.). Do not sound robotic.
        """
        new_summary = await call_ollama(prompt)
        
        # 3. Save to Profile
        async with httpx.AsyncClient(timeout=5.0) as client:
            await client.patch(
                f"{USER_PROFILE_SERVICE_URL}/internal/{user_id}/tracker-summary",
                json={"summary": new_summary}
            )
            logging.info(f"Successfully generated tracker insight for user {user_id}")
    except Exception as e:
        logging.error(f"Failed to generate tracker insight: {e}")
        

#pipeline 1: event trigger to check if summary outdated then trigger snowball summary generation
async def check_and_trigger_sync(user_id: int, token: str, background_tasks) -> dict:
    try:
        # 1. Ask Profile Service for the dirty flag
        async with httpx.AsyncClient(timeout=5.0) as client:
            headers = {"Authorization": f"Bearer {token}"}
            response = await client.get(f"{USER_PROFILE_SERVICE_URL}/", headers=headers)
            response.raise_for_status()
            profile_data = response.json()

            # print("\n=== DEBUG PROFILE DATA ===")
            # print(f"TYPE: {type(profile_data)}")
            # print(f"CONTENT: {profile_data}")
            # print("==========================\n")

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
            current_summary = profile_data.get("clinical_summary", "")
            recent_chunks = profile_data.get("recent_chunk_count", 20)
            
            # Dispatch the background task
            background_tasks.add_task(generate_snowball_summary, user_id, current_summary, recent_chunks)
            status_msg = "syncing"
            is_ready = False
            
        # 4. Tracker Insights Check (Over 7 days, or manually flagged outdated)
        is_tracker_outdated = profile_data.get("is_tracker_outdated")
        last_tracker_sync_str = profile_data.get("tracker_summary_updated_at")
        
        needs_tracker_sync = is_tracker_outdated
        if not needs_tracker_sync and last_tracker_sync_str:
            try:
                # Remove Z if pydantic somehow adds it to support pre-3.11 python
                clean_str = last_tracker_sync_str.replace("Z", "+00:00")
                last_sync_date = datetime.fromisoformat(clean_str)
                
                # Make naive just in case to safely diff with utcnow
                last_sync_date = last_sync_date.replace(tzinfo=None)
                
                if (datetime.utcnow() - last_sync_date).days >= 7:
                    needs_tracker_sync = True
            except Exception as e:
                logging.error(f"Failed to parse tracker_summary_updated_at {last_tracker_sync_str}: {e}")
                needs_tracker_sync = True
        elif not needs_tracker_sync and not last_tracker_sync_str:
            needs_tracker_sync = True
            
        if needs_tracker_sync:
            background_tasks.add_task(generate_weekly_tracker_insights, user_id, profile_data.get("tracker_summary", ""))
            status_msg = "syncing"
            
        return {"status": status_msg, "is_ready": is_ready}


    except Exception as e:
        logging.error(f"Failed to check sync status: {e}")
        raise ValueError("Could not communicate with Profile Service")


#When user edit/delete, reset the summary and flag it as outdated so it will regenerate on next profile fetch
async def nuke_profile_summary(user_id: int):
    try:
        url = f"{USER_PROFILE_SERVICE_URL}/internal/{user_id}/reset-summary/clinical"
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.patch(url)
            response.raise_for_status()
            logging.info(f"Successfully nuked summary for user {user_id}")
    except Exception as e:
        logging.error(f"Brain failed to nuke summary for user {user_id}: {e}")
        print(f"\n❌❌❌ NUKE FAILED FOR USER {user_id}: {e} ❌❌❌\n")
        logging.error(f"Brain failed to nuke summary for user {user_id}: {e}")


# toggle the processing lock in the Profile Service, to prevent multiple simultaneous processes
async def set_processing_lock(user_id: int, is_processing: bool) -> dict:
    """The Brain tells the Profile Service to lock/unlock the user's chat."""
    try:
        url = f"{USER_PROFILE_SERVICE_URL}/internal/{user_id}/processing-status?is_processing={str(is_processing).lower()}"
        
        async with httpx.AsyncClient(timeout=3.0) as client:
            response = await client.patch(url)
            response.raise_for_status()
            
        logging.info(f"Brain successfully set processing lock to {is_processing} for user {user_id}")
        return {"status": "success"}
        
    except Exception as e:
        logging.error(f"Brain failed to toggle lock for user {user_id}: {e}")
        # Raise a standard Python error for the router to catch
        raise ValueError("Could not toggle processing lock in Profile Service")


async def handle_user_query(user_id: str, query: str, token: str, record_ids: str | None = None):
    if not record_ids:
        # --- GENERAL CHAT: Use the Master Summary ---
        try:
            # Ask the Profile Service for the patient's master summary
            async with httpx.AsyncClient(timeout=5.0) as client:
                headers = {"Authorization": f"Bearer {token}"}
                response = await client.get(f"{USER_PROFILE_SERVICE_URL}/", headers=headers)
                response.raise_for_status()
                profile_data = response.json()
                
                summary = profile_data.get("clinical_summary")
                if not summary or summary.strip() == "":
                    summary = "The patient has not uploaded any medical records yet, or they are still processing."
                    
        except Exception as e:
            logging.error(f"Failed to fetch profile for chat: {e}")
            summary = "Error retrieving patient history."

        llm_prompt = f"""
        You are a personalized, professional AI health assistant.
        
        Here is the patient's master medical summary based on their past records:
        {summary}

        The patient asks: "{query}"

        Provide a helpful, empathetic, and clear response. Use their medical context to personalize your answer, but always remind them to consult a real doctor for serious concerns.
        """
        return llm_prompt

    else:
        # --- SPECIFIC RECORD CHAT (HYBRID ROUTER) ---
        id_list = [r.strip() for r in record_ids.split(",")]
        combined_context = []
        
        # 1. Detect what the user wants
        summary_keywords = ["summary", "summarize", "overview", "main points", "tl;dr", "brief me"]
        is_summary_request = any(word in query.lower() for word in summary_keywords)

        # Loop through every file the user selected
        for r_id in id_list:
            
            if is_summary_request:
                # --- THE "GUIDED SUMMARY" APPROACH (Dual-Injection) ---
                
                # 1. Grab the full document for the broad summary
                full_docs = get_record_by_id(record_id=r_id, user_id=user_id)
                context = " ".join(full_docs["documents"]) if full_docs and full_docs.get("documents") else ""
                
                # 2. SEARCH 1: The Safety Check (Top 2 anomalies)
                danger_keywords = "abnormal, high, low, critical, warning, disease, out of range, alert, severe"
                danger_results = query_chroma(danger_keywords, user_id=user_id, record_id=r_id, top_k=2)
                
                # 3. SEARCH 2: The Target Check (Top 2 chunks matching the user's specific words)
                target_results = query_chroma(query, user_id=user_id, record_id=r_id, top_k=2)
                
                # Safely extract the text from the results
                danger_context = "\n- ".join(danger_results["documents"][0]) if danger_results["documents"] and len(danger_results["documents"][0]) > 0 else ""
                target_context = "\n- ".join(target_results["documents"][0]) if target_results["documents"] and len(target_results["documents"][0]) > 0 else ""

                # 4. Pin EVERYTHING to the top of the prompt
                combined_context.append(f"--- DATA FROM RECORD {r_id} ---")
                
                if danger_context:
                    combined_context.append(f"⚠️ CRITICAL HEALTH FLAGS TO ADDRESS:\n- {danger_context}\n")
                    
                if target_context:
                    combined_context.append(f" USER'S SPECIFIC POINTS OF INTEREST:\n- {target_context}\n")
                
                combined_context.append(f"FULL RECORD TEXT:\n{context}")

            else:
                # ROUTE B: The user has a specific question Use the Sniper Rifle (Top 4).
                results = query_chroma(query, user_id=user_id, record_id=r_id, top_k=4)
                if results["documents"] and len(results["documents"][0]) > 0:
                    context = "\n...\n".join(results["documents"][0])
                    combined_context.append(f"--- Relevant Excerpts from Record {r_id} ---")
                    combined_context.append(context)
                else:
                    combined_context.append(f"--- Record ID {r_id} did not contain relevant data for this query. ---")

        # Mash it all together
        final_context_string = "\n\n".join(combined_context)

        # Adjust the prompt slightly based on what we did
        if is_summary_request:
            system_instruction = "The user wants a summary of the selected medical records. Read the full text provided and give a comprehensive overview."
        else:
            system_instruction = "The user has a specific question. Search the provided relevant excerpts to find the exact answer."

        llm_prompt = f"""
        You are an expert AI health assistant.
        {system_instruction}
        
        Context Data:
        {final_context_string}

        The user asks: "{query}"
        
        Please answer clearly and accurately. If the answer is not in the data, kindly tell the user.
        """
        return llm_prompt

        

#---------------------------------OLD ENDPOINTS FOR REFERENCE, need to do changes later --
# smart record processing 
async def process_record(record_id: str, user_id: str):

    try:
        record = get_record_by_id(record_id, user_id)
    except HTTPException as e:
        if e.status_code == 404:
            return {"details": e.detail}
        else:
            raise

        
    context = " ".join(record["documents"]) if record["documents"] else ""
    llm_prompt = f"""
        You are a JSON-only responder.

        Based on the following health record: 
        Help to analyze and give the report a suitable Title (Title not same as the type, be more unique), Type choosing ONLY from ['Lab Results', 'Imaging', 'Consultation', 'Prescription', 'Vaccination', 'Surgery', 'Therapy', 'Other'], Tags (comma-separated), and a brief Desciption (notes/details about the record or some abnormal can mark it up).

        here is the full health report:
        {context}

        Return the result in *valid JSON only* with exactly these keys, No extra text, no explanation like:
        Respond only in valid JSON, like:
        
        {{
        "title": "Example",
        "record_type": "Example Type",
        "tags": "Tag1, Tag2",
        "description": "Example description."
        }}
     """
    
    answer = await call_ollama(llm_prompt, response_format="json")

    match = re.search(r'\{.*\}', answer, re.DOTALL)
    if not match:
        raise HTTPException(status_code=500, detail=f"No JSON found in model response: {answer}")

    json_str = match.group(0)

    try:
        parsed = json.loads(json_str)
        return parsed
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"JSON parse error: {e} | Raw: {json_str}")




def build_prompt(user_query, retrieved_chunks):
    context = "\n\n".join(retrieved_chunks)
    prompt = f"""You are a health assistant. Use the following medical record excerpts:

{context}

Now answer the question: {user_query}"""
    return prompt





def fetch_chroma_records( user_id: str):
    results = get_chroma_records(user_id=user_id)
    return results



def delete_record_from_chroma(record_id: str, user_id: str):
    results = delete_chroma_record(record_id=record_id, user_id=user_id)
    return results


