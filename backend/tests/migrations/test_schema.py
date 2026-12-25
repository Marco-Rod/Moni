import uuid
from decimal import Decimal

import pytest
from alembic.config import Config
from sqlalchemy import CheckConstraint, Connection, Engine, inspect, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from alembic import command
from app.models import Base, CreditorInstitution, Debt, InstitutionKind, User


def test_ciclo_completo(temporary_engine: Engine, alembic_config: Config) -> None:
    for migrate, target, expected in (
        (command.upgrade, "head", set(Base.metadata.tables)),
        (command.downgrade, "base", set()),
        (command.upgrade, "head", set(Base.metadata.tables)),
    ):
        with temporary_engine.begin() as connection:
            alembic_config.attributes["connection"] = connection
            migrate(alembic_config, target)
        assert set(inspect(temporary_engine).get_table_names()) - {"alembic_version"} == expected


def test_modelos_y_migraciones_coinciden(
    migrated_connection: Connection, alembic_config: Config
) -> None:
    command.check(alembic_config)
    # `alembic check` no compara los CHECK.
    inspector = inspect(migrated_connection)
    for table in Base.metadata.sorted_tables:
        expected = {str(c.name) for c in table.constraints if isinstance(c, CheckConstraint)}
        actual = {c["name"] for c in inspector.get_check_constraints(table.name)}
        assert actual == expected, table.name


@pytest.fixture
def session(migrated_connection: Connection) -> Session:
    session = Session(migrated_connection)
    session.add(User(id=uuid.UUID(int=1), email="prueba@example.com", name="Prueba"))
    session.add(
        CreditorInstitution(
            id=uuid.UUID(int=2), code="banco-prueba", name="Banco", kind=InstitutionKind.BANK
        )
    )
    session.flush()
    return session


def debt(**fields: object) -> Debt:
    return Debt(**{"user_id": uuid.UUID(int=1), "current_balance": Decimal("100.10"), **fields})


@pytest.mark.parametrize(
    "fields",
    [
        {"creditor_id": uuid.UUID(int=2)},
        {"custom_creditor_name": "Mamá"},
        {"custom_creditor_name": "Mamá", "original_amount": Decimal("50.00")},
    ],
)
def test_acepta_deudas_validas(session: Session, fields: dict[str, object]) -> None:
    session.add(debt(**fields))
    session.flush()
    session.expire_all()
    saved = session.scalars(select(Debt)).one()
    assert saved.current_balance == Decimal("100.10")
    assert saved.original_amount == fields.get("original_amount")


@pytest.mark.parametrize(
    ("fields", "constraint"),
    [
        ({"current_balance": Decimal("0")}, "balance_positive"),
        ({"current_balance": Decimal("-1")}, "balance_positive"),
        ({"original_amount": Decimal("0")}, "original_positive"),
        ({"custom_creditor_name": None}, "one_creditor"),
        ({"creditor_id": uuid.UUID(int=2)}, "one_creditor"),
        ({"custom_creditor_name": ""}, "custom_creditor_name_not_blank"),
        ({"custom_creditor_name": " \t\n"}, "custom_creditor_name_not_blank"),
    ],
)
def test_rechaza_deudas_invalidas(
    session: Session, fields: dict[str, object], constraint: str
) -> None:
    session.add(debt(**{"custom_creditor_name": "Mamá", **fields}))
    with pytest.raises(IntegrityError, match=f"ck_debts_{constraint}"):
        session.flush()
