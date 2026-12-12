from pydantic import BaseModel, ConfigDict
from datetime import datetime

class ProfileUpdate(BaseModel):
    full_name: str | None = None
    date_of_birth: str | None = None
    gender: str | None = None
    blood_type: str | None = None
    height_cm: float | None = None
    weight_kg: float | None = None
    allergies: str | None = None
    medical_conditions: str | None = None
    health_goals: str | None = None

class SummaryUpdate(BaseModel):
    summary: str

class UserProfileResponse(BaseModel):
    user_id: int
    full_name: str | None = None
    date_of_birth: str | None = None
    gender: str | None = None
    blood_type: str | None = None
    height_cm: float | None = None
    weight_kg: float | None = None
    allergies: str | None = None
    medical_conditions: str | None = None
    health_goals: str | None = None
    is_profile_complete: bool = False
    
    # The AI Summaries
    clinical_summary: str | None = None
    tracker_summary: str | None = None

    #dirty flags
    is_clinical_outdated: bool = False
    is_tracker_outdated: bool = False

    is_processing_records: bool = False
    
    # Auto-managed timestamp
    updated_at: datetime | None = None
    tracker_summary_updated_at: datetime | None = None

    recent_chunk_count: int = 0

    # CRITICAL: This config tells Pydantic to read the data 
    # directly from the SQLAlchemy ORM model!
    model_config = ConfigDict(from_attributes=True)