from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_db
from app.core.deps import get_current_user  # <- check the real name in deps.py
from app.models.support import SupportTicket, TicketReply
from app.models.user import User

router = APIRouter(prefix="/support/tickets", tags=["support"])


class NewIn(BaseModel):
    subject: str = Field(min_length=3, max_length=200)
    body: str = Field(min_length=1, max_length=5000)
    category: Literal["general", "listing", "payments", "verification", "account", "bug", "other"] = "general"


class ReplyIn(BaseModel):
    body: str = Field(min_length=1, max_length=5000)


def _mine(db: Session, ticket_id: int, user: User) -> SupportTicket:
    t = db.get(SupportTicket, ticket_id)
    if not t or t.user_id != user.id:  # never reveal other people's tickets
        raise HTTPException(404, "Ticket not found")
    return t


@router.post("", status_code=201)
def open_ticket(body: NewIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    now = datetime.utcnow()
    t = SupportTicket(user_id=user.id, requester_name=user.full_name or user.email,
                      requester_email=user.email, subject=body.subject.strip(),
                      category=body.category, created_at=now, updated_at=now)
    t.replies.append(TicketReply(author_id=user.id, author_role="customer",
                                 body=body.body.strip(), created_at=now))
    db.add(t)
    db.commit()
    return {"id": t.id, "reference": f"TKT-{t.id:06d}"}


@router.get("/mine")
def my_tickets(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = db.query(SupportTicket).filter(SupportTicket.user_id == user.id) \
             .order_by(SupportTicket.updated_at.desc()).limit(100).all()
    return [{"id": t.id, "reference": f"TKT-{t.id:06d}", "subject": t.subject,
             "status": t.status, "category": t.category, "updated_at": t.updated_at} for t in rows]


@router.get("/{ticket_id}")
def my_ticket(ticket_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    t = _mine(db, ticket_id, user)
    return {"id": t.id, "reference": f"TKT-{t.id:06d}", "subject": t.subject, "status": t.status,
            "replies": [{"id": r.id, "from": r.author_role, "body": r.body, "created_at": r.created_at}
                        for r in t.replies if not r.internal]}  # hide staff-only notes


@router.post("/{ticket_id}/reply")
def my_reply(ticket_id: int, body: ReplyIn, db: Session = Depends(get_db),
             user: User = Depends(get_current_user)):
    t = _mine(db, ticket_id, user)
    if t.status == "closed":
        raise HTTPException(400, "This ticket is closed. Please open a new one.")
    now = datetime.utcnow()
    db.add(TicketReply(ticket_id=t.id, author_id=user.id, author_role="customer",
                       body=body.body.strip(), created_at=now))
    if t.status == "resolved":
        t.status, t.resolved_at = "open", None  # customer replied, so reopen
    t.updated_at = now
    db.commit()
    return {"detail": "Reply sent"}