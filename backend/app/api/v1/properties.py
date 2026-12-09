import random
import string
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user, require_roles
from app.core.security import decode_token
from app.models.property import (
    ListingStatus, ListingType, Property, PropertyCategory, PropertyImage,
)
from app.models.user import User, UserRole
from app.schemas.property import PropertyCreate, PropertyImageOut, PropertyOut
from app.services import storage

router = APIRouter(prefix="/properties", tags=["properties"])

optional_bearer = HTTPBearer(auto_error=False)

MAX_IMAGES = 10
MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_VIDEO_BYTES = 50 * 1024 * 1024
# Adding media to a published listing sends it back for admin review
REAPPROVE_ON_MEDIA_CHANGE = True

# Kenya's bounding box with a small margin. Catches swapped or mistyped coordinates.
KENYA_LAT = (-4.9, 5.2)
KENYA_LNG = (33.8, 42.1)


def gen_ref() -> str:
    return "NAT-" + "".join(random.choices(string.ascii_uppercase + string.digits, k=8))


def _check_kenya(lat: Optional[float], lng: Optional[float]) -> None:
    if lat is None and lng is None:
        return
    if lat is None or lng is None:
        raise HTTPException(400, "Enter both latitude and longitude, or neither")
    if not (KENYA_LAT[0] <= lat <= KENYA_LAT[1] and KENYA_LNG[0] <= lng <= KENYA_LNG[1]):
        raise HTTPException(
            400,
            "That point is outside Kenya. Latitude should be between -4.9 and 5.2 and "
            "longitude between 33.8 and 42.1. Check that they are not swapped.",
        )


def get_optional_user(
    creds: Optional[HTTPAuthorizationCredentials] = Depends(optional_bearer),
    db: Session = Depends(get_db),
) -> Optional[User]:
    """Returns the signed-in user if a valid access token is sent, otherwise None."""
    if not creds:
        return None
    user_id = decode_token(creds.credentials, expected_type="access")
    if not user_id:
        return None
    try:
        user = db.get(User, int(user_id))
    except (TypeError, ValueError):
        return None
    return user if user and user.is_active else None


def _is_admin(user: User) -> bool:
    return any(r.name == UserRole.ADMIN.value for r in user.roles)


def _owned(db: Session, prop_id: int, user: User) -> Property:
    prop = db.get(Property, prop_id)
    if not prop or prop.owner_id != user.id:
        raise HTTPException(404, "Property not found")
    return prop


def _after_media_added(prop: Property) -> None:
    if REAPPROVE_ON_MEDIA_CHANGE and prop.status == ListingStatus.PUBLISHED:
        prop.status = ListingStatus.PENDING


# ---------------------------------------------------------------- search
@router.get("", response_model=list[PropertyOut])
def search_properties(
    response: Response,
    db: Session = Depends(get_db),
    q: Optional[str] = None,
    category: Optional[PropertyCategory] = None,
    listing_type: Optional[ListingType] = None,
    county: Optional[str] = None,
    town: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    bedrooms: Optional[int] = None,
    featured: Optional[bool] = None,
    sort: str = "newest",
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
):
    query = db.query(Property).filter(Property.status == ListingStatus.PUBLISHED)
    if q:
        like = f"%{q}%"
        query = query.filter(
            (Property.title.ilike(like)) | (Property.town.ilike(like))
            | (Property.county.ilike(like))
        )
    if category:
        query = query.filter(Property.category == category)
    if listing_type:
        query = query.filter(Property.listing_type == listing_type)
    if county:
        query = query.filter(func.lower(Property.county) == county.strip().lower())
    if town:
        query = query.filter(func.lower(Property.town) == town.strip().lower())
    if min_price is not None:
        query = query.filter(Property.price >= min_price)
    if max_price is not None:
        query = query.filter(Property.price <= max_price)
    if bedrooms is not None:
        query = query.filter(Property.bedrooms >= bedrooms)
    if featured is not None:
        query = query.filter(Property.is_featured.is_(featured))

    # Total matches, used by the Marketplace page for pagination
    response.headers["X-Total-Count"] = str(query.count())

    sort_map = {
        "price_asc": Property.price.asc(),
        "price_desc": Property.price.desc(),
        "newest": Property.created_at.desc(),
    }
    query = query.order_by(sort_map.get(sort, Property.created_at.desc()))
    return query.offset((page - 1) * page_size).limit(page_size).all()


