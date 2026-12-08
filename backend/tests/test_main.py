from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_create_and_search_note():
    res = client.post(
        "/api/notes",
        headers={"X-User": "alice"},
        json={"city": "Tokyo", "content": "Great matcha in Shibuya!", "lat": 35.6595, "lng": 139.7004},
    )
    assert res.status_code == 201
    data = res.json()
    assert data["city"] == "Tokyo"
    assert data["author"] == "alice"

    search = client.get("/api/notes?city=tokyo")
    assert search.status_code == 200
    assert any(n["content"] == "Great matcha in Shibuya!" for n in search.json())


def test_note_requires_auth():
    res = client.post(
        "/api/notes",
        json={"city": "Paris", "content": "Nice cafe", "lat": 48.8566, "lng": 2.3522},
    )
    assert res.status_code == 401


def test_note_300_char_limit():
    res = client.post(
        "/api/notes",
        headers={"X-User": "alice"},
        json={"city": "Paris", "content": "a" * 301, "lat": 48.8566, "lng": 2.3522},
    )
    assert res.status_code == 422
