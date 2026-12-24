from sqlalchemy import select

from shared.common_utils.api import check, fetch, record, row
from src.models import Order, RestaurantTable


def tables(db):
    stmt = (
        select(RestaurantTable, Order.id)
        .outerjoin(
            Order,
            (Order.table_id == RestaurantTable.id)
            & Order.status.in_(["placed", "draft"]),
        )
        .order_by(RestaurantTable.table_number)
    )
    return [{**row(t), "active_order_id": o} for t, o in db.execute(stmt)]


def save(db, data, key=None):
    if key is None:
        obj = RestaurantTable()
        db.add(obj)
    else:
        obj = fetch(db, RestaurantTable, key, lock=True)
        check(obj.status != "occupied", "Finish or cancel the active order first")
    check(data.is_active or not data.reserved, "Cannot reserve an inactive table", 422)
    obj.table_number = data.table_number
    obj.capacity = data.capacity
    obj.is_active = data.is_active
    obj.status = "reserved" if data.reserved else "available"
    return record(db, obj, "table_saved")
