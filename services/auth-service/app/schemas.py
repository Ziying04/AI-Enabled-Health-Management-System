from pydantic import BaseModel


class Register(BaseModel):
    email: str
    password: str

class RegisterResponse(BaseModel):
    msg: str
    user_id: int


class Login(BaseModel):
    username: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "Bearer"


class User(BaseModel):
    id: int
    username: str

    class Config:
        orm_mode = True



