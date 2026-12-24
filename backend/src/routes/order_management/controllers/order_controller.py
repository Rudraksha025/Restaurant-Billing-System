from decimal import Decimal

from sqlalchemy import delete, select, update

from shared.common_utils.api import check, fetch, number, record, row
from shared.common_utils.clock import utcnow
from src.models import Category, Invoice, MenuItem, Order, OrderItem, RestaurantTable

MAX_TOTAL = Decimal("9999999999.99")


def list_orders(db, status, order_type, table_id, offset, limit):
    stmt = select(Order, Invoice.id, Invoice.status).outerjoin(Invoice)
    for column, value in (
        (Order.status, status),
        (Order.order_type, order_type),
        (Order.table_id, table_id),
    ):
        if value is not None:
            stmt = stmt.where(column == value)
    stmt = (
        stmt.order_by(Order.created_at.desc(), Order.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return [
        {**row(o), "invoice_id": i, "invoice_status": s} for o, i, s in db.execute(stmt)
    ]


def lines(db, key, lock=False):
    stmt = select(OrderItem).where(OrderItem.order_id == key).order_by(OrderItem.id)
    return db.scalars(stmt.with_for_update() if lock else stmt).all()


def detail(db, key):
    order = fetch(db, Order, key)
    items = lines(db, key)
    invoice = db.scalar(select(Invoice).where(Invoice.order_id == key))
    return {
        **row(order),
        "items": [row(i) for i in items],
        "subtotal": f"{sum(i.line_total for i in items):.2f}",
        "invoice": row(invoice) if invoice else None,
    }


def editable(db, key):
    order = fetch(db, Order, key, lock=True)
    check(order.status in ("draft", "placed"), "Order is closed")
    existing = db.scalar(
        select(Invoice.id).where(Invoice.order_id == key).with_for_update()
    )
    check(existing is None, "An invoiced order is locked")
    return order


def release(db, order):
    if order.table_id is not None:
        table = fetch(db, RestaurantTable, order.table_id, lock=True)
        check(table.status == "occupied", "Table assignment has changed")
        table.status = "available"


def save(db, data, key=None):
    previous = {}
    if key is None:
        if data.table_id is not None:
            # A conditional write serializes competing attempts to claim a table.
            result = db.execute(
                update(RestaurantTable)
                .where(
                    RestaurantTable.id == data.table_id,
                    RestaurantTable.is_active.is_(True),
                    RestaurantTable.status == "available",
                )
                .values(status="occupied")
                .execution_options(synchronize_session=False)
            )
            check(result.rowcount == 1, "Table is unavailable")
        order = Order(
            order_number=number("ORD"),
            order_type=data.order_type,
            table_id=data.table_id,
        )
        db.add(order)
        db.flush()
    else:
        order = editable(db, key)
        previous = {line.menu_item_id: line for line in lines(db, key, lock=True)}
        db.execute(delete(OrderItem).where(OrderItem.order_id == key))
    order.notes = data.notes
    order.updated_at = utcnow()
    ids = {i.menu_item_id for i in data.items}
    query = (
        select(MenuItem)
        .join(Category)
        .where(
            MenuItem.id.in_(ids),
            MenuItem.is_available.is_(True),
            Category.is_active.is_(True),
        )
        .order_by(MenuItem.id)
        .with_for_update()
    )
    menu = {item.id: item for item in db.scalars(query)}
    check(len(menu) == len(ids), "One or more menu items are unavailable")
    subtotal = Decimal(0)
    for line in data.items:
        item = menu[line.menu_item_id]
        old = previous.get(item.id)
        price = old.unit_price if old else item.price
        name = old.item_name if old else item.name
        amount = price * line.quantity
        subtotal += amount
        check(
            price > 0 and subtotal <= MAX_TOTAL,
            "Invalid price or order total exceeds limit",
            422,
        )
        db.add(
            OrderItem(
                order_id=order.id,
                item_name=name,
                unit_price=price,
                line_total=amount,
                **line.model_dump(),
            )
        )
    record(db, order, "order_created" if key is None else "order_edited")
    return detail(db, order.id)


def transition(db, key, action):
    order = editable(db, key)
    if action == "place":
        check(order.status == "draft", "Order has already been placed")
        check(bool(lines(db, key, lock=True)), "Empty order")
        order.status = "placed"
    else:
        release(db, order)
        order.status = "cancelled"
    return record(db, order, order.status)
