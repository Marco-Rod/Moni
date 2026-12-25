from pathlib import Path

import pytest
from alembic.config import Config
from sqlalchemy import Engine, inspect, text
from sqlalchemy.exc import OperationalError

from alembic import command
from tests.support.database import TemporaryDatabases, UnsafeTestDatabaseError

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


def test_alembic_migra_solo_la_base_temporal(temporary_engine: Engine) -> None:
    """Prepara el mecanismo; el ciclo completo se valida cuando exista la migración inicial."""
    config = Config()
    config.set_main_option("script_location", str(BACKEND / "alembic"))
    with temporary_engine.begin() as connection:
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
    assert inspect(temporary_engine).has_table("alembic_version")
