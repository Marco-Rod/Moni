import uuid
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import CreditorInstitution, Debt
from app.services.errors import InvalidFieldError, NotFoundError


def get_debt(db: Session, user_id: uuid.UUID, debt_id: uuid.UUID, *, lock: bool = False) -> Debt:
    """Con `lock`, nadie más puede cambiar la deuda ni su saldo hasta terminar la transacción."""
    query = select(Debt).where(Debt.id == debt_id, Debt.user_id == user_id)
    if lock:
        query = query.with_for_update(of=Debt).execution_options(populate_existing=True)
    debt = db.scalar(query)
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
    debt = get_debt(db, user_id, debt_id, lock=True)
    _apply(db, debt, values)
    return _save(db, debt)


def delete_debt(db: Session, user_id: uuid.UUID, debt_id: uuid.UUID) -> None:
    db.delete(get_debt(db, user_id, debt_id, lock=True))
    db.commit()


def _save(db: Session, debt: Debt) -> Debt:
    db.flush()
    db.refresh(debt)  # Importes con la escala de la base y acreedor actualizado.
    db.commit()  # Al final: después de confirmar, otra petición podría eliminarla.
    return debt


def _apply(db: Session, debt: Debt, values: dict[str, Any]) -> None:
    creditor_id, custom_creditor_name = _resolve_creditor(db, debt, values)
    for field, value in values.items():
        setattr(debt, field, value)
    debt.creditor_id, debt.custom_creditor_name = creditor_id, custom_creditor_name


def _resolve_creditor(
    db: Session, debt: Debt, values: dict[str, Any]
) -> tuple[uuid.UUID | None, str | None]:
    """Exactamente un acreedor: el que llega reemplaza al anterior."""
    creditor_id, custom_creditor_name = (
        values.get("creditor_id"),
        values.get("custom_creditor_name"),
    )
    if creditor_id and custom_creditor_name:
        raise InvalidFieldError("creditor", "Elige una institución o escribe otro acreedor.")
    if creditor_id:
        if db.get(CreditorInstitution, creditor_id) is None:
            raise InvalidFieldError("creditor_id", "La institución no está en el catálogo.")
        return creditor_id, None
    if custom_creditor_name:
        return None, custom_creditor_name
    # Sin acreedor nuevo se conserva el actual, salvo que se haya vaciado.
    current = (
        None if "creditor_id" in values else debt.creditor_id,
        None if "custom_creditor_name" in values else debt.custom_creditor_name,
    )
    if current == (None, None):
        raise InvalidFieldError("creditor", "Este campo es obligatorio.")
    return current
