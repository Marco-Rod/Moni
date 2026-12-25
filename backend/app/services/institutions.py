from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import CreditorInstitution
from app.services.text import normalize


def list_institutions(db: Session) -> list[CreditorInstitution]:
    institutions = db.scalars(select(CreditorInstitution))
    return sorted(institutions, key=lambda i: normalize(i.name))
