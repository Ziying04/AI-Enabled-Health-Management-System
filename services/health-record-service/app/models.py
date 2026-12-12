from sqlalchemy import Column, Integer, String, Date, Text
from sqlalchemy.sql import func
from app.database import Base

class HealthRecord(Base):
    __tablename__ = "health_records"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=True)
    record_type = Column(String, nullable=True)
    date = Column(Date, nullable=True)
    tags = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    file_path = Column(String, nullable=True)  # where uploaded file is stored
    file_type = Column(String, nullable=True)
    user_id = Column(Integer, nullable=False)  # link to Auth Service user

    # AI-generated per-record summary (populated after OCR + chunking pipeline)
    ai_summary = Column(Text, nullable=True)

    # Pipeline state: "idle" | "processing" | "done" | "error"
    processing_status = Column(String, nullable=False, default="idle", server_default="idle")
