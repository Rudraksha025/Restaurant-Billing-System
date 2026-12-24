def test_login_success(client):
    response = client.post(
        "auth/login", json={"email": "DEMO@example.org", "password": "test-password"}
    )
    assert response.status_code == 200
    assert response.json() == dict(
        success=True, message="Login successful", email="demo@example.org"
    )


def test_login_invalid_password(client):
    response = client.post(
        "auth/login", json={"email": "demo@example.org", "password": "bad"}
    )
    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid email or password"}


def test_public_and_private(client):
    del client.headers["Authorization"]
    assert client.get("orders").status_code == 401
    assert client.get("http://testserver/health").status_code == 200
    assert client.get("http://testserver/ready").status_code == 200
    r = client.post("auth/login", json={"email": "bad", "password": "private-string"})
    assert r.status_code == 422 and "private-string" not in r.text
    assert (
        client.options(
            "orders",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "authorization,content-type",
            },
        ).status_code
        == 200
    )
