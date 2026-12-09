from datetime import datetime
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_db
from app.core.deps import require_admin
from app.models.engagement import AuditLog
from app.models.support import SupportTicket, TicketReply
from app.models.user import User

router = APIRouter(prefix="/admin/tickets", tags=["admin-tickets"],
                   dependencies=[Depends(require_admin)])

Status = Literal["open", "in_progress", "resolved", "closed"]
Priority = Literal["low", "normal", "high", "urgent"]
Category = Literal["general", "listing", "payments", "verification", "account", "bug", "other"]
ACTIVE = ("open", "in_progress")


# ---------- helpers ----------
def _ref(t: SupportTicket) -> str:
    return f"TKT-{t.id:06d}"


def _users(db: Session, ids) -> dict:
    ids = {i for i in ids if i}
    if not ids:
        return {}
    return {u.id: u for u in db.query(User).filter(User.id.in_(ids)).all()}


def _name(u: Optional[User]) -> Optional[str]:
    return (u.full_name or u.email) if u else None


def _row(t: SupportTicket, users: dict) -> dict:
    return {
        "id": t.id, "reference": _ref(t), "subject": t.subject, "category": t.category,
        "priority": t.priority, "status": t.status,
        "requester_name": t.requester_name, "requester_email": t.requester_email,
        "user_id": t.user_id, "assignee_id": t.assignee_id,
        "assignee_name": _name(users.get(t.assignee_id)),
        "reply_count": max(len(t.replies) - 1, 0),  # first entry is the original message
        "created_at": t.created_at, "updated_at": t.updated_at,
        "first_response_at": t.first_response_at, "resolved_at": t.resolved_at,
    }


def _apply_status(t: SupportTicket, status: str, now: datetime):
    t.status = status
    if status in ("resolved", "closed"):
        t.resolved_at = t.resolved_at or now
    else:
        t.resolved_at = None


def _log(db: Session, admin: User, action: str, tid: int, detail: Optional[str] = None):
    db.add(AuditLog(actor_id=admin.id, action=action, resource="ticket",
                    resource_id=tid, detail=detail))


def _get(db: Session, ticket_id: int) -> SupportTicket:
    t = db.get(SupportTicket, ticket_id)
    if not t:
        raise HTTPException(404, "Ticket not found")
    return t


# ---------- schemas ----------
class TicketIn(BaseModel):
    requester_name: str = Field(min_length=1, max_length=120)
    requester_email: str = Field(min_length=3, max_length=255)
    user_id: Optional[int] = None
    subject: str = Field(min_length=3, max_length=200)
    body: str = Field(min_length=1, max_length=5000)
    category: Category = "general"
    priority: Priority = "normal"


class ReplyIn(BaseModel):
    body: str = Field(min_length=1, max_length=5000)
    internal: bool = False
    status: Optional[Status] = None  # lets the UI do "reply and resolve" in one call


class UpdateIn(BaseModel):
    status: Optional[Status] = None
    priority: Optional[Priority] = None
    assignee_id: Optional[int] = None
    unassign: bool = False


# ---------- routes (static paths must stay above /{ticket_id}) ----------
@router.get("")
def list_tickets(status: str = "all", limit: int = Query(300, ge=1, le=500),
                 db: Session = Depends(get_db)):
    query = db.query(SupportTicket).options(selectinload(SupportTicket.replies))
    if status != "all":
        query = query.filter(SupportTicket.status == status)
    rows = query.order_by(SupportTicket.updated_at.desc()).limit(limit).all()
    users = _users(db, [t.assignee_id for t in rows])
    return [_row(t, users) for t in rows]


@router.get("/summary")
def summary(db: Session = Depends(get_db)):
    by = dict(db.query(SupportTicket.status, func.count(SupportTicket.id))
              .group_by(SupportTicket.status).all())
    active = SupportTicket.status.in_(ACTIVE)
    return {
        "open": by.get("open", 0),
        "in_progress": by.get("in_progress", 0),
        "resolved": by.get("resolved", 0),
        "closed": by.get("closed", 0),
        "active": by.get("open", 0) + by.get("in_progress", 0),
        "unassigned": db.query(func.count(SupportTicket.id))
                        .filter(active, SupportTicket.assignee_id.is_(None)).scalar(),
        "urgent": db.query(func.count(SupportTicket.id))
                    .filter(active, SupportTicket.priority.in_(["high", "urgent"])).scalar(),
    }


