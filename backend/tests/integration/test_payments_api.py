import uuid
from collections.abc import Iterator
from datetime import date
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.main import app
from app.models import Debt, DebtPayment, DebtPaymentChange, Transaction, User
from app.services.dates import today_in_mexico


@pytest.fixture(autouse=True)
def today() -> Iterator[None]:
    app.dependency_overrides[today_in_mexico] = lambda: date(2026, 12, 25)
    try:
        yield
    finally:
        app.dependency_overrides.pop(today_in_mexico, None)


@pytest.fixture
def debt(client: TestClient) -> str:
    return add(client, "2000.00")


def add(client: TestClient, balance: str, due: str | None = None) -> str:
    body = {"custom_creditor_name": "Mamá", "current_balance": balance, "due_date": due}
    return f"/debts/{client.post('/debts', json=body).json()['id']}"


def pay(client: TestClient, debt: str, amount: Any = "500", **fields: Any) -> Any:
    body = {"request_id": str(uuid.uuid4()), "amount": amount, "paid_on": "2026-12-20", **fields}
    return client.post(f"{debt}/payments", json=body)


def saved(client: TestClient, debt: str, amount: str, **fields: Any) -> str:
    response = pay(client, debt, amount, **fields)
    assert response.status_code == 201, response.text
    return f"{debt}/payments/{response.json()['payment']['id']}"


def balance(client: TestClient, debt: str) -> str:
    return str(client.get(debt).json()["current_balance"])


def test_abonar_baja_el_saldo_y_queda_en_el_historial(client: TestClient, debt: str) -> None:
    response = pay(client, debt, "500", notes="  Transferencia ")
    payment = response.json()["payment"]
    assert response.status_code == 201
    assert payment == {
        "id": payment["id"],
        "amount": "500.00",
        "paid_on": "2026-12-20",
        "notes": "Transferencia",
    }
    assert response.json()["debt"] == client.get(debt).json()
    assert balance(client, debt) == "1500.00"
    assert client.get(f"{debt}/payments").json() == {"items": [payment], "total": "500.00"}


def test_historial_del_mas_reciente_al_mas_antiguo(client: TestClient, debt: str) -> None:
    for day in ("2026-12-10", "2026-12-25", "2025-01-01"):
        saved(client, debt, "0.10", paid_on=day)
    history = client.get(f"{debt}/payments").json()
    assert [p["paid_on"] for p in history["items"]] == ["2026-12-25", "2026-12-10", "2025-01-01"]
    assert history["total"] == "0.30"


@pytest.mark.parametrize(
    ("fields", "field", "message"),
    [
        ({"amount": "2000.01"}, "amount", "No puede ser mayor que lo que debes: $2,000.00."),
        ({"amount": "0"}, "amount", "Debe ser mayor que 0."),
        ({"amount": "-5"}, "amount", "Debe ser mayor que 0."),
        ({"amount": "1.234"}, "amount", "Usa como máximo 2 decimales."),
        ({"amount": 500}, "amount", 'Escribe la cantidad como texto, por ejemplo "1234.50".'),
        ({"paid_on": None}, "paid_on", "Escribe la fecha como AAAA-MM-DD."),
        ({"paid_on": "2026-12-26"}, "paid_on", "La fecha no puede ser futura."),
        ({"request_id": None}, "request_id", "El identificador no es válido."),
        ({"debt_id": "x"}, "debt_id", "Este campo no está permitido."),
    ],
)
def test_rechaza_abonos_invalidos(
    client: TestClient, debt: str, fields: dict[str, Any], field: str, message: str
) -> None:
    response = pay(client, debt, **fields)
    assert response.status_code == 422
    assert response.json()["detail"] == [{"field": field, "message": message}]
    assert balance(client, debt) == "2000.00"
    assert client.get(f"{debt}/payments").json()["items"] == []


def test_dos_abonos_iguales_son_distintos(client: TestClient, debt: str) -> None:
    assert saved(client, debt, "500") != saved(client, debt, "500")
    assert balance(client, debt) == "1000.00"


def test_repetir_la_peticion_no_abona_dos_veces(client: TestClient, debt: str) -> None:
    request_id = str(uuid.uuid4())
    # Por el saldo completo: al repetirla, la deuda ya está liquidada.
    first = pay(client, debt, "2000", request_id=request_id)
    again = pay(client, debt, "2000.00", request_id=request_id)
    assert again.status_code == 201
    assert again.json() == first.json()
    assert len(client.get(f"{debt}/payments").json()["items"]) == 1

    for fields in ({"amount": "300"}, {"paid_on": "2026-12-19"}, {"notes": "Otra"}):
        changed = pay(client, debt, **{"amount": "2000", **fields}, request_id=request_id)
        assert changed.status_code == 409
        assert "ya se había guardado con otros datos" in changed.json()["detail"]
    # El mismo identificador en otra deuda es otro abono.
    assert pay(client, add(client, "50"), "50", request_id=request_id).status_code == 201


def test_repetir_la_peticion_no_revive_un_abono_eliminado(client: TestClient, debt: str) -> None:
    request_id = str(uuid.uuid4())
    client.delete(saved(client, debt, "500", request_id=request_id))
    response = pay(client, debt, "500", request_id=request_id)
    assert response.status_code == 409
    assert "después se eliminó" in response.json()["detail"]
    assert balance(client, debt) == "2000.00"


