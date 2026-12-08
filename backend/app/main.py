import os
from datetime import datetime, timezone
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import Column, DateTime, Float, Integer, String, create_engine
from sqlalchemy.orm import Session, declarative_base, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./city_notes.db")

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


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


def get_current_user(x_user: Optional[str] = Header(default=None)) -> str:
    if not x_user or not x_user.strip():
        raise HTTPException(status_code=401, detail="Sign in required (missing X-User header)")
    return x_user.strip()[:80]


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
