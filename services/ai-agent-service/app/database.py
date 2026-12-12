import os

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy import select, update

DATABASE_URL = os.getenv("CHAT_DB_URL")

if DATABASE_URL and DATABASE_URL.startswith("postgresql://"):
    ASYNC_DB_URL = DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)
else:
    ASYNC_DB_URL = DATABASE_URL

engine = create_async_engine(ASYNC_DB_URL)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

Base = declarative_base()

async def get_db():
    async with AsyncSessionLocal() as db:
        try:
            yield db
        finally:
            await db.close()

async def save_chat_message(db: AsyncSession, user_id: int, role: str, content: str, status: str = "done", mode: str = "chat") -> int:
    from app.models import ChatMessage
    msg = ChatMessage(user_id=user_id, role=role, content=content, status=status, mode=mode)
    db.add(msg)
    await db.commit()
    return msg.id

async def update_message_content(db: AsyncSession, message_id: int, content: str, status: str = "done"):
    from app.models import ChatMessage
    await db.execute(
        update(ChatMessage).where(
            ChatMessage.id == message_id
        ).values(content=content, status=status)
    )
    await db.commit()

async def get_unsummarized_messages(db: AsyncSession, user_id: int):
    from app.models import ChatMessage
    result = await db.execute(
        select(ChatMessage).where(
            ChatMessage.user_id == user_id,
            ChatMessage.is_summarized == False
        ).order_by(ChatMessage.timestamp.asc())
    )
    messages = result.scalars().all()
    return [{"id": m.id, "role": m.role, "content": m.content, "timestamp": m.timestamp, "status": m.status, "mode": m.mode} for m in messages]

async def mark_messages_as_summarized(db: AsyncSession, message_ids: list[int]):
    from app.models import ChatMessage
    if not message_ids:
        return
    await db.execute(
        update(ChatMessage).where(
            ChatMessage.id.in_(message_ids)
        ).values(is_summarized=True)
    )
    await db.commit()

async def get_master_summary(db: AsyncSession, user_id: int) -> str:
    from app.models import ChatSummary
    result = await db.execute(
        select(ChatSummary).where(ChatSummary.user_id == user_id)
    )
    summary = result.scalars().first()
    return summary.master_summary if summary else None

async def update_master_summary(db: AsyncSession, user_id: int, summary: str):
    from app.models import ChatSummary
    result = await db.execute(
        select(ChatSummary).where(ChatSummary.user_id == user_id)
    )
    existing = result.scalars().first()
    if existing:
        existing.master_summary = summary
    else:
        new_summary = ChatSummary(user_id=user_id, master_summary=summary)
        db.add(new_summary)
    await db.commit()

async def get_chat_history(db: AsyncSession, user_id: int, limit: int = 15):
    from app.models import ChatMessage
    result = await db.execute(
        select(ChatMessage).where(
            ChatMessage.user_id == user_id
        ).order_by(ChatMessage.timestamp.desc()).limit(limit)
    )
    messages = result.scalars().all()
    messages = list(reversed(messages))
    return [{"id": m.id, "role": m.role, "content": m.content, "timestamp": m.timestamp, "status": m.status, "mode": m.mode} for m in messages]
