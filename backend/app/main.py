from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.database import Base, engine
from app.api.v1.router import api_router
from app.services.storage import UPLOAD_DIR
import app.models  # noqa: F401  (register all models)

app = FastAPI(title="NATIIR API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Total-Count"],
)

# Auto-create tables for dev; use Alembic in production.
Base.metadata.create_all(bind=engine)

app.include_router(api_router, prefix=settings.API_V1_PREFIX)

# Locally stored uploads (property photos and videos)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


@app.get("/health")
def health():
    return {"status": "ok", "service": settings.PROJECT_NAME}