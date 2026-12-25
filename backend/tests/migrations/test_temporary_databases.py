import re
from pathlib import Path

import pytest
from sqlalchemy import Engine, text
from sqlalchemy.exc import OperationalError

from tests.support import database
from tests.support.database import TemporaryDatabases, UnsafeTestDatabaseError, verify_cluster

BACKEND = Path(__file__).resolve().parents[2]


def exists(databases: TemporaryDatabases, name: str) -> bool:
    try:
        with databases.engine(name).connect():
            return True
    except OperationalError:
        return False


def test_crea_y_borra(temporary_databases: TemporaryDatabases) -> None:
    name = temporary_databases.create()
    assert exists(temporary_databases, name)
    temporary_databases.drop(name)
    assert not exists(temporary_databases, name)


def test_no_borra_si_la_identidad_no_coincide(
    temporary_databases: TemporaryDatabases, monkeypatch: pytest.MonkeyPatch
) -> None:
    name = temporary_databases.create()
    try:
        with monkeypatch.context() as patch:
            patch.setattr(temporary_databases, "_env_id", "00000000-0000-0000-0000-000000000000")
            with pytest.raises(UnsafeTestDatabaseError, match="No se borró"):
                temporary_databases.drop(name)
        assert exists(temporary_databases, name)
    finally:
        temporary_databases.drop(name)


def test_no_borra_una_base_con_sesiones_abiertas(temporary_databases: TemporaryDatabases) -> None:
    name = temporary_databases.create()
    try:
        with temporary_databases.engine(name).connect() as session:
            with pytest.raises(UnsafeTestDatabaseError, match="no se borró"):
                temporary_databases.drop(name)
            assert session.scalar(text("SELECT 1")) == 1
    finally:
        temporary_databases.drop(name)


def test_no_borra_una_base_de_otro_propietario(
    temporary_databases: TemporaryDatabases, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(database, "TEMPORARY_NAME", re.compile("moni_test"))
    with pytest.raises(UnsafeTestDatabaseError, match="Propietario inesperado"):
        temporary_databases.drop("moni_test")


def test_rechaza_el_marcador_de_otra_base(temporary_databases: TemporaryDatabases) -> None:
    name = temporary_databases.create()
    try:
        with (
            temporary_databases.engine(name).connect() as connection,
            pytest.raises(UnsafeTestDatabaseError, match="es de otra base"),
        ):
            verify_cluster(connection, name, temporary_databases._env_id)
    finally:
        temporary_databases.drop(name)


def test_el_rol_normal_solo_puede_conectarse(temporary_engine: Engine) -> None:
    with temporary_engine.connect() as connection:
        granted = connection.scalars(
            text(
                "SELECT p FROM unnest(ARRAY['CONNECT','CREATE','TEMPORARY']) p "
                "WHERE has_database_privilege('moni_test', current_database(), p)"
            )
        ).all()
    assert granted == ["CONNECT"]


@pytest.mark.parametrize(
    "name", ["moni_test", "postgres", "moni_test_template", "moni_test_tmp_x", 'x"; DROP TABLE y']
)
def test_rechaza_nombres_ajenos(temporary_databases: TemporaryDatabases, name: str) -> None:
    with pytest.raises(UnsafeTestDatabaseError, match="no es una base temporal"):
        temporary_databases.drop(name)


def test_el_rol_normal_hereda_solo_permisos_de_datos(temporary_engine: Engine) -> None:
    with temporary_engine.begin() as connection:
        connection.execute(text("CREATE TABLE t (id serial PRIMARY KEY, v vector(2))"))
        granted = connection.scalars(
            text(
                "SELECT p FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE']) p "
                "WHERE has_table_privilege('moni_test', 't', p)"
            )
        ).all()
        assert set(granted) == {"SELECT", "INSERT", "UPDATE", "DELETE"}
        assert connection.scalar(
            text("SELECT has_sequence_privilege('moni_test', 't_id_seq', 'USAGE')")
        )
