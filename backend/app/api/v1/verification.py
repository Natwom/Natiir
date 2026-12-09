from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.billing import Organisation
from app.models.property import Property
from app.models.user import User
from app.models.verification import VerificationCase, VerificationStatus

router = APIRouter(prefix="/verification", tags=["verification"])

SUBJECT_TYPES = {"user", "agent", "agency", "property"}


def _owns_subject(db: Session, user: User, subject_type: str, subject_id: int) -> bool:
    if subject_type in ("user", "agent"):
        return subject_id == user.id
    if subject_type == "property":
        prop = db.get(Property, subject_id)
        return bool(prop and prop.owner_id == user.id)
    org = db.get(Organisation, subject_id)  # agency: subject_id is the organisation id
    return bool(org and org.owner_id == user.id)


@router.post("/apply", status_code=201)
def apply(subject_type: str, subject_id: int, db: Session = Depends(get_db),
          user: User = Depends(get_current_user)):
    if subject_type not in SUBJECT_TYPES:
        raise HTTPException(400, f"subject_type must be one of {sorted(SUBJECT_TYPES)}")
    if not _owns_subject(db, user, subject_type, subject_id):
        raise HTTPException(403, "You can only apply for verification of your own account or assets")
    existing = db.query(VerificationCase).filter(
        VerificationCase.subject_type == subject_type,
        VerificationCase.subject_id == subject_id,
        VerificationCase.status.in_([VerificationStatus.PENDING,
                                     VerificationStatus.UNDER_REVIEW,
                                     VerificationStatus.VERIFIED]),
    ).first()
    if existing:
        raise HTTPException(409, "A verification case already exists")
    case = VerificationCase(subject_type=subject_type, subject_id=subject_id,
                            status=VerificationStatus.PENDING, submitted_by=user.id)
    db.add(case)
    db.commit()
    return {"case_id": case.id, "status": case.status.value}


@router.get("/mine")
def my_cases(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = (db.query(VerificationCase).filter(VerificationCase.submitted_by == user.id)
            .order_by(VerificationCase.created_at.desc()).all())
    return [{"id": c.id, "subject_type": c.subject_type, "subject_id": c.subject_id,
             "status": c.status.value, "review_notes": c.review_notes,
             "created_at": c.created_at} for c in rows]