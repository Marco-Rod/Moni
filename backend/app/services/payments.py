"""Abonos: cada operación ajusta el saldo en la misma transacción, con la deuda bloqueada."""

import uuid
from datetime import date
from decimal import Decimal
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Debt, DebtPayment, DebtPaymentChange, PaymentChange
from app.services.debts import get_debt
from app.services.errors import ConflictError, InvalidFieldError, NotFoundError

MAX_BALANCE = Decimal("999999999999.99")  # Lo que cabe en NUMERIC(14, 2).


def list_payments(
    db: Session, user_id: uuid.UUID, debt_id: uuid.UUID
) -> tuple[list[DebtPayment], Decimal]:
    """Del más reciente al más antiguo, con su suma."""
    get_debt(db, user_id, debt_id)
    payments = db.scalars(
        select(DebtPayment)
        .where(DebtPayment.debt_id == debt_id)
        .order_by(DebtPayment.paid_on.desc(), DebtPayment.created_at.desc(), DebtPayment.id)
    ).all()
    return list(payments), sum((p.amount for p in payments), Decimal("0.00"))


def create_payment(
    db: Session, user_id: uuid.UUID, debt_id: uuid.UUID, values: dict[str, Any], today: date
) -> tuple[DebtPayment, Debt]:
    debt = get_debt(db, user_id, debt_id, lock=True)
    repeated = db.scalar(
        select(DebtPayment).where(
            DebtPayment.debt_id == debt.id, DebtPayment.request_id == values["request_id"]
        )
    )
    if repeated:
        if any(getattr(repeated, field) != value for field, value in values.items()):
            raise ConflictError(
                "Este abono ya se había guardado con otros datos. Corrígelo desde el historial."
            )
        return repeated, debt
    deleted = select(DebtPaymentChange.id).where(
        DebtPaymentChange.debt_id == debt.id,
        DebtPaymentChange.request_id == values["request_id"],
        DebtPaymentChange.change == PaymentChange.DELETED,
    )
    if db.scalar(deleted):
        raise ConflictError("Este abono ya se había guardado y después se eliminó.")
    if debt.current_balance == 0:
        raise ConflictError("Esta deuda ya está liquidada.")
    payment = DebtPayment(debt_id=debt.id, **values)
    _check_date(payment.paid_on, today)
    _set_balance(debt, debt.current_balance - payment.amount, limit=debt.current_balance)
    db.add(payment)
    return _save(db, payment, debt)


def update_payment(
    db: Session,
    user_id: uuid.UUID,
    debt_id: uuid.UUID,
    payment_id: uuid.UUID,
    values: dict[str, Any],
    today: date,
) -> tuple[DebtPayment, Debt]:
    debt, payment = _get_locked(db, user_id, debt_id, payment_id)
    changed = {f: v for f, v in values.items() if getattr(payment, f) != v}
    if not changed:
        return payment, debt
    if "paid_on" in changed:
        _check_date(changed["paid_on"], today)
    if "amount" in changed:
        limit = debt.current_balance + payment.amount
        _set_balance(debt, limit - changed["amount"], limit=limit)
    db.add(_trace(payment, PaymentChange.CORRECTED))
    for field, value in changed.items():
        setattr(payment, field, value)
    return _save(db, payment, debt)


def delete_payment(
    db: Session, user_id: uuid.UUID, debt_id: uuid.UUID, payment_id: uuid.UUID
) -> None:
    debt, payment = _get_locked(db, user_id, debt_id, payment_id)
    limit = debt.current_balance + payment.amount
    _set_balance(debt, limit, limit=limit)
    db.add(_trace(payment, PaymentChange.DELETED))
    db.delete(payment)
    db.commit()


def _get_locked(
    db: Session, user_id: uuid.UUID, debt_id: uuid.UUID, payment_id: uuid.UUID
) -> tuple[Debt, DebtPayment]:
    debt = get_debt(db, user_id, debt_id, lock=True)
    payment = db.scalar(
        select(DebtPayment)
        .where(DebtPayment.id == payment_id, DebtPayment.debt_id == debt.id)
        .execution_options(populate_existing=True)
    )
    if payment is None:
        raise NotFoundError("No se encontró el abono.")
    return debt, payment


def _set_balance(debt: Debt, balance: Decimal, *, limit: Decimal) -> None:
    """`limit` es lo máximo que puede valer el abono."""
    if balance < 0:
        raise InvalidFieldError("amount", f"No puede ser mayor que lo que debes: ${limit:,.2f}.")
    if balance > MAX_BALANCE:
        raise ConflictError("El saldo de la deuda quedaría demasiado grande.")
    debt.current_balance = balance


def _check_date(paid_on: date, today: date) -> None:
    if paid_on > today:
        raise InvalidFieldError("paid_on", "La fecha no puede ser futura.")


def _trace(payment: DebtPayment, change: PaymentChange) -> DebtPaymentChange:
    return DebtPaymentChange(
        debt_id=payment.debt_id,
        payment_id=payment.id,
        request_id=payment.request_id,
        change=change,
        amount=payment.amount,
        paid_on=payment.paid_on,
        notes=payment.notes,
    )


def _save(db: Session, payment: DebtPayment, debt: Debt) -> tuple[DebtPayment, Debt]:
    db.flush()
    db.refresh(payment)  # Importes con la escala de la base.
    db.refresh(debt)
    db.commit()  # Al final: después de confirmar, otra petición podría eliminarlos.
    return payment, debt
