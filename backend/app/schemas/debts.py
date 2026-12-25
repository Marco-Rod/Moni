import uuid
from datetime import date
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.types import AnnualRate, EmptyToNone, IsoDate, PositiveMoney, ShortText, Text


class _DebtFields(BaseModel):
    # Rechaza campos desconocidos, incluidos `currency` y `user_id`.
    model_config = ConfigDict(extra="forbid")

    institution_id: uuid.UUID | None = None
    custom_creditor: Annotated[ShortText | None, EmptyToNone] = None
    name: Annotated[ShortText | None, EmptyToNone] = None
    description: Annotated[Text | None, EmptyToNone] = None
    original_amount: Annotated[PositiveMoney | None, EmptyToNone] = None
    acquired_on: Annotated[IsoDate | None, EmptyToNone] = None
    due_date: Annotated[IsoDate | None, EmptyToNone] = None
    annual_rate_pct: Annotated[AnnualRate | None, EmptyToNone] = None
    notes: Annotated[Text | None, EmptyToNone] = None


class DebtCreate(_DebtFields):
    current_balance: PositiveMoney


class DebtUpdate(_DebtFields):
    """Solo cambian los campos enviados; `null` vacía los opcionales."""

    # El valor por defecto nunca se guarda: se descarta con `exclude_unset`.
    current_balance: PositiveMoney = Field(default_factory=Decimal)


class DebtOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    creditor: str
    institution_id: uuid.UUID | None
    custom_creditor: str | None
    current_balance: Decimal
    currency: str
    name: str | None
    description: str | None
    original_amount: Decimal | None
    acquired_on: date | None
    due_date: date | None
    annual_rate_pct: Decimal | None
    notes: str | None
