import base64
from sqlalchemy.orm import Session
from app.models import FitbitToken, FitbitDailySteps, FitbitDailySummary
from app.config import settings
from datetime import datetime, timedelta
from fastapi import HTTPException
import httpx

FITBIT_API = "https://api.fitbit.com"


# ---------------------------------------------------------------------------
# Token helpers
# ---------------------------------------------------------------------------

def save_or_update_fitbit_token(db: Session, user_id: int, token_data: dict):
    expires_at = datetime.utcnow() + timedelta(seconds=token_data["expires_in"])

    existing = db.query(FitbitToken).filter(FitbitToken.user_id == user_id).first()
    if existing:
        existing.access_token = token_data["access_token"]
        existing.refresh_token = token_data["refresh_token"]
        existing.expires_at = expires_at
        existing.fitbit_user_id = token_data["user_id"]
    else:
        db.add(FitbitToken(
            user_id=user_id,
            fitbit_user_id=token_data["user_id"],
            access_token=token_data["access_token"],
            refresh_token=token_data["refresh_token"],
            expires_at=expires_at,
        ))

    db.commit()


def get_fitbit_token(db: Session, user_id: int) -> FitbitToken:
    return db.query(FitbitToken).filter(FitbitToken.user_id == user_id).first()


async def refresh_fitbit_token(db: Session, token: FitbitToken) -> FitbitToken:
    auth_header = base64.b64encode(
        f"{settings.FITBIT_CLIENT_ID}:{settings.FITBIT_CLIENT_SECRET}".encode()
    ).decode()

    async with httpx.AsyncClient() as client:
        res = await client.post(
            "https://api.fitbit.com/oauth2/token",
            headers={
                "Authorization": f"Basic {auth_header}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data={
                "grant_type": "refresh_token",
                "refresh_token": token.refresh_token,
            },
        )

    if res.status_code != 200:
        raise HTTPException(401, "Failed to refresh Fitbit token")

    new_token = res.json()
    token.access_token = new_token["access_token"]
    token.refresh_token = new_token["refresh_token"]
    token.expires_at = datetime.utcnow() + timedelta(seconds=new_token["expires_in"])
    db.commit()
    db.refresh(token)
    return token


def get_connection_status(db: Session, user_id: int) -> bool:
    token = get_fitbit_token(db, user_id)
    return token is not None


# ---------------------------------------------------------------------------
# Fitbit API fetchers
# ---------------------------------------------------------------------------

async def _get(client: httpx.AsyncClient, url: str, access_token: str) -> dict:
    """Thin wrapper: GET a Fitbit endpoint and return parsed JSON."""
    res = await client.get(
        url,
        headers={"Authorization": f"Bearer {access_token}"},
    )
    if res.status_code >= 400:
        raise HTTPException(
            status_code=res.status_code,
            detail=f"Fitbit API error: {res.text}"
        )
    return res.json()


async def fetch_devices(access_token: str) -> list:
    """Fetch all connected Fitbit devices and their battery/sync status."""
    async with httpx.AsyncClient() as client:
        try:
            return await _get(client, f"{FITBIT_API}/1/user/-/devices.json", access_token)
        except HTTPException as e:
            print(f"[Warning] Failed to fetch devices: {e.detail}")
            return []


