import os
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Connection, Engine, create_engine
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.main import app
from tests.support.database import (
    NORMAL_DATABASE,
    NORMAL_USER,
    integration_config,
    rolled_back_session,
    verify_identity,
)


@pytest.fixture(scope="session")
def engine() -> Iterator[Engine]:
    url, env_id = integration_config(os.environ, settings.database_url)
    engine = create_engine(url)
    try:
        with engine.connect() as connection:
            verify_identity(connection, NORMAL_USER, NORMAL_DATABASE, env_id)
        yield engine
    finally:
        engine.dispose()


@pytest.fixture
def connection(engine: Engine) -> Iterator[Connection]:
    with engine.connect() as connection:
        yield connection


@pytest.fixture
def session(connection: Connection) -> Iterator[Session]:
    with rolled_back_session(connection) as session:
        yield session


@pytest.fixture
def client(session: Session) -> Iterator[TestClient]:
    app.dependency_overrides[get_db] = lambda: session
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.pop(get_db, None)
