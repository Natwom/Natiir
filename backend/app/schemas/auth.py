from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class RegisterRequest(BaseModel):
    email: EmailStr
    phone: str | None = None
    password: str = Field(min_length=8, max_length=72)
    full_name: str = Field(min_length=1, max_length=255)
    roles: list[str] = Field(default_factory=lambda: ["buyer"])
    accept_terms: bool = False
    terms_version: str = ""

    @field_validator("phone", mode="before")
    @classmethod
    def blank_phone_to_none(cls, v):
        if isinstance(v, str):
            v = v.strip()
            return v or None
        return v

    @field_validator("roles")
    @classmethod
    def clean_roles(cls, v):
        cleaned = [r.strip().lower() for r in v if r and r.strip()]
        return cleaned or ["buyer"]


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    phone: str | None = None
    full_name: str
    roles: list[str]
    is_verified: bool

    @field_validator("roles", mode="before")
    @classmethod
    def roles_to_names(cls, v):
        # ORM gives Role objects; the API exposes plain role names
        return [r if isinstance(r, str) else r.name for r in (v or [])]