# Owner's own listings (any status). Must be declared before "/{prop_id}".
@router.get("/mine", response_model=list[PropertyOut])
def my_properties(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(Property)
        .filter(Property.owner_id == user.id)
        .order_by(Property.created_at.desc())
        .all()
    )


# Map discovery. Must be declared before "/{prop_id}".
@router.get("/map/search")
def map_search(
    sw_lat: float,
    sw_lng: float,
    ne_lat: float,
    ne_lng: float,
    category: Optional[PropertyCategory] = None,
    listing_type: Optional[ListingType] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    bedrooms: Optional[int] = None,
    limit: int = Query(500, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    query = db.query(Property).filter(
        Property.status == ListingStatus.PUBLISHED,
        Property.latitude.isnot(None),
        Property.longitude.isnot(None),
        Property.latitude.between(sw_lat, ne_lat),
        Property.longitude.between(sw_lng, ne_lng),
    )
    if category:
        query = query.filter(Property.category == category)
    if listing_type:
        query = query.filter(Property.listing_type == listing_type)
    if min_price is not None:
        query = query.filter(Property.price >= min_price)
    if max_price is not None:
        query = query.filter(Property.price <= max_price)
    if bedrooms is not None:
        query = query.filter(Property.bedrooms >= bedrooms)
    return [
        {
            "id": p.id,
            "title": p.title,
            "price": float(p.price),
            "lat": p.latitude,
            "lng": p.longitude,
            "type": p.listing_type.value if p.listing_type else None,
            "category": p.category.value if p.category else None,
            "town": p.town,
            "county": p.county,
            "bedrooms": p.bedrooms,
            "bathrooms": p.bathrooms,
            "cover": p.images[0].url if p.images else None,
        }
        for p in query.order_by(Property.created_at.desc()).limit(limit).all()
    ]


# Public counts for the home and about pages. Must be declared before "/{prop_id}".
@router.get("/stats")
def listing_stats(db: Session = Depends(get_db)):
    published = Property.status == ListingStatus.PUBLISHED
    total = db.query(func.count(Property.id)).filter(published).scalar() or 0
    by_type = dict(
        db.query(Property.listing_type, func.count(Property.id))
        .filter(published).group_by(Property.listing_type).all()
    )
    by_cat = (
        db.query(Property.category, func.count(Property.id))
        .filter(published).group_by(Property.category).all()
    )
    locations = db.query(func.count(func.distinct(Property.town))).filter(
        published, Property.town.isnot(None)).scalar() or 0
    towns = (
        db.query(Property.town, func.count(Property.id))
        .filter(published, Property.town.isnot(None))
        .group_by(Property.town)
        .order_by(func.count(Property.id).desc())
        .limit(8).all()
    )
    return {
        "total": total,
        "for_sale": by_type.get(ListingType.SALE, 0),
        "for_rent": by_type.get(ListingType.RENT, 0),
        "locations": locations,
        "categories": {c.value: n for c, n in by_cat},
        "top_towns": [{"town": t, "count": n} for t, n in towns],
    }


# ----------------------------------------------------------- single item
@router.get("/{prop_id}", response_model=PropertyOut)
def get_property(
    prop_id: int,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_optional_user),
):
    prop = db.get(Property, prop_id)
    if not prop:
        raise HTTPException(404, "Property not found")
    if prop.status != ListingStatus.PUBLISHED:
        # Unpublished listings are visible only to their owner or an admin
        if not user or (prop.owner_id != user.id and not _is_admin(user)):
            raise HTTPException(404, "Property not found")
    return prop


@router.post("", response_model=PropertyOut, status_code=201)
def create_property(
    payload: PropertyCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(UserRole.LANDLORD, UserRole.OWNER,
                                        UserRole.AGENT, UserRole.AGENCY,
                                        UserRole.DEVELOPER)),
):
    _check_kenya(payload.latitude, payload.longitude)
    prop = Property(
        reference=gen_ref(),
        owner_id=user.id,
        status=ListingStatus.PENDING,
        amenities=",".join(payload.amenities),
        **payload.model_dump(exclude={"amenities"}),
    )
    db.add(prop)
    db.commit()
    db.refresh(prop)
    return prop


