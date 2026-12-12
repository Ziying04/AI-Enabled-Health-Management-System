from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import user_profile
from app.database import Base, engine
from dotenv import load_dotenv
load_dotenv()

# Create DB tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="User Profile Service")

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

# Register routers
app.include_router(user_profile.router, prefix="/profile", tags=["User Profile"])


