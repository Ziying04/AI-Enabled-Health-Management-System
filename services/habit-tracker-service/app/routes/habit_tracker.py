from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app import models, schemas
from app.database import get_db
from app.deps import get_current_user_id, oauth2
from typing import List
from datetime import date, timedelta, datetime
from calendar import monthrange
import requests
import os


USER_PROFILE_SERVICE_URL = os.getenv("USER_PROFILE_SERVICE_URL", "http://user-profile-service:8000/profile")

def flag_tracker_outdated(user_id: int):
    try:
        requests.patch(f"{USER_PROFILE_SERVICE_URL}/internal/{user_id}/dirty-flag/tracker", timeout=2)
    except Exception as e:
        print(f"Failed to flag tracker outdated for user {user_id}: {e}")


router = APIRouter()

@router.post("/templates/", response_model=schemas.HabitTemplateResponse)
def create_template(
    template: schemas.HabitTemplateCreate, 
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    db_template = models.HabitTemplate(**template.dict(), user_id=user_id)
    db.add(db_template)
    db.commit()
    db.refresh(db_template)
    return db_template



@router.get("/templates/", response_model=List[schemas.HabitTemplateResponse])
def get_templates(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    return db.query(models.HabitTemplate).filter(models.HabitTemplate.user_id == user_id).all()


@router.put("/templates/{template_id}", response_model=schemas.HabitTemplateResponse)
def update_template(
    template_id: int,
    template: schemas.HabitTemplateCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    db_template = (
        db.query(models.HabitTemplate)
        .filter(
            models.HabitTemplate.id == template_id,
            models.HabitTemplate.user_id == user_id
        )
        .first()
    )
    if not db_template:
        raise HTTPException(status_code=404, detail="Template not found")

    for key, value in template.dict().items():
        setattr(db_template, key, value)

    db.commit()
    db.refresh(db_template)
    return db_template


@router.delete("/templates/{template_id}")
def delete_template(
    template_id: int, 
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    template = (
        db.query(models.HabitTemplate).
        filter(models.HabitTemplate.id == template_id, models.HabitTemplate.user_id == user_id)
        .first())
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    db.query(models.HabitLog).filter(models.HabitLog.habit_id == template_id).delete()

    db.delete(template)
    db.commit()
    flag_tracker_outdated(user_id)
    return {"ok": True}



# --- Habit Logs Endpoints ---

@router.post("/templates/{template_id}/logs", response_model=schemas.HabitLogResponse)
def log_habit(
    template_id: int, 
    log: schemas.HabitLogCreate, 
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    # Verify the habit template belongs to the user
    template = db.query(models.HabitTemplate).filter(
        models.HabitTemplate.id == template_id,
        models.HabitTemplate.user_id == user_id  
    ).first()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    # Check if a log for this date already exists to update it (upsert logic)
    existing_log = db.query(models.HabitLog).filter(
        models.HabitLog.habit_id == template_id,
        models.HabitLog.date == log.date
    ).first()

    if existing_log:
        existing_log.value += log.value # Increment progress 
        db.commit()
        db.refresh(existing_log)
        flag_tracker_outdated(user_id)
        return existing_log
    
    # Create new log
    new_log = models.HabitLog(habit_id=template_id, date=log.date, value=log.value)
    db.add(new_log)
    db.commit()
    db.refresh(new_log)
    
    flag_tracker_outdated(user_id)
    return new_log


@router.get("/templates/{template_id}/logs", response_model=List[schemas.HabitLogResponse])
def get_habit_logs(
    template_id: int, 
    db: Session = Depends(get_db)
):
    # Fetch last 31 days of logs — enough to cover any period
    # Frontend will handle period filtering
    cutoff = (date.today() - timedelta(days=31)).isoformat() 
    return (
        db.query(models.HabitLog)
        .filter(
            models.HabitLog.habit_id == template_id,
            models.HabitLog.date >= cutoff
        )
        .order_by(models.HabitLog.date.desc())
        .all()
    )


@router.delete("/templates/{template_id}/logs/{log_date}")
def reset_habit_log(
    template_id: int,
    log_date: str,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    # Verify template belongs to user
    template = db.query(models.HabitTemplate).filter(
        models.HabitTemplate.id == template_id,
        models.HabitTemplate.user_id == user_id
    ).first()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")

    # Delete all logs from this date onwards within the period
    deleted = db.query(models.HabitLog).filter(
        models.HabitLog.habit_id == template_id,
        models.HabitLog.date >= log_date  # covers whole period for weekly/monthly
    ).delete()

    db.commit()
    flag_tracker_outdated(user_id)
    return {"ok": True, "deleted": deleted}


@router.get("/internal/{user_id}/weekly-summary")
def get_weekly_summary(user_id: int, db: Session = Depends(get_db)):
    """Internal endpoint. Returns pure JSON data for the past 7 days."""
    cutoff = (date.today() - timedelta(days=7)).isoformat()
    
    templates = db.query(models.HabitTemplate).filter(models.HabitTemplate.user_id == user_id).all()
    if not templates:
        return {"habits": []} # Return empty array instead of a string

    template_dict = {t.id: t.name for t in templates}
    
    logs = db.query(models.HabitLog).filter(
        models.HabitLog.habit_id.in_(template_dict.keys()),
        models.HabitLog.date >= cutoff
    ).all()
    
    summary_data = {}
    for t in templates:
        summary_data[t.name] = {"target": t.target_value, "unit": t.unit, "log_count": 0, "total_value": 0}
        
    for log in logs:
        t_name = template_dict[log.habit_id]
        summary_data[t_name]["log_count"] += 1
        summary_data[t_name]["total_value"] += log.value

    # Format into a clean JSON array
    results = []
    for name, data in summary_data.items():
        results.append({
            "name": name,
            "target": data["target"],
            "unit": data["unit"],
            "log_count": data["log_count"],
            "total_value": data["total_value"]
        })
        
    return {"habits": results}


@router.get("/internal/{user_id}/symptoms/")
def get_symptoms_internal(
    user_id: int,
    start_date: str = None,
    db: Session = Depends(get_db),
):
    """Internal no-auth endpoint for the AI background task to fetch symptom logs."""
    q = db.query(models.SymptomLog).filter(models.SymptomLog.user_id == user_id)
    if start_date:
        q = q.filter(models.SymptomLog.created_at >= start_date)
    return q.order_by(models.SymptomLog.created_at.desc()).limit(50).all()


# --- Symptom Logs Endpoints ---

@router.post("/symptoms/", response_model=schemas.SymptomLogResponse)
def create_symptom_log(
    log: schemas.SymptomLogCreate, 
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    db_log = models.SymptomLog(**log.dict(), user_id=user_id)
    db.add(db_log)
    db.commit()
    db.refresh(db_log)
    
    flag_tracker_outdated(user_id)
    return db_log


@router.get("/symptoms/", response_model=List[schemas.SymptomLogResponse])
def get_symptom_logs(db: Session = Depends(get_db), user_id: int = Depends(get_current_user_id)):
    return db.query(models.SymptomLog).filter(
        models.SymptomLog.user_id == user_id
    ).order_by(models.SymptomLog.created_at.desc()).limit(50).all()


@router.delete("/symptoms/{log_id}")
def delete_symptom_log(
    log_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)  
):
    log = db.query(models.SymptomLog).filter(
        models.SymptomLog.id == log_id,
        models.SymptomLog.user_id == user_id  
    ).first()
    if not log:
        raise HTTPException(status_code=404, detail="Symptom Log not found")
    db.delete(log)
    db.commit()
    
    flag_tracker_outdated(user_id)
    return {"ok": True}