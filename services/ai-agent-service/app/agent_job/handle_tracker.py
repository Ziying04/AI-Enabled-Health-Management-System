from app.agent_job.handle_llm import call_ollama
import logging, httpx, asyncio, os, json
from datetime import date, timedelta

logging.basicConfig(level=logging.INFO)

HABIT_TRACKER_SERVICE_URL_Habit = os.getenv("HABIT_TRACKER_SERVICE_URL_Habit", "http://habit-tracker-service:8000/habits")

HABIT_TRACKER_SERVICE_URL_Medications = os.getenv("HABIT_TRACKER_SERVICE_URL_Medications", "http://habit-tracker-service:8000/medications")

WEARABLE_SERVICE_URL      = os.getenv("WEARABLE_SERVICE_URL",      "http://host.docker.internal:8001/wearable")

USER_PROFILE_SERVICE_URL  = os.getenv("USER_PROFILE_SERVICE_URL",  "http://host.docker.internal:8000/profile")


def _format_habits(data) -> str:
    """Convert the raw habit JSON into readable text for the LLM."""
    habits = data.get("habits", []) if isinstance(data, dict) else []
    
    if not habits or len(habits) == 0:
        return "No habit data available for the past 7 days."

    lines = []
    for h in habits:
        lines.append(
            f"  - {h['name']}: Logged {h['log_count']} times this week. "
            f"(Total accumulated: {h['total_value']} {h['unit']}. Daily Target: {h['target']} {h['unit']})"
        )
        
    return "\n".join(lines)

def _format_wearable(data) -> str:
    """Convert the wearable summary list into readable text for the LLM."""
    if not data or not isinstance(data, list) or len(data) == 0:
        return "No wearable data available."

    lines = []
    # Show up to 7 days, newest first (already sorted newest-first by the endpoint)
    for entry in data[:7]:
        parts = [f"  [{entry.get('date', 'unknown date')}]"]
        if entry.get("steps")              is not None: parts.append(f"Steps: {entry['steps']:,}")
        if entry.get("calories")           is not None: parts.append(f"Calories: {entry['calories']:,}")
        if entry.get("active_minutes")     is not None: parts.append(f"Active min: {entry['active_minutes']}")
        if entry.get("sleep_hours")        is not None: parts.append(f"Sleep: {entry['sleep_hours']:.1f}h")
        if entry.get("resting_heart_rate") is not None: parts.append(f"HR: {entry['resting_heart_rate']} bpm")
        if entry.get("distance_km")        is not None: parts.append(f"Distance: {entry['distance_km']:.2f} km")
        lines.append(" | ".join(parts))

    return "\n".join(lines)


def _format_symptom_logs(data) -> str:
    """Convert symptom log list into readable text for the LLM."""
    if not data or not isinstance(data, list) or len(data) == 0:
        return "No symptoms logged in the past 7 days."

    lines = []
    for entry in data[:15]:  # cap at 15 entries
        name     = entry.get("name", "Unknown")
        severity = entry.get("severity", "N/A")
        notes    = entry.get("notes", "")
        logged   = (entry.get("created_at") or "")[:10]
        line     = f"  - {name} (Severity: {severity}) on {logged}"
        if notes:
            line += f" — {notes[:80]}{'...' if len(notes) > 80 else ''}"
        lines.append(line)

    return "\n".join(lines)


def _format_med_logs(data) -> str:
    """Convert medication log list into a readable adherence summary for the LLM."""
    if not data or not isinstance(data, list) or len(data) == 0:
        return "No medication logs available for the past 7 days."

    total   = len(data)
    taken   = sum(1 for l in data if l.get("taken",   False))
    skipped = sum(1 for l in data if l.get("skipped", False))
    rate    = round(taken / total * 100) if total else 0

    return (
        f"  Doses scheduled: {total} | Taken: {taken} ({rate}%) | Skipped: {skipped}"
    )


