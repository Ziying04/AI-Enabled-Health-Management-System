from pydantic import BaseModel
from datetime import date
from typing import Optional

class HealthRecordBase(BaseModel):
    title: str
    record_type: str
    date: date
    tags: Optional[str] = None  
    description: Optional[str] = None
    file_path: Optional[str] = None
    file_type: Optional[str] = None


class HealthRecordCreate(HealthRecordBase):
    pass

class HealthRecordResponse(BaseModel):
    id: int
    title: Optional[str]
    record_type: Optional[str]
    date: Optional[date]
    tags: Optional[str] 
    description: Optional[str]
    file_path: Optional[str] 
    file_type: Optional[str]
    ai_summary: Optional[str] = None
    processing_status: str = "idle"

    class Config:
        orm_mode = True

class RecordAISummaryUpdate(BaseModel):
    summary: str
    status: str = "done"
    tags: Optional[str] = None

