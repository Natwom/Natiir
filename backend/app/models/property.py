import enum
from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Numeric, Text, ForeignKey, Enum,
    Float, DateTime, Boolean,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


class PropertyCategory(str, enum.Enum):
    HOUSE = "house"
    APARTMENT = "apartment"
    BEDSITTER = "bedsitter"
    STUDIO = "studio"
    MAISONETTE = "maisonette"
    VILLA = "villa"
    OFFICE = "office"
    SHOP = "shop"
    WAREHOUSE = "warehouse"
    INDUSTRIAL = "industrial"
    AGRI_LAND = "agricultural_land"
    RESI_LAND = "residential_land"
    COMM_LAND = "commercial_land"
    MIXED_USE = "mixed_use"


class ListingStatus(str, enum.Enum):
    DRAFT = "draft"
    PENDING = "pending_approval"
    PUBLISHED = "published"
    REJECTED = "rejected"
    SUSPENDED = "suspended"
    SOLD = "sold"
    RENTED = "rented"
    ARCHIVED = "archived"


class ListingType(str, enum.Enum):
    SALE = "sale"
    RENT = "rent"


class Property(Base):
    __tablename__ = "properties"

    id = Column(Integer, primary_key=True)
    reference = Column(String(20), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    category = Column(Enum(PropertyCategory), nullable=False)
    listing_type = Column(Enum(ListingType), nullable=False)
    price = Column(Numeric(14, 2), nullable=False)
    county = Column(String(100), index=True)
    town = Column(String(100), index=True)
    neighbourhood = Column(String(150))
    latitude = Column(Float)
    longitude = Column(Float)
    size_sqm = Column(Numeric(10, 2))
    land_size = Column(Numeric(12, 2))
    bedrooms = Column(Integer)
    bathrooms = Column(Integer)
    amenities = Column(String(500))  # comma-separated
    video_url = Column(String(500))
    virtual_tour_url = Column(String(500))
    owner_id = Column(ForeignKey("users.id"), nullable=False, index=True)
    status = Column(Enum(ListingStatus), default=ListingStatus.DRAFT, index=True)
    is_featured = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    owner = relationship("User", back_populates="properties")
    images = relationship(
        "PropertyImage", back_populates="property",
        order_by="PropertyImage.sort_order", lazy="selectin",
    )


class PropertyImage(Base):
    __tablename__ = "property_images"
    id = Column(Integer, primary_key=True)
    property_id = Column(ForeignKey("properties.id", ondelete="CASCADE"), index=True)
    url = Column(String(500), nullable=False)
    sort_order = Column(Integer, default=0)
    property = relationship("Property", back_populates="images")