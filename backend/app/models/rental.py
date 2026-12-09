import enum
from datetime import datetime

from sqlalchemy import (
    Column, Integer, String, Numeric, Date, DateTime, ForeignKey, Enum, Text,
)

from app.core.database import Base


class LeaseStatus(str, enum.Enum):
    ACTIVE = "active"
    EXPIRED = "expired"
    TERMINATED = "terminated"


class Lease(Base):
    __tablename__ = "leases"
    id = Column(Integer, primary_key=True)
    property_id = Column(ForeignKey("properties.id"), index=True)
    tenant_id = Column(ForeignKey("users.id"), index=True)  # empty when the tenant has no account
    landlord_id = Column(ForeignKey("users.id"), index=True)
    tenant_name = Column(String(150))
    tenant_phone = Column(String(30))
    start_date = Column(Date, nullable=False)
    end_date = Column(Date)
    ended_on = Column(Date)
    rent_amount = Column(Numeric(12, 2), nullable=False)
    deposit = Column(Numeric(12, 2), default=0)
    status = Column(Enum(LeaseStatus), default=LeaseStatus.ACTIVE)
    notes = Column(Text)


class RentPayment(Base):
    __tablename__ = "rent_payments"
    id = Column(Integer, primary_key=True)
    lease_id = Column(ForeignKey("leases.id"), index=True)
    amount = Column(Numeric(12, 2), nullable=False)
    period = Column(String(7), nullable=False)  # the month the rent is for, e.g. "2026-11"
    paid_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String(20), default="confirmed")  # confirmed / voided
    method = Column(String(20), default="mpesa")  # cash / mpesa / bank / other
    reference = Column(String(100))  # M-Pesa code, bank reference, etc.
    note = Column(Text)
    recorded_by = Column(ForeignKey("users.id"))  # set when the landlord recorded it by hand


class MaintenanceRequest(Base):
    __tablename__ = "maintenance_requests"
    id = Column(Integer, primary_key=True)
    property_id = Column(ForeignKey("properties.id"), index=True)
    tenant_id = Column(ForeignKey("users.id"))
    title = Column(String(200))
    description = Column(Text)
    priority = Column(String(20), default="medium")
    status = Column(String(20), default="open")  # open/assigned/in_progress/resolved