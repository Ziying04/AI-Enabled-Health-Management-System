from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class HabitTemplate(Base):
    __tablename__ = "habit_templates"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False) 
    name = Column(String, index=True)
    description = Column(String, nullable=True)
    frequency = Column(String) 
    target_value = Column(Float)
    unit = Column(String)
    color = Column(String)
    icon = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

    logs = relationship("HabitLog", back_populates="template", cascade="all, delete-orphan")

class HabitLog(Base):
    __tablename__ = "habit_logs"

    id = Column(Integer, primary_key=True, index=True)
    habit_id = Column(Integer, ForeignKey("habit_templates.id"))
    date = Column(String, index=True) # YYYY-MM-DD
    value = Column(Float)

    template = relationship("HabitTemplate", back_populates="logs")

class SymptomLog(Base):
    __tablename__ = "symptom_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    name = Column(String)
    category = Column(String)
    severity = Column(Integer)
    notes = Column(String, nullable=True)
    date = Column(String, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Medication(Base):
    __tablename__ = "medications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    name = Column(String, index=True)
    dosage = Column(String)
    frequency = Column(String)
    times = Column(String) # Stored as comma-separated
    start_date = Column(String)
    instructions = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    color = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

    logs = relationship("MedicationLog", back_populates="medication", cascade="all, delete-orphan")

class MedicationLog(Base):
    __tablename__ = "medication_logs"

    id = Column(Integer, primary_key=True, index=True)
    medication_id = Column(Integer, ForeignKey("medications.id"))
    medication_name = Column(String)
    time = Column(String)
    date = Column(String, index=True) # YYYY-MM-DD
    taken = Column(Boolean, default=False)
    skipped = Column(Boolean, default=False)

    medication = relationship("Medication", back_populates="logs")