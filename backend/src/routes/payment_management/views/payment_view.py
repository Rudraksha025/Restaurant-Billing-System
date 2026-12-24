from fastapi import APIRouter, Query

from shared.common_utils.api import DB

from ..controllers import payment_controller as ctrl
from ..schema.payment_schema import PaymentInput

router = APIRouter(tags=["Demo payments"])


@router.post("/invoices/{key}/pay", status_code=201)
def pay_invoice(key: int, data: PaymentInput, db: DB):
    return ctrl.pay(db, key, data)


@router.get("/payments")
def payments(
    db: DB, offset: int = Query(0, ge=0), limit: int = Query(50, ge=1, le=200)
):
    return ctrl.history(db, offset, limit)
