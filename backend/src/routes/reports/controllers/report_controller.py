from collections import defaultdict
from datetime import datetime, time, timedelta
from decimal import ROUND_HALF_UP, Decimal

from sqlalchemy import func, select

from shared.common_utils.api import check, row
from shared.common_utils.clock import IST
from src.models import AuditLog, Invoice, OrderItem, Payment

from ..schema.report_schema import SalesReport


def sales(db, start, end):
    today = datetime.now(IST).date()
    end = end or today
    start = start or end
    check(
        1900 <= start.year and end.year <= 9998 and 0 <= (end - start).days < 366,
        "Select 1 to 366 days in chronological order",
        422,
    )
    offset = IST.utcoffset(None)
    first = datetime.combine(start, time.min) - offset
    until = datetime.combine(end, time.min) - offset + timedelta(days=1)
    where = (
        Payment.status == "success",
        Payment.paid_at >= first,
        Payment.paid_at < until,
        Invoice.status == "paid",
    )
    payments = (
        select(
            Payment.paid_at,
            Payment.payment_method,
            Payment.amount,
            Invoice.tax_amount,
            Invoice.discount_amount,
        )
        .join(Invoice)
        .where(*where)
    )
    daily = defaultdict(Decimal)
    methods = defaultdict(Decimal)
    count = 0
    tax = discounts = revenue = Decimal(0)
    for paid_at, method, amount, t, d in db.execute(
        payments.execution_options(yield_per=500)
    ):
        daily[(paid_at + offset).date()] += amount
        methods[method] += amount
        count += 1
        tax += t
        discounts += d
        revenue += amount
    qty = func.sum(OrderItem.quantity)
    best = (
        select(OrderItem.item_name, qty)
        .select_from(Payment)
        .join(Invoice)
        .join(OrderItem, OrderItem.order_id == Invoice.order_id)
        .where(*where)
        .group_by(OrderItem.item_name)
        .order_by(qty.desc(), OrderItem.item_name)
        .limit(10)
    )
    avg = (revenue / (count or 1)).quantize(Decimal(".01"), rounding=ROUND_HALF_UP)
    return SalesReport(
        start=start,
        end=end,
        revenue=f"{revenue:.2f}",
        paid_orders=count,
        average_bill=str(avg),
        tax=f"{tax:.2f}",
        discounts=f"{discounts:.2f}",
        by_method={key: f"{methods[key]:.2f}" for key in ("cash", "card", "upi")},
        daily=[
            {"date": str(day), "revenue": f"{daily[day]:.2f}"}
            for day in (
                start + timedelta(days=i) for i in range((end - start).days + 1)
            )
        ],
        top_items=[{"name": name, "quantity": int(n)} for name, n in db.execute(best)],
    )


def audit(db, limit, offset):
    stmt = (
        select(AuditLog)
        .order_by(AuditLog.created_at.desc(), AuditLog.id.desc())
        .limit(limit)
        .offset(offset)
    )
    return [row(a) for a in db.scalars(stmt)]
