from fastapi import APIRouter, Depends

from shared.auth.basic import require_demo

from .authentication.main import router as auth_router
from .billing.main import router as billing_router
from .dashboard.main import router as dashboard_router
from .menu_management.main import router as menu_router
from .order_management.main import router as order_router
from .payment_management.main import router as payment_router
from .reports.main import router as report_router
from .settings.main import router as settings_router
from .table_management.main import router as table_router

api = APIRouter(prefix="/api/v1")
api.include_router(auth_router)
protected = APIRouter(dependencies=[Depends(require_demo)])
protected.include_router(menu_router)
protected.include_router(table_router)
protected.include_router(order_router)
protected.include_router(billing_router)
protected.include_router(payment_router)
protected.include_router(dashboard_router)
protected.include_router(report_router)
protected.include_router(settings_router)
api.include_router(protected)
