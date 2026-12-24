from fastapi import APIRouter, Query

from shared.common_utils.api import DB

from ..controllers import order_controller as ctrl
from ..schema.order_schema import Basket, NewOrder, OrderType, Status

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.get("")
def orders(
    db: DB,
    status: Status | None = None,
    order_type: OrderType | None = None,
    table_id: int | None = None,
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    return ctrl.list_orders(db, status, order_type, table_id, offset, limit)


@router.post("", status_code=201)
def create_order(data: NewOrder, db: DB):
    return ctrl.save(db, data)


@router.get("/{key}")
def order(key: int, db: DB):
    return ctrl.detail(db, key)


@router.put("/{key}")
def replace_items_and_notes(key: int, data: Basket, db: DB):
    return ctrl.save(db, data, key)


@router.post("/{key}/place")
def place_order(key: int, db: DB):
    return ctrl.transition(db, key, "place")


@router.post("/{key}/cancel")
def cancel_order(key: int, db: DB):
    return ctrl.transition(db, key, "cancel")
