import uuid
from collections.abc import Iterator
from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.models import Debt, User
from app.services.dates import today_in_mexico

EMPTY = {"items": [], "total": "0.00", "filtered": False, "has_debts": False}


@pytest.fixture(autouse=True)
def today() -> Iterator[None]:
    app.dependency_overrides[today_in_mexico] = lambda: date(2026, 12, 25)
    try:
        yield
    finally:
        app.dependency_overrides.pop(today_in_mexico, None)


def add(client: TestClient, creditor: str, balance: str, due: str | None = None) -> str:
    body = {"custom_creditor_name": creditor, "current_balance": balance, "due_date": due}
    return str(client.post("/debts", json=body).json()["id"])


def test_total_al_crear_editar_y_eliminar(client: TestClient) -> None:
    assert client.get("/debts").json() == EMPTY
    first, _ = add(client, "Mamá", "0.10"), add(client, "Papá", "0.20")
    assert client.get("/debts").json()["total"] == "0.30"
    client.patch(f"/debts/{first}", json={"current_balance": "100.00"})
    assert client.get("/debts").json()["total"] == "100.20"
    client.delete(f"/debts/{first}")
    assert client.get("/debts").json()["total"] == "0.20"


def test_filtros_combinados(client: TestClient) -> None:
    overdue = add(client, "Mamá", "50.00", "2026-12-24")
    add(client, "Mamá", "70.00", "2026-12-25")
    add(client, "Papá", "90.00", "2026-01-01")
    result = client.get("/debts", params={"search": "mama", "status": "overdue"}).json()
    assert [(d["id"], d["status"]) for d in result["items"]] == [(overdue, "overdue")]
    assert (result["total"], result["filtered"]) == ("50.00", True)
    assert client.get(f"/debts/{overdue}").json()["status"] == "overdue"
    # Un filtro vacío equivale a no filtrar.
    blank = client.get("/debts", params={"search": " ", "status": "", "creditor_id": ""}).json()
    assert (len(blank["items"]), blank["filtered"]) == (3, False)
    nothing = client.get("/debts", params={"search": "nada"}).json()
    assert nothing == {**EMPTY, "filtered": True, "has_debts": True}


@pytest.mark.parametrize("params", [{"status": "paid"}, {"sort": "x"}, {"estado": "active"}])
def test_rechaza_parametros_desconocidos(client: TestClient, params: dict[str, str]) -> None:
    response = client.get("/debts", params=params)
    assert response.status_code == 422
    assert [e["field"] for e in response.json()["detail"]] == list(params)


def test_solo_muestra_deudas_propias(client: TestClient, session: Session) -> None:
    other = User(id=uuid.uuid4(), email="otra@example.com", name="Otra")
    session.add(other)
    session.flush()
    session.add(Debt(user_id=other.id, custom_creditor_name="Banco", current_balance=5))
    session.commit()
    assert client.get("/debts").json() == EMPTY
