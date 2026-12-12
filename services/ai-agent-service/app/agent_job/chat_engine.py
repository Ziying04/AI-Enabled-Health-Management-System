from app.chroma import query_chroma, get_record_by_id
from fastapi import HTTPException
import logging, httpx, os, asyncio, json
from datetime import datetime, date
from typing import Optional
from app.database import get_master_summary, get_unsummarized_messages, mark_messages_as_summarized, update_master_summary, AsyncSessionLocal, get_chat_history
from sqlalchemy.ext.asyncio import AsyncSession
from app.agent_job.handle_llm import call_ollama

logging.basicConfig(level=logging.INFO)

USER_PROFILE_SERVICE_URL = os.getenv("USER_PROFILE_SERVICE_URL", "http://host.docker.internal:8000/profile")

HABIT_TRACKER_SERVICE_URL_Medications = os.getenv("HABIT_TRACKER_SERVICE_URL_Medications", "http://habit-tracker-service:8000/medications")


def _build_demographics_block(profile_data: dict) -> str:
    """Builds a structured patient demographics string for injecting into LLM prompts."""
    lines = []

    full_name = profile_data.get("full_name")
    if full_name:
        lines.append(f"Name: {full_name}")

    dob = profile_data.get("date_of_birth")
    if dob:
        try:
            birth_date = datetime.strptime(dob, "%Y-%m-%d").date()
            age = (date.today() - birth_date).days // 365
            lines.append(f"Age: {age} years old (DOB: {dob})")
        except Exception:
            lines.append(f"Date of Birth: {dob}")

    gender = profile_data.get("gender")
    if gender:
        lines.append(f"Gender: {gender}")

    blood_type = profile_data.get("blood_type")
    if blood_type:
        lines.append(f"Blood Type: {blood_type}")

    height = profile_data.get("height_cm")
    weight = profile_data.get("weight_kg")
    if height and weight:
        bmi = round(weight / ((height / 100) ** 2), 1)
        lines.append(f"Height: {height} cm | Weight: {weight} kg | BMI: {bmi}")
    elif height:
        lines.append(f"Height: {height} cm")
    elif weight:
        lines.append(f"Weight: {weight} kg")

    allergies = profile_data.get("allergies")
    if allergies:
        lines.append(f"Known Allergies: {allergies}")

    conditions = profile_data.get("medical_conditions")
    if conditions:
        lines.append(f"Chronic Conditions: {conditions}")

    goals = profile_data.get("health_goals")
    if goals:
        lines.append(f"Health Goals: {goals}")

    if not lines:
        return "The patient has not provided any personal information yet."

    return "\n".join(lines)


def _build_medication_block(medications: list) -> str:
    """Builds a structured list of current active medications for injecting into LLM prompts."""
    if not medications:
        return "No active medications."

    active_meds = [m for m in medications if m.get("is_active", False)]

    if not active_meds:
        return "No active medications currently."

    lines = ["Current Active Medications:"]
    for med in active_meds:
        med_line = f"  - {med['name']} {med.get('dosage', '')}".rstrip()
        if med.get("frequency"):
            med_line += f" ({med['frequency']})"
        if med.get("times"):
            med_line += f" at {', '.join(med['times'])}"
        lines.append(med_line)

    return "\n".join(lines)


async def _fetch_active_medications(token: str) -> list:
    """Fetches only the current active medications list from the habit-tracker service."""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            headers = {"Authorization": f"Bearer {token}"}
            resp = await client.get(
                f"{HABIT_TRACKER_SERVICE_URL_Medications}/", headers=headers
            )
            if resp.status_code == 200:
                return resp.json()
            logging.warning(
                f"[Chat Engine] Active medications fetch returned {resp.status_code}"
            )
    except Exception as e:
        logging.error(f"[Chat Engine] Failed to fetch active medications: {e}")
    return []



