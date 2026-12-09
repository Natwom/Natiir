import time
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field, field_validator
from sqlalchemy.orm import Session

from app.api.v1.properties import get_optional_user
from app.core.database import get_db
from app.models.contact import ContactMessage
from app.models.user import User

router = APIRouter(prefix="/contact", tags=["contact"])

TOPICS = {"general", "listing", "viewing", "payments", "verification", "report", "other"}
MAX_PER_HOUR = 5
_hits: dict[str, list[float]] = {}  # per-process memory; fine for one server


def _limited(ip: str) -> bool:
    now = time.time()
    recent = [t for t in _hits.get(ip, []) if now - t < 3600]
    if len(recent) >= MAX_PER_HOUR:
        _hits[ip] = recent
        return True
    recent.append(now)
    _hits[ip] = recent
    return False


def _strip(v):
    return v.strip() if isinstance(v, str) else v


class ContactIn(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=30)
    topic: str = "general"
    message: str = Field(min_length=10, max_length=2000)
    website: str | None = None  # honeypot: real people leave this empty

    @field_validator("name", "message", mode="before")
    @classmethod
    def _trim(cls, v):
        return _strip(v)

    @field_validator("phone", mode="before")
    @classmethod
    def _blank_phone(cls, v):
        v = _strip(v)
        return v or None

    @field_validator("topic")
    @classmethod
    def _topic(cls, v):
        if v not in TOPICS:
            raise ValueError("Unknown topic")
        return v


@router.post("", status_code=201)
def send_message(payload: ContactIn, request: Request, db: Session = Depends(get_db),
                 user: Optional[User] = Depends(get_optional_user)):
    ip = request.client.host if request.client else "unknown"
    if _limited(ip):
        raise HTTPException(429, "Too many messages from this connection. Please try again later.")
    if payload.website:  # bot: pretend it worked, store nothing
        return {"id": 0, "detail": "Message received"}
    msg = ContactMessage(
        name=payload.name, email=str(payload.email).lower(), phone=payload.phone,
        topic=payload.topic, message=payload.message, user_id=user.id if user else None,
    )
    db.add(msg)
    db.commit()
    return {"id": msg.id, "detail": "Message received"}