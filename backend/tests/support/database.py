"""Acceso seguro al PostgreSQL de pruebas: configuración, identidad y bases temporales."""

import re
import uuid
from collections.abc import Iterator, Mapping
from contextlib import contextmanager

from sqlalchemy import URL, Connection, Engine, create_engine, make_url, pool, text
from sqlalchemy.exc import DBAPIError
from sqlalchemy.orm import Session

NORMAL_USER = NORMAL_DATABASE = "moni_test"
ADMIN_USER = "moni_test_admin"
MAINTENANCE_DATABASE = "postgres"
TEMPLATE = "moni_test_template"
TEMPORARY_NAME = re.compile(r"moni_test_tmp_[0-9a-f]{32}")


class UnsafeTestDatabaseError(RuntimeError):
    """El entorno no se pudo identificar como el de pruebas."""


def _test_url(
    environ: Mapping[str, str], variable: str, user: str, database: str, development_url: str
) -> tuple[URL, str]:
    missing = [name for name in (variable, "TEST_ENV_ID") if not environ.get(name)]
    if missing:
        raise UnsafeTestDatabaseError(
            f"Falta {' y '.join(missing)}. Usa los comandos make (ver docs/testing.md)."
        )
    url, dev = make_url(environ[variable]), make_url(development_url)
    if url.get_backend_name() != "postgresql":
        raise UnsafeTestDatabaseError(f"{variable} debe apuntar a PostgreSQL.")
    if (url.host, url.port or 5432) == (dev.host, dev.port or 5432):
        raise UnsafeTestDatabaseError(f"{variable} apunta al servidor de desarrollo.")
    if (url.username, url.database) != (user, database):
        raise UnsafeTestDatabaseError(f"{variable} debe usar el rol {user} y la base {database}.")
    return url, environ["TEST_ENV_ID"]


def integration_config(environ: Mapping[str, str], development_url: str) -> tuple[URL, str]:
    if "TEST_DATABASE_ADMIN_URL" in environ:
        raise UnsafeTestDatabaseError(
            "Las pruebas de integración no deben recibir TEST_DATABASE_ADMIN_URL."
        )
    return _test_url(environ, "TEST_DATABASE_URL", NORMAL_USER, NORMAL_DATABASE, development_url)


def migrations_config(environ: Mapping[str, str], development_url: str) -> tuple[URL, str]:
    return _test_url(
        environ, "TEST_DATABASE_ADMIN_URL", ADMIN_USER, MAINTENANCE_DATABASE, development_url
    )


def verify_identity(
    connection: Connection, user: str, database: str, env_id: str, marked_as: str | None = None
) -> None:
    """Comprueba en el servidor el usuario, la base y el marcador persistente.

    `marked_as` es el nombre que guarda el marcador, si difiere del de la base.
    """
    actual = connection.execute(text("SELECT session_user, current_user, current_database()")).one()
    if tuple(actual) != (user, user, database):
        raise UnsafeTestDatabaseError(f"Se esperaba {user} en {database}; se obtuvo {actual}.")
    if connection.scalar(text("SELECT to_regclass('moni_test_env.marker')")) is None:
        raise UnsafeTestDatabaseError(f"{database} no tiene el marcador de pruebas.")
    marker = connection.execute(text("SELECT * FROM moni_test_env.marker")).mappings().one()
    if "database_name" not in marker:
        raise UnsafeTestDatabaseError(
            "El entorno de pruebas es de una versión anterior. Ejecuta `make test-db-init`."
        )
    if str(marker["env_id"]) != env_id.lower():
        raise UnsafeTestDatabaseError(f"El marcador de {database} no coincide con TEST_ENV_ID.")
    if marker["database_name"] != (marked_as or database):
        raise UnsafeTestDatabaseError(f"El marcador de {database} es de otra base.")


def verify_schema(connection: Connection, head: str | None) -> None:
    """Evita probar contra una base sin tablas o con migraciones atrasadas."""
    current = None
    if connection.scalar(text("SELECT to_regclass('public.alembic_version')")) is not None:
        current = connection.scalar(text("SELECT version_num FROM alembic_version"))
    if current != head:
        raise UnsafeTestDatabaseError(
            f"moni_test está en la versión {current} y se esperaba {head}. "
            "Ejecuta `make test-db-prepare`."
        )


