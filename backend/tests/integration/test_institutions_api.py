from fastapi.testclient import TestClient

PATH = "/creditor-institutions"


def test_devuelve_el_catalogo_en_orden_alfabetico(client: TestClient) -> None:
    response = client.get(PATH)
    assert response.status_code == 200
    institutions = response.json()
    names = [i["name"] for i in institutions]
    assert len(names) == 62
    # Ignora mayúsculas (BBVA, BIAfirme, BNP) y acentos (Dondé, Ualá).
    assert names[:2] == ["Actinver", "Afirme"]
    assert names.index("Bansí") < names.index("Barclays") < names.index("BBVA México")
    assert names[-3:] == ["Ualá", "Ve por Más", "Volkswagen Bank"]
    assert set(institutions[0]) == {"id", "code", "name", "kind"}
    assert institutions[0]["kind"] == "bank"


def test_el_catalogo_es_de_solo_lectura(client: TestClient) -> None:
    item = f"{PATH}/{client.get(PATH).json()[0]['id']}"
    assert client.post(PATH, json={"name": "Otro"}).status_code == 405
    for method in ("PUT", "PATCH", "DELETE"):
        assert client.request(method, PATH).status_code == 405
        assert client.request(method, item).status_code == 404
