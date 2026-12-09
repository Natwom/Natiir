from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.billing import Subscription, SubscriptionPlan
from app.models.user import User

router = APIRouter(prefix="/subscriptions", tags=["subscriptions"])


@router.get("/plans")
def plans(db: Session = Depends(get_db)):
    rows = db.query(SubscriptionPlan).filter_by(is_active=True).order_by(SubscriptionPlan.price_kes).all()
    return [{"id": p.id, "name": p.name, "price_kes": float(p.price_kes),
             "duration_days": p.duration_days, "max_listings": p.max_listings} for p in rows]


@router.get("/mine")
def my_subscription(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    sub = (db.query(Subscription)
           .filter(Subscription.user_id == user.id, Subscription.is_active.is_(True),
                   Subscription.expires_at >= date.today())
           .order_by(Subscription.expires_at.desc()).first())
    if not sub:
        return {"plan": "free", "expires_at": None}
    plan = db.get(SubscriptionPlan, sub.plan_id)
    return {"plan": plan.name if plan else "unknown", "expires_at": sub.expires_at}


@router.post("/subscribe/{plan_id}", status_code=201)
def subscribe(plan_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    plan = db.get(SubscriptionPlan, plan_id)
    if not plan or not plan.is_active:
        raise HTTPException(404, "Plan not found")
    if float(plan.price_kes) > 0:
        # Paid plans are activated only by a confirmed M-Pesa payment
        raise HTTPException(
            402, "This is a paid plan. Start payment with POST /payments/initiate "
                 "(purpose=subscription)")
    sub = Subscription(user_id=user.id, plan_id=plan.id,
                       expires_at=date.today() + timedelta(days=plan.duration_days))
    db.add(sub)
    db.commit()
    return {"subscription_id": sub.id, "expires_at": sub.expires_at}