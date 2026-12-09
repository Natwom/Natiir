from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_admin
from app.models.contact import ContactMessage
from app.models.engagement import AuditLog
from app.models.user import User

router = APIRouter(prefix="/admin/messages", tags=["admin"], dependencies=[Depends(require_admin)])

STATUSES = {"new", "read", "resolved"}


# Declared before "/{mid}/status" so "summary" is never read as an id
@router.get("/summary")
def summary(db: Session = Depends(get_db)):
    n = db.query(func.count(ContactMessage.id)).filter(ContactMessage.status == "new").scalar()
    return {"new": n or 0}


@router.get("")
def list_messages(status: str = "new", limit: int = Query(100, ge=1, le=300),
                  db: Session = Depends(get_db)):
    query = db.query(ContactMessage)
    if status != "all":
        if status not in STATUSES:
            raise HTTPException(400, "Unknown status")
        query = query.filter(ContactMessage.status == status)
    rows = query.order_by(ContactMessage.created_at.desc()).limit(limit).all()
    return [{"id": m.id, "name": m.name, "email": m.email, "phone": m.phone, "topic": m.topic,
             "message": m.message, "status": m.status, "user_id": m.user_id,
             "created_at": m.created_at} for m in rows]


class StatusIn(BaseModel):
    status: Literal["new", "read", "resolved"]


@router.post("/{mid}/status")
def set_status(mid: int, body: StatusIn, db: Session = Depends(get_db),
               admin: User = Depends(require_admin)):
    m = db.get(ContactMessage, mid)
    if not m:
        raise HTTPException(404, "Message not found")
    m.status = body.status
    if body.status == "resolved":
        db.add(AuditLog(actor_id=admin.id, action="resolve_message",
                        resource="contact_message", resource_id=mid))
    db.commit()
    return {"id": m.id, "status": m.status}