from contextlib import AbstractContextManager, nullcontext
from pathlib import Path

import pytest
from alembic.config import Config
from alembic.runtime.environment import EnvironmentContext

from alembic import command
from app.migration_url import resolve_migration_url

DEV = "postgresql+psycopg://dev"
ADMIN = "postgresql+psycopg://admin"
BACKEND = Path(__file__).resolve().parents[2]


@pytest.fixture
def config() -> Config:
    cfg = Config()
    cfg.set_main_option("script_location", str(BACKEND / "alembic"))
    return cfg


def test_desarrollo_usa_la_url_de_desarrollo() -> None:
    assert resolve_migration_url({"APP_ENV": "development"}, DEV) == DEV


def test_pruebas_usa_la_url_administrativa() -> None:
    environ = {"TEST_DATABASE_ADMIN_URL": ADMIN, "TEST_ENV_ID": "x"}
    assert resolve_migration_url(environ, DEV) == ADMIN


@pytest.mark.parametrize(
    "environ",
    [
        {"APP_ENV": "test"},
        {"TEST_ENV_ID": "x"},
        {"TEST_DATABASE_ADMIN_URL": ADMIN},
        {"TEST_DATABASE_ADMIN_URL": "", "TEST_ENV_ID": "x"},
        {"TEST_DATABASE_URL": "postgresql+psycopg://normal"},
    ],
)
def test_pruebas_incompletas_fallan_sin_usar_desarrollo(environ: dict[str, str]) -> None:
    with pytest.raises(RuntimeError, match="no se usará la base de desarrollo"):
        resolve_migration_url(environ, DEV)


def test_alembic_falla_en_pruebas_sin_conexion_explicita(config: Config) -> None:
    with pytest.raises(RuntimeError, match="no se usará la base de desarrollo"):
        command.current(config)


def test_alembic_respeta_la_conexion_explicita(
    config: Config, monkeypatch: pytest.MonkeyPatch
) -> None:
    recibido: dict[str, object] = {}

    def configure(self: EnvironmentContext, **kwargs: object) -> None:
        recibido.update(kwargs)

    def begin_transaction(self: EnvironmentContext) -> AbstractContextManager[None]:
        return nullcontext()

    def run_migrations(self: EnvironmentContext) -> None:
        pass

    monkeypatch.setattr(EnvironmentContext, "configure", configure)
    monkeypatch.setattr(EnvironmentContext, "begin_transaction", begin_transaction)
    monkeypatch.setattr(EnvironmentContext, "run_migrations", run_migrations)
    connection = object()
    config.attributes["connection"] = connection
    command.current(config)
    assert recibido["connection"] is connection
