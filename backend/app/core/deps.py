from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import decode_token
from app.models.user import User, UserRole

bearer = HTTPBearer()


def _role_value(role) -> str:
    return role.value if isinstance(role, UserRole) else str(role).lower()


def get_current_user(
    creds: HTTPAuthorizationCredentials = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    user_id = decode_token(creds.credentials, expected_type="access")
    if not user_id:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token")
    try:
        uid = int(user_id)
    except (TypeError, ValueError):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token") from None
    user = db.get(User, uid)
    if not user or not user.is_active:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Account inactive")
    return user


def require_roles(*roles: UserRole):
    allowed = {_role_value(r) for r in roles}

    def checker(user: User = Depends(get_current_user)) -> User:
        have = {r.name for r in user.roles}
        if UserRole.ADMIN.value in have:
            return user
        if not have & allowed:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Insufficient permissions")
        return user

    return checker


def require_admin(user: User = Depends(get_current_user)) -> User:
    have = {r.name for r in user.roles}
    if UserRole.ADMIN.value not in have:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Admin only")
    return user