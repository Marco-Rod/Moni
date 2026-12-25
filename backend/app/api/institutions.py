from fastapi import APIRouter

from app.api.deps import DbSession
from app.models import CreditorInstitution
from app.schemas.institutions import InstitutionOut
from app.services.institutions import list_institutions

router = APIRouter(prefix="/creditor-institutions", tags=["creditor-institutions"])


@router.get("", response_model=list[InstitutionOut])
def get_institutions(db: DbSession) -> list[CreditorInstitution]:
    return list_institutions(db)
