from sqlalchemy import Column, Integer, Float, String, Text, DateTime, Boolean
from app.database import Base
from datetime import datetime


class UserProfile(Base):
    __tablename__ = "user_profiles"

    # We use the Auth Service's user_id as the primary key here to perfectly link them
    user_id = Column(Integer, primary_key=True, index=True) 
    
    # Personal Info
    full_name = Column(String, nullable=True)
    
    # Demographics
    date_of_birth = Column(String, nullable=True)
    gender = Column(String, nullable=True)
    blood_type = Column(String, nullable=True)
    health_goals = Column(String, nullable=True)
    height_cm = Column(Float, nullable=True)
    weight_kg = Column(Float, nullable=True)
    allergies = Column(String, nullable=True)       # comma-separated
    medical_conditions = Column(String, nullable=True)  # comma-separated
    
    # Onboarding flag — True once the user has saved their profile at least once
    is_profile_complete = Column(Boolean, default=False, nullable=False)

    # The AI-Generated Aggregations
    clinical_summary = Column(Text, nullable=True)
    tracker_summary = Column(Text, nullable=True)
    
    # THE DIRTY FLAGS 
    is_clinical_outdated = Column(Boolean, default=False)
    is_tracker_outdated = Column(Boolean, default=False)
    is_processing_records = Column(Boolean, default=False)
    
    tracker_summary_updated_at = Column(DateTime, nullable=True)
    recent_chunk_count = Column(Integer, default=0)
    
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)