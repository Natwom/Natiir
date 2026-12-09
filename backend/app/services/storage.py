import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]  # .../backend
UPLOAD_DIR = BASE_DIR / "uploads"
PROPS_DIR = UPLOAD_DIR / "properties"
URL_PREFIX = "/uploads/properties/"

_VIDEO_BRANDS = {b"isom", b"iso2", b"mp41", b"mp42", b"avc1", b"M4V ", b"qt  "}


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


def save(data: bytes, ext: str) -> str:
    """Write the file to disk and return its public URL path."""
    try:
        PROPS_DIR.mkdir(parents=True, exist_ok=True)
        name = secrets.token_hex(16) + ext
        (PROPS_DIR / name).write_bytes(data)
    except OSError as e:
        raise StorageError("Could not save the file") from e
    return URL_PREFIX + name


def delete(url: str | None) -> bool:
    """Best-effort delete of a file we saved. Never raises."""
    if not url or not url.startswith(URL_PREFIX):
        return False
    name = url[len(URL_PREFIX):]
    if not name or "/" in name or "\\" in name or name.startswith("."):
        return False
    try:
        (PROPS_DIR / name).unlink(missing_ok=True)
        return True
    except OSError:
        return False