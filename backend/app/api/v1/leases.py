import re
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.property import ListingStatus, Property
from app.models.rental import Lease, LeaseStatus, RentPayment
from app.models.user import User

router = APIRouter(prefix="/leases", tags=["leases"])

PERIOD_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")


# ------------------------------------------------------------------ helpers
def _period() -> str:
    return datetime.utcnow().strftime("%Y-%m")


def _ym(p: str) -> tuple[int, int]:
    return int(p[:4]), int(p[5:7])


def _months_billed(lease: Lease, current: str) -> int:
    """Whole months billed so far, from the start month through the current month.
    A lease that ended is billed through its last month. No proration."""
    y, m = _ym(current)
    for stop in (lease.end_date, lease.ended_on):
        if stop and (stop.year, stop.month) < (y, m):
            y, m = stop.year, stop.month
    n = (y - lease.start_date.year) * 12 + (m - lease.start_date.month) + 1
    return max(n, 0)


def _is_due(lease: Lease, period: str) -> bool:
    if lease.status != LeaseStatus.ACTIVE:
        return False
    y, m = _ym(period)
    if (lease.start_date.year, lease.start_date.month) > (y, m):
        return False
    if lease.end_date and (lease.end_date.year, lease.end_date.month) < (y, m):
        return False
    return True


def _sums(db: Session, lease_id: int, period: str) -> tuple[float, float]:
    base = db.query(func.coalesce(func.sum(RentPayment.amount), 0)).filter(
        RentPayment.lease_id == lease_id, RentPayment.status == "confirmed")
    total = float(base.scalar() or 0)
    this = float(base.filter(RentPayment.period == period).scalar() or 0)
    return total, this


def _tenant_view(db: Session, lease: Lease):
    acct = db.get(User, lease.tenant_id) if lease.tenant_id else None
    name = lease.tenant_name or (acct.full_name if acct else None) or "Tenant"
    phone = lease.tenant_phone or (acct.phone if acct else None)
    return name, phone, (acct.email if acct else None), acct is not None


def _row(db: Session, lease: Lease, property_title: str, period: str) -> dict:
    name, phone, email, has_account = _tenant_view(db, lease)
    total, this = _sums(db, lease.id, period)
    rent = float(lease.rent_amount)
    expected = rent * _months_billed(lease, period)
    return {
        "lease_id": lease.id,
        "property_id": lease.property_id,
        "property_title": property_title,
        "tenant_id": lease.tenant_id,
        "tenant_name": name,
        "tenant_phone": phone,
        "tenant_email": email,
        "has_account": has_account,
        "rent_amount": rent,
        "deposit": float(lease.deposit or 0),
        "start_date": lease.start_date,
        "end_date": lease.end_date,
        "ended_on": lease.ended_on,
        "status": lease.status.value,
        "notes": lease.notes,
        "period": period,
        "paid_this_period": round(this, 2),
        "outstanding_this_period": round(max(rent - this, 0), 2) if _is_due(lease, period) else 0,
        "total_paid": round(total, 2),
        "expected_to_date": round(expected, 2),
        # Positive = the tenant owes rent (including earlier months). Negative = paid ahead.
        "balance": round(expected - total, 2),
    }


def _pay_dict(p: RentPayment) -> dict:
    return {
        "id": p.id, "amount": float(p.amount), "period": p.period, "paid_at": p.paid_at,
        "method": p.method or "mpesa", "reference": p.reference, "note": p.note,
        "status": p.status, "manual": p.recorded_by is not None,
    }


def _access(db: Session, lease_id: int, user: User, landlord_only: bool = False):
    lease = db.get(Lease, lease_id)
    if not lease:
        raise HTTPException(404, "Lease not found")
    is_landlord = lease.landlord_id == user.id
    is_tenant = lease.tenant_id == user.id
    if not (is_landlord or (is_tenant and not landlord_only)):
        raise HTTPException(404, "Lease not found")
    return lease, is_landlord


def _blank(v):
    if isinstance(v, str):
        v = v.strip()
    return v or None


# --------------------------------------------------------------- create lease
class LeaseIn(BaseModel):
    property_id: int
    tenant_email: EmailStr | None = None
    tenant_name: str | None = Field(default=None, max_length=150)
    tenant_phone: str | None = Field(default=None, max_length=30)
    start_date: date
    end_date: date | None = None
    rent_amount: Decimal = Field(gt=0)
    deposit: Decimal = Field(default=0, ge=0)
    notes: str | None = Field(default=None, max_length=1000)
    mark_rented: bool = True

    @field_validator("tenant_email", "tenant_name", "tenant_phone", "notes", mode="before")
    @classmethod
    def _trim(cls, v):
        return _blank(v)

    @model_validator(mode="after")
    def _need_tenant(self):
        if not self.tenant_email and not self.tenant_name:
            raise ValueError("Enter the tenant's NATIIR email, or their name")
        return self


