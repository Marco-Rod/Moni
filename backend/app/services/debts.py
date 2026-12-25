import uuid
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import CreditorInstitution, Debt
from app.services.errors import InvalidFieldError, NotFoundError


def get_debt(db: Session, user_id: uuid.UUID, debt_id: uuid.UUID) -> Debt:
    debt = db.scalar(select(Debt).where(Debt.id == debt_id, Debt.user_id == user_id))
    if debt is None:
        raise NotFoundError("No se encontró la deuda.")
    return debt


def create_debt(db: Session, user_id: uuid.UUID, values: dict[str, Any]) -> Debt:
    debt = Debt(user_id=user_id)
    _apply(db, debt, values)
    db.add(debt)
    return _save(db, debt)


def update_debt(
    db: Session, user_id: uuid.UUID, debt_id: uuid.UUID, values: dict[str, Any]
) -> Debt:
    debt = get_debt(db, user_id, debt_id)
    _apply(db, debt, values)
    return _save(db, debt)


def delete_debt(db: Session, user_id: uuid.UUID, debt_id: uuid.UUID) -> None:
    db.delete(get_debt(db, user_id, debt_id))
    db.commit()


def _save(db: Session, debt: Debt) -> Debt:
    db.commit()
    db.refresh(debt)  # Importes con la escala de la base y acreedor actualizado.
    return debt


def _apply(db: Session, debt: Debt, values: dict[str, Any]) -> None:
    institution_id, custom_creditor = _resolve_creditor(db, debt, values)
    for field, value in values.items():
        setattr(debt, field, value)
    debt.institution_id, debt.custom_creditor = institution_id, custom_creditor


def _resolve_creditor(
    db: Session, debt: Debt, values: dict[str, Any]
) -> tuple[uuid.UUID | None, str | None]:
    """Exactamente un acreedor: el que llega reemplaza al anterior."""
    institution_id, custom_creditor = values.get("institution_id"), values.get("custom_creditor")
    if institution_id and custom_creditor:
        raise InvalidFieldError("creditor", "Elige una institución o escribe otro acreedor.")
    if institution_id:
        if db.get(CreditorInstitution, institution_id) is None:
            raise InvalidFieldError("institution_id", "La institución no está en el catálogo.")
        return institution_id, None
    if custom_creditor:
        return None, custom_creditor
    # Sin acreedor nuevo se conserva el actual, salvo que se haya vaciado.
    current = (
        None if "institution_id" in values else debt.institution_id,
        None if "custom_creditor" in values else debt.custom_creditor,
    )
    if current == (None, None):
        raise InvalidFieldError("creditor", "Este campo es obligatorio.")
    return current
