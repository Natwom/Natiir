from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_admin
from app.models.billing import Subscription, SubscriptionPlan
from app.models.engagement import AuditLog, Enquiry
from app.models.payments import PaymentTransaction
from app.models.property import ListingStatus, Property
from app.models.user import User
from app.models.verification import VerificationCase, VerificationStatus

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])


def _v(x):
    return x.value if hasattr(x, "value") else x


def _num(x):
    return float(x) if x is not None else None


def _log(db: Session, admin: User, action: str, resource: str, rid: int, detail: str | None = None):
    db.add(AuditLog(actor_id=admin.id, action=action, resource=resource,
                    resource_id=rid, detail=detail))


# ---------- Stats ----------
@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    by_status = dict(
        db.query(Property.status, func.count(Property.id)).group_by(Property.status).all()
    )
    volume = db.query(func.coalesce(func.sum(PaymentTransaction.amount), 0)).filter(
        PaymentTransaction.status == "success").scalar()
    return {
        "total_users": db.query(func.count(User.id)).scalar(),
        "total_properties": db.query(func.count(Property.id)).scalar(),
        "published": by_status.get(ListingStatus.PUBLISHED, 0),
        "pending_listings": by_status.get(ListingStatus.PENDING, 0),
        "total_enquiries": db.query(func.count(Enquiry.id)).scalar(),
        "payment_volume": float(volume or 0),
        "active_subscriptions": db.query(func.count(Subscription.id)).filter(
            Subscription.is_active.is_(True)).scalar(),
        "pending_verifications": db.query(func.count(VerificationCase.id)).filter(
            VerificationCase.status.in_([VerificationStatus.PENDING,
                                         VerificationStatus.UNDER_REVIEW])).scalar(),
        "listings_by_status": {s.value: by_status.get(s, 0) for s in ListingStatus},
    }


# ---------- Users ----------
@router.get("/users")
def list_users(q: Optional[str] = None, page: int = Query(1, ge=1),
               page_size: int = Query(50, ge=1, le=200), db: Session = Depends(get_db)):
    query = db.query(User)
    if q:
        like = f"%{q}%"
        query = query.filter(User.email.ilike(like) | User.full_name.ilike(like))
    users = query.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return [{"id": u.id, "email": u.email, "full_name": u.full_name, "phone": u.phone,
             "is_active": u.is_active, "is_verified": u.is_verified,
             "roles": [r.name for r in u.roles], "created_at": u.created_at} for u in users]


def _set_active(db: Session, admin: User, user_id: int, active: bool):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    if user.id == admin.id and not active:
        raise HTTPException(400, "You cannot suspend your own account")
    user.is_active = active
    _log(db, admin, "activate_user" if active else "suspend_user", "user", user_id)
    db.commit()
    return {"detail": "User activated" if active else "User suspended"}


