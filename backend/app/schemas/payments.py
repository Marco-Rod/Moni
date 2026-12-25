import uuid
from datetime import date
from decimal import Decimal
from typing import Annotated, Self

from pydantic import BaseModel, ConfigDict, Field

from app.models import Debt, DebtPayment
from app.schemas.debts import DebtOut
from app.schemas.types import EmptyToNone, IsoDate, PositiveMoney, Text


class PaymentCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    request_id: uuid.UUID = Field(
        description="Identificador que genera la pantalla. Repetirlo no registra otro abono."
    )
    amount: PositiveMoney
    paid_on: IsoDate
    notes: Annotated[Text | None, EmptyToNone] = None


class PaymentUpdate(BaseModel):
    """Solo cambian los campos enviados."""

    model_config = ConfigDict(extra="forbid")

    # Los valores por defecto nunca se guardan: se descartan con `exclude_unset`.
    amount: PositiveMoney = Field(default_factory=Decimal)
    paid_on: IsoDate = Field(default=date.min)
    notes: Annotated[Text | None, EmptyToNone] = None


class PaymentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    amount: Decimal
    paid_on: date
    notes: str | None


class PaymentListOut(BaseModel):
    items: list[PaymentOut]
    total: Decimal = Field(description="Suma de los abonos.")


class PaymentSavedOut(BaseModel):
    payment: PaymentOut
    debt: DebtOut = Field(description="La deuda con su saldo nuevo.")

    @classmethod
    def from_saved(cls, saved: tuple[DebtPayment, Debt], today: date) -> Self:
        payment, debt = saved
        return cls(payment=PaymentOut.model_validate(payment), debt=DebtOut.from_debt(debt, today))
