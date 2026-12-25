import uuid
from decimal import Decimal
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import Debt, User

MINIMAL = {"custom_creditor_name": "Mamá", "current_balance": "1500.50"}
OPTIONAL = {
    "name": "Tarjeta",
    "description": "Compras",
    "original_amount": "9000.00",
    "acquired_on": "2026-01-15",
    "due_date": "2027-01-15",
    "annual_rate_pct": "45.5000",
    "notes": "Sin prisa",
}


@pytest.fixture
def institutions(client: TestClient) -> list[dict[str, str]]:
    return client.get("/creditor-institutions").json()  # type: ignore[no-any-return]


def create(client: TestClient, **fields: Any) -> dict[str, Any]:
    response = client.post("/debts", json={**MINIMAL, **fields})
    assert response.status_code == 201, response.text
    return response.json()  # type: ignore[no-any-return]


def errors(response: Any) -> dict[str | None, str]:
    assert response.status_code == 422, response.text
    return {e["field"]: e["message"] for e in response.json()["detail"]}


def test_crea_solo_con_acreedor_y_saldo(client: TestClient) -> None:
    debt = create(client)
    assert debt == {
        "id": debt["id"],
        "status": "active",
        "creditor": "Mamá",
        "creditor_id": None,
        **MINIMAL,
        **dict.fromkeys(OPTIONAL),
    }
    assert client.get(f"/debts/{debt['id']}").json() == debt


def test_crea_con_institucion_y_datos_opcionales(
    client: TestClient, institutions: list[dict[str, str]]
) -> None:
    bank = institutions[0]
    debt = create(client, custom_creditor_name=None, creditor_id=bank["id"], **OPTIONAL)
    assert (debt["creditor"], debt["custom_creditor_name"]) == (bank["name"], None)
    assert OPTIONAL.items() <= debt.items()


def test_limpia_espacios_y_vacios(client: TestClient) -> None:
    debt = create(
        client, custom_creditor_name="  Mamá ", current_balance="100", name="  ", due_date=""
    )
    assert (debt["custom_creditor_name"], debt["current_balance"]) == ("Mamá", "100.00")
    assert (debt["name"], debt["due_date"]) == (None, None)


@pytest.mark.parametrize(
    ("fields", "field", "message"),
    [
        ({"custom_creditor_name": None}, "creditor", "obligatorio"),
        ({"custom_creditor_name": "  "}, "creditor", "obligatorio"),
        ({"custom_creditor_name": "x" * 121}, "custom_creditor_name", "máximo 120 caracteres"),
        ({"custom_creditor_name": "a\x00b"}, "custom_creditor_name", "no permitido"),
        ({"creditor_id": str(uuid.uuid4())}, "creditor", "Elige una"),
        ({"custom_creditor_name": None, "creditor_id": str(uuid.uuid4())}, "creditor_id", "catál"),
        ({"creditor_id": "x"}, "creditor_id", "identificador"),
        ({"current_balance": None}, "current_balance", "obligatorio"),
        ({"current_balance": "0"}, "current_balance", "mayor que 0"),
        ({"current_balance": "0.00"}, "current_balance", "mayor que 0"),
        ({"current_balance": "-1"}, "current_balance", "mayor que 0"),
        ({"current_balance": "1.001"}, "current_balance", "máximo 2 decimales"),
        ({"current_balance": "1000000000000"}, "current_balance", "demasiado grande"),
        ({"current_balance": 1500.5}, "current_balance", "como texto"),
        ({"current_balance": "NaN"}, "current_balance", "como texto"),
        ({"current_balance": "Infinity"}, "current_balance", "como texto"),
        ({"current_balance": "1,500"}, "current_balance", "como texto"),
        ({"original_amount": "0"}, "original_amount", "mayor que 0"),
        ({"annual_rate_pct": "-1"}, "annual_rate_pct", "mayor o igual que 0"),
        ({"due_date": "15/01/2027"}, "due_date", "AAAA-MM-DD"),
        ({"due_date": "2027-02-30"}, "due_date", "no existe"),
        ({"currency": "USD"}, "currency", "no está permitido"),
        ({"user_id": str(uuid.uuid4())}, "user_id", "no está permitido"),
    ],
)
def test_rechaza_datos_invalidos_al_crear_y_editar(
    client: TestClient, fields: dict[str, Any], field: str, message: str
) -> None:
    debt = create(client)
    url = f"/debts/{debt['id']}"
    for response in (
        client.post("/debts", json={**MINIMAL, **fields}),
        client.patch(url, json={"custom_creditor_name": "Papá", **fields}),
    ):
        found = errors(response)
        assert list(found) == [field]
        assert message in found[field]
    assert client.get(url).json() == debt


def test_informa_todos_los_campos_y_el_json_invalido(client: TestClient) -> None:
    response = client.post("/debts", json={"original_amount": "0"})
    assert set(errors(response)) == {"current_balance", "original_amount"}
    response = client.post("/debts", content="{", headers={"Content-Type": "application/json"})
    assert errors(response) == {None: "El contenido no es JSON válido."}


def test_edita_solo_lo_enviado_y_permite_vaciar(client: TestClient) -> None:
    debt = create(client, **OPTIONAL)
    url = f"/debts/{debt['id']}"
    changes = {"current_balance": "10.00", "notes": None}
    assert client.patch(url, json=changes).json() == {**debt, **changes}
    assert client.patch(url, json={}).json() == {**debt, **changes}
    cleared = dict.fromkeys(OPTIONAL)
    assert client.patch(url, json=cleared).json() == {**debt, **changes, **cleared}


def test_cambiar_de_acreedor_reemplaza_al_anterior(
    client: TestClient, institutions: list[dict[str, str]]
) -> None:
    url = f"/debts/{create(client)['id']}"
    bank, other = institutions[:2]
    for change, creditor, creditor_id, custom in (
        ({"creditor_id": bank["id"]}, bank["name"], bank["id"], None),
        ({"creditor_id": other["id"]}, other["name"], other["id"], None),
        ({"custom_creditor_name": "Papá"}, "Papá", None, "Papá"),
        ({"creditor_id": None}, "Papá", None, "Papá"),
    ):
        debt = client.patch(url, json=change).json()
        assert debt["creditor"] == creditor
        assert (debt["creditor_id"], debt["custom_creditor_name"]) == (creditor_id, custom)
    assert errors(client.patch(url, json={"custom_creditor_name": None})).keys() == {"creditor"}


def test_elimina_una_sola_vez(client: TestClient) -> None:
    url = f"/debts/{create(client)['id']}"
    response = client.delete(url)
    assert (response.status_code, response.content) == (204, b"")
    assert client.get(url).status_code == 404
    assert client.delete(url).status_code == 404


def test_no_revela_deudas_de_otro_usuario(client: TestClient, session: Session) -> None:
    other = User(id=uuid.uuid4(), email="otra@example.com", name="Otra")
    session.add(other)
    session.flush()
    debt = Debt(user_id=other.id, custom_creditor_name="Banco", current_balance=Decimal("5"))
    session.add(debt)
    session.commit()
    url = f"/debts/{debt.id}"
    for response in (client.get(url), client.patch(url, json={"name": "x"}), client.delete(url)):
        assert response.status_code == 404
        assert response.json() == {"detail": "No se encontró la deuda."}
    assert session.get(Debt, debt.id) is not None