async def _resolve_and_route_query(query: str, history: str) -> dict:
    """Pass 1: Resolves the query AND decides 5-category routing in 1 LLM call."""
    
    prompt = f"""You are an intelligent routing AI for a medical system.
        [Recent History]:
        {history if history and history.strip() != "No recent conversation." else "None"}

        [User Query]: "{query}"

        TASKS:
        1. Resolve Query: If the query uses pronouns ("it", "this") or relies on the history, rewrite it into a standalone medical question. Otherwise, keep the original.
        2. Route Context: Select the EXACT data categories needed to answer this query.
        Available Categories:
        - "clinical" (diseases, lab results, allergies, chronic conditions)
        - "lifestyle" (diet, exercise, sleep, symptoms, wearable data, daily habits)
        - "medications" (active pills, dosages, drug side effects)
        - "demographics" (age, gender, height, weight, user health goals)
        - "chat_memory" (long-term past conversation summary)

        INSTRUCTIONS:
        - Return ONLY a raw JSON object. No preamble, no markdown blocks.
        - Keys MUST be: "resolved_query" (string) and "categories" (array of strings).

        FORMAT EXAMPLE:
        {{
        "resolved_query": "How can I reduce my gastric issues?",
        "categories": ["clinical", "lifestyle", "demographics"]
        }}
        """
    try:
        raw_response = await call_ollama(prompt, max_tokens=100)
        
        print(f"\n--- RAW OLLAMA ROUTER RESPONSE ---\n{raw_response}\n----------------------------------\n")

        # BULLETPROOF PARSING: Find the exact start and end brackets
        start_idx = raw_response.find('{')
        end_idx = raw_response.rfind('}')
        
        if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
            clean_json = raw_response[start_idx:end_idx+1]
        else:
            # Fallback if no brackets exist at all
            clean_json = raw_response.replace("```json", "").replace("```", "").strip()
            
        data = json.loads(clean_json)
        
        categories = data.get("categories", [])
        
        return {
            "resolved_query": data.get("resolved_query", query),
            "needs_clinical": "clinical" in categories,
            "needs_lifestyle": "lifestyle" in categories,
            "needs_meds": "medications" in categories,
            "needs_demographics": "demographics" in categories,
            "needs_memory": "chat_memory" in categories
        }
    except Exception as e:
        logging.error(f"[Agent] Combined Resolve/Route failed: {e}")
        # Failsafe: Return original query and give it everything
        return {
            "resolved_query": query,
            "needs_clinical": True,
            "needs_lifestyle": True,
            "needs_meds": True,
            "needs_demographics": True,
            "needs_memory": True
        }



