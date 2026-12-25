"""Consulta de deudas: estado, orden, filtros y total.

Se resuelve en Python sobre las deudas de una persona, que son pocas. Así la búsqueda ignora
acentos sin depender de extensiones ni de la configuración regional de la base.
"""

import enum
import uuid
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Debt
from app.services.text import normalize


class DebtStatus(enum.StrEnum):
    ACTIVE = "active"
    OVERDUE = "overdue"
    SETTLED = "settled"


class DebtSort(enum.StrEnum):
    DEFAULT = "default"
    BALANCE_ASC = "balance_asc"
    BALANCE_DESC = "balance_desc"
    DUE_DATE_ASC = "due_date_asc"
    DUE_DATE_DESC = "due_date_desc"


@dataclass(frozen=True)
class DebtQuery:
    search: str | None = None
    creditor_id: uuid.UUID | None = None
    custom_creditor_name: str | None = None
    status: DebtStatus | None = None
    sort: DebtSort = DebtSort.DEFAULT

    @property
    def is_filtered(self) -> bool:
        return any((self.search, self.creditor_id, self.custom_creditor_name, self.status))


@dataclass(frozen=True)
class DebtList:
    items: list[Debt]
    total: Decimal
    filtered: bool
    has_debts: bool


def debt_status(debt: Debt, today: date) -> DebtStatus:
    if debt.current_balance == 0:
        return DebtStatus.SETTLED
    overdue = debt.due_date is not None and debt.due_date < today
    return DebtStatus.OVERDUE if overdue else DebtStatus.ACTIVE


def list_debts(db: Session, user_id: uuid.UUID, query: DebtQuery, today: date) -> DebtList:
    # El orden de captura desempata; los demás criterios se aplican encima.
    rows = db.scalars(
        select(Debt).where(Debt.user_id == user_id).order_by(Debt.created_at, Debt.id)
    )
    return select_debts(rows.all(), query, today)


def select_debts(debts: Sequence[Debt], query: DebtQuery, today: date) -> DebtList:
    items = _sort([d for d in debts if _matches(d, query, today)], query.sort, today)
    return DebtList(
        items=items,
        total=sum((d.current_balance for d in items), Decimal("0.00")),
        filtered=query.is_filtered,
        has_debts=bool(debts),
    )


def _matches(debt: Debt, query: DebtQuery, today: date) -> bool:
    if query.creditor_id and debt.creditor_id != query.creditor_id:
        return False
    if query.custom_creditor_name and (
        normalize(debt.custom_creditor_name or "") != normalize(query.custom_creditor_name)
    ):
        return False
    status = debt_status(debt, today)
    # Las liquidadas solo aparecen cuando se piden.
    if status is not query.status and (query.status or status is DebtStatus.SETTLED):
        return False
    if query.search:
        text = normalize(query.search)
        searchable = (debt.creditor, debt.name, debt.description)
        return any(text in normalize(value) for value in searchable if value)
    return True


def _sort(debts: list[Debt], sort: DebtSort, today: date) -> list[Debt]:
    if sort is DebtSort.DEFAULT:

        def group(debt: Debt) -> int:
            if debt_status(debt, today) is DebtStatus.OVERDUE:
                return 2
            return 0 if debt.due_date is None else 1

        return sorted(debts, key=lambda d: (group(d), d.due_date or date.min))

    descending = sort in (DebtSort.BALANCE_DESC, DebtSort.DUE_DATE_DESC)
    if sort in (DebtSort.BALANCE_ASC, DebtSort.BALANCE_DESC):
        return sorted(debts, key=lambda d: d.current_balance, reverse=descending)
    # Las deudas sin fecha límite van siempre al final, en ambos sentidos.
    dated = [d for d in debts if d.due_date is not None]
    undated = [d for d in debts if d.due_date is None]
    return sorted(dated, key=lambda d: d.due_date or date.min, reverse=descending) + undated
