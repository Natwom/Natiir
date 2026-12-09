import re
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Literal

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.billing import Subscription, SubscriptionPlan
from app.models.payments import PaymentTransaction
from app.models.rental import Lease, LeaseStatus, RentPayment
from app.models.user import User
from app.services.mpesa import stk_push

router = APIRouter(prefix="/payments", tags=["payments"])


def normalise_phone(raw: str) -> str:
    digits = re.sub(r"\D", "", raw or "")
    if len(digits) == 10 and digits.startswith("0"):
        digits = "254" + digits[1:]
    elif len(digits) == 9 and digits[0] in "17":
        digits = "254" + digits
    if not re.fullmatch(r"254[17]\d{8}", digits):
        raise HTTPException(400, "Enter a valid Kenyan phone number, e.g. 0712345678")
    return digits


class InitiateIn(BaseModel):
    phone: str
    purpose: Literal["rent", "subscription"]
    reference_id: int  # lease id for rent, plan id for subscription
    amount: int | None = None  # rent only; subscription price comes from the plan


def _apply_success(db: Session, tx: PaymentTransaction) -> None:
    if tx.purpose == "rent":
        lease = db.get(Lease, tx.reference_id)
        if lease:
            db.add(RentPayment(lease_id=lease.id, amount=tx.amount,
                               period=datetime.utcnow().strftime("%Y-%m"),
                               status="confirmed"))
    elif tx.purpose == "subscription":
        plan = db.get(SubscriptionPlan, tx.reference_id)
        if plan:
            db.add(Subscription(user_id=tx.user_id, plan_id=plan.id,
                                expires_at=date.today() + timedelta(days=plan.duration_days)))


@router.post("/initiate")
async def initiate(payload: InitiateIn, db: Session = Depends(get_db),
                   user: User = Depends(get_current_user)):
    phone = normalise_phone(payload.phone)

    if payload.purpose == "rent":
        lease = db.get(Lease, payload.reference_id)
        if not lease or lease.tenant_id != user.id or lease.status != LeaseStatus.ACTIVE:
            raise HTTPException(404, "Lease not found")
        max_amount = int(lease.rent_amount)
        amount = payload.amount or max_amount
        if not 0 < amount <= max_amount:
            raise HTTPException(400, f"Amount must be between 1 and {max_amount}")
    else:
        plan = db.get(SubscriptionPlan, payload.reference_id)
        if not plan or not plan.is_active:
            raise HTTPException(404, "Plan not found")
        amount = int(plan.price_kes)
        if amount <= 0:
            raise HTTPException(400, "This plan is free: subscribe to it directly")

    try:
        result = await stk_push(phone, amount, f"NATIIR-{user.id}"[:12], settings.MPESA_CALLBACK_URL)
    except httpx.HTTPError:
        raise HTTPException(502, "The M-Pesa request failed. Try again shortly.") from None
    checkout_id = result.get("checkout_request_id")
    if not checkout_id:
        raise HTTPException(502, "M-Pesa did not return a checkout id")

    tx = PaymentTransaction(user_id=user.id, amount=amount, phone=phone,
                            purpose=payload.purpose, reference_id=payload.reference_id,
                            mpesa_checkout_id=checkout_id, status="initiated")
    db.add(tx)
    db.commit()
    return {"checkout_request_id": checkout_id, "amount": amount, "mock": bool(result.get("mock"))}


@router.post("/callback")
async def callback(request: Request, db: Session = Depends(get_db)):
    """Daraja callback. Idempotent; mock checkout ids can never be confirmed here."""
    ack = {"ResultCode": 0, "ResultDesc": "Accepted"}
    try:
        body = await request.json()
        item = body["Body"]["stkCallback"]
        checkout_id = item["CheckoutRequestID"]
        result_code = item["ResultCode"]
    except (KeyError, TypeError, ValueError):
        raise HTTPException(400, "Malformed callback") from None

    if str(checkout_id).startswith("mock-"):
        return ack
    tx = db.query(PaymentTransaction).filter(
        PaymentTransaction.mpesa_checkout_id == checkout_id).first()
    if not tx or tx.status == "success":
        return ack

    tx.raw_callback = str(body)[:4000]
    if result_code == 0:
        meta = {m.get("Name"): m.get("Value")
                for m in item.get("CallbackMetadata", {}).get("Item", [])}
        paid = meta.get("Amount")
        if paid is not None and Decimal(str(paid)) != tx.amount:
            tx.status = "failed"  # amount mismatch: do not credit
        else:
            tx.status = "success"
            tx.mpesa_receipt = meta.get("MpesaReceiptNumber")
            _apply_success(db, tx)
    else:
        tx.status = "failed"
    db.commit()
    return ack


@router.post("/{checkout_id}/mock-confirm")
def mock_confirm(checkout_id: str, db: Session = Depends(get_db),
                 user: User = Depends(get_current_user)):
    """DEV ONLY: simulate a successful payment when no Daraja keys are set. Remove before go-live."""
    if settings.MPESA_CONSUMER_KEY or settings.MPESA_ENV != "sandbox":
        raise HTTPException(404, "Not found")
    tx = db.query(PaymentTransaction).filter(
        PaymentTransaction.mpesa_checkout_id == checkout_id,
        PaymentTransaction.user_id == user.id).first()
    if not tx or not str(tx.mpesa_checkout_id).startswith("mock-"):
        raise HTTPException(404, "Not found")
    if tx.status != "success":
        tx.status = "success"
        tx.mpesa_receipt = "MOCK" + str(tx.id)
        _apply_success(db, tx)
        db.commit()
    return {"status": tx.status}


@router.get("/history")
def history(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = (db.query(PaymentTransaction).filter_by(user_id=user.id)
            .order_by(PaymentTransaction.created_at.desc()).limit(100).all())
    return [{"id": t.id, "amount": float(t.amount), "purpose": t.purpose,
             "status": t.status, "receipt": t.mpesa_receipt,
             "created_at": t.created_at} for t in rows]