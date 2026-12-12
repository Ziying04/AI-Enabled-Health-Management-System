from fastapi import  HTTPException
from app.ocr import extract_text, pre_chunk
from app.chroma import add_to_chroma, get_recent_chroma_chunks, get_chroma_records, delete_chroma_record, get_record_by_id
from app.agent_job.handle_llm import call_ollama
import logging, httpx, asyncio, os, time, traceback


logging.basicConfig(level=logging.INFO)

USER_PROFILE_SERVICE_URL = os.getenv("USER_PROFILE_SERVICE_URL", "http://host.docker.internal:8000/profile")

HEALTH_RECORD_SERVICE_URL = os.getenv("HEALTH_RECORD_SERVICE_URL", "http://host.docker.internal:8000/records")
    
async def chunk_record(text: str) -> list[dict]:
    # TRADITIONAL SAFE SPLITTING(chunking)
    pre_chunks = pre_chunk(text, max_words=150, overlap_words=30)
    
    # REASSEMBLE
    all_structured_chunks = []
    for i in range(len(pre_chunks)):
        all_structured_chunks.append({
            "text": pre_chunks[i],
            "type": "Medical_Record"
        })
            
    return all_structured_chunks


async def ocr_record(record_id: int, requester_id: int, token: str) -> str:
    try: 
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                f"{HEALTH_RECORD_SERVICE_URL}/{record_id}", 
                headers={"Authorization": f"Bearer {token}"}
            )
            resp.raise_for_status()
            record = resp.json()
        # if (str(record["user_id"]) !=  str(requester_id)):
        #     raise HTTPException(status_code=403, detail="Not authorized to access this record")

        file_path = record["file_path"]
        file_type = record["file_type"]

        logging.info(f"Starting text extraction for: {file_path}")

        text = extract_text(file_path, file_type)

        logging.info(f"Extraction complete! Found {len(text) if text else 0} characters.")

        if not text or text.strip() == "":
            logging.info("No text extracted, suspect to be image-only file")
            return ""

    except Exception as e:
        logging.error(f"OCR failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

    return text


#Pipeline 1: The main function that runs the whole process, from fetching the record to saving chunks and flagging the profile summary as outdated
async def process_record(record_id: int, requester_id: int, token: str):
    try:
        logging.info(f"Starting background processing for record {record_id}...")

        text = await ocr_record(record_id, requester_id, token)
        
        # Check if text is empty or only contains scanner watermark boilerplate
        is_empty_or_watermark = False
        if not text or text.strip() == "":
            is_empty_or_watermark = True
        else:
            import re
            clean_text = text.strip().lower()
            if len(clean_text) < 100:
                watermark_keywords = ["camscanner", "scanned with", "scanned by", "wps office", "adobe scan", "tiny scanner", "page", "scan", "document"]
                temp = clean_text
                for kw in watermark_keywords:
                    temp = temp.replace(kw, "")
                # remove spaces, linebreaks, page numbers, punctuation
                temp = re.sub(r"[\s\d\W_]+", "", temp)
                if not temp:
                    is_empty_or_watermark = True

        if is_empty_or_watermark:
            # Handle pure imaging record (empty or watermark-only OCR output)
            logging.info(f"Record {record_id} has empty or watermark-only text. Suspected pure imaging.")

            # 1. Save placeholder chunk to ChromaDB
            pure_image_chunk = f"This medical record (ID: {record_id}) has no extractable text. It is suspected to be a pure imaging record (such as an ultrasound, X-ray, or scan with no text layout). We could not process any text from this image."
            add_to_chroma(
                record_id=str(record_id), 
                user_id=str(requester_id), 
                chunks=[pure_image_chunk],
                metadata=[{
                    "record_id": str(record_id),
                    "user_id": str(requester_id),
                    "type": "Medical_Record",
                    "created_at": int(time.time()),
                    "is_pure_image": "true"
                }]
            )

            # 2. Release processing lock in profile service without triggering clean summary update
            await set_processing_lock(requester_id, False)

            # 3. Save AI summary and add "Pure Image" tag to health-record-service
            summary = "Suspected to be a pure imaging record (no text found)."
            async with httpx.AsyncClient(timeout=10.0) as client:
                await client.patch(
                    f"{HEALTH_RECORD_SERVICE_URL}/internal/{record_id}/ai-summary",
                    json={"summary": summary, "status": "done", "tags": "Pure Image"}
                )

            return {"status": "pure_image", "chunks_stored": 1}

        structured_chunks = await chunk_record(text)
        
        final_texts = []
        final_metadata = []
        
        for item in structured_chunks:
            final_texts.append(item["text"])
            final_metadata.append({
                "record_id": str(record_id),
                "user_id": str(requester_id),
                "type": "Medical_Record",
                "created_at": int(time.time())
            })

        # Add to vector db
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

            # Generate a focused summary for this specific record and save it back
            await generate_record_summary(record_id, str(requester_id), final_texts)

            return {"status": "ok", "chunks_stored": len(final_texts)}
    
    except Exception as e:
        # 1. FORCE THE TERMINAL TO YELL AT YOU
        print(f"\n BACKGROUND PROCESSING CRASHED FOR RECORD {record_id} ")
        traceback.print_exc()
        logging.error(f"Chunking failed: {e}")

        # 2. THE EMERGENCY UNLOCK: Don't let the user get stuck!
        try:
            logging.info("Attempting emergency chat unlock...")
            await set_processing_lock(requester_id, False)
        except Exception as unlock_error:
            logging.error(f"Emergency unlock failed: {unlock_error}")

        return {"status": "failed", "detail": str(e)}



_record_summary_in_flight: set[int] = set()

async def generate_record_summary(record_id: int, user_id: str, chunks: list[str]):
    """Generates a concise AI summary for a single record and saves it back to the health-record-service."""
    if record_id in _record_summary_in_flight:
        logging.info(f"[DEBUG] Skipping record {record_id} summary - already in flight!")
        return

    _record_summary_in_flight.add(record_id)
    try:
        logging.info(f"Generating per-record summary for record {record_id}...")
        logging.info(f"[DEBUG] Record {record_id} is now IN FLIGHT for summary generation.")

        # Use the chunks we just stored (already in memory, no extra DB call)
        combined_text = "\n".join(chunks[:30])  # cap at 30 chunks to keep prompt manageable

        prompt = f"""Summarize this medical record.

        <record>
        {combined_text}
        </record>

        INSTRUCTIONS:
        - MAX 5 SENTENCES.
        - Start immediately with the document type (e.g., "This is a blood test report...").
        - Highlight key findings, diagnoses, and explicitly flag ANY abnormal/critical values.
        - Seperate key findings by sections.
        - Use plain language. Do not invent information.
        - NO PREAMBLE. NO INTRO TEXT. RETURN ONLY THE SUMMARY.
        """

        summary = await call_ollama(prompt, max_tokens=300)

        # Save back to the health-record-service
        async with httpx.AsyncClient(timeout=10.0) as client:
            await client.patch(
                f"{HEALTH_RECORD_SERVICE_URL}/internal/{record_id}/ai-summary",
                json={"summary": summary, "status": "done"}
            )
        logging.info(f"Per-record summary saved for record {record_id}")

    except Exception as e:
        logging.error(f"Failed to generate record summary for {record_id}: {e}")
        # Mark the record as error so the frontend doesn't spin forever
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                await client.patch(
                    f"{HEALTH_RECORD_SERVICE_URL}/internal/{record_id}/ai-summary",
                    json={"summary": "", "status": "error"}
                )
        except Exception:
            pass
    finally:
        _record_summary_in_flight.discard(record_id)
        logging.info(f"[DEBUG] Record {record_id} REMOVED from in-flight summary lock.")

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

            prompt = f"""Synthesize a high-level clinical health overview from the following medical records.

            <records>
            {combined_text}
            </records>

            INSTRUCTIONS:
            - MAX 5 SENTENCES.
            - Combine all distinct medical events, diagnoses, and findings into a cohesive, professional paragraph.
            - Do not leave out distinct historical medical events.
            - NO PREAMBLE. NO INTRO TEXT. RETURN ONLY THE RAW SUMMARY.
            """
            
        else:
            # THE SMART SNOWBALL: Fetch the latest chunks to update the existing summary
            recent_chunks = get_recent_chroma_chunks(user_id=str(user_id), limit=dynamic_chunk_count)
            combined_text = "\n".join(recent_chunks)

            prompt = f"""Update the patient's existing medical summary using the new record data.

            <current_summary>
            {current_summary}
            </current_summary>

            <new_records>
            {combined_text}
            </new_records>

            INSTRUCTIONS:
             - MAX 5 SENTENCES.
            - Seamlessly integrate the new data into the existing summary.
            - REPLACE outdated numbers or conditions in the current summary with the new data.
            - APPEND completely new findings without deleting important historical context.
            - NO PREAMBLE. NO INTRO TEXT. RETURN ONLY THE RAW UPDATED SUMMARY.
            """

        # 3. Call your local Ollama LLM
        new_summary = await call_ollama(prompt, max_tokens=600)

        # 4. Save to Profile Service (This also sets is_clinical_outdated to False!)
        async with httpx.AsyncClient(timeout=10.0) as client:
            await client.patch(
                f"{USER_PROFILE_SERVICE_URL}/internal/{user_id}/clinical-summary",
                json={"summary": new_summary}
            )
            logging.info(f"Successfully snowballed summary for user {user_id}")

    except Exception as e:
        logging.error(f"Failed to generate snowball summary: {e}")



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
        print(f"\nNUKE FAILED FOR USER {user_id}: {e}\n")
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


def delete_record_from_chroma(record_id: str, user_id: str):
    results = delete_chroma_record(record_id=record_id, user_id=user_id)
    return results

def fetch_chroma_records( user_id: str):
    results = get_chroma_records(user_id=user_id)
    return results