import os
from typing import Any

from pgvector.sqlalchemy import Vector
from sqlalchemy import Connection, create_engine, pool

from alembic import context
from app.config import settings
from app.migration_url import resolve_migration_url
from app.models import Base

config = context.config
target_metadata = Base.metadata


def render_item(type_: str, obj: Any, autogen_context: Any) -> str | bool:
    """Autogenerate no importa pgvector por sí solo; se agrega solo si la migración lo usa."""
    if type_ == "type" and isinstance(obj, Vector):
        autogen_context.imports.add("from pgvector.sqlalchemy import Vector")
        return f"Vector({obj.dim})"
    return False


def run_migrations_offline() -> None:
    context.configure(
        url=resolve_migration_url(os.environ, settings.database_url),
        target_metadata=target_metadata,
        literal_binds=True,
        compare_type=True,
        render_item=render_item,
    )
    with context.begin_transaction():
        context.run_migrations()


def _run(connection: Connection) -> None:
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        compare_type=True,
        render_item=render_item,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Prioridad: conexión explícita del llamador, URL de pruebas, URL de desarrollo."""
    explicit: Connection | None = config.attributes.get("connection")
    if explicit is not None:
        _run(explicit)
        return
    url = resolve_migration_url(os.environ, settings.database_url)
    with create_engine(url, poolclass=pool.NullPool).connect() as connection:
        _run(connection)


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
