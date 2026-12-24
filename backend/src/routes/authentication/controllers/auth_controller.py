from shared.auth.basic import verify

from ..schema.auth_schema import LoginRequest, LoginResponse


def authenticate_demo_user(credentials: LoginRequest) -> LoginResponse:
    email = verify(credentials.email, credentials.password)
    return LoginResponse(success=True, message="Login successful", email=email)
