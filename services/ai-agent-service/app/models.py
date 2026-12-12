from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime
from sqlalchemy.sql import func
from app.database import Base

class ChatMessage(Base):
    __tablename__ = "ai_chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False, index=True)
    role = Column(String(50), nullable=False)
    content = Column(Text, nullable=False)
    status = Column(String(20), server_default="done", nullable=False)
    mode = Column(String(20), server_default="chat", nullable=False)
    is_summarized = Column(Boolean, default=False, index=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

class ChatSummary(Base):
    __tablename__ = "ai_chat_summaries"

    user_id = Column(Integer, primary_key=True, index=True)
    master_summary = Column(Text, nullable=True)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())