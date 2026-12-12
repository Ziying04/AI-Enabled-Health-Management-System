from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app import models, schemas
from app.database import get_db
from app.deps import get_current_user_id, oauth2

router = APIRouter()


@router.get("/", response_model=schemas.UserProfileResponse)
def get_my_profile(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
    token: str = Depends(oauth2) # Validates user is logged in
):
    """Fetch the current user's full profile including AI summaries."""
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user_id).first()
    
    if not profile:
        # If the user just registered and has no profile yet, auto-create a blank one
        profile = models.UserProfile(user_id=user_id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
        
    return profile


@router.patch("/edit", response_model=schemas.UserProfileResponse)
def edit_my_profile(
    profile_data: schemas.ProfileUpdate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
    token: str = Depends(oauth2)
):
    """Allows the user to manually update their demographic data and goals from the frontend."""
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user_id).first()
    
    if not profile:
        profile = models.UserProfile(user_id=user_id)
        db.add(profile)

    # Update only the fields that the user sent (non-None values)
    if profile_data.full_name is not None: profile.full_name = profile_data.full_name
    if profile_data.date_of_birth is not None: profile.date_of_birth = profile_data.date_of_birth
    if profile_data.gender is not None: profile.gender = profile_data.gender
    if profile_data.blood_type is not None: profile.blood_type = profile_data.blood_type
    if profile_data.height_cm is not None: profile.height_cm = profile_data.height_cm
    if profile_data.weight_kg is not None: profile.weight_kg = profile_data.weight_kg
    if profile_data.allergies is not None: profile.allergies = profile_data.allergies
    if profile_data.medical_conditions is not None: profile.medical_conditions = profile_data.medical_conditions
    if profile_data.health_goals is not None: profile.health_goals = profile_data.health_goals

    # Mark profile as complete if the user has filled the minimum required fields
    if profile.full_name and profile.date_of_birth and profile.gender:
        profile.is_profile_complete = True

    db.commit()
    db.refresh(profile)
    return profile



# ==========================================
# INTERNAL ENDPOINTS (For AI Agent Service)
# ==========================================
# Notice: We DO NOT use `Depends(get_current_user_id)` here because it is a server-to-server call. The AI Agent does not have a frontend User Token.


#Clinical summary endpoints
@router.patch("/internal/{user_id}/dirty-flag/clinical")
def set_clinical_flag_outdated(
    user_id: int, 
    recent_chunk_count: int, 
    db: Session = Depends(get_db)
):
    """Instantly marks the clinical summary as outdated."""
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user_id).first()
    
    if not profile:
        # Auto-create profile and immediately flag it
        profile = models.UserProfile(
            user_id=user_id, 
            is_clinical_outdated=True, 
            recent_chunk_count=recent_chunk_count)
        db.add(profile)
    else:
        profile.is_clinical_outdated = True
        profile.recent_chunk_count = recent_chunk_count
        
    db.commit()
    return {"status": "success", "detail": "Clinical flag set to True"}


@router.patch("/internal/{user_id}/clinical-summary")
def update_clinical_summary(
    user_id: int,
    data: schemas.SummaryUpdate,
    db: Session = Depends(get_db)
):
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user_id).first()
    
    if not profile:
        profile = models.UserProfile(
            user_id=user_id, 
            clinical_summary=data.summary,
            is_clinical_outdated=False # Ensure it starts clean
        )
        db.add(profile)
    else:
        profile.clinical_summary = data.summary
        profile.is_clinical_outdated = False # THE MAGIC FIX: Clear the dirty flag!

    db.commit()
    return {"status": "success", "detail": "Clinical summary updated and flag cleared"}


@router.patch("/internal/{user_id}/reset-summary/clinical")
def reset_clinical_summary(user_id: int, db: Session = Depends(get_db)):
    """Wipes the summary clean and flags it for a full rebuild."""
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user_id).first()
    
    if profile:
        profile.clinical_summary = ""
        profile.is_clinical_outdated = True
        db.commit()
        
    return {"status": "success", "detail": "Summary wiped and flagged for rebuild"}


#set processing flag when AI agent starts processing records, so frontend can show a spinner and prevent multiple simultaneous processes
@router.patch("/internal/{user_id}/processing-status")
def set_processing_status(user_id: int, is_processing: bool, db: Session = Depends(get_db)):
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user_id).first()
    if profile:
        profile.is_processing_records = is_processing
        db.commit()
    return {"status": "success"}


# Tracker summary endpoints
@router.patch("/internal/{user_id}/dirty-flag/tracker")
def set_tracker_flag_outdated(user_id: int, db: Session = Depends(get_db)):
    """Instantly marks the tracker summary as outdated."""
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user_id).first()
    
    if not profile:
        profile = models.UserProfile(user_id=user_id, is_tracker_outdated=True)
        db.add(profile)
    else:
        profile.is_tracker_outdated = True
        
    db.commit()
    return {"status": "success", "detail": "Tracker flag set to True"}

@router.patch("/internal/{user_id}/tracker-summary")
def update_tracker_summary(
    user_id: int,
    data: schemas.SummaryUpdate,
    db: Session = Depends(get_db)
):
    from datetime import datetime
    """Called by the AI Agent in the background when new wearable/habit data is processed."""
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == user_id).first()
    
    if not profile:
        profile = models.UserProfile(
            user_id=user_id, 
            tracker_summary=data.summary,
            is_tracker_outdated=False,
            tracker_summary_updated_at=datetime.utcnow()
        )
        db.add(profile)
    else:
        profile.tracker_summary = data.summary
        profile.is_tracker_outdated = False
        profile.tracker_summary_updated_at = datetime.utcnow()

    db.commit()
    return {"status": "success", "detail": "Tracker summary updated"}