from collections.abc import Iterator
from typing import NoReturn

import pytest

from app import db


@pytest.fixture(autouse=True)
def sin_base_de_datos(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    """Las pruebas unitarias no configuran engines ni dependen del entorno de pruebas."""

    def prohibido(*args: object, **kwargs: object) -> NoReturn:
        raise AssertionError("Una prueba unitaria intentó crear un engine de base de datos")

    for name in ("TEST_ENV_ID", "TEST_DATABASE_URL", "TEST_DATABASE_ADMIN_URL"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setattr(db, "create_engine", prohibido)
    monkeypatch.setattr("sqlalchemy.create_engine", prohibido)
    db.get_engine.cache_clear()
    db.get_sessionmaker.cache_clear()
    yield
    db.get_engine.cache_clear()
    db.get_sessionmaker.cache_clear()
