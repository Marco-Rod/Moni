import uuid
from datetime import UTC, date, datetime
from decimal import Decimal

import pytest

from app.models import CreditorInstitution, Debt
from app.services.dates import date_in_mexico
from app.services.debt_list import DebtQuery, DebtSort, DebtStatus, debt_status, select_debts

TODAY = date(2026, 12, 25)
BANK = CreditorInstitution(id=uuid.UUID(int=1), code="bansi", name="Bansí")


def debt(name: str, balance: str, due: date | None = None, **fields: object) -> Debt:
    creditor = {} if "institution" in fields else {"custom_creditor_name": "Mamá"}
    return Debt(
        **{"name": name, "current_balance": Decimal(balance), "due_date": due, **creditor, **fields}
    )


DEBTS = [
    debt("vencida reciente", "30.10", date(2026, 12, 24)),
    debt("próxima", "10.20", date(2026, 12, 25)),
    debt("sin fecha", "20.30", description="Préstamo del COCHE"),
    debt("vencida antigua", "5.00", date(2025, 1, 1)),
    debt("lejana", "40.40", date(2027, 6, 1), institution=BANK, creditor_id=BANK.id),
]


def names(**query: object) -> list[str | None]:
    return [d.name for d in select_debts(DEBTS, DebtQuery(**query), TODAY).items]  # type: ignore[arg-type]


@pytest.mark.parametrize(
    ("due", "status"),
    [
        (None, DebtStatus.ACTIVE),
        (date(2026, 12, 25), DebtStatus.ACTIVE),
        (date(2026, 12, 26), DebtStatus.ACTIVE),
        (date(2026, 12, 24), DebtStatus.OVERDUE),
    ],
)
def test_estado(due: date | None, status: DebtStatus) -> None:
    assert debt_status(debt("x", "1", due), TODAY) is status


def test_con_saldo_cero_esta_liquidada_aunque_haya_vencido() -> None:
    settled = debt("x", "0.00", date(2026, 12, 1))
    assert debt_status(settled, TODAY) is DebtStatus.SETTLED
    assert select_debts([settled], DebtQuery(), TODAY).items == []
    assert select_debts([settled], DebtQuery(status=DebtStatus.SETTLED), TODAY).items == [settled]


def test_hoy_es_la_fecha_de_ciudad_de_mexico() -> None:
    assert date_in_mexico(datetime(2026, 12, 25, 5, 59, tzinfo=UTC)) == date(2026, 12, 24)
    assert date_in_mexico(datetime(2026, 12, 25, 6, 0, tzinfo=UTC)) == date(2026, 12, 25)


@pytest.mark.parametrize(
    ("sort", "expected"),
    [
        ("default", ["sin fecha", "próxima", "lejana", "vencida antigua", "vencida reciente"]),
        ("balance_asc", ["vencida antigua", "próxima", "sin fecha", "vencida reciente", "lejana"]),
        ("balance_desc", ["lejana", "vencida reciente", "sin fecha", "próxima", "vencida antigua"]),
        ("due_date_asc", ["vencida antigua", "vencida reciente", "próxima", "lejana", "sin fecha"]),
        (
            "due_date_desc",
            ["lejana", "próxima", "vencida reciente", "vencida antigua", "sin fecha"],
        ),
    ],
)
def test_orden(sort: str, expected: list[str]) -> None:
    assert names(sort=DebtSort(sort)) == expected


@pytest.mark.parametrize(
    ("query", "expected"),
    [
        ({"search": "MAMA"}, ["sin fecha", "próxima", "vencida antigua", "vencida reciente"]),
        ({"search": "bansi"}, ["lejana"]),
        ({"search": "Antígua"}, ["vencida antigua"]),
        ({"search": "coche"}, ["sin fecha"]),
        ({"search": "%"}, []),
        ({"creditor_id": BANK.id}, ["lejana"]),
        ({"custom_creditor_name": "mama"}, names(search="mamá")),
        ({"custom_creditor_name": "mam"}, []),
        ({"status": DebtStatus.OVERDUE}, ["vencida antigua", "vencida reciente"]),
        ({"status": DebtStatus.ACTIVE}, ["sin fecha", "próxima", "lejana"]),
        ({"status": DebtStatus.ACTIVE, "search": "mamá"}, ["sin fecha", "próxima"]),
    ],
)
def test_busqueda_y_filtros(query: dict[str, object], expected: list[str]) -> None:
    assert names(**query) == expected


def test_total_y_estados_vacios() -> None:
    everything = select_debts(DEBTS, DebtQuery(), TODAY)
    assert (everything.total, everything.filtered) == (Decimal("106.00"), False)
    overdue = select_debts(DEBTS, DebtQuery(status=DebtStatus.OVERDUE), TODAY)
    assert (overdue.total, overdue.filtered) == (Decimal("35.10"), True)
    no_match = select_debts(DEBTS, DebtQuery(search="nada"), TODAY)
    assert (no_match.items, no_match.total, no_match.has_debts) == ([], Decimal(0), True)
    assert not select_debts([], DebtQuery(), TODAY).has_debts
