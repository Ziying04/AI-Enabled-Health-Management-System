from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

# --- Habit Templates ---
class HabitTemplateBase(BaseModel):
    name: str
    description: Optional[str] = None
    frequency: str
    target_value: float
    unit: str
    color: str
    icon: str


class HabitTemplateCreate(HabitTemplateBase):
    pass

class HabitTemplateResponse(HabitTemplateBase):
    id: int
    user_id: int
    created_at: datetime


    class Config:
        orm_mode = True

# --- Habit Logs ---
class HabitLogCreate(BaseModel):
    date: str
    value: float

class HabitLogResponse(BaseModel):
    id: int
    habit_id: int
    date: str
    value: float

    class Config:
        orm_mode = True

# --- Symptom Logs ---
class SymptomLogCreate(BaseModel):
    name: str
    category: str
    severity: int
    notes: Optional[str] = None
    date: str

class SymptomLogResponse(SymptomLogCreate):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        orm_mode = True

# --- Medications ---
class MedicationBase(BaseModel):
    name: str
    dosage: str
    frequency: str
    times: List[str] # List of times mapped to comma-separated string in DB
    start_date: str
    instructions: Optional[str] = None
    is_active: bool = True
    color: str

class MedicationCreate(MedicationBase):
    pass

class MedicationResponse(MedicationBase):
    id: int
    user_id: int
    created_at: datetime
    times: List[str]

    class Config:
        orm_mode = True

# --- Medication Logs ---
class MedicationLogBase(BaseModel):
    medication_id: int
    medication_name: str
    time: str
    date: str
    taken: bool = False
    skipped: bool = False

class MedicationLogCreate(MedicationLogBase):
    pass

class MedicationLogResponse(MedicationLogBase):
    id: int

    class Config:
        orm_mode = True