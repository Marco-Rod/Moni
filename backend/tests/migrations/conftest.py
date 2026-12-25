import os
from collections.abc import Iterator

import pytest
from sqlalchemy import Engine, create_engine, pool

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
