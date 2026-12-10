import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.engine import make_url

from app.core.config import settings
from app.core.database import Base, engine
from app.api.v1.router import api_router
from app.services import storage
from app.services.storage import UPLOAD_DIR, StorageError
import app.models  # noqa: F401  (register all models)

logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Shows which DB host is in use (no password) so you can verify in the logs.
    url = make_url(settings.DATABASE_URL)
    logger.info("Database host: %s, db: %s", url.host, url.database)
    logger.info(
        "Upload storage: %s",
        f"Cloudinary ({settings.CLOUDINARY_CLOUD_NAME})"
        if storage.CLOUDINARY_ENABLED
        else "LOCAL DISK (files are lost on every deploy)",
    )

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


@app.exception_handler(StorageError)
async def storage_error_handler(request: Request, exc: StorageError):
    # Log the real cause (e.g. a Cloudinary auth error) but keep the response generic.
    logger.error("Storage error: %s | cause: %r", exc, exc.__cause__)
    return JSONResponse(
        status_code=502,
        content={"detail": "Could not store the file. Please try again."},
    )


app.include_router(api_router, prefix=settings.API_V1_PREFIX)

# Locally stored uploads (property photos and videos)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


@app.get("/health")
def health():
    return {"status": "ok", "service": settings.PROJECT_NAME}