async def fetch_all_daily_data(access_token: str, date: str = "today") -> dict:
    """
    Fetch steps, distance, calories, active minutes, resting heart rate, and
    sleep in a single function using concurrent-ish requests inside one
    AsyncClient session.

    Returns a dict with keys:
        steps, distance_km, calories, active_minutes,
        resting_heart_rate, sleep_hours, date (YYYY-MM-DD)
    """
    if date == "today":
        date = datetime.utcnow().strftime("%Y-%m-%d")

    async with httpx.AsyncClient() as client:
        # --- Activity summary (steps, distance, calories, active minutes) ---
        try:
            activity = await _get(
                client,
                f"{FITBIT_API}/1/user/-/activities/date/{date}.json",
                access_token,
            )
        except HTTPException as e:
            print(f"[Warning] Failed to fetch activity: {e.detail}")
            activity = {}

        # --- Resting heart rate ---
        try:
            heart = await _get(
                client,
                f"{FITBIT_API}/1/user/-/activities/heart/date/{date}/1d.json",
                access_token,
            )
        except HTTPException as e:
            print(f"[Warning] Failed to fetch heart rate: {e.detail}")
            heart = {}

        # --- Sleep ---
        try:
            sleep = await _get(
                client,
                f"{FITBIT_API}/1.2/user/-/sleep/date/{date}.json",
                access_token,
            )
        except HTTPException as e:
            print(f"[Warning] Failed to fetch sleep: {e.detail}")
            sleep = {}

    # ---- Parse activity summary ----
    summary = activity.get("summary", {})
    steps = summary.get("steps")
    calories = summary.get("caloriesOut")

    # Distance: Fitbit returns a list; first entry is usually "total"
    distances = summary.get("distances", [])
    distance_km = None
    for d in distances:
        if d.get("activity") == "total":
            distance_km = round(d["distance"], 2)
            break

    # fairly_active + very_active minutes
    active_minutes = (
        summary.get("fairlyActiveMinutes", 0) +
        summary.get("veryActiveMinutes", 0)
    )

    # Resolved date (Fitbit echoes it back in the response)
    resolved_date = activity.get("activities-date") or date

    # ---- Parse heart rate ----
    heart_daily = heart.get("activities-heart", [{}])[0]
    resting_heart_rate = heart_daily.get("value", {}).get("restingHeartRate")

    # ---- Parse sleep ----
    sleep_summary = sleep.get("summary", {})
    total_sleep_minutes = sleep_summary.get("totalMinutesAsleep")
    sleep_hours = round(total_sleep_minutes / 60, 2) if total_sleep_minutes else None

    return {
        "date": resolved_date,
        "steps": steps,
        "distance_km": distance_km,
        "calories": calories,
        "active_minutes": active_minutes,
        "resting_heart_rate": resting_heart_rate,
        "sleep_hours": sleep_hours,
    }


# ---------------------------------------------------------------------------
# DB helpers
# ---------------------------------------------------------------------------

def upsert_daily_summary(db: Session, user_id: int, data: dict) -> FitbitDailySummary:
    """
    Insert or update a FitbitDailySummary row for (user_id, date).
    Also writes to the legacy FitbitDailySteps table if steps are present.
    """
    target_date = (
        datetime.strptime(data["date"], "%Y-%m-%d").date()
        if isinstance(data["date"], str)
        else data["date"]
    )

    # --- Upsert summary ---
    row = (
        db.query(FitbitDailySummary)
        .filter(
            FitbitDailySummary.user_id == user_id,
            FitbitDailySummary.date == target_date,
        )
        .first()
    )

    if row:
        row.steps = data.get("steps")
        row.distance_km = data.get("distance_km")
        row.calories = data.get("calories")
        row.active_minutes = data.get("active_minutes")
        row.resting_heart_rate = data.get("resting_heart_rate")
        row.sleep_hours = data.get("sleep_hours")
        row.synced_at = datetime.utcnow()
    else:
        row = FitbitDailySummary(
            user_id=user_id,
            date=target_date,
            steps=data.get("steps"),
            distance_km=data.get("distance_km"),
            calories=data.get("calories"),
            active_minutes=data.get("active_minutes"),
            resting_heart_rate=data.get("resting_heart_rate"),
            sleep_hours=data.get("sleep_hours"),
            synced_at=datetime.utcnow(),
        )
        db.add(row)

    # --- Keep legacy steps table in sync ---
    if data.get("steps") is not None:
        legacy = (
            db.query(FitbitDailySteps)
            .filter(
                FitbitDailySteps.user_id == user_id,
                FitbitDailySteps.date == target_date,
            )
            .first()
        )
        if legacy:
            legacy.steps = data["steps"]
        else:
            db.add(FitbitDailySteps(
                user_id=user_id,
                date=target_date,
                steps=data["steps"],
            ))

    db.commit()
    db.refresh(row)
    return row


def fetch_summary_from_db(db: Session, user_id: int) -> list[FitbitDailySummary]:
    return (
        db.query(FitbitDailySummary)
        .filter(FitbitDailySummary.user_id == user_id)
        .order_by(FitbitDailySummary.date.desc())
        .all()
    )


# ---------------------------------------------------------------------------
# Legacy helpers kept for backwards compatibility
# ---------------------------------------------------------------------------

async def fetch_steps_from_fitbit(access_token: str):
    async with httpx.AsyncClient() as client:
        res = await client.get(
            f"{FITBIT_API}/1/user/-/activities/steps/date/today/1d.json",
            headers={"Authorization": f"Bearer {access_token}"},
        )
    return res.json()


def save_steps(db: Session, user_id: int, data: dict):
    steps_data = data["activities-steps"][0]
    db.add(FitbitDailySteps(
        user_id=user_id,
        date=datetime.strptime(steps_data["dateTime"], "%Y-%m-%d").date(),
        steps=int(steps_data["value"]),
    ))
    db.commit()


def fetch_steps_from_db(db: Session, user_id: int):
    return db.query(FitbitDailySteps).filter(FitbitDailySteps.user_id == user_id).all()