@router.post("", status_code=201)
def create_ticket(body: TicketIn, db: Session = Depends(get_db),
                  admin: User = Depends(require_admin)):
    if "@" not in body.requester_email:
        raise HTTPException(422, "Enter a valid email address")
    now = datetime.utcnow()
    t = SupportTicket(
        user_id=body.user_id, requester_name=body.requester_name.strip(),
        requester_email=body.requester_email.strip().lower(), subject=body.subject.strip(),
        category=body.category, priority=body.priority, status="open",
        created_at=now, updated_at=now,
    )
    t.replies.append(TicketReply(author_id=body.user_id, author_role="customer",
                                 body=body.body.strip(), created_at=now))
    db.add(t)
    db.flush()
    _log(db, admin, "create_ticket", t.id, t.subject)
    db.commit()
    return {"id": t.id, "reference": _ref(t)}


@router.get("/{ticket_id}")
def ticket_detail(ticket_id: int, db: Session = Depends(get_db)):
    t = _get(db, ticket_id)
    users = _users(db, [t.assignee_id] + [r.author_id for r in t.replies if r.author_role == "admin"])
    return {
        **_row(t, users),
        "replies": [{
            "id": r.id, "author_id": r.author_id, "author_role": r.author_role,
            "author_name": t.requester_name if r.author_role == "customer"
                           else (_name(users.get(r.author_id)) or "Staff"),
            "body": r.body, "internal": r.internal, "created_at": r.created_at,
        } for r in t.replies],
    }


@router.post("/{ticket_id}/reply")
def reply_ticket(ticket_id: int, body: ReplyIn, db: Session = Depends(get_db),
                 admin: User = Depends(require_admin)):
    t = _get(db, ticket_id)
    text = body.body.strip()
    if not text:
        raise HTTPException(400, "Reply cannot be empty")
    if t.status == "closed" and body.status is None:
        raise HTTPException(400, "This ticket is closed. Reopen it first.")

    now = datetime.utcnow()
    db.add(TicketReply(ticket_id=t.id, author_id=admin.id, author_role="admin",
                       body=text, internal=body.internal, created_at=now))
    if not body.internal and t.first_response_at is None:
        t.first_response_at = now
    if t.assignee_id is None:
        t.assignee_id = admin.id
    if body.status:
        _apply_status(t, body.status, now)
    elif t.status == "open":
        t.status = "in_progress"
    t.updated_at = now
    _log(db, admin, "note_ticket" if body.internal else "reply_ticket", t.id)
    db.commit()
    return {"detail": "Note added" if body.internal else "Reply sent"}


@router.patch("/{ticket_id}")
def update_ticket(ticket_id: int, body: UpdateIn, db: Session = Depends(get_db),
                  admin: User = Depends(require_admin)):
    t = _get(db, ticket_id)
    now = datetime.utcnow()
    changes = []

    if body.status and body.status != t.status:
        changes.append(f"status {t.status} -> {body.status}")
        _apply_status(t, body.status, now)
    if body.priority and body.priority != t.priority:
        changes.append(f"priority {t.priority} -> {body.priority}")
        t.priority = body.priority
    if body.unassign and t.assignee_id is not None:
        changes.append("unassigned")
        t.assignee_id = None
    elif body.assignee_id is not None and body.assignee_id != t.assignee_id:
        assignee = db.get(User, body.assignee_id)
        if not assignee or "admin" not in [r.name for r in assignee.roles]:
            raise HTTPException(400, "Tickets can only be assigned to admins")
        changes.append(f"assigned to {_name(assignee)}")
        t.assignee_id = assignee.id

    if not changes:
        return {"detail": "No changes"}
    t.updated_at = now
    _log(db, admin, "update_ticket", t.id, "; ".join(changes))
    db.commit()
    return {"detail": "Ticket updated"}