def verify_cluster(
    connection: Connection, database: str, env_id: str, marked_as: str | None = None
) -> str:
    """Contexto administrativo: además verifica la identidad física. Devuelve el identificador."""
    verify_identity(connection, ADMIN_USER, database, env_id, marked_as)
    physical, marked = connection.execute(
        text(
            "SELECT c.system_identifier::text, m.system_identifier "
            "FROM pg_control_system() c, moni_test_env.marker m"
        )
    ).one()
    if physical != marked:
        raise UnsafeTestDatabaseError(f"El marcador de {database} pertenece a otro clúster.")
    return str(physical)


@contextmanager
def rolled_back_session(connection: Connection) -> Iterator[Session]:
    """Sesión cuyos commit() y rollback() quedan dentro de una transacción que se revierte."""
    transaction = connection.begin()
    try:
        with Session(
            bind=connection, join_transaction_mode="create_savepoint", expire_on_commit=False
        ) as session:
            yield session
    finally:
        transaction.rollback()


class TemporaryDatabases:
    """Crea y borra bases desechables con una única conexión anclada al clúster de pruebas."""

    def __init__(self, anchor: Connection, url: URL, env_id: str) -> None:
        self._anchor = anchor
        self._url = url
        self._env_id = env_id
        self._cluster = verify_cluster(anchor, MAINTENANCE_DATABASE, env_id)

    def create(self) -> str:
        self._verify_anchor()
        name = f"moni_test_tmp_{uuid.uuid4().hex}"
        self._anchor.execute(text(f'CREATE DATABASE "{name}" TEMPLATE {TEMPLATE}'))
        try:
            # PostgreSQL no copia los permisos de la base al clonarla.
            self._anchor.execute(text(f'REVOKE ALL ON DATABASE "{name}" FROM PUBLIC'))
            self._anchor.execute(text(f'GRANT CONNECT ON DATABASE "{name}" TO {NORMAL_USER}'))
        except DBAPIError as error:
            raise UnsafeTestDatabaseError(
                f"{name} quedó a medias: revísala a mano (ver docs/testing.md). "
                f"Motivo: {error.orig}"
            ) from error
        self._verify_temporary(name)
        return name

    def engine(self, name: str) -> Engine:
        return create_engine(self._url.set(database=name), poolclass=pool.NullPool)

    def drop(self, name: str) -> None:
        """Revalida todo antes de borrar; ante cualquier duda, conserva la base."""
        self._verify_temporary(name)
        try:
            # Sin FORCE: el propio servidor se niega, de forma atómica, si quedan sesiones abiertas.
            self._anchor.execute(text(f'DROP DATABASE "{name}"'))
        except DBAPIError as error:
            raise UnsafeTestDatabaseError(
                f"{name} no se borró: revísala a mano (ver docs/testing.md). Motivo: {error.orig}"
            ) from error

    def _verify_anchor(self) -> None:
        if verify_cluster(self._anchor, MAINTENANCE_DATABASE, self._env_id) != self._cluster:
            raise UnsafeTestDatabaseError("La conexión administrativa cambió de clúster.")

    def _verify_temporary(self, name: str) -> None:
        if not TEMPORARY_NAME.fullmatch(name):
            raise UnsafeTestDatabaseError(f"{name!r} no es una base temporal de pruebas.")
        try:
            self._verify_anchor()
            owner = self._anchor.scalar(
                text("SELECT pg_get_userbyid(datdba) FROM pg_database WHERE datname = :name"),
                {"name": name},
            )
            if owner != ADMIN_USER:
                raise UnsafeTestDatabaseError(f"Propietario inesperado: {owner}.")
            with self.engine(name).connect() as connection:
                if verify_cluster(connection, name, self._env_id, TEMPLATE) != self._cluster:
                    raise UnsafeTestDatabaseError("Pertenece a otro clúster.")
        except Exception as error:
            raise UnsafeTestDatabaseError(
                f"No se pudo verificar {name}. No se borró: revísala a mano (ver docs/testing.md). "
                f"Motivo: {error}"
            ) from error