async def handle_user_query(db: AsyncSession, user_id: str, query: str, token: str, record_ids: str | None = None, mode: str = "chat"):

    # 1. FETCH PROFILE (includes tracker_summary)
    clinical_summary   = "The patient has not uploaded any medical records yet."
    tracker_summary    = "No lifestyle summary is available yet."
    demographics_block = "The patient has not provided any personal information yet."

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            headers = {"Authorization": f"Bearer {token}"}
            response = await client.get(f"{USER_PROFILE_SERVICE_URL}/", headers=headers)
            response.raise_for_status()
            profile_data = response.json()

            clinical_summary   = profile_data.get("clinical_summary")  or clinical_summary
            tracker_summary    = profile_data.get("tracker_summary")    or tracker_summary
            demographics_block = _build_demographics_block(profile_data)
    except Exception as e:
        logging.error(f"[Chat Engine] Failed to fetch profile context: {e}")

    # 2. FETCH ACTIVE MEDICATIONS
    active_medications = await _fetch_active_medications(token)
    medication_block   = _build_medication_block(active_medications)

    # 3. FETCH CHAT MEMORY
    try:
        master_summary = await get_master_summary(db, int(user_id)) or "No long-term conversation history."
        unsummarized = await get_unsummarized_messages(db, int(user_id))
        
        if unsummarized:
            history_lines = [f"{'User' if msg['role'] == 'user' else 'AI'}: {msg['content']}" for msg in unsummarized[-6:]]
            short_term_history = "\n".join(history_lines)
        else:
            short_term_history = "No recent conversation."
    except Exception as e:
        logging.error(f"[Chat Engine] Failed to fetch chat memory: {e}")
        master_summary = "Error loading history."
        short_term_history = "Error loading history."

    # ---------------------------------------------------------
    # 4. ROUTE THE CHAT
    # ---------------------------------------------------------
    
    if record_ids:
        # --- ROUTE B: SPECIFIC RECORD CHAT (HYBRID ROUTER) ---
        id_list = [r.strip() for r in record_ids.split(",")]

        if len(id_list) > 2:
            raise HTTPException(
                status_code=422,
                detail="Maximum 2 attachments allowed."
            )
        
        combined_context = []
        summary_keywords = ["summary", "summarize", "overview", "main points", "tl;dr", "brief me"]
        is_summary_request = any(word in query.lower() for word in summary_keywords)

        for r_id in id_list:
            if is_summary_request:
                full_docs = get_record_by_id(record_id=r_id, user_id=user_id)
                context = " ".join(full_docs["documents"]) if full_docs and full_docs.get("documents") else ""

                danger_keywords = "abnormal, high, low, critical, warning, disease, out of range, alert, severe"
                danger_results = query_chroma(danger_keywords, user_id=user_id, record_id=r_id, top_k=2)
                target_results = query_chroma(query, user_id=user_id, record_id=r_id, top_k=2)

                danger_context = "\n- ".join(danger_results["documents"][0]) if danger_results["documents"] and len(danger_results["documents"][0]) > 0 else ""
                target_context = "\n- ".join(target_results["documents"][0]) if target_results["documents"] and len(target_results["documents"][0]) > 0 else ""

                combined_context.append(f"--- DATA FROM RECORD {r_id} ---")
                if danger_context:
                    combined_context.append(f"CRITICAL HEALTH FLAGS TO ADDRESS:\n- {danger_context}\n")
                if target_context:
                    combined_context.append(f"USER'S SPECIFIC POINTS OF INTEREST:\n- {target_context}\n")
                combined_context.append(f"FULL RECORD TEXT:\n{context}")
            else:
                results = query_chroma(query, user_id=user_id, record_id=r_id, top_k=4)
                if results["documents"] and len(results["documents"][0]) > 0:
                    context = "\n...\n".join(results["documents"][0])
                    combined_context.append(f"--- Relevant Excerpts from Record {r_id} ---")
                    combined_context.append(context)
                else:
                    combined_context.append(f"--- Record ID {r_id} did not contain relevant data. ---")

        final_context_string = "\n\n".join(combined_context)
        system_instruction = "Summarize the selected medical records comprehensively but briefly." if is_summary_request else "Answer the user's specific question using ONLY the provided Record Data."

        llm_prompt = f"""You are a concise clinical AI. 
        {system_instruction}

        <context>
        [Record Data]: 
        {final_context_string}
        </context>

        Query: "{query}"

        INSTRUCTIONS:
        - KEEP RESPONSE UNDER 200 WORDS.
        - Be highly factual and direct.
        - Do not make up information outside the Record Data.
        - If the Record Data indicates that the record has no extractable text or is suspected to be a pure imaging record, say: "It seems like you are asking about a pure imaging record! Sorry, we could not process pure images."
        """
        return llm_prompt

    # --- PIPELINE STEP 1 & 2: Query Resolution and Core Routing ---
    routing_decision = await _resolve_and_route_query(query, short_term_history)
    resolved_query = routing_decision["resolved_query"]
    
    logging.info(f"[Agent] Resolved Query: {resolved_query}")
    logging.info(f"[Agent] Routing Decision: {routing_decision}")
    
    # --- PIPELINE STEP 3: Dynamic Prompt Assembly ---
    dynamic_context = ""
    
    if routing_decision["needs_demographics"]:
        dynamic_context += f"[Demographics]: {demographics_block}\n"
    if routing_decision["needs_memory"]:
        dynamic_context += f"[Memory]: {master_summary}\n"
    if routing_decision["needs_clinical"]:
        dynamic_context += f"[Medical]: {clinical_summary}\n"
    if routing_decision["needs_meds"]:
        dynamic_context += f"[Meds]: {medication_block}\n"
    if routing_decision["needs_lifestyle"]:
        dynamic_context += f"[Lifestyle]: {tracker_summary}\n"

    # Failsafe: Ensure it has at least some context if the LLM drops everything
    if not dynamic_context.strip():
        dynamic_context = f"[Demographics]: {demographics_block}\n[Lifestyle]: {tracker_summary}\n"

    # --- PIPELINE STEP 4: ROUTE TO GENERATOR ---
    if mode == "recommendation":
        # --- ROUTE C: RECOMMENDATION CHAT MODE ---
        llm_prompt = f"""You are a clinical AI. The user wants habit recommendations.
        Query: "{resolved_query}"

        <context>
        {dynamic_context.strip()}
        </context>

        INSTRUCTIONS:
        1. You must output EXACTLY ONE valid JSON object. No markdown, no extra text.
        2. The JSON object must have exactly two keys: "answer" and "recommendations".
        3. "answer" (string): EXACTLY 1 sentence justifying the recommendations based on the context.
        4. "recommendations" (array): exactly 3 habit objects.
        5. Required JSON keys for each habit object:
           - name, description, reason, frequency, target_value, unit
           - frequency: MUST be one of ["daily", "weekly", "monthly"]
           - target_value: number
           - unit: string
           - icon: MUST be a single emoji (e.g. "🚶", "💧", "🥗")
           - color: MUST be one of ["bg-blue-500", "bg-green-500", "bg-purple-500", "bg-orange-500", "bg-red-500", "bg-indigo-500", "bg-teal-500", "bg-pink-500"]

        FORMAT:
        {{
          "answer": "Your 1-sentence justification here.",
          "recommendations": [
            {{ "name": "Morning Walk", "description": "...", "reason": "...", "frequency": "daily", "target_value": 30, "unit": "mins", "icon": "🚶", "color": "bg-green-500" }}
          ]
        }}
        """
        return llm_prompt

    else:
        # --- ROUTE A: GENERAL CHAT ---
        llm_prompt = f"""You are a highly knowledgeable and direct medical doctor AI.

        <context>
        {dynamic_context.strip()}
        </context>

        Query: "{resolved_query}"

        CRITICAL INSTRUCTIONS:
        - YOU MUST ANSWER THE USER'S QUESTION DIRECTLY. 
        - Explain the medical, physiological, or lifestyle reasons behind their concern using the provided context.
        - DO NOT start your response with "I am an AI", "I cannot give medical advice", or "Consult a doctor".
        - KEEP RESPONSE UNDER 100 WORDS.
        - Add a brief disclaimer ONLY as the very last sentence (e.g., "Note: Please verify this with your physician.").
        """

        logging.info(f"\n--- METRIC: PROMPT TOKEN LENGTH: {len(llm_prompt.split())} words ---\n")
        logging.info(f"\n--- PROMPT: {llm_prompt} ---\n")
        return llm_prompt



