import enum
from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Text, DateTime, ForeignKey, Enum,
)
from app.core.database import Base


class VerificationStatus(str, enum.Enum):
    NOT_SUBMITTED = "not_submitted"
    PENDING = "pending"
    UNDER_REVIEW = "under_review"
    MORE_INFO = "more_info_required"
    VERIFIED = "verified"
    REJECTED = "rejected"
    EXPIRED = "expired"
    SUSPENDED = "suspended"


class VerificationCase(Base):
    __tablename__ = "verification_cases"
    id = Column(Integer, primary_key=True)
    subject_type = Column(String(50))  # user / agent / agency / property
    subject_id = Column(Integer)
    status = Column(Enum(VerificationStatus), default=VerificationStatus.PENDING)
    submitted_by = Column(ForeignKey("users.id"))
    reviewer_id = Column(ForeignKey("users.id"))
    review_notes = Column(Text)
    decision_source = Column(String(100))  # e.g. "manual_review", "document_check"
    decision_scope = Column(String(255))
    created_at = Column(DateTime, default=datetime.utcnow)
    reviewed_at = Column(DateTime)


class VerificationDocument(Base):
    __tablename__ = "verification_documents"
    id = Column(Integer, primary_key=True)
    case_id = Column(ForeignKey("verification_cases.id", ondelete="CASCADE"), index=True)
    doc_type = Column(String(100))  # id_card / title_deed / license
    file_url = Column(String(500))
    uploaded_at = Column(DateTime, default=datetime.utcnow)