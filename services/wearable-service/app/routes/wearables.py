import os
import base64
import httpx
from fastapi import APIRouter, Depends, Request, HTTPException, Query
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from urllib.parse import urlencode
from app.database import get_db
from app.config import settings
from app.fitbit import (
    save_or_update_fitbit_token,
    get_fitbit_token,
    refresh_fitbit_token,
    fetch_all_daily_data,
    upsert_daily_summary,
    fetch_summary_from_db,
    get_connection_status,
    fetch_devices,
    # legacy helpers kept for existing callers
    fetch_steps_from_fitbit,
    save_steps,
    fetch_steps_from_db,
)
from app.deps import get_current_user_id, decode_jwt_token

router = APIRouter()


@router.post("/test")
def test():
    return "Hello!"


@router.get("/auth/fitbit/login")
def fitbit_login(user_jwt: str = Query(...)):
    params = {
        "response_type": "code",
        "client_id": settings.FITBIT_CLIENT_ID,
        "redirect_uri": settings.FITBIT_REDIRECT_URI,
        "scope": "activity sleep heartrate profile settings",
        "state": user_jwt, # <-- send JWT here
    }

    url = "https://www.fitbit.com/oauth2/authorize?" + urlencode(params)
    return {"auth_url": url}




@router.get("/auth/fitbit/callback")
async def fitbit_callback(
    request: Request,
     db: Session = Depends(get_db),
):
    code = request.query_params.get("code")
    state = request.query_params.get("state")  # this is the JWT we sent earlier

    if not state:
        raise HTTPException(status_code=400, detail="Missing state parameter")
    
    # Decode JWT to get user_id
    user_id = decode_jwt_token(state)

    auth_header = base64.b64encode(
        f"{settings.FITBIT_CLIENT_ID}:{settings.FITBIT_CLIENT_SECRET}".encode()
    ).decode()

    headers = {
        "Authorization": f"Basic {auth_header}",
        "Content-Type": "application/x-www-form-urlencoded",
    }

    data = {
        "client_id": settings.FITBIT_CLIENT_ID,
        "grant_type": "authorization_code",
        "redirect_uri": settings.FITBIT_REDIRECT_URI,
        "code": code,
    }

    async with httpx.AsyncClient() as client:
        res = await client.post(
            "https://api.fitbit.com/oauth2/token",
            headers=headers,
            data=data,
        )

    token_data = res.json()

    """
    token_data contains:
    - access_token
    - refresh_token
    - expires_in
    - user_id
    """

    #save tokens to DB
    if "access_token" not in token_data:
        return {"error": token_data}

    save_or_update_fitbit_token(db, user_id, token_data)
    frontend_url = f"http://localhost:5173/habittracker/wearables?fitbit_status=connected"
    
    # return {"status": "Fitbit connected", "token_data": token_data}
    return RedirectResponse(frontend_url)


@router.post("/fitbit/sync")
async def sync_fitbit_data(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    token = get_fitbit_token(db, user_id)
    if not token:
        raise HTTPException(400, "Fitbit not connected")
 
    # Auto-refresh if the token is expired
    if token.expires_at < __import__("datetime").datetime.utcnow():
        token = await refresh_fitbit_token(db, token)
 
    # Fetch all metrics from Fitbit for today
    data = await fetch_all_daily_data(token.access_token, date="today")
 
    # Upsert into DB (also keeps legacy steps table in sync)
    summary = upsert_daily_summary(db, user_id, data)
 
    return {
        "status": "synced",
        "date": str(summary.date),
        "steps": summary.steps,
        "distance_km": summary.distance_km,
        "calories": summary.calories,
        "active_minutes": summary.active_minutes,
        "resting_heart_rate": summary.resting_heart_rate,
        "sleep_hours": summary.sleep_hours,
        "synced_at": summary.synced_at.isoformat(),
    }


@router.get("/fitbit/summary")
def get_summary(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """
    Returns all stored daily summaries for the user (newest first).
    The frontend should use the first item for today's dashboard.
    """
    rows = fetch_summary_from_db(db, user_id)
    return [
        {
            "date": str(r.date),
            "steps": r.steps,
            "distance_km": r.distance_km,
            "calories": r.calories,
            "active_minutes": r.active_minutes,
            "resting_heart_rate": r.resting_heart_rate,
            "sleep_hours": r.sleep_hours,
            "synced_at": r.synced_at.isoformat() if r.synced_at else None,
        }
        for r in rows
    ]


@router.get("/fitbit/internal-summary")
def get_summary_internal(
    user_id: int,
    start_date: str = None,
    db: Session = Depends(get_db),
):
    """Internal no-auth endpoint for the AI background task.
    Accepts user_id as a plain query param instead of reading from JWT.
    Optionally filters to rows on or after start_date (YYYY-MM-DD).
    """
    from app.fitbit import fetch_summary_from_db
    rows = fetch_summary_from_db(db, user_id)

    if start_date:
        rows = [r for r in rows if str(r.date) >= start_date]

    return [
        {
            "date":                str(r.date),
            "steps":               r.steps,
            "distance_km":         r.distance_km,
            "calories":            r.calories,
            "active_minutes":      r.active_minutes,
            "resting_heart_rate":  r.resting_heart_rate,
            "sleep_hours":         r.sleep_hours,
            "synced_at":           r.synced_at.isoformat() if r.synced_at else None,
        }
        for r in rows
    ]



@router.get("/fitbit/steps")
def get_steps(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    
    data= fetch_steps_from_db(db, user_id)

    return data



@router.get("/fitbit/status")
def fitbit_connection_status(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    status = get_connection_status(db, user_id)
    return status



@router.post("/fitbit/disconnect")
def disconnect_fitbit(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    # 1. Find the existing token
    token_entry = get_fitbit_token(db, user_id)

    # 2. If it exists, delete it from the database
    if token_entry:
        db.delete(token_entry)
        db.commit()
        return {"status": "success", "message": "Fitbit disconnected successfully"}
    
    # 3. If no token found, just return success (idempotent)
    return {"status": "ignored", "message": "No Fitbit account was connected"}


@router.get("/fitbit/devices")
async def get_fitbit_devices(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    token = get_fitbit_token(db, user_id)
    if not token:
        raise HTTPException(400, "Fitbit not connected")
        
    # Auto-refresh if the token is expired
    if token.expires_at < __import__("datetime").datetime.utcnow():
        token = await refresh_fitbit_token(db, token)
        
    devices = await fetch_devices(token.access_token)
    return devices