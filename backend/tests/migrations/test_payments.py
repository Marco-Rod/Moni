import uuid
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from decimal import Decimal
from threading import Barrier
from typing import Any

import pytest
from alembic.config import Config
from sqlalchemy import Connection, Engine, text
from sqlalchemy.exc import DBAPIError
from sqlalchemy.orm import Session

from alembic import command
from app.services.debts import get_debt, update_debt
from app.services.errors import ConflictError, InvalidFieldError
from app.services.payments import create_payment, delete_payment
from app.services.users import LOCAL_USER_ID

DEBT = uuid.UUID(int=1)
TODAY = date(2026, 12, 25)


@pytest.fixture
def engine(migrated_connection: Connection, temporary_engine: Engine) -> Engine:
    """Base desechable: aquí sí se confirman las transacciones, para que compitan de verdad."""
    migrated_connection.execute(
        text(
            "INSERT INTO debts (id, user_id, custom_creditor_name, current_balance)"
            " VALUES (:debt, :user, 'Mamá', 100)"
        ),
        {"debt": DEBT, "user": LOCAL_USER_ID},
    )
    migrated_connection.commit()
    return temporary_engine


def pay(session: Session, amount: str, request_id: uuid.UUID | None = None) -> Any:
    values = {
        "request_id": request_id or uuid.uuid4(),
        "amount": Decimal(amount),
        "paid_on": TODAY,
        "notes": None,
    }
    return create_payment(session, LOCAL_USER_ID, DEBT, values, TODAY)


def at_once(engine: Engine, *actions: Callable[[Session], Any]) -> list[Any]:
    barrier = Barrier(len(actions))

    def run(action: Callable[[Session], Any]) -> Any:
        with Session(engine) as session:
            session.execute(text("SELECT 1"))
            barrier.wait()
            try:
                return action(session)
            except (ConflictError, InvalidFieldError) as error:
                return error

    with ThreadPoolExecutor(len(actions)) as pool:
        return list(pool.map(run, actions))


def state(engine: Engine) -> tuple[Decimal, Decimal]:
    with engine.connect() as connection:
        balance = connection.scalar(text("SELECT current_balance FROM debts"))
        paid = connection.scalar(text("SELECT coalesce(sum(amount), 0) FROM debt_payments"))
    return Decimal(balance), Decimal(paid)


def test_abonos_simultaneos_no_se_pierden(engine: Engine) -> None:
    at_once(engine, *[lambda s: pay(s, "10")] * 8)
    assert state(engine) == (Decimal(20), Decimal(80))


def test_abonos_simultaneos_no_exceden_el_saldo(engine: Engine) -> None:
    results = at_once(engine, *[lambda s: pay(s, "60")] * 4)
    assert sum(isinstance(r, InvalidFieldError) for r in results) == 3
    assert state(engine) == (Decimal(40), Decimal(60))


def test_la_misma_peticion_simultanea_abona_una_vez(engine: Engine) -> None:
    request_id = uuid.uuid4()
    results = at_once(engine, *[lambda s: pay(s, "100", request_id)[0].id] * 4)
    assert len(set(results)) == 1
    assert state(engine) == (Decimal(0), Decimal(100))


def test_editar_la_deuda_mientras_se_abona_no_pierde_el_abono(engine: Engine) -> None:
    at_once(
        engine,
        lambda s: update_debt(s, LOCAL_USER_ID, DEBT, {"notes": "x"}),
        lambda s: pay(s, "30"),
    )
    assert state(engine) == (Decimal(70), Decimal(30))


def test_un_cambio_guardado_no_falla_si_eliminan_la_deuda_enseguida(
    engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    with Session(engine) as session, engine.connect() as other:
        commit = session.commit

        def commit_and_delete() -> None:
            commit()
            other.execute(text("DELETE FROM debts"))
            other.commit()

        monkeypatch.setattr(session, "commit", commit_and_delete)
        session.expire_on_commit = False
        payment, debt = pay(session, "30")
        assert (payment.amount, debt.current_balance) == (30, 70)


def test_eliminar_el_mismo_abono_dos_veces_lo_devuelve_una(engine: Engine) -> None:
    with Session(engine) as session:
        payment = pay(session, "30")[0].id

    def remove(session: Session) -> None:
        delete_payment(session, LOCAL_USER_ID, DEBT, payment)

    with pytest.raises(Exception, match="No se encontró el abono"):
        at_once(engine, remove, remove)
    assert state(engine) == (Decimal(100), Decimal(0))


def test_abona_sobre_el_saldo_actual_y_no_el_que_ya_habia_leido(engine: Engine) -> None:
    with Session(engine) as first, Session(engine) as second:
        debt = get_debt(first, LOCAL_USER_ID, DEBT)
        assert debt.current_balance == 100
        pay(second, "30")
        pay(first, "30")
    assert state(engine) == (Decimal(40), Decimal(60))


@pytest.mark.parametrize(
    ("statements", "message"),
    [
        (
            [
                "INSERT INTO debt_payments (id, debt_id, request_id, amount, paid_on)"
                " VALUES (gen_random_uuid(), :debt, gen_random_uuid(), 5, '2026-01-01')"
            ],
            "hay abonos registrados",
        ),
        (["UPDATE debts SET current_balance = 0 WHERE id = :debt"], "hay deudas liquidadas"),
    ],
)
def test_revertir_se_detiene_si_perderia_datos(
    engine: Engine,
    migrated_connection: Connection,
    alembic_config: Config,
    statements: list[str],
    message: str,
) -> None:
    for statement in statements:
        migrated_connection.execute(text(statement), {"debt": DEBT})
    migrated_connection.commit()
    with pytest.raises(DBAPIError, match=message):
        command.downgrade(alembic_config, "0004")
    migrated_connection.rollback()
    assert migrated_connection.scalar(text("SELECT version_num FROM alembic_version")) == "0005"


def test_revertir_conserva_las_deudas(
    engine: Engine, migrated_connection: Connection, alembic_config: Config
) -> None:
    command.downgrade(alembic_config, "0004")
    assert migrated_connection.scalar(text("SELECT current_balance FROM debts")) == 100
    command.upgrade(alembic_config, "head")
    command.check(alembic_config)
