from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

import pytest
from sqlalchemy import func, select

from scripts.check_schema import check_schema
from scripts.seed_demo import seed
from src.models import MenuItem, Payment

BASKET = {"items": [{"menu_item_id": 1, "quantity": 2}]}
DINE = {**BASKET, "order_type": "dine_in", "table_id": 1}
TAKE = {**BASKET, "order_type": "takeaway"}
PAY = {"amount": "512.40", "payment_method": "upi"}


def ok(response, code=200):
    assert response.status_code == code, response.text
    return response.json()


def invoiced(c):
    order = ok(c.post("orders", json=DINE), 201)
    path = f"orders/{order['id']}"
    assert order["subtotal"] == "498.00"
    assert c.post(path + "/invoice", json={}).status_code == 409
    ok(c.post(path + "/place"))
    amount = {"discount_amount": "10.00"}
    quote = ok(c.post(path + "/preview", json=amount))
    assert quote["tax_amount"] == "24.40"
    inv = ok(c.post(path + "/invoice", json=amount), 201)
    assert inv["grand_total"] == quote["grand_total"] == "512.40"
    return path, f"invoices/{inv['id']}"


def test_billing(client):
    path, invoice = invoiced(client)
    assert ok(client.get("tables"))[0]["status"] == "occupied"
    assert client.post(path + "/invoice", json={}).status_code == 409
    assert client.post(path + "/cancel").status_code == 409
    assert client.put(path, json=BASKET).status_code == 409
    assert (
        client.post(invoice + "/pay", json=dict(PAY, amount="0.01")).status_code == 422
    )
    assert ok(client.get(invoice))["status"] == "unpaid"
    assert ok(client.get("reports/sales"))["paid_orders"] == 0
    ok(client.post(invoice + "/pay", json=PAY), 201)
    assert client.post(invoice + "/pay", json=PAY).status_code == 409
    assert ok(client.get(invoice))["status"] == "paid"
    assert ok(client.get(path))["status"] == "completed"
    assert ok(client.get("tables"))[0]["status"] == "available"
    assert "512.40" in client.get(invoice + "/receipt").text
    assert len(ok(client.get("payments"))) == 1
    dashboard = ok(client.get("dashboard"))
    assert dashboard["today"]["revenue"] == "512.40"
    assert dashboard["today"]["top_items"] == [{"name": "Paneer Tikka", "quantity": 2}]
    assert dashboard["today"]["by_method"]["upi"] == "512.40"
    assert dashboard["tables"]["available"] == 10
    assert ok(client.get("audit-logs"))[0]["action"] == "payment_success"


def test_order_changes_keep_snapshot(client):
    o = ok(client.post("orders", json=TAKE), 201)
    assert o["table_id"] is None
    ok(
        client.put(
            "menu-items/1", json=dict(category_id=1, name="Changed", price="40.00")
        )
    )
    path = f"orders/{o['id']}"
    order = ok(client.put(path, json={"items": [{"menu_item_id": 1, "quantity": 3}]}))
    assert order["items"][0]["item_name"] == "Paneer Tikka"
    assert order["subtotal"] == "747.00"
    ok(client.post(path + "/place"))
    assert (
        client.post(path + "/invoice", json={"discount_amount": "747.00"}).status_code
        == 422
    )
    assert ok(client.post(path + "/cancel"))["status"] == "cancelled"
    assert client.post(path + "/place").status_code == 409
    assert (
        ok(client.get("orders?status=cancelled&order_type=takeaway"))[0]["id"]
        == o["id"]
    )


def test_lossless_rollback(client):
    assert (
        client.post(
            "orders", json=dict(DINE, items=[dict(menu_item_id=888, quantity=1)])
        ).status_code
        == 409
    )
    assert ok(client.get("tables"))[0]["status"] == "available"
    assert not ok(client.get("orders"))
    order = ok(client.post("orders", json=DINE), 201)
    path = f"orders/{order['id']}"
    assert (
        client.put(
            path, json={"items": [dict(menu_item_id=888, quantity=1)]}
        ).status_code
        == 409
    )
    assert ok(client.get(path))["subtotal"] == "498.00"
    assert client.post("orders", json=DINE).status_code == 409
    ok(client.post(path + "/cancel"))
    assert ok(client.get("tables"))[0]["status"] == "available"


@pytest.mark.parametrize(
    "payload",
    [
        dict(DINE, table_id=None),
        dict(TAKE, table_id=1),
        dict(TAKE, items=[]),
        dict(TAKE, items=[dict(menu_item_id=1, quantity=0)]),
        dict(TAKE, items=[dict(menu_item_id=1, quantity=1, unit_price=1)]),
    ],
)
def test_invalid_orders(client, payload):
    assert client.post("orders", json=payload).status_code == 422


def test_setup_and_availability(client, factory):
    with factory.begin() as db:
        seed(db)
        check_schema(db.connection())
        assert db.scalar(select(func.count(MenuItem.id))) == 20
    assert len(ok(client.get("categories"))) == 5
    assert len(ok(client.get("menu-items?q=Paneer"))) == 3
    assert client.post("categories", json={"name": "Starters"}).status_code == 409
    ok(client.delete("categories/1"))
    assert len(ok(client.get("menu-items?available_only=true"))) == 16
    assert client.post("orders", json=TAKE).status_code == 409
    ok(client.put("tables/1", json=dict(table_number="T01", capacity=4, reserved=True)))
    assert client.post("orders", json=DINE).status_code == 409
    assert (
        client.get("reports/sales?start=2026-02-10&end=2026-02-01").status_code == 422
    )


def test_rounding_receipt_and_takeaway(client):
    ok(
        client.put(
            "settings",
            json={"restaurant_name": "<script>alert(1)</script>", "tax_rate": "5"},
        )
    )
    ok(client.put("menu-items/1", json=dict(name="Test", price="0.10", category_id=1)))
    order = ok(
        client.post(
            "orders", json=dict(TAKE, items=[dict(menu_item_id=1, quantity=1)])
        ),
        201,
    )
    path = f"orders/{order['id']}"
    ok(client.post(path + "/place"))
    inv = ok(client.post(path + "/invoice", json={}), 201)
    assert inv["grand_total"] == "0.11"
    path = f"invoices/{inv['id']}"
    ok(client.post(path + "/pay", json=dict(payment_method="cash", amount="0.11")), 201)
    html = client.get(path + "/receipt").text
    assert "&lt;script&gt;" in html and "<script>" not in html


def test_report_boundaries(client, factory):
    _, invoice = invoiced(client)
    ok(client.post(invoice + "/pay", json=PAY), 201)
    with factory.begin() as db:
        db.scalar(select(Payment)).paid_at = datetime(2026, 1, 1, 18, 30)
    assert ok(client.get("reports/sales?end=2026-01-01"))["paid_orders"] == 0
    assert ok(client.get("reports/sales?end=2026-01-02"))["paid_orders"] == 1


def test_concurrent_table_claim(client):
    with ThreadPoolExecutor(2) as pool:
        codes = list(
            pool.map(lambda _: client.post("orders", json=DINE).status_code, range(2))
        )
    assert sorted(codes) == [201, 409]
    assert len(ok(client.get("orders"))) == 1


def test_concurrent_payment(client):
    _, invoice = invoiced(client)
    with ThreadPoolExecutor(2) as pool:
        codes = list(
            pool.map(
                lambda _: client.post(invoice + "/pay", json=PAY).status_code, range(2)
            )
        )
    assert sorted(codes) == [201, 409]
    assert len(ok(client.get("payments"))) == 1
