from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import wearables
from app.database import Base, engine
from dotenv import load_dotenv
load_dotenv()

# Create DB tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Wearable Service")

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
app.include_router(wearables.router, prefix="/wearable", tags=["Wearable Connect"])


