from datetime import datetime

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text

from app.core.database import Base


class ContactMessage(Base):
    __tablename__ = "contact_messages"

    id = Column(Integer, primary_key=True)
    name = Column(String(150), nullable=False)
    email = Column(String(255), nullable=False, index=True)
    phone = Column(String(30))
    topic = Column(String(50), default="general")
    message = Column(Text, nullable=False)
    status = Column(String(20), default="new", index=True)  # new / read / resolved
    user_id = Column(ForeignKey("users.id"))  # set when the sender was signed in
    created_at = Column(DateTime, default=datetime.utcnow)