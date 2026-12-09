import enum
from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Text, DateTime, ForeignKey, Enum, Boolean,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


class Enquiry(Base):
    __tablename__ = "enquiries"
    id = Column(Integer, primary_key=True)
    property_id = Column(ForeignKey("properties.id"), index=True)
    sender_id = Column(ForeignKey("users.id"), index=True)
    message = Column(Text, nullable=False)
    sender = relationship("User", back_populates="enquiries_sent")
    created_at = Column(DateTime, default=datetime.utcnow)


class ViewingStatus(str, enum.Enum):
    REQUESTED = "requested"
    CONFIRMED = "confirmed"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class Viewing(Base):
    __tablename__ = "viewings"
    id = Column(Integer, primary_key=True)
    property_id = Column(ForeignKey("properties.id"), index=True)
    user_id = Column(ForeignKey("users.id"), index=True)
    agent_id = Column(ForeignKey("users.id"))
    scheduled_at = Column(DateTime, nullable=False)
    status = Column(Enum(ViewingStatus), default=ViewingStatus.REQUESTED)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)


class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True)
    user_id = Column(ForeignKey("users.id"), index=True)
    title = Column(String(200))
    body = Column(Text)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class LeadStatus(str, enum.Enum):
    NEW = "new"
    CONTACTED = "contacted"
    INTERESTED = "interested"
    VIEWING = "viewing_scheduled"
    NEGOTIATING = "negotiating"
    CONVERTED = "converted"
    LOST = "lost"


class Lead(Base):
    __tablename__ = "leads"
    id = Column(Integer, primary_key=True)
    agent_id = Column(ForeignKey("users.id"), index=True)
    name = Column(String(200))
    phone = Column(String(20))
    email = Column(String(255))
    source = Column(String(100))
    status = Column(Enum(LeadStatus), default=LeadStatus.NEW)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True)
    actor_id = Column(ForeignKey("users.id"))
    action = Column(String(100), nullable=False)
    resource = Column(String(100))
    resource_id = Column(Integer)
    detail = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)