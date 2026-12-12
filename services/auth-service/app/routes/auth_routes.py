import os
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from fastapi.security import OAuth2PasswordRequestForm, OAuth2PasswordBearer
from app.security import hash_password, verify_password, create_access_token
from jose import jwt, JWTError

router = APIRouter()

SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM")


# use relative path here as it is used under the same service, use absolute URL in other services
oauth2 = OAuth2PasswordBearer(tokenUrl="/auth/login") 

import re

EMAIL_REGEX = re.compile(r'^[^\s@]+@[^\s@]+\.[^\s@]+$')

def is_valid_email(email: str) -> bool:
    return bool(EMAIL_REGEX.match(email))

def is_strong_password(password: str) -> str | None:
    if len(password) < 8:
        return "Password must be at least 8 characters long."
    if not any(char.isupper() for char in password):
        return "Password must contain at least one uppercase letter."
    if not any(char.islower() for char in password):
        return "Password must contain at least one lowercase letter."
    if not any(char.isdigit() for char in password):
        return "Password must contain at least one digit."
    if not any(not char.isalnum() for char in password):
        return "Password must contain at least one special character."
    return None

@router.post("/register", response_model=schemas.RegisterResponse)
def register(body: schemas.Register, db: Session = Depends(get_db)):
    if not is_valid_email(body.email):
        raise HTTPException(status_code=400, detail="Invalid email format")
        
    pwd_err = is_strong_password(body.password)
    if pwd_err:
        raise HTTPException(status_code=400, detail=pwd_err)
        
    if db.query(models.User).filter(models.User.username == body.email).first():
        raise HTTPException(status_code=400, detail="Email already exists")
        
    user = models.User(username=body.email, hashed_password=hash_password(body.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return schemas.RegisterResponse(msg="registered", user_id=user.id)



@router.post("/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), 
          db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token(sub=str(user.id), username=user.username)
    return schemas.Token(access_token= token, token_type= "Bearer")




def get_current_user(token: str = Depends(oauth2)) -> dict:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        username: str = payload.get("username")

        if user_id is None or username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return {"id": int(user_id), "username": username}
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    

@router.get("/users/me", response_model=schemas.User)
def read_users_me(current_user: dict = Depends(get_current_user)):
    return current_user