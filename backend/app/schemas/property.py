from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.property import ListingStatus, ListingType, PropertyCategory


class PropertyImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    url: str
    sort_order: int | None = 0


class PropertyCreate(BaseModel):
    title: str = Field(min_length=3, max_length=255)
    description: str | None = None
    category: PropertyCategory
    listing_type: ListingType
    price: Decimal = Field(gt=0)
    county: str
    town: str
    neighbourhood: str | None = None
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    size_sqm: Decimal | None = None
    land_size: Decimal | None = None
    bedrooms: int | None = Field(default=None, ge=0)
    bathrooms: int | None = Field(default=None, ge=0)
    amenities: list[str] = []
    virtual_tour_url: str | None = None


class PropertyOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reference: str
    title: str
    description: str | None
    category: PropertyCategory
    listing_type: ListingType
    price: Decimal
    county: str | None
    town: str | None
    neighbourhood: str | None
    latitude: float | None
    longitude: float | None
    size_sqm: Decimal | None = None
    land_size: Decimal | None = None
    bedrooms: int | None
    bathrooms: int | None
    amenities: str | None
    video_url: str | None = None
    virtual_tour_url: str | None = None
    status: ListingStatus
    is_featured: bool
    created_at: datetime | None = None
    images: list[PropertyImageOut] = []