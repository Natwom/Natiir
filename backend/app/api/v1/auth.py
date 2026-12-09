from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.legal import TERMS_VERSION
from app.core.security import (
    hash_password, verify_password, create_access_token, create_refresh_token,
)
from app.models.user import User, Role, UserRole
from app.schemas.auth import RegisterRequest, LoginRequest, TokenResponse, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])

# Roles that can never be chosen at self-registration
PRIVILEGED_ROLES = {UserRole.ADMIN.value}


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if not payload.accept_terms:
        raise HTTPException(
            400, "You must accept the Terms and Conditions and the Privacy Policy to create an account")
    if payload.terms_version != TERMS_VERSION:
        raise HTTPException(
            409, "Our Terms were updated. Please refresh the page and try again.")

    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(400, "Email already registered")
    if payload.phone and db.query(User).filter(User.phone == payload.phone).first():
        raise HTTPException(400, "Phone number already registered")

    # Normalise and validate requested roles
    role_names: list[str] = []
    for r in payload.roles or []:
        name = r.value if isinstance(r, UserRole) else str(r).strip().lower()
        try:
            UserRole(name)
        except ValueError:
            raise HTTPException(400, f"Unknown role: {name}") from None
        if name in PRIVILEGED_ROLES:
            raise HTTPException(403, "This role cannot be self-assigned")
        if name not in role_names:
            role_names.append(name)

    user = User(
        email=payload.email,
        phone=payload.phone,
        full_name=payload.full_name,
        hashed_password=hash_password(payload.password),
        terms_accepted_at=datetime.utcnow(),
        terms_version=TERMS_VERSION,
    )
    for name in role_names:
        role = db.query(Role).filter(Role.name == name).first()
        if not role:
            role = Role(name=name)
            db.add(role)
        user.roles.append(role)

    db.add(user)
    db.commit()
    return TokenResponse(
        access_token=create_access_token(str(user.id)),
        refresh_token=create_refresh_token(str(user.id)),
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid credentials")
    if not user.is_active:
        raise HTTPException(403, "Account suspended")
    return TokenResponse(
        access_token=create_access_token(str(user.id)),
        refresh_token=create_refresh_token(str(user.id)),
    )


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user