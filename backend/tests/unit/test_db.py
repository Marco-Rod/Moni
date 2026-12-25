import subprocess
import sys
from unittest.mock import Mock

import pytest

from app import db


def test_importar_la_app_no_crea_engine_ni_conexiones() -> None:
    code = """
import psycopg, sqlalchemy
def prohibido(*a, **k): raise AssertionError("acceso a base de datos al importar")
psycopg.connect = sqlalchemy.create_engine = prohibido
import app.main
from app import db
assert db.get_engine.cache_info().currsize == 0
"""
    r = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, check=False)
    assert r.returncode == 0, r.stderr


def test_engine_se_crea_una_vez_al_primer_uso(monkeypatch: pytest.MonkeyPatch) -> None:
    create = Mock()
    monkeypatch.setattr(db, "create_engine", create)
    assert db.get_engine() is db.get_engine()
    create.assert_called_once_with(db.settings.database_url, pool_pre_ping=True)


def test_get_db_cierra_la_sesion(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(db, "create_engine", Mock())
    gen = db.get_db()
    session = next(gen)
    close = Mock(wraps=session.close)
    monkeypatch.setattr(session, "close", close)
    gen.close()
    close.assert_called_once()
