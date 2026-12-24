from typing import Literal

from fastapi import APIRouter, Query
from fastapi.responses import HTMLResponse

from shared.common_utils.api import DB

from ..controllers import billing_controller as ctrl
from ..schema.billing_schema import InvoiceInput

router = APIRouter(tags=["Billing"])


@router.post("/orders/{key}/preview")
def preview(key: int, data: InvoiceInput, db: DB):
    return ctrl.issue(db, key, data, preview=True)


@router.post("/orders/{key}/invoice", status_code=201)
def invoice_order(key: int, data: InvoiceInput, db: DB):
    return ctrl.issue(db, key, data)


@router.get("/invoices")
def invoices(
    db: DB,
    status: Literal["paid", "unpaid"] | None = None,
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    return ctrl.invoices(db, status, offset, limit)


@router.get("/invoices/{key}")
def invoice(key: int, db: DB):
    return ctrl.detail(db, key)


@router.get("/invoices/{key}/receipt", response_class=HTMLResponse)
def receipt(key: int, db: DB):
    return HTMLResponse(
        ctrl.receipt(db, key),
        headers={
            "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
            "Cache-Control": "no-store",
        },
    )
