from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.core.database import Base  # assumes your declarative Base lives here


class SupportTicket(Base):
    __tablename__ = "support_tickets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True, index=True)  # null = not a registered user
    requester_name = Column(String(120), nullable=False)
    requester_email = Column(String(255), nullable=False, index=True)
    subject = Column(String(200), nullable=False)
    category = Column(String(40), nullable=False, default="general")
    priority = Column(String(20), nullable=False, default="normal", index=True)
    status = Column(String(20), nullable=False, default="open", index=True)
    assignee_id = Column(Integer, nullable=True, index=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    first_response_at = Column(DateTime, nullable=True)
    resolved_at = Column(DateTime, nullable=True)

    replies = relationship(
        "TicketReply", back_populates="ticket",
        cascade="all, delete-orphan", order_by="TicketReply.id",
    )


class TicketReply(Base):
    __tablename__ = "ticket_replies"

    id = Column(Integer, primary_key=True, index=True)
    ticket_id = Column(Integer, ForeignKey("support_tickets.id", ondelete="CASCADE"), nullable=False, index=True)
    author_id = Column(Integer, nullable=True)
    author_role = Column(String(20), nullable=False, default="admin")  # admin | customer
    body = Column(Text, nullable=False)
    internal = Column(Boolean, nullable=False, default=False)  # staff-only note
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    ticket = relationship("SupportTicket", back_populates="replies")