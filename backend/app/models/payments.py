from datetime import datetime
from sqlalchemy import Column, Integer, String, Numeric, DateTime, ForeignKey, Text
from app.core.database import Base


class PaymentTransaction(Base):
    __tablename__ = "payment_transactions"
    id = Column(Integer, primary_key=True)
    user_id = Column(ForeignKey("users.id"), index=True)
    amount = Column(Numeric(12, 2), nullable=False)
    phone = Column(String(20), nullable=False)
    mpesa_checkout_id = Column(String(100), unique=True, index=True)
    mpesa_receipt = Column(String(50))
    purpose = Column(String(50))  # rent / subscription / featured_listing
    reference_id = Column(Integer)  # lease_id / subscription_id etc.
    status = Column(String(20), default="initiated")  # initiated/success/failed
    raw_callback = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)