@router.post("/users/{user_id}/suspend")
def suspend_user(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    return _set_active(db, admin, user_id, False)


@router.post("/users/{user_id}/activate")
def activate_user(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    return _set_active(db, admin, user_id, True)


# ---------- Listings ----------
def _listing_row(p: Property):
    return {"id": p.id, "reference": p.reference, "title": p.title, "town": p.town,
            "county": p.county, "price": float(p.price), "owner_id": p.owner_id,
            "listing_type": _v(p.listing_type), "category": _v(p.category),
            "status": _v(p.status), "created_at": p.created_at,
            "cover": p.images[0].url if p.images else None,
            "image_count": len(p.images), "has_video": bool(p.video_url)}


@router.get("/listings")
def list_listings(status: str = "pending_approval", limit: int = Query(100, ge=1, le=300),
                  db: Session = Depends(get_db)):
    query = db.query(Property)
    if status != "all":
        try:
            query = query.filter(Property.status == ListingStatus(status))
        except ValueError:
            raise HTTPException(400, "Unknown status") from None
    return [_listing_row(p) for p in query.order_by(Property.created_at.desc()).limit(limit).all()]


# Must stay above "/listings/{prop_id}"
@router.get("/listings/pending")
def pending_listings(db: Session = Depends(get_db)):
    rows = db.query(Property).filter(Property.status == ListingStatus.PENDING).all()
    return [_listing_row(p) for p in rows]


@router.get("/listings/{prop_id}")
def listing_detail(prop_id: int, db: Session = Depends(get_db)):
    p = db.get(Property, prop_id)
    if not p:
        raise HTTPException(404, "Listing not found")
    owner = db.get(User, p.owner_id)
    return {
        **_listing_row(p),
        "description": p.description,
        "neighbourhood": p.neighbourhood,
        "bedrooms": p.bedrooms,
        "bathrooms": p.bathrooms,
        "size_sqm": _num(p.size_sqm),
        "land_size": _num(p.land_size),
        "amenities": p.amenities,
        "latitude": p.latitude,
        "longitude": p.longitude,
        "video_url": p.video_url,
        "virtual_tour_url": p.virtual_tour_url,
        "images": [{"id": i.id, "url": i.url} for i in p.images],
        "owner": ({"id": owner.id, "full_name": owner.full_name, "email": owner.email,
                   "phone": owner.phone, "is_verified": owner.is_verified} if owner else None),
    }


@router.post("/listings/{prop_id}/approve")
def approve_listing(prop_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    prop = db.get(Property, prop_id)
    if not prop:
        raise HTTPException(404, "Not found")
    prop.status = ListingStatus.PUBLISHED
    _log(db, admin, "approve_listing", "property", prop_id)
    db.commit()
    return {"detail": "Published"}


class ReasonIn(BaseModel):
    reason: str | None = None


@router.post("/listings/{prop_id}/reject")
def reject_listing(prop_id: int, body: ReasonIn, db: Session = Depends(get_db),
                   admin: User = Depends(require_admin)):
    prop = db.get(Property, prop_id)
    if not prop:
        raise HTTPException(404, "Not found")
    prop.status = ListingStatus.REJECTED
    _log(db, admin, "reject_listing", "property", prop_id, body.reason)
    db.commit()
    return {"detail": "Rejected"}


# ---------- Verifications ----------
@router.get("/verifications")
def list_verifications(status: str = "all", limit: int = Query(100, ge=1, le=300),
                       db: Session = Depends(get_db)):
    query = db.query(VerificationCase)
    if status != "all":
        try:
            query = query.filter(VerificationCase.status == VerificationStatus(status))
        except ValueError:
            raise HTTPException(400, "Unknown status") from None
    rows = query.order_by(VerificationCase.created_at.desc()).limit(limit).all()
    return [{"id": v.id, "subject_type": v.subject_type, "subject_id": v.subject_id,
             "status": _v(v.status), "submitted_by": v.submitted_by,
             "review_notes": v.review_notes, "created_at": v.created_at,
             "reviewed_at": v.reviewed_at} for v in rows]


class DecisionIn(BaseModel):
    status: VerificationStatus
    notes: str | None = None


@router.post("/verifications/{vid}/decision")
def decide_verification(vid: int, body: DecisionIn, db: Session = Depends(get_db),
                        admin: User = Depends(require_admin)):
    case = db.get(VerificationCase, vid)
    if not case:
        raise HTTPException(404, "Verification case not found")
    case.status = body.status
    case.review_notes = body.notes
    case.reviewer_id = admin.id
    case.reviewed_at = datetime.utcnow()
    case.decision_source = "manual_review"
    if body.status == VerificationStatus.VERIFIED and case.subject_type in ("user", "agent"):
        subject = db.get(User, case.subject_id)
        if subject:
            subject.is_verified = True
    _log(db, admin, f"verification_{body.status.value}", "verification", vid, body.notes)
    db.commit()
    return {"detail": body.status.value}


# ---------- Payments / Subscriptions / Audit ----------
@router.get("/payments")
def list_payments(limit: int = Query(200, ge=1, le=500), db: Session = Depends(get_db)):
    rows = db.query(PaymentTransaction).order_by(PaymentTransaction.created_at.desc()).limit(limit).all()
    return [{"id": p.id, "user_id": p.user_id, "amount": float(p.amount), "phone": p.phone,
             "purpose": p.purpose, "status": p.status, "mpesa_receipt": p.mpesa_receipt,
             "created_at": p.created_at} for p in rows]


@router.get("/subscriptions")
def list_subscriptions(limit: int = Query(200, ge=1, le=500), db: Session = Depends(get_db)):
    rows = (db.query(Subscription, SubscriptionPlan.name)
            .outerjoin(SubscriptionPlan, Subscription.plan_id == SubscriptionPlan.id)
            .order_by(Subscription.id.desc()).limit(limit).all())
    return [{"id": s.id, "user_id": s.user_id, "plan": name, "starts_at": s.starts_at,
             "expires_at": s.expires_at, "is_active": s.is_active} for s, name in rows]


@router.get("/audit-logs")
def audit_logs(limit: int = Query(200, ge=1, le=500), db: Session = Depends(get_db)):
    rows = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    return [{"id": a.id, "actor_id": a.actor_id, "action": a.action, "resource": a.resource,
             "resource_id": a.resource_id, "detail": a.detail, "created_at": a.created_at}
            for a in rows]