async def update_master_summary_background(user_id: int):
    async with AsyncSessionLocal() as db:
        try:
            unsummarized = await get_unsummarized_messages(db, user_id)
            if len(unsummarized) < 5:
                return
            
            oldest_five = unsummarized[:5]
            history_lines = []
            for msg in oldest_five:
                role = "User" if msg['role'] == "user" else "AI"
                history_lines.append(f"{role}: {msg['content']}")
            history_text = "\n".join(history_lines)

            current_summary = await get_master_summary(db, user_id) or "No previous summary."

            prompt = f"""Update this medical summary with the new chat excerpts.
            
            <current_summary>
            {current_summary}
            </current_summary>

            <new_excerpts>
            {history_text}
            </new_excerpts>

            INSTRUCTIONS:
            - Merge new facts. Do not drop critical medical data.
            - KEEP TOTAL LENGTH UNDER 50 WORDS.
            - Return ONLY the raw updated text. No conversational intro.
            """
            new_summary = await call_ollama(prompt)
            
            await update_master_summary(db, user_id, new_summary.strip())
            
            message_ids = [msg['id'] for msg in oldest_five]
            await mark_messages_as_summarized(db, message_ids)
            logging.info(f"[Chat Engine] Master summary updated for user {user_id}. {len(message_ids)} messages summarized.")
        except Exception as e:
            logging.error(f"[Chat Engine] Failed to update master summary: {e}")
