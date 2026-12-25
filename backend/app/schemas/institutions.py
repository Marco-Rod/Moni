import uuid

from pydantic import BaseModel, ConfigDict

from app.models import InstitutionKind


class InstitutionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    code: str
    name: str
    kind: InstitutionKind
