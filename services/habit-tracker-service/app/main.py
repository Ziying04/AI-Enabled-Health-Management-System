from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, engine
from dotenv import load_dotenv
load_dotenv()

# Create DB tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Habit Tracker Service")

origins = [
    "http://localhost:5173",   # Vite dev server
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,  # later restrict to your frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)

from app.routes import habit_tracker, medications, reminders

# Register routers
app.include_router(habit_tracker.router, prefix="/habits", tags=["Habit Tracker"])
app.include_router(medications.router, prefix="/medications", tags=["Medications"])
app.include_router(reminders.router, prefix="/reminders", tags=["Reminders"])


