from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Date
from sqlalchemy.orm import relationship
from app.database import Base
import datetime


class FitbitToken(Base):
    __tablename__ = "fitbit_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False, index=True)
    fitbit_user_id = Column(String, nullable=False)
    access_token = Column(String, nullable=False)
    refresh_token = Column(String, nullable=False)
    expires_at = Column(DateTime, default=datetime.datetime.utcnow)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class FitbitDailySteps(Base):
    """Kept for backwards compatibility — still written to by save_steps()."""
    __tablename__ = "fitbit_daily_steps"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, index=True)
    date = Column(Date, index=True)
    steps = Column(Integer)


class FitbitDailySummary(Base):
    """
    One row per (user, date). Upserted on every sync so re-syncing the same
    day just overwrites the previous values rather than creating duplicates.
    """
    __tablename__ = "fitbit_daily_summary"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, nullable=False, index=True)
    date = Column(Date, nullable=False, index=True)

    # Activity
    steps = Column(Integer, nullable=True)
    distance_km = Column(Float, nullable=True)       # kilometres
    calories = Column(Integer, nullable=True)
    active_minutes = Column(Integer, nullable=True)  # "fairly + very active" minutes

    # Heart rate (resting BPM from the daily summary)
    resting_heart_rate = Column(Integer, nullable=True)

    # Sleep (in hours, converted from Fitbit's minutes)
    sleep_hours = Column(Float, nullable=True)

    synced_at = Column(DateTime, default=datetime.datetime.utcnow)