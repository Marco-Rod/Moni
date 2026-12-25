import re
import uuid
from collections import Counter

import pytest
from alembic.config import Config
from sqlalchemy import Connection, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from alembic import command
from app.models import CreditorInstitution, Debt, InstitutionKind, User


def test_catalogo_inicial(migrated_connection: Connection) -> None:
    institutions = Session(migrated_connection).scalars(select(CreditorInstitution)).all()
    assert Counter(i.kind for i in institutions) == {
        InstitutionKind.BANK: 54,
        InstitutionKind.FINANCIAL: 8,
    }
    assert all(re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", i.key) for i in institutions)
    assert len({i.name for i in institutions}) == len(institutions)
    # El id forma parte del contrato: no debe cambiar entre instalaciones.
    ids = {i.key: i.id for i in institutions}
    assert ids["bbva-mexico"] == uuid.UUID("d68afb9d-3ec3-5ca8-a0bb-9a07c887f1a3")


def test_downgrade_no_borra_instituciones_en_uso(
    migrated_connection: Connection, alembic_config: Config
) -> None:
    session = Session(migrated_connection)
    owner = User(id=uuid.uuid4(), email="prueba@example.com", name="Prueba")
    session.add(owner)
    session.flush()
    bank = session.scalars(select(CreditorInstitution.id).limit(1)).one()
    session.add(Debt(user_id=owner.id, institution_id=bank, current_balance=1))
    session.commit()
    with pytest.raises(IntegrityError):
        command.downgrade(alembic_config, "0001")
    migrated_connection.rollback()
    assert migrated_connection.scalar(select(func.count()).select_from(CreditorInstitution)) == 62
