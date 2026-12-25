import unicodedata

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import CreditorInstitution


def _alphabetical(name: str) -> str:
    """Ignora acentos y mayúsculas, sin depender de la configuración regional de la base."""
    decomposed = unicodedata.normalize("NFKD", name.casefold())
    return "".join(c for c in decomposed if not unicodedata.combining(c))


def list_institutions(db: Session) -> list[CreditorInstitution]:
    institutions = db.scalars(select(CreditorInstitution))
    return sorted(institutions, key=lambda i: _alphabetical(i.name))
