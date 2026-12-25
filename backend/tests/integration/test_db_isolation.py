import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Connection, text
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app import db
from tests.support.database import rolled_back_session

# moni_test aún no tiene tablas; un ajuste de sesión también es transaccional y basta para
# comprobar el rollback.
SET = text("SELECT set_config('moni.prueba', :valor, false)")
GET = text("SELECT current_setting('moni.prueba', true)")


def test_commit_se_revierte_al_terminar(connection: Connection) -> None:
    with rolled_back_session(connection) as session:
        session.execute(SET, {"valor": "confirmado"})
        session.commit()
        assert session.scalar(GET) == "confirmado"
    assert not connection.scalar(GET)


def test_rollback_interno_conserva_lo_confirmado_antes(connection: Connection) -> None:
    with rolled_back_session(connection) as session:
        session.execute(SET, {"valor": "uno"})
        session.commit()
        session.execute(SET, {"valor": "dos"})
        session.rollback()
        assert session.scalar(GET) == "uno"


def test_el_rol_normal_no_puede_hacer_ddl(session: Session) -> None:
    with pytest.raises(ProgrammingError, match="permission denied|42501"):
        session.execute(text("CREATE TABLE prohibida (id int)"))


def test_la_api_usa_la_sesion_de_pruebas(client: TestClient) -> None:
    db.get_engine.cache_clear()
    assert client.get("/health/db").json() == {"status": "ok"}
    assert db.get_engine.cache_info().currsize == 0
