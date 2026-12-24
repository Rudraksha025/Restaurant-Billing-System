from datetime import date

from fastapi import APIRouter, Query

from shared.common_utils.api import DB

from ..controllers import report_controller as ctrl
from ..schema.report_schema import SalesReport

router = APIRouter(tags=["Reports"])


@router.get("/reports/sales")
def sales(db: DB, start: date | None = None, end: date | None = None) -> SalesReport:
    """Inclusive payment dates in India. Defaults to today."""
    return ctrl.sales(db, start, end)


@router.get("/audit-logs")
def activity(
    db: DB, offset: int = Query(0, ge=0), limit: int = Query(50, ge=1, le=200)
):
    return ctrl.audit(db, limit, offset)
