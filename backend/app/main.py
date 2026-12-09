import base64
import hashlib
import hmac
import json
import os
import secrets
from datetime import datetime, timezone
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import Column, DateTime, Float, Integer, String, create_engine
from sqlalchemy.orm import Session, declarative_base, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./city_notes.db")
AUTH_SECRET = os.getenv("AUTH_SECRET", "dev-secret-change-in-prod")

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class UserModel(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(80), unique=True, index=True, nullable=False)
    password_hash = Column(String(256), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class NoteModel(Base):
    __tablename__ = "notes"

    id = Column(Integer, primary_key=True, index=True)
    city = Column(String(120), index=True, nullable=False)
    author = Column(String(80), nullable=False)
    content = Column(String(300), nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


Base.metadata.create_all(bind=engine)

app = FastAPI(title="City Notes Cafe API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class AuthRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=80)
    password: str = Field(..., min_length=4, max_length=128)


class AuthResponse(BaseModel):
    access_token: str
    username: str


class NoteCreate(BaseModel):
    city: str = Field(..., min_length=1, max_length=120)
    content: str = Field(..., min_length=1, max_length=300)
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)


class NoteOut(BaseModel):
    id: int
    city: str
    author: str
    content: str
    lat: float
    lng: float
    created_at: datetime

    model_config = {"from_attributes": True}


def hash_password(password: str, salt: Optional[str] = None) -> str:
    salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 100_000)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored: str) -> bool:
    salt, _ = stored.split("$", 1)
    return hmac.compare_digest(hash_password(password, salt), stored)


def create_token(username: str) -> str:
    payload = base64.urlsafe_b64encode(json.dumps({"sub": username}).encode()).decode()
    sig = hmac.new(AUTH_SECRET.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f"{payload}.{sig}"


def decode_token(token: str) -> str:
    try:
        payload, sig = token.split(".", 1)
        expected = hmac.new(AUTH_SECRET.encode(), payload.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            raise ValueError("Invalid signature")
        data = json.loads(base64.urlsafe_b64decode(payload.encode()).decode())
        return data["sub"]
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


def get_current_user(authorization: Optional[str] = Header(default=None)) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Sign in required")
    return decode_token(authorization.removeprefix("Bearer ").strip())


@app.post("/api/auth/register", response_model=AuthResponse, status_code=201)
def register(payload: AuthRequest, db: Session = Depends(get_db)):
    username = payload.username.strip()
    if db.query(UserModel).filter(UserModel.username == username).first():
        raise HTTPException(status_code=409, detail="Username already exists")
    user = UserModel(username=username, password_hash=hash_password(payload.password))
    db.add(user)
    db.commit()
    return AuthResponse(access_token=create_token(username), username=username)


@app.post("/api/auth/login", response_model=AuthResponse)
def login(payload: AuthRequest, db: Session = Depends(get_db)):
    username = payload.username.strip()
    user = db.query(UserModel).filter(UserModel.username == username).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    return AuthResponse(access_token=create_token(username), username=username)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/api/notes", response_model=list[NoteOut])
def list_notes(
    city: Optional[str] = Query(default=None, description="Filter notes by city name"),
    db: Session = Depends(get_db),
):
    query = db.query(NoteModel)
    if city:
        query = query.filter(NoteModel.city.ilike(f"%{city.strip()}%"))
    return query.order_by(NoteModel.created_at.desc()).limit(100).all()


@app.post("/api/notes", response_model=NoteOut, status_code=201)
def create_note(
    payload: NoteCreate,
    user: str = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    note = NoteModel(
        city=payload.city.strip(),
        author=user,
        content=payload.content.strip(),
        lat=payload.lat,
        lng=payload.lng,
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return note
