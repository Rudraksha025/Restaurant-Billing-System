from datetime import datetime, timedelta

from sqlalchemy import func, select

from shared.common_utils.clock import IST
from src.models import Invoice, Order, RestaurantTable

from ...order_management.controllers.order_controller import list_orders
from ...reports.controllers.report_controller import sales
from ..schema.dashboard_schema import Dashboard


def summary(db):
    today = datetime.now(IST).date()
    counts = (
        select(RestaurantTable.status, func.count())
        .where(RestaurantTable.is_active.is_(True))
        .group_by(RestaurantTable.status)
    )
    tables = {"available": 0, "occupied": 0, "reserved": 0}
    tables.update(dict(db.execute(counts).all()))
    return Dashboard(
        today=sales(db, today, today),
        last_seven_days=sales(db, today - timedelta(days=6), today).daily,
        tables=tables,
        open_orders=db.scalar(
            select(func.count(Order.id)).where(Order.status.in_(["draft", "placed"]))
        ),
        unpaid_invoices=db.scalar(
            select(func.count(Invoice.id)).where(Invoice.status == "unpaid")
        ),
        recent_orders=list_orders(db, None, None, None, 0, 8),
    )
