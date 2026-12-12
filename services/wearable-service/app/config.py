import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    FITBIT_CLIENT_ID: str = os.getenv("FITBIT_CLIENT_ID")
    FITBIT_CLIENT_SECRET: str = os.getenv("FITBIT_CLIENT_SECRET")
    FITBIT_REDIRECT_URI: str = os.getenv("http://localhost:8003/auth/fitbit/callback")

settings = Settings()