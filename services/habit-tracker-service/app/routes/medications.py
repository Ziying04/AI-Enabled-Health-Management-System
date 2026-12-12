from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app import models, schemas
from app.database import get_db
from app.deps import get_current_user_id
from typing import List
from datetime import date

router = APIRouter()

# --- Medications ---

@router.post("/", response_model=schemas.MedicationResponse)
def create_medication(
    medication: schemas.MedicationCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    # Convert list of times to a comma-separated string for DB storage
    db_data = medication.dict()
    times_list = db_data.pop('times', [])
    db_data['times'] = ",".join(times_list)
    
    db_med = models.Medication(**db_data, user_id=user_id)
    db.add(db_med)
    db.commit()
    db.refresh(db_med)
    
    # Re-inject the list format into response
    response_dict = {
        **db_med.__dict__,
        "times": db_med.times.split(",") if db_med.times else []
    }
    return response_dict


@router.get("/", response_model=List[schemas.MedicationResponse])
def get_medications(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    meds = db.query(models.Medication).filter(models.Medication.user_id == user_id).all()
    
    result = []
    for med in meds:
        m_dict = med.__dict__.copy()
        m_dict['times'] = med.times.split(",") if med.times else []
        result.append(m_dict)
    return result


@router.delete("/{medication_id}")
def delete_medication(
    medication_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    med = db.query(models.Medication).filter(
        models.Medication.id == medication_id,
        models.Medication.user_id == user_id
    ).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found")
        
    db.delete(med) # Will cascade delete logs if configured correctly, but cascade is on relationship
    db.commit()
    return {"ok": True}


@router.post("/{medication_id}/toggle", response_model=schemas.MedicationResponse)
def toggle_medication_status(
    medication_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    med = db.query(models.Medication).filter(
        models.Medication.id == medication_id,
        models.Medication.user_id == user_id
    ).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found")
        
    med.is_active = not med.is_active
    db.commit()
    db.refresh(med)
    
    response_dict = {
        **med.__dict__,
        "times": med.times.split(",") if med.times else []
    }
    return response_dict


# --- Medication Logs ---

@router.get("/logs/", response_model=List[schemas.MedicationLogResponse])
def get_medication_logs(
    start_date: str = None,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    # Base query connecting logs to medications owned by the user
    query = db.query(models.MedicationLog).join(models.Medication).filter(
        models.Medication.user_id == user_id
    )
    
    if start_date:
        query = query.filter(models.MedicationLog.date >= start_date)
        
    return query.all()


@router.post("/logs/", response_model=schemas.MedicationLogResponse)
def create_or_update_medication_log(
    log: schemas.MedicationLogCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    # Verify ownership
    med = db.query(models.Medication).filter(
        models.Medication.id == log.medication_id,
        models.Medication.user_id == user_id
    ).first()
    
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found")
        
    # Check if log already exists for this exact medication, date, and time
    existing_log = db.query(models.MedicationLog).filter(
        models.MedicationLog.medication_id == log.medication_id,
        models.MedicationLog.date == log.date,
        models.MedicationLog.time == log.time
    ).first()
    
    if existing_log:
        existing_log.taken = log.taken
        existing_log.skipped = log.skipped
        db.commit()
        db.refresh(existing_log)
        return existing_log
        
    db_log = models.MedicationLog(**log.dict())
    db.add(db_log)
    db.commit()
    db.refresh(db_log)
    return db_log


# --- Internal Endpoints (AI background task — no auth) ---

@router.get("/internal/{user_id}/logs/", response_model=List[schemas.MedicationLogResponse])
def get_med_logs_internal(
    user_id: int,
    start_date: str = None,
    db: Session = Depends(get_db),
):
    """Internal no-auth endpoint for the AI background task to fetch medication logs."""
    q = (
        db.query(models.MedicationLog)
        .join(models.Medication)
        .filter(models.Medication.user_id == user_id)
    )
    if start_date:
        q = q.filter(models.MedicationLog.date >= start_date)
    return q.order_by(models.MedicationLog.date.desc()).all()
