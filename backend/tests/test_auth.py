def test_register_and_login(client):
    r = client.post("/api/v1/auth/register", json={
        "email": "test@natiir.com", "password": "password123",
        "full_name": "Test User", "roles": ["buyer"],
    })
    assert r.status_code == 201, r.text
    r = client.post("/api/v1/auth/login", json={
        "email": "test@natiir.com", "password": "password123",
    })
    assert r.status_code == 200
    token = r.json()["access_token"]
    me = client.get("/api/v1/auth/me",
                    headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "test@natiir.com"


def test_duplicate_email_rejected(client):
    payload = {"email": "dup@natiir.com", "password": "password123",
               "full_name": "Dup User"}
    assert client.post("/api/v1/auth/register", json=payload).status_code == 201
    assert client.post("/api/v1/auth/register", json=payload).status_code == 400


def test_wrong_password_rejected(client):
    client.post("/api/v1/auth/register", json={
        "email": "wp@natiir.com", "password": "password123", "full_name": "WP"})
    r = client.post("/api/v1/auth/login", json={
        "email": "wp@natiir.com", "password": "wrongpass1"})
    assert r.status_code == 401