import getpass
import sys

import app.models  # noqa: F401  (registers all models)
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.user import Role, User


def main():
    email = input("Admin email: ").strip().lower()
    full_name = input("Full name: ").strip() or "Administrator"
    password = getpass.getpass("Password (8-72 chars): ")
    if not 8 <= len(password) <= 72:
        sys.exit("Password must be between 8 and 72 characters")

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        role = db.query(Role).filter(Role.name == "admin").first()
        if not role:
            role = Role(name="admin")
            db.add(role)

        user = db.query(User).filter(User.email == email).first()
        if user:
            if role not in user.roles:
                user.roles.append(role)
            user.hashed_password = hash_password(password)
            user.is_active = True
            print(f"Updated existing user {email} and granted admin")
        else:
            user = User(
                email=email,
                full_name=full_name,
                hashed_password=hash_password(password),
                is_active=True,
                is_verified=True,
            )
            user.roles.append(role)
            db.add(user)
            print(f"Created admin {email}")
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    main()
