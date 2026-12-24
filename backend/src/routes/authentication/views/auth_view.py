from fastapi import APIRouter

from ..controllers.auth_controller import authenticate_demo_user
from ..schema.auth_schema import LoginRequest, LoginResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login")
def login(payload: LoginRequest) -> LoginResponse:
    return authenticate_demo_user(payload)
