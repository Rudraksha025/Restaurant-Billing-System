from sqlalchemy import select, update

from shared.common_utils.api import check, fetch, record, row
from src.models import Invoice, Order, Payment

from ...order_management.controllers.order_controller import release


def pay(db, key, data):
    # Lock the order first, matching the edit and invoicing lock order.
    order_id = db.scalar(select(Invoice.order_id).where(Invoice.id == key))
    check(order_id is not None, "Invoice not found", 404)
    order = fetch(db, Order, order_id, lock=True)
    inv = fetch(db, Invoice, key, lock=True)
    check(
        order.status == "placed" and inv.status == "unpaid",
        "Invoice already paid or order closed",
    )
    check(data.amount == inv.grand_total, "Pay the exact invoice total", 422)
    previous = db.scalar(
        select(Payment.id)
        .where(Payment.invoice_id == key, Payment.status == "success")
        .with_for_update()
    )
    check(previous is None, "Payment already recorded")
    changed = db.execute(
        update(Invoice)
        .where(Invoice.id == key, Invoice.status == "unpaid")
        .values(status="paid")
        .execution_options(synchronize_session=False)
    )
    check(changed.rowcount == 1, "Invoice already paid")
    release(db, order)
    order.status = "completed"
    payment = Payment(invoice_id=key, status="success", **data.model_dump())
    db.add(payment)
    return record(db, payment, "payment_success", invoice_id=key, order_id=order.id)


def history(db, offset, limit):
    stmt = (
        select(Payment)
        .order_by(Payment.paid_at.desc(), Payment.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return [row(p) for p in db.scalars(stmt)]
