from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import ai_process

app = FastAPI(title="AI Agent Service")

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


app.include_router(ai_process.router, prefix="/AIProcess", tags=["AI Processing"])


