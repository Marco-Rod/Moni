import uuid
from typing import Any

import pytest
from alembic.config import Config
from sqlalchemy import Connection, delete, inspect, text
from sqlalchemy.exc import DBAPIError, IntegrityError

from alembic import command
from app.models import CreditorInstitution
from app.services.users import LOCAL_USER_ID

BANK = uuid.UUID("d68afb9d-3ec3-5ca8-a0bb-9a07c887f1a3")
DEBT = uuid.UUID(int=1)


def structure(connection: Connection) -> dict[str, Any]:
    """Todo menos el orden de las columnas, que cambia al volver a agregar una."""
    inspector = inspect(connection)
    return {
        table: {
            "columns": sorted(
                (c["name"], str(c["type"]), c["nullable"], c["default"])
                for c in inspector.get_columns(table)
            ),
            "indexes": inspector.get_indexes(table),
            "foreign_keys": inspector.get_foreign_keys(table),
            "unique": inspector.get_unique_constraints(table),
            "checks": inspector.get_check_constraints(table),
            "primary_key": inspector.get_pk_constraint(table),
        }
        for table in sorted(inspector.get_table_names())
        if table != "alembic_version"
    }


@pytest.fixture
def before(migrated_connection: Connection, alembic_config: Config) -> Connection:
    """Base en la revisión 0003, con una deuda del catálogo y otra de «Otros»."""
    command.downgrade(alembic_config, "base")
    command.upgrade(alembic_config, "0003")
    migrated_connection.execute(
        text(
            "INSERT INTO debts (id, user_id, institution_id, custom_creditor, current_balance,"
            " currency) VALUES (:a, :user, :bank, NULL, 10.10, 'MXN'),"
            " (:b, :user, NULL, 'Mamá', 20.20, 'MXN')"
        ),
        {"a": DEBT, "b": uuid.UUID(int=2), "user": LOCAL_USER_ID, "bank": BANK},
    )
    migrated_connection.commit()
    return migrated_connection


def test_conserva_deudas_y_estructura_al_subir_y_bajar(
    before: Connection, alembic_config: Config
) -> None:
    original = structure(before)
    old = "SELECT institution_id, custom_creditor, current_balance FROM debts ORDER BY id"
    new = "SELECT creditor_id, custom_creditor_name, current_balance FROM debts ORDER BY id"
    rows = before.execute(text(old)).all()
    assert len(rows) == 2

    command.upgrade(alembic_config, "0004")
    assert before.execute(text(new)).all() == rows
    command.downgrade(alembic_config, "0003")
    assert before.execute(text(old)).all() == rows
    assert before.scalars(text("SELECT DISTINCT currency FROM debts")).all() == ["MXN"]
    assert structure(before) == original


@pytest.mark.parametrize(
    ("statement", "message"),
    [
        (
            "INSERT INTO debt_payments (id, user_id, debt_id, amount, paid_on)"
            " VALUES (gen_random_uuid(), :user, :debt, 5, '2026-01-01')",
            "debt_payments tiene registros",
        ),
        (
            "UPDATE debts SET currency = 'USD' WHERE id = :debt AND user_id = :user",
            "moneda distinta de MXN",
        ),
    ],
)
def test_se_detiene_si_perderia_datos(
    before: Connection, alembic_config: Config, statement: str, message: str
) -> None:
    before.execute(text(statement), {"user": LOCAL_USER_ID, "debt": DEBT})
    before.commit()
    original = structure(before)
    with pytest.raises(DBAPIError, match=message):
        command.upgrade(alembic_config, "0004")
    before.rollback()
    assert structure(before) == original


def test_no_se_puede_borrar_una_institucion_en_uso(
    before: Connection, alembic_config: Config
) -> None:
    command.upgrade(alembic_config, "head")
    before.commit()
    rules = {k["name"]: k["options"] for k in inspect(before).get_foreign_keys("debts")}
    assert rules["fk_debts_creditor_id_creditor_institutions"] == {"ondelete": "RESTRICT"}
    with pytest.raises(IntegrityError, match="fk_debts_creditor_id_creditor_institutions"):
        before.execute(delete(CreditorInstitution).where(CreditorInstitution.id == BANK))
