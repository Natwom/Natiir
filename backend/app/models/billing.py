from datetime import datetime, date
from sqlalchemy import (
    Column, Integer, String, Numeric, Date, DateTime, ForeignKey, Boolean,
)
from app.core.database import Base


class SubscriptionPlan(Base):
    __tablename__ = "subscription_plans"
    id = Column(Integer, primary_key=True)
    name = Column(String(50), unique=True)  # free/agent/landlord/agency/enterprise
    price_kes = Column(Numeric(10, 2), default=0)
    duration_days = Column(Integer, default=30)
    max_listings = Column(Integer, default=3)
    max_featured = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)


class Subscription(Base):
    __tablename__ = "subscriptions"
    id = Column(Integer, primary_key=True)
    user_id = Column(ForeignKey("users.id"), index=True)
    plan_id = Column(ForeignKey("subscription_plans.id"))
    starts_at = Column(Date, default=date.today)
    expires_at = Column(Date)
    is_active = Column(Boolean, default=True)
    auto_renew = Column(Boolean, default=False)


class Organisation(Base):
    __tablename__ = "organisations"
    id = Column(Integer, primary_key=True)
    name = Column(String(255), nullable=False)
    org_type = Column(String(50))  # agency / developer
    registration_no = Column(String(100))
    owner_id = Column(ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.utcnow)


class OrganisationMember(Base):
    __tablename__ = "organisation_members"
    id = Column(Integer, primary_key=True)
    org_id = Column(ForeignKey("organisations.id", ondelete="CASCADE"), index=True)
    user_id = Column(ForeignKey("users.id"), index=True)
    role = Column(String(50))  # owner / admin / agent / staff