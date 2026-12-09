from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.engagement import Viewing, ViewingStatus
from app.models.property import ListingStatus, Property
from app.models.user import User

router = APIRouter(prefix="/viewings", tags=["viewings"])


def _utc_naive(dt: datetime) -> datetime:
    if dt.tzinfo is not None:
        dt = dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


class ViewingIn(BaseModel):
    property_id: int
    scheduled_at: datetime


@router.post("", status_code=201)
def request_viewing(payload: ViewingIn, db: Session = Depends(get_db),
                    user: User = Depends(get_current_user)):
    when = _utc_naive(payload.scheduled_at)
    if when <= datetime.utcnow():
        raise HTTPException(400, "Choose a time in the future")
    prop = db.get(Property, payload.property_id)
    if not prop or prop.status != ListingStatus.PUBLISHED:
        raise HTTPException(404, "Property not found")
    if prop.owner_id == user.id:
        raise HTTPException(400, "You cannot book a viewing on your own listing")
    clash = db.query(Viewing).filter(
        Viewing.user_id == user.id,
        Viewing.property_id == prop.id,
        Viewing.scheduled_at == when,
        Viewing.status != ViewingStatus.CANCELLED,
    ).first()
    if clash:
        raise HTTPException(409, "You already have a viewing at this time")
    v = Viewing(property_id=prop.id, user_id=user.id, agent_id=prop.owner_id, scheduled_at=when)
    db.add(v)
    db.commit()
    return {"id": v.id, "status": v.status.value}


@router.get("/mine")
def my_viewings(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = (db.query(Viewing, Property.title)
            .join(Property, Viewing.property_id == Property.id)
            .filter(Viewing.user_id == user.id)
            .order_by(Viewing.scheduled_at.desc()).limit(100).all())
    return [{"id": v.id, "property_id": v.property_id, "property_title": title,
             "scheduled_at": v.scheduled_at, "status": v.status.value} for v, title in rows]


@router.get("/received")
def received_viewings(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = (db.query(Viewing, Property.title, User.full_name, User.phone)
            .join(Property, Viewing.property_id == Property.id)
            .join(User, Viewing.user_id == User.id)
            .filter(Property.owner_id == user.id)
            .order_by(Viewing.scheduled_at.desc()).limit(100).all())
    return [{"id": v.id, "property_id": v.property_id, "property_title": title,
             "requester_name": name, "requester_phone": phone,
             "scheduled_at": v.scheduled_at, "status": v.status.value}
            for v, title, name, phone in rows]


class StatusIn(BaseModel):
    status: ViewingStatus


@router.post("/{vid}/status")
def set_status(vid: int, body: StatusIn, db: Session = Depends(get_db),
               user: User = Depends(get_current_user)):
    v = db.get(Viewing, vid)
    if not v:
        raise HTTPException(404, "Viewing not found")
    prop = db.get(Property, v.property_id)
    is_owner = bool(prop and prop.owner_id == user.id)
    is_requester = v.user_id == user.id
    if not (is_owner or is_requester):
        raise HTTPException(404, "Viewing not found")
    if not is_owner and body.status != ViewingStatus.CANCELLED:
        raise HTTPException(403, "You can only cancel your own viewing")
    v.status = body.status
    db.commit()
    return {"id": v.id, "status": v.status.value}