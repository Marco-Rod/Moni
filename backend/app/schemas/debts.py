import uuid
from datetime import date
from decimal import Decimal
from typing import Annotated, Self

from pydantic import BaseModel, ConfigDict, Field

from app.models import Debt
from app.schemas.types import AnnualRate, EmptyToNone, IsoDate, PositiveMoney, ShortText, Text
from app.services.debt_list import DebtList, DebtQuery, DebtSort, DebtStatus, debt_status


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
    id: uuid.UUID
    status: DebtStatus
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

    @classmethod
    def from_debt(cls, debt: Debt, today: date) -> Self:
        fields = {name: getattr(debt, name) for name in cls.model_fields if name != "status"}
        return cls(status=debt_status(debt, today), **fields)


class DebtFilters(BaseModel):
    model_config = ConfigDict(extra="forbid")

    search: Annotated[Text | None, EmptyToNone] = None
    institution_id: Annotated[uuid.UUID | None, EmptyToNone] = None
    custom_creditor: Annotated[Text | None, EmptyToNone] = None
    status: Annotated[DebtStatus | None, EmptyToNone] = None
    sort: DebtSort = DebtSort.DEFAULT

    def to_query(self) -> DebtQuery:
        return DebtQuery(**self.model_dump())


class DebtListOut(BaseModel):
    items: list[DebtOut]
    total: Decimal = Field(description="Suma de los saldos de `items`.")
    filtered: bool = Field(description="Indica si `total` corresponde a resultados filtrados.")
    has_debts: bool = Field(description="Distingue «sin deudas» de «sin resultados».")

    @classmethod
    def from_list(cls, debts: DebtList, today: date) -> Self:
        return cls(
            items=[DebtOut.from_debt(d, today) for d in debts.items],
            total=debts.total,
            filtered=debts.filtered,
            has_debts=debts.has_debts,
        )
