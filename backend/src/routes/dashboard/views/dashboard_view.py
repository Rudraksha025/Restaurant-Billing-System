from fastapi import APIRouter

from shared.common_utils.api import DB

from ..controllers.dashboard_controller import summary
from ..schema.dashboard_schema import Dashboard

router = APIRouter(tags=["Dashboard"])


@router.get("/dashboard")
def dashboard(db: DB) -> Dashboard:
    return summary(db)