@router.put("/{prop_id}", response_model=PropertyOut)
def update_property(
    prop_id: int,
    payload: PropertyCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    prop = _owned(db, prop_id, user)
    _check_kenya(payload.latitude, payload.longitude)
    for k, v in payload.model_dump(exclude={"amenities"}).items():
        setattr(prop, k, v)
    prop.amenities = ",".join(payload.amenities)
    prop.status = ListingStatus.PENDING  # re-approval after edit
    db.commit()
    db.refresh(prop)
    return prop


class LocationIn(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


@router.patch("/{prop_id}/location", response_model=PropertyOut)
def set_location(
    prop_id: int,
    payload: LocationIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    prop = _owned(db, prop_id, user)
    _check_kenya(payload.latitude, payload.longitude)
    moved = (
        prop.latitude is not None and prop.longitude is not None
        and (abs(prop.latitude - payload.latitude) > 0.0005
             or abs(prop.longitude - payload.longitude) > 0.0005)
    )
    prop.latitude = payload.latitude
    prop.longitude = payload.longitude
    if moved and prop.status == ListingStatus.PUBLISHED:
        prop.status = ListingStatus.PENDING  # moving an approved pin needs a new review
    db.commit()
    db.refresh(prop)
    return prop


@router.delete("/{prop_id}", status_code=204)
def delete_property(
    prop_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    prop = _owned(db, prop_id, user)
    urls = [i.url for i in prop.images] + [prop.video_url]
    try:
        for img in list(prop.images):
            db.delete(img)
        db.delete(prop)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            409,
            "Property has enquiries, viewings or leases attached and cannot be deleted",
        ) from None
    for u in urls:  # remove the files only after the database delete succeeded
        storage.delete(u)


# ------------------------------------------------------------------ media
@router.post("/{prop_id}/images", response_model=list[PropertyImageOut], status_code=201)
async def upload_images(
    prop_id: int,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    prop = _owned(db, prop_id, user)
    existing = list(prop.images)
    if len(existing) + len(files) > MAX_IMAGES:
        raise HTTPException(400, f"A listing can have at most {MAX_IMAGES} photos")

    staged: list[tuple[bytes, str]] = []
    for f in files:
        data = await f.read(MAX_IMAGE_BYTES + 1)
        if len(data) > MAX_IMAGE_BYTES:
            raise HTTPException(413, f"{f.filename}: larger than {MAX_IMAGE_BYTES // (1024 * 1024)} MB")
        info = storage.sniff(data)
        if not info or info[0] != "image":
            raise HTTPException(400, f"{f.filename}: only JPG, PNG or WebP images are allowed")
        staged.append((data, info[1]))

    next_order = max([i.sort_order or 0 for i in existing], default=-1) + 1
    saved_urls: list[str] = []
    created: list[PropertyImage] = []
    try:
        for n, (data, ext) in enumerate(staged):
            url = storage.save(data, ext)
            saved_urls.append(url)
            img = PropertyImage(property_id=prop.id, url=url, sort_order=next_order + n)
            db.add(img)
            created.append(img)
        _after_media_added(prop)
        db.commit()
    except Exception:
        db.rollback()
        for u in saved_urls:
            storage.delete(u)
        raise
    for img in created:
        db.refresh(img)
    return created


@router.delete("/{prop_id}/images/{image_id}", status_code=204)
def delete_image(
    prop_id: int,
    image_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    prop = _owned(db, prop_id, user)
    img = db.query(PropertyImage).filter(
        PropertyImage.id == image_id, PropertyImage.property_id == prop.id).first()
    if not img:
        raise HTTPException(404, "Image not found")
    url = img.url
    db.delete(img)
    db.commit()
    storage.delete(url)


@router.post("/{prop_id}/video", response_model=PropertyOut)
async def upload_video(
    prop_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    prop = _owned(db, prop_id, user)
    data = await file.read(MAX_VIDEO_BYTES + 1)
    if len(data) > MAX_VIDEO_BYTES:
        raise HTTPException(413, f"Video is larger than {MAX_VIDEO_BYTES // (1024 * 1024)} MB")
    info = storage.sniff(data)
    if not info or info[0] != "video":
        raise HTTPException(400, "Only MP4, MOV or WebM videos are allowed")

    new_url = storage.save(data, info[1])
    old_url = prop.video_url
    try:
        prop.video_url = new_url
        _after_media_added(prop)
        db.commit()
    except Exception:
        db.rollback()
        storage.delete(new_url)
        raise
    storage.delete(old_url)
    db.refresh(prop)
    return prop


@router.delete("/{prop_id}/video", status_code=204)
def delete_video(
    prop_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    prop = _owned(db, prop_id, user)
    old_url = prop.video_url
    prop.video_url = None
    db.commit()
    storage.delete(old_url)