def test_corregir_ajusta_el_saldo_y_guarda_lo_anterior(
    client: TestClient, debt: str, session: Session
) -> None:
    payment = saved(client, debt, "500", notes="Efectivo")
    response = client.patch(payment, json={"amount": "300"})
    assert response.json()["payment"]["amount"] == "300.00"
    assert response.json()["payment"]["notes"] == "Efectivo"
    assert response.json()["debt"]["current_balance"] == "1700.00"

    client.patch(payment, json={"paid_on": "2026-12-01", "notes": ""})
    client.patch(payment, json={"paid_on": "2026-12-01"})  # Sin cambios: no deja rastro.
    assert balance(client, debt) == "1700.00"
    changes = session.scalars(select(DebtPaymentChange).order_by(DebtPaymentChange.amount)).all()
    assert [(c.change, str(c.amount), str(c.paid_on), c.notes) for c in changes] == [
        ("corrected", "300.00", "2026-12-20", "Efectivo"),
        ("corrected", "500.00", "2026-12-20", "Efectivo"),
    ]


def test_corregir_respeta_lo_que_se_debe(client: TestClient, debt: str) -> None:
    payment = saved(client, debt, "500")
    for body in ({"amount": "2000.01"}, {"paid_on": "2026-12-26"}, {"amount": None}):
        assert client.patch(payment, json=body).status_code == 422
    message = client.patch(payment, json={"amount": "2000.01"}).json()["detail"][0]["message"]
    assert message == "No puede ser mayor que lo que debes: $2,000.00."
    assert balance(client, debt) == "1500.00"
    client.patch(payment, json={"amount": "2000"})
    assert client.get(debt).json()["status"] == "settled"


def test_eliminar_devuelve_el_importe_y_guarda_lo_anterior(
    client: TestClient, debt: str, session: Session
) -> None:
    payment = saved(client, debt, "500")
    assert client.delete(payment).status_code == 204
    assert balance(client, debt) == "2000.00"
    assert client.delete(payment).status_code == 404
    change = session.scalars(select(DebtPaymentChange)).one()
    assert (change.change, str(change.amount)) == ("deleted", "500.00")
    assert payment.endswith(str(change.payment_id))


def test_deuda_liquidada(client: TestClient) -> None:
    debt, other = add(client, "100", "2026-12-01"), add(client, "7.50")
    payment = saved(client, debt, "100")
    assert client.get(debt).json()["status"] == "settled"
    assert client.get(debt).json()["current_balance"] == "0.00"

    main = client.get("/debts").json()
    assert ([d["id"] for d in main["items"]], main["total"]) == ([other[7:]], "7.50")
    assert client.get("/debts?status=overdue").json()["items"] == []
    assert client.get("/debts?search=mama").json()["total"] == "7.50"
    settled = client.get("/debts?status=settled").json()
    assert ([d["id"] for d in settled["items"]], settled["total"]) == ([debt[7:]], "0.00")

    response = pay(client, debt, "1")
    assert (response.status_code, response.json()) == (
        409,
        {"detail": "Esta deuda ya está liquidada."},
    )
    client.delete(payment)
    assert client.get(debt).json()["status"] == "overdue"


def test_todas_liquidadas_no_es_sin_deudas(client: TestClient, debt: str) -> None:
    saved(client, debt, "2000")
    assert client.get("/debts").json() == {
        "items": [],
        "total": "0.00",
        "filtered": False,
        "has_debts": True,
    }


def test_editar_el_saldo_no_cambia_los_abonos(client: TestClient, debt: str) -> None:
    saved(client, debt, "2000")
    assert client.patch(debt, json={"current_balance": "0"}).status_code == 422
    # El banco cobró intereses: vuelve a haber saldo.
    client.patch(debt, json={"current_balance": "80.00"})
    assert client.get(debt).json()["status"] == "active"
    assert client.get(f"{debt}/payments").json()["total"] == "2000.00"


def test_el_saldo_no_puede_exceder_lo_que_cabe(client: TestClient, debt: str) -> None:
    payment = saved(client, debt, "2000")
    client.patch(debt, json={"current_balance": "999999999999.99"})
    response = client.delete(payment)
    assert response.status_code == 409
    assert "demasiado grande" in response.json()["detail"]
    assert client.get(f"{debt}/payments").json()["total"] == "2000.00"


def test_eliminar_la_deuda_elimina_sus_abonos(
    client: TestClient, debt: str, session: Session
) -> None:
    client.patch(saved(client, debt, "500"), json={"amount": "400"})
    assert client.delete(debt).status_code == 204
    for model in (DebtPayment, DebtPaymentChange):
        assert session.scalar(select(func.count()).select_from(model)) == 0


def test_un_abono_no_crea_gastos(client: TestClient, debt: str, session: Session) -> None:
    saved(client, debt, "500")
    assert session.scalar(select(func.count()).select_from(Transaction)) == 0


def test_abonos_de_otra_persona_no_existen(client: TestClient, debt: str, session: Session) -> None:
    owner = User(email="otra@example.com", name="Otra")
    session.add(owner)
    session.flush()
    foreign = Debt(user_id=owner.id, custom_creditor_name="Beto", current_balance=100)
    session.add(foreign)
    session.flush()
    payment = DebtPayment(
        debt_id=foreign.id, request_id=uuid.uuid4(), amount=10, paid_on=date(2026, 1, 1)
    )
    session.add(payment)
    session.commit()

    path = f"/debts/{foreign.id}"
    assert client.get(f"{path}/payments").status_code == 404
    assert pay(client, path, "1").status_code == 404
    # Tampoco a través de una deuda propia.
    for base in (path, debt):
        assert (
            client.patch(f"{base}/payments/{payment.id}", json={"amount": "1"}).status_code == 404
        )
        assert client.delete(f"{base}/payments/{payment.id}").status_code == 404
