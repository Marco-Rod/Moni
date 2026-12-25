import pytest

from tests.support.database import (
    UnsafeTestDatabaseError,
    integration_config,
    migrations_config,
)

DEV = "postgresql+psycopg://finanzas:x@db:5432/finanzas"
NORMAL = "postgresql+psycopg://moni_test:secreta@db_test:5432/moni_test"
ADMIN = "postgresql+psycopg://moni_test_admin:secreta@db_test:5432/postgres"


def test_configuracion_valida() -> None:
    url, env_id = integration_config({"TEST_DATABASE_URL": NORMAL, "TEST_ENV_ID": "id"}, DEV)
    assert (url.host, url.database, env_id) == ("db_test", "moni_test", "id")
    # Las migraciones no necesitan TEST_DATABASE_URL.
    url, _ = migrations_config({"TEST_DATABASE_ADMIN_URL": ADMIN, "TEST_ENV_ID": "id"}, DEV)
    assert url.username == "moni_test_admin"


@pytest.mark.parametrize(
    ("environ", "message"),
    [
        ({}, "Falta TEST_DATABASE_URL y TEST_ENV_ID"),
        ({"TEST_DATABASE_URL": NORMAL}, "Falta TEST_ENV_ID"),
        ({"TEST_DATABASE_URL": "sqlite://", "TEST_ENV_ID": "id"}, "PostgreSQL"),
        ({"TEST_DATABASE_URL": DEV, "TEST_ENV_ID": "id"}, "servidor de desarrollo"),
        (
            {"TEST_DATABASE_URL": NORMAL.replace("db_test", "db"), "TEST_ENV_ID": "id"},
            "servidor de desarrollo",
        ),
        ({"TEST_DATABASE_URL": ADMIN, "TEST_ENV_ID": "id"}, "debe usar el rol moni_test"),
        (
            {"TEST_DATABASE_URL": NORMAL, "TEST_DATABASE_ADMIN_URL": ADMIN, "TEST_ENV_ID": "id"},
            "no deben recibir",
        ),
    ],
)
def test_integracion_rechaza_configuracion_insegura(environ: dict[str, str], message: str) -> None:
    with pytest.raises(UnsafeTestDatabaseError, match=message) as error:
        integration_config(environ, DEV)
    assert "secreta" not in str(error.value)


@pytest.mark.parametrize(
    ("environ", "message"),
    [
        ({"TEST_ENV_ID": "id"}, "Falta TEST_DATABASE_ADMIN_URL"),
        ({"TEST_DATABASE_ADMIN_URL": ADMIN}, "Falta TEST_ENV_ID"),
        ({"TEST_DATABASE_ADMIN_URL": NORMAL, "TEST_ENV_ID": "id"}, "debe usar el rol"),
    ],
)
def test_migraciones_rechazan_configuracion_insegura(environ: dict[str, str], message: str) -> None:
    with pytest.raises(UnsafeTestDatabaseError, match=message):
        migrations_config(environ, DEV)