@router.post("", status_code=201)
def create_lease(payload: LeaseIn, db: Session = Depends(get_db),
                 user: User = Depends(get_current_user)):
    prop = db.get(Property, payload.property_id)
    if not prop or prop.owner_id != user.id:
        raise HTTPException(404, "Property not found")
    if payload.end_date and payload.end_date <= payload.start_date:
        raise HTTPException(400, "End date must be after the start date")

    tenant = None
    if payload.tenant_email:
        tenant = db.query(User).filter(
            func.lower(User.email) == str(payload.tenant_email).lower()).first()
        if not tenant:
            raise HTTPException(
                404, "No NATIIR account found for that email. Leave the email out and "
                     "enter the tenant's name and phone instead.")
        if tenant.id == user.id:
            raise HTTPException(400, "You cannot lease a property to yourself")

    if db.query(Lease).filter(Lease.property_id == prop.id,
                              Lease.status == LeaseStatus.ACTIVE).first():
        raise HTTPException(409, "This property already has an active lease. End it first.")

    lease = Lease(
        property_id=prop.id,
        tenant_id=tenant.id if tenant else None,
        landlord_id=user.id,
        tenant_name=payload.tenant_name or (tenant.full_name if tenant else None),
        tenant_phone=payload.tenant_phone or (tenant.phone if tenant else None),
        start_date=payload.start_date,
        end_date=payload.end_date,
        rent_amount=payload.rent_amount,
        deposit=payload.deposit,
        notes=payload.notes,
        status=LeaseStatus.ACTIVE,
    )
    db.add(lease)
    if payload.mark_rented and prop.status == ListingStatus.PUBLISHED:
        prop.status = ListingStatus.RENTED  # leaves the marketplace
    db.commit()
    return {"lease_id": lease.id}


# ------------------------------------------------------------------- lists
@router.get("/landlord")
def landlord_portfolio(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    period = _period()
    rows = (db.query(Lease, Property.title)
            .join(Property, Lease.property_id == Property.id)
            .filter(Lease.landlord_id == user.id)
            .order_by(Lease.id.desc()).all())
    return [_row(db, lease, title, period) for lease, title in rows]


@router.get("/tenant/mine")
def tenant_leases(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    period = _period()
    rows = (db.query(Lease, Property.title)
            .join(Property, Lease.property_id == Property.id)
            .filter(Lease.tenant_id == user.id)
            .order_by(Lease.id.desc()).all())
    return [_row(db, lease, title, period) for lease, title in rows]


# ------------------------------------------------------------------ one lease
@router.get("/{lease_id}")
def lease_detail(lease_id: int, db: Session = Depends(get_db),
                 user: User = Depends(get_current_user)):
    lease, is_landlord = _access(db, lease_id, user)
    prop = db.get(Property, lease.property_id)
    landlord = db.get(User, lease.landlord_id)
    pays = (db.query(RentPayment).filter(RentPayment.lease_id == lease.id)
            .order_by(RentPayment.paid_at.desc(), RentPayment.id.desc()).all())
    return {
        **_row(db, lease, prop.title if prop else "Property", _period()),
        "is_landlord": is_landlord,
        "landlord_name": landlord.full_name if landlord else None,
        "property_status": prop.status.value if prop and prop.status else None,
        "payments": [_pay_dict(p) for p in pays],
    }


# -------------------------------------------------------------- record rent
class PaymentIn(BaseModel):
    amount: Decimal = Field(gt=0)
    period: str | None = None  # the month this rent is for, "YYYY-MM"
    method: Literal["cash", "mpesa", "bank", "other"] = "cash"
    paid_on: date | None = None
    reference: str | None = Field(default=None, max_length=100)
    note: str | None = Field(default=None, max_length=500)

    @field_validator("reference", "note", "period", mode="before")
    @classmethod
    def _trim(cls, v):
        return _blank(v)

    @field_validator("period")
    @classmethod
    def _period_ok(cls, v):
        if v and not PERIOD_RE.match(v):
            raise ValueError("Period must look like 2026-11")
        return v

    @field_validator("paid_on")
    @classmethod
    def _not_future(cls, v):
        if v and v > date.today() + timedelta(days=1):
            raise ValueError("The payment date cannot be in the future")
        return v


@router.post("/{lease_id}/payments", status_code=201)
def record_payment(lease_id: int, payload: PaymentIn, db: Session = Depends(get_db),
                   user: User = Depends(get_current_user)):
    lease, _ = _access(db, lease_id, user, landlord_only=True)
    if payload.amount > Decimal(lease.rent_amount) * 24:
        raise HTTPException(400, "That amount is more than 24 months of rent. Check it and try again.")
    paid_at = (datetime.combine(payload.paid_on, time(12, 0))
               if payload.paid_on else datetime.utcnow())
    pay = RentPayment(
        lease_id=lease.id, amount=payload.amount, period=payload.period or _period(),
        paid_at=paid_at, status="confirmed", method=payload.method,
        reference=payload.reference, note=payload.note, recorded_by=user.id,
    )
    db.add(pay)
    db.commit()
    db.refresh(pay)
    return _pay_dict(pay)


@router.delete("/{lease_id}/payments/{payment_id}")
def void_payment(lease_id: int, payment_id: int, db: Session = Depends(get_db),
                 user: User = Depends(get_current_user)):
    lease, _ = _access(db, lease_id, user, landlord_only=True)
    pay = db.query(RentPayment).filter(
        RentPayment.id == payment_id, RentPayment.lease_id == lease.id).first()
    if not pay:
        raise HTTPException(404, "Payment not found")
    if pay.recorded_by is None:
        raise HTTPException(400, "Payments made through the app cannot be voided here")
    if pay.status != "confirmed":
        raise HTTPException(400, "This payment is already voided")
    pay.status = "voided"
    db.commit()
    return {"detail": "Payment voided"}


# --------------------------------------------------------------- end a lease
class EndIn(BaseModel):
    relist: bool = False


@router.post("/{lease_id}/end")
def end_lease(lease_id: int, body: EndIn | None = None, db: Session = Depends(get_db),
              user: User = Depends(get_current_user)):
    lease, _ = _access(db, lease_id, user, landlord_only=True)
    if lease.status != LeaseStatus.ACTIVE:
        raise HTTPException(400, "This lease has already ended")
    lease.status = LeaseStatus.TERMINATED
    lease.ended_on = date.today()
    prop = db.get(Property, lease.property_id)
    if body and body.relist and prop and prop.status == ListingStatus.RENTED:
        prop.status = ListingStatus.PUBLISHED
    db.commit()
    return {"detail": "Lease ended"}