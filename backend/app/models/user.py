import enum
from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Boolean, DateTime, ForeignKey, Table, Enum, Text,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


class UserRole(str, enum.Enum):
    BUYER = "buyer"
    TENANT = "tenant"
    LANDLORD = "landlord"
    OWNER = "owner"
    AGENT = "agent"
    AGENCY = "agency"
    MANAGER = "manager"
    DEVELOPER = "developer"
    INVESTOR = "investor"
    ADMIN = "admin"


user_roles = Table(
    "user_roles",
    Base.metadata,
    Column("user_id", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("role_id", ForeignKey("roles.id", ondelete="CASCADE"), primary_key=True),
)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    phone = Column(String(20), unique=True, index=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    avatar_url = Column(String(500))
    terms_accepted_at = Column(DateTime)  # when they accepted the Terms and Privacy Policy
    terms_version = Column(String(20))  # which version they accepted
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    roles = relationship("Role", secondary=user_roles, lazy="selectin")
    properties = relationship("Property", back_populates="owner", lazy="selectin")
    enquiries_sent = relationship("Enquiry", back_populates="sender", lazy="selectin")


class Role(Base):
    __tablename__ = "roles"
    id = Column(Integer, primary_key=True)
    name = Column(String(50), unique=True, nullable=False)


class RolePermission(Base):
    __tablename__ = "role_permissions"
    id = Column(Integer, primary_key=True)
    role = Column(Enum(UserRole), nullable=False)
    permission = Column(String(100), nullable=False)