async def generate_weekly_tracker_insights(user_id: int, current_summary: str = ""):
    try:
        start_date = (date.today() - timedelta(days=7)).isoformat()

        # ------------------------------------------------------------------
        # 1. Fetch all lifestyle data in parallel.
        #    Habits & symptoms/med-logs use *internal* (no-auth) endpoints.
        #    Wearable /fitbit/summary is auth-gated, so we call the internal
        #    profile service to pull the stored token and then call with it —
        #    OR we call the wearable service's internal variant if one exists.
        #    For now we call the wearable endpoint with a service-level header
        #    that the wearable service trusts (X-Internal-User-Id).
        # ------------------------------------------------------------------
        async with httpx.AsyncClient(timeout=15.0) as client:
            tasks = [
                # Habit weekly summary — internal, no auth needed
                client.get(
                    f"{HABIT_TRACKER_SERVICE_URL_Habit}/internal/{user_id}/weekly-summary"
                ),
                # Wearable summary — pass user identity via internal header
                client.get(
                    f"{WEARABLE_SERVICE_URL}/fitbit/internal-summary",
                    params={"user_id": user_id, "start_date": start_date},
                ),
                # Symptom logs — internal endpoint
                client.get(
                    f"{HABIT_TRACKER_SERVICE_URL_Habit}/internal/{user_id}/symptoms/",
                    params={"start_date": start_date},
                ),
                # Medication logs — internal endpoint
                client.get(
                    f"{HABIT_TRACKER_SERVICE_URL_Medications}/internal/{user_id}/logs/",
                    params={"start_date": start_date},
                ),
            ]
            responses = await asyncio.gather(*tasks, return_exceptions=True)

        # ------------------------------------------------------------------
        # 2. Parse responses with graceful degradation
        # ------------------------------------------------------------------
        def safe_json(resp, label: str):
            if isinstance(resp, Exception):
                logging.warning(f"[Tracker Sync] Exception fetching {label}: {resp}")
                return None
            if resp.status_code != 200:
                logging.warning(
                    f"[Tracker Sync] {label} returned {resp.status_code}: {resp.text[:200]}"
                )
                return None
            try:
                return resp.json()
            except Exception as e:
                logging.warning(f"[Tracker Sync] Could not parse JSON for {label}: {e}")
                return None

        raw_habit    = safe_json(responses[0], "habit weekly-summary")
        raw_wearable = safe_json(responses[1], "wearable summary")
        raw_symptoms = safe_json(responses[2], "symptom logs")
        raw_med_logs = safe_json(responses[3], "medication logs")

        # ------------------------------------------------------------------
        # 3. Log raw data for debugging, then format into human-readable text
        # ------------------------------------------------------------------
        logging.info("=" * 60)
        logging.info(f"[DEBUG] Raw data fetched for user {user_id}:")
        logging.info("-" * 60)
        logging.info(f"[HABIT RAW]     {json.dumps(raw_habit, indent=2) if raw_habit else 'None'}")
        logging.info(f"[WEARABLE RAW]  {json.dumps(raw_wearable, indent=2) if raw_wearable else 'None'}")
        logging.info(f"[SYMPTOM RAW]   {json.dumps(raw_symptoms, indent=2) if raw_symptoms else 'None'}")
        logging.info(f"[MED_LOG RAW]   {json.dumps(raw_med_logs, indent=2) if raw_med_logs else 'None'}")
        logging.info("-" * 60)

        # Habits endpoint returns {"habits": [...]}
        habit_text    = _format_habits(raw_habit)

        # Wearable endpoint returns a list of daily objects
        wearable_text = _format_wearable(raw_wearable)

        # Symptom logs endpoint returns a list of log objects
        symptom_text  = _format_symptom_logs(raw_symptoms)

        # Medication logs endpoint returns a list of log objects
        med_log_text  = _format_med_logs(raw_med_logs)

        logging.info(f"[HABIT TEXT]    {habit_text[:500]}...")
        logging.info(f"[WEARABLE TEXT] {wearable_text[:500]}...")
        logging.info(f"[SYMPTOM TEXT]  {symptom_text[:500]}...")
        logging.info(f"[MED_LOG TEXT]  {med_log_text[:500]}...")
        logging.info("=" * 60)

        # ------------------------------------------------------------------
        # 4. Build the combined raw-data string for the LLM
        # ------------------------------------------------------------------
        combined_raw_data = f"""=== HABIT TRACKER SUMMARY (7-Day) ===
        {habit_text}

        === WEARABLE / FITBIT DATA (Up to 7 Days, Newest First) ===
        {wearable_text}

        === SYMPTOM LOGS (Past 7 Days) ===
        {symptom_text}

        === MEDICATION ADHERENCE LOGS (Past 7 Days) ===
        {med_log_text}"""

        # ------------------------------------------------------------------
        # 5. Call Ollama — Medical Data Synthesizer
        # ------------------------------------------------------------------
        prompt = f"""Synthesize a 4-sentence lifestyle summary from the raw 7-day data.

        <7_day_data>
        {combined_raw_data}
        </7_day_data>

        INSTRUCTIONS:
        - RETURN EXACTLY 4 SENTENCES as a single paragraph.
        - Sentence 1: Physical activity & wearable trends (steps, sleep, HR, calories).
        - Sentence 2: Habit trends (hydration, nutrition, exercise streaks/gaps).
        - Sentence 3: Logged symptoms (frequency, severity, patterns).
        - Sentence 4: Medication adherence and flags.
        - If data for a category is missing, state it briefly.
        - Be clinically neutral and highly factual.
        - NO PREAMBLE. NO INTRO TEXT. RETURN ONLY THE 4-SENTENCE PARAGRAPH.
        """

        new_summary = await call_ollama(prompt, max_tokens=200)

        # ------------------------------------------------------------------
        # 6. Save the unified rollup to the Profile Service
        # ------------------------------------------------------------------
        async with httpx.AsyncClient(timeout=5.0) as client:
            patch_resp = await client.patch(
                f"{USER_PROFILE_SERVICE_URL}/internal/{user_id}/tracker-summary",
                json={"summary": new_summary},
            )
            if patch_resp.status_code == 200:
                logging.info(f"[Tracker Sync] Saved unified lifestyle rollup for user {user_id}.")
            else:
                logging.error(
                    f"[Tracker Sync] Failed to save rollup for user {user_id}: "
                    f"{patch_resp.status_code} — {patch_resp.text[:200]}"
                )

    except Exception as e:
        logging.error(f"[Tracker Sync] Unhandled error for user {user_id}: {e}")