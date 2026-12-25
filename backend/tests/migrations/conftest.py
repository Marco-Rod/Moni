import os
from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic.config import Config
from sqlalchemy import Connection, Engine, create_engine, pool

from alembic import command
from app.config import settings
from tests.support.database import TemporaryDatabases, migrations_config


@pytest.fixture(scope="session")
def temporary_databases() -> Iterator[TemporaryDatabases]:
    url, env_id = migrations_config(os.environ, settings.database_url)
    engine = create_engine(url, poolclass=pool.NullPool, isolation_level="AUTOCOMMIT")
    with engine.connect() as anchor:
        yield TemporaryDatabases(anchor, url, env_id)


@pytest.fixture
def temporary_engine(temporary_databases: TemporaryDatabases) -> Iterator[Engine]:
    name = temporary_databases.create()
    try:
        yield temporary_databases.engine(name)
    finally:
        temporary_databases.drop(name)


@pytest.fixture
def alembic_config() -> Config:
    config = Config()
    config.set_main_option("script_location", str(Path(__file__).parents[2] / "alembic"))
    return config


@pytest.fixture
def migrated_connection(temporary_engine: Engine, alembic_config: Config) -> Iterator[Connection]:
    with temporary_engine.connect() as connection:
        alembic_config.attributes["connection"] = connection
        command.upgrade(alembic_config, "head")
        connection.commit()
        yield connection
