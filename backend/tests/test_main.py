import uuid
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def get_auth_headers():
    username = f"user_{uuid.uuid4().hex[:8]}"
    res = client.post(
        "/api/auth/register",
        json={"username": username, "password": "secret123"},
    )
    assert res.status_code == 201
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}, username


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_register_and_login():
    username = f"login_{uuid.uuid4().hex[:8]}"
    reg = client.post("/api/auth/register", json={"username": username, "password": "mypassword"})
    assert reg.status_code == 201

    login = client.post("/api/auth/login", json={"username": username, "password": "mypassword"})
    assert login.status_code == 200
    assert login.json()["username"] == username
    assert "access_token" in login.json()

    bad = client.post("/api/auth/login", json={"username": username, "password": "wrong"})
    assert bad.status_code == 401


def test_create_and_search_note():
    headers, username = get_auth_headers()
    res = client.post(
        "/api/notes",
        headers=headers,
        json={"city": "Tokyo", "content": "Great matcha in Shibuya!", "lat": 35.6595, "lng": 139.7004},
    )
    assert res.status_code == 201
    data = res.json()
    assert data["city"] == "Tokyo"
    assert data["author"] == username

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
    headers, _ = get_auth_headers()
    res = client.post(
        "/api/notes",
        headers=headers,
        json={"city": "Paris", "content": "a" * 301, "lat": 48.8566, "lng": 2.3522},
    )
    assert res.status_code == 422
