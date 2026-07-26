from pydantic import BaseModel


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    role: str
    username: str


class OfficerResponse(BaseModel):
    id: int
    name: str
    badge_no: str
    role: str
    username: str

    class Config:
        from_attributes = True
