import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.engine import make_url

from app.core.config import settings
from app.core.database import Base, engine
from app.api.v1.router import api_router
from app.services.storage import UPLOAD_DIR
import app.models  # noqa: F401  (register all models)

logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Shows which DB host is in use (no password) so you can verify in the logs.
    url = make_url(settings.DATABASE_URL)
    logger.info("Database host: %s, db: %s", url.host, url.database)

    # Auto-create tables; switch to Alembic migrations for real production use.
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="NATIIR API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Total-Count"],
)

app.include_router(api_router, prefix=settings.API_V1_PREFIX)

# Locally stored uploads (property photos and videos)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


@app.get("/health")
def health():
    return {"status": "ok", "service": settings.PROJECT_NAME}