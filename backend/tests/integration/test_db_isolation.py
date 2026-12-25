import pytest
from fastapi.testclient import TestClient
from psycopg.errors import InsufficientPrivilege
from sqlalchemy import Connection, Engine, func, select, text
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app import db
from app.models import User
from tests.support.database import rolled_back_session


def user(email: str) -> User:
    return User(email=email, name="Prueba")


def emails(session: Session) -> list[str]:
    return list(session.scalars(select(User.email).order_by(User.email)))


def test_commit_se_revierte_al_terminar(connection: Connection, engine: Engine) -> None:
    with rolled_back_session(connection) as session:
        session.add(user("a@example.com"))
        session.commit()
        assert emails(session) == ["a@example.com"]
    with engine.connect() as other:
        assert other.scalar(select(func.count()).select_from(User)) == 0


def test_rollback_interno_conserva_lo_confirmado_antes(session: Session) -> None:
    session.add(user("a@example.com"))
    session.commit()
    session.add(user("b@example.com"))
    session.flush()
    session.rollback()
    assert emails(session) == ["a@example.com"]


@pytest.mark.parametrize(
    "ddl",
    ["CREATE TABLE prohibida (id int)", "DROP TABLE debts", "ALTER TABLE debts ADD x int"],
)
def test_el_rol_normal_no_puede_hacer_ddl(session: Session, ddl: str) -> None:
    with pytest.raises(ProgrammingError) as error:
        session.execute(text(ddl))
    assert isinstance(error.value.orig, InsufficientPrivilege)


def test_la_api_usa_la_sesion_de_pruebas(client: TestClient) -> None:
    db.get_engine.cache_clear()
    assert client.get("/health/db").json() == {"status": "ok"}
    assert db.get_engine.cache_info().currsize == 0
