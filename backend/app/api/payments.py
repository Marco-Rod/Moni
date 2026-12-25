import uuid

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession, Today
from app.schemas.payments import (
    PaymentCreate,
    PaymentListOut,
    PaymentOut,
    PaymentSavedOut,
    PaymentUpdate,
)
from app.services import payments

router = APIRouter(prefix="/debts/{debt_id}/payments", tags=["payments"])


@router.get("")
def read_all(debt_id: uuid.UUID, db: DbSession, user: CurrentUser) -> PaymentListOut:
    items, total = payments.list_payments(db, user.id, debt_id)
    return PaymentListOut(items=[PaymentOut.model_validate(p) for p in items], total=total)


@router.post("", status_code=status.HTTP_201_CREATED)
def create(
    debt_id: uuid.UUID, data: PaymentCreate, db: DbSession, user: CurrentUser, today: Today
) -> PaymentSavedOut:
    saved = payments.create_payment(db, user.id, debt_id, data.model_dump(), today)
    return PaymentSavedOut.from_saved(saved, today)


@router.patch("/{payment_id}")
def update(
    debt_id: uuid.UUID,
    payment_id: uuid.UUID,
    data: PaymentUpdate,
    db: DbSession,
    user: CurrentUser,
    today: Today,
) -> PaymentSavedOut:
    values = data.model_dump(exclude_unset=True)
    saved = payments.update_payment(db, user.id, debt_id, payment_id, values, today)
    return PaymentSavedOut.from_saved(saved, today)


@router.delete("/{payment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(debt_id: uuid.UUID, payment_id: uuid.UUID, db: DbSession, user: CurrentUser) -> None:
    payments.delete_payment(db, user.id, debt_id, payment_id)
