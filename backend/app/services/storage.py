import io
import re
import secrets
from pathlib import Path

from app.core.config import settings

BASE_DIR = Path(__file__).resolve().parents[2]  # .../backend
UPLOAD_DIR = BASE_DIR / "uploads"
PROPS_DIR = UPLOAD_DIR / "properties"
URL_PREFIX = "/uploads/properties/"  # local-disk fallback and legacy files

_VIDEO_BRANDS = {b"isom", b"iso2", b"mp41", b"mp42", b"avc1", b"M4V ", b"qt  "}
_IMAGE_EXTS = {".jpg", ".png", ".webp"}

CLOUDINARY_ENABLED = bool(
    settings.CLOUDINARY_CLOUD_NAME
    and settings.CLOUDINARY_API_KEY
    and settings.CLOUDINARY_API_SECRET
)

if CLOUDINARY_ENABLED:
    import cloudinary
    import cloudinary.uploader

    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
        secure=True,
    )

# https://res.cloudinary.com/<cloud>/<image|video>/upload/v123/<public_id>.<ext>
_CLD_RE = re.compile(r"/(image|video)/upload/(?:v\d+/)?(.+)$")


class StorageError(Exception):
    pass


def sniff(data: bytes) -> tuple[str, str] | None:
    """Detect the real file kind from its first bytes. Returns (kind, extension) or None."""
    if data[:3] == b"\xff\xd8\xff":
        return "image", ".jpg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "image", ".png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image", ".webp"
    if data[4:8] == b"ftyp" and data[8:12] in _VIDEO_BRANDS:
        return "video", ".mov" if data[8:12] == b"qt  " else ".mp4"
    if data[:4] == b"\x1a\x45\xdf\xa3":
        return "video", ".webm"
    return None


# ------------------------------------------------------------- local disk
def _save_local(data: bytes, ext: str) -> str:
    try:
        PROPS_DIR.mkdir(parents=True, exist_ok=True)
        name = secrets.token_hex(16) + ext
        (PROPS_DIR / name).write_bytes(data)
    except OSError as e:
        raise StorageError("Could not save the file") from e
    return URL_PREFIX + name


def _delete_local(url: str) -> bool:
    name = url[len(URL_PREFIX):]
    if not name or "/" in name or "\\" in name or name.startswith("."):
        return False
    try:
        (PROPS_DIR / name).unlink(missing_ok=True)
        return True
    except OSError:
        return False


# -------------------------------------------------------------- cloudinary
def _save_cloudinary(data: bytes, ext: str) -> str:
    kind = "image" if ext in _IMAGE_EXTS else "video"
    public_id = secrets.token_hex(16)
    try:
        if kind == "video":
            # Chunked upload is the safe route for files up to 50 MB
            result = cloudinary.uploader.upload_large(
                io.BytesIO(data),
                resource_type="video",
                folder=settings.CLOUDINARY_FOLDER,
                public_id=public_id,
                chunk_size=6_000_000,
            )
        else:
            result = cloudinary.uploader.upload(
                io.BytesIO(data),
                resource_type="image",
                folder=settings.CLOUDINARY_FOLDER,
                public_id=public_id,
            )
    except Exception as e:
        raise StorageError("Could not upload the file") from e
    url = result.get("secure_url")
    if not url:
        raise StorageError("Upload did not return a URL")
    return url


def _delete_cloudinary(url: str) -> bool:
    if not url.startswith(f"https://res.cloudinary.com/{settings.CLOUDINARY_CLOUD_NAME}/"):
        return False
    m = _CLD_RE.search(url)
    if not m:
        return False
    resource_type, rest = m.group(1), m.group(2)
    last = rest.rsplit("/", 1)[-1]
    public_id = rest.rsplit(".", 1)[0] if "." in last else rest
    try:
        cloudinary.uploader.destroy(public_id, resource_type=resource_type, invalidate=True)
        return True
    except Exception:
        return False


# ------------------------------------------------------------ public API
def save(data: bytes, ext: str) -> str:
    """Store the file and return its public URL (Cloudinary https URL, or a /uploads path locally)."""
    if CLOUDINARY_ENABLED:
        return _save_cloudinary(data, ext)
    return _save_local(data, ext)


def delete(url: str | None) -> bool:
    """Best-effort delete of a file we saved. Never raises."""
    if not url:
        return False
    if url.startswith(URL_PREFIX):
        return _delete_local(url)
    if CLOUDINARY_ENABLED and url.startswith("https://res.cloudinary.com/"):
        return _delete_cloudinary(url)
    return False