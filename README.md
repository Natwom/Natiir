# NATIIR

Connecting People. Properties. Possibilities.

## Quick start

# 1. Database
docker compose up -d db

# 2. Backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head   # or let FastAPI auto-create tables in dev
uvicorn app.main:app --reload

# 3. Frontend (port 5173)
cd ../frontend && npm install && npm run dev

# 4. Admin (port 5174)
cd ../admin && npm install && npm run dev

## Create the first administrator
python - &lt;&lt;'EOF'
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.user import User, Role
db = SessionLocal()
admin = User(email="admin@natiir.com", full_name="Platform Admin",
             hashed_password=hash_password("ChangeMe123!"))
admin.roles.append(Role(name="admin"))
db.add(admin); db.commit()
EOF

## M-Pesa
Sandbox mode runs without credentials. For live Daraja, fill MPESA_* in .env.

## Testing
cd backend && pytest -v