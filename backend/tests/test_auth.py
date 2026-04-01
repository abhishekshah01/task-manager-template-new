"""Tests for do.it auth endpoints."""
from fastapi.testclient import TestClient


def test_signup_success(client: TestClient):
    resp = client.post("/api/auth/signup", json={
        "email": "test@doit.io",
        "password": "password123",
        "name": "Test User",
    })
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert data["user"]["email"] == "test@doit.io"


def test_signup_duplicate(client: TestClient):
    client.post("/api/auth/signup", json={
        "email": "dup@doit.io",
        "password": "password123",
        "name": "Dup User",
    })
    resp = client.post("/api/auth/signup", json={
        "email": "dup@doit.io",
        "password": "password123",
        "name": "Dup User",
    })
    assert resp.status_code == 409


def test_login_success(client: TestClient):
    client.post("/api/auth/signup", json={
        "email": "login@doit.io",
        "password": "password123",
        "name": "Login User",
    })
    resp = client.post("/api/auth/login", json={
        "email": "login@doit.io",
        "password": "password123",
    })
    assert resp.status_code == 200
    assert "access_token" in resp.json()


def test_login_invalid(client: TestClient):
    resp = client.post("/api/auth/login", json={
        "email": "nobody@doit.io",
        "password": "wrong",
    })
    assert resp.status_code == 401


def test_me_unauthenticated(client: TestClient):
    resp = client.get("/api/auth/me")
    assert resp.status_code == 401


def test_me_authenticated(client: TestClient):
    signup = client.post("/api/auth/signup", json={
        "email": "me@doit.io",
        "password": "password123",
        "name": "Me User",
    })
    token = signup.json()["access_token"]
    resp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert resp.json()["email"] == "me@doit.io"


def test_logout(client: TestClient):
    resp = client.post("/api/auth/logout")
    assert resp.status_code == 200
