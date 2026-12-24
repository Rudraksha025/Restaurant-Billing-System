from secrets import compare_digest

from fastapi import Depends, HTTPException
from fastapi.security import HTTPBasic, HTTPBasicCredentials

from src.config.env_var import get_settings

basic = HTTPBasic(
    auto_error=False, description="Use the static demo email and password over HTTPS."
)


def verify(email: str, password: str):
    s = get_settings()
    email_ok = compare_digest(
        email.strip().casefold().encode(), s.DEMO_EMAIL.strip().casefold().encode()
    )
    password_ok = compare_digest(password.encode(), s.DEMO_PASSWORD.encode())
    if not (email_ok and password_ok):
        raise HTTPException(401, "Invalid email or password")
    return s.DEMO_EMAIL


def require_demo(credentials: HTTPBasicCredentials | None = Depends(basic)):
    if not credentials:
        raise HTTPException(
            401, "Demo credentials required", headers={"WWW-Authenticate": "Basic"}
        )
    return verify(credentials.username, credentials.password)
