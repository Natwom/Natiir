from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.engagement import Enquiry
from app.models.property import ListingStatus, Property
from app.models.user import User

router = APIRouter(prefix="/enquiries", tags=["enquiries"])


class EnquiryIn(BaseModel):
    property_id: int
    message: str = Field(min_length=1, max_length=2000)


@router.post("", status_code=201)
def create_enquiry(payload: EnquiryIn, db: Session = Depends(get_db),
                   user: User = Depends(get_current_user)):
    prop = db.get(Property, payload.property_id)
    if not prop or prop.status != ListingStatus.PUBLISHED:
        raise HTTPException(404, "Property not found")
    if prop.owner_id == user.id:
        raise HTTPException(400, "You cannot enquire about your own listing")
    enq = Enquiry(property_id=prop.id, sender_id=user.id, message=payload.message.strip())
    db.add(enq)
    db.commit()
    return {"id": enq.id}


@router.get("/mine")
def my_enquiries(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = (db.query(Enquiry, Property.title)
            .join(Property, Enquiry.property_id == Property.id)
            .filter(Enquiry.sender_id == user.id)
            .order_by(Enquiry.created_at.desc()).limit(100).all())
    return [{"id": e.id, "property_id": e.property_id, "property_title": title,
             "message": e.message, "created_at": e.created_at} for e, title in rows]


@router.get("/received")
def received_enquiries(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = (db.query(Enquiry, Property.title, User.full_name, User.email, User.phone)
            .join(Property, Enquiry.property_id == Property.id)
            .join(User, Enquiry.sender_id == User.id)
            .filter(Property.owner_id == user.id)
            .order_by(Enquiry.created_at.desc()).limit(100).all())
    return [{"id": e.id, "property_id": e.property_id, "property_title": title,
             "sender_name": name, "sender_email": email, "sender_phone": phone,
             "message": e.message, "created_at": e.created_at}
            for e, title, name, email, phone in rows]