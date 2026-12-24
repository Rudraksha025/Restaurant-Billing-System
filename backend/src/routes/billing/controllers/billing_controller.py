from decimal import ROUND_HALF_UP, Decimal
from html import escape

from sqlalchemy import select

from shared.common_utils.api import check, fetch, number, record, row
from src.models import Invoice, Order, Payment, RestaurantSettings

from ...order_management.controllers.order_controller import MAX_TOTAL, editable, lines


def calculate(items, discount, rate):
    check(
        items
        and all(
            i.quantity > 0
            and i.unit_price > 0
            and i.line_total == i.quantity * i.unit_price
            for i in items
        ),
        "Invalid order lines",
    )
    subtotal = sum(i.line_total for i in items)
    check(0 <= discount < subtotal, "Discount must be smaller than the subtotal", 422)
    check(0 <= rate <= 100, "Invalid configured tax rate")
    net = subtotal - discount
    tax = (net * rate / 100).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    check(net + tax <= MAX_TOTAL, "Invoice exceeds the supported limit", 422)
    return dict(
        subtotal=subtotal,
        discount_amount=discount,
        tax_rate=rate,
        tax_amount=tax,
        grand_total=net + tax,
    )


def issue(db, key, data, preview=False):
    order = editable(db, key)
    check(order.status == "placed", "Place the order before billing")
    settings = fetch(db, RestaurantSettings, 1, lock=True)
    amounts = calculate(
        lines(db, key, lock=True), data.discount_amount, settings.tax_rate
    )
    if preview:
        return {k: f"{v:.2f}" for k, v in amounts.items()}
    obj = Invoice(order_id=key, invoice_number=number("INV"), **amounts)
    db.add(obj)
    return record(db, obj, "invoice_issued")


def invoices(db, status, offset, limit):
    stmt = select(Invoice)
    if status:
        stmt = stmt.where(Invoice.status == status)
    return [
        row(i)
        for i in db.scalars(
            stmt.order_by(Invoice.issued_at.desc(), Invoice.id.desc())
            .offset(offset)
            .limit(limit)
        )
    ]


def detail(db, key):
    inv = fetch(db, Invoice, key)
    payments = select(Payment).where(Payment.invoice_id == key)
    return {
        **row(inv),
        "order": row(fetch(db, Order, inv.order_id)),
        "items": [row(i) for i in lines(db, inv.order_id)],
        "restaurant": row(fetch(db, RestaurantSettings, 1)),
        "payments": [row(p) for p in db.scalars(payments)],
    }


def receipt(db, key):
    data = detail(db, key)
    shop = data["restaurant"]

    def safe(value):
        return escape(str(value or ""))

    body = "".join(
        f"<tr><td>{safe(i['item_name'])}</td><td>{i['quantity']}</td><td>{i['unit_price']}</td><td>{i['line_total']}</td></tr>"
        for i in data["items"]
    )
    method = ", ".join(
        safe(p["payment_method"]) for p in data["payments"] if p["status"] == "success"
    )
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1"><title>{safe(data["invoice_number"])}</title>
    <style>body{{max-width:440px;margin:28px auto;padding:10px;font:15px system-ui;color:#142c27}}
    h1{{font-size:22px}}table{{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}}
    td,th{{text-align:right;padding:6px 2px}}td:first-child,th:first-child{{text-align:left;overflow-wrap:anywhere}}
    thead,tfoot{{border-block:1px dashed}}small{{color:#54655f}}@media print{{body{{margin:0;font-size:11px}}}}</style></head>
    <body><small>DEMO RECEIPT &middot; INR</small><h1>{safe(shop["restaurant_name"])}</h1>
    {safe(shop["address"])} {safe(shop["phone"])}<p>{safe(data["invoice_number"])}<br>{safe(data["order"]["order_number"])}
    &middot; {safe(data["order"]["order_type"])}<br>{safe(data["issued_at"])}</p>
    <table><thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>{body}</tbody>
    <tfoot><tr><td colspan="3">Subtotal</td><td>{data["subtotal"]}</td></tr>
    <tr><td colspan="3">Discount</td><td>-{data["discount_amount"]}</td></tr>
    <tr><td colspan="3">Tax ({data["tax_rate"]}%)</td><td>{data["tax_amount"]}</td></tr>
    <tr><th colspan="3">Total (INR)</th><th>{data["grand_total"]}</th></tr></tfoot></table>
    <p>{safe(data["status"]).upper()} {method}</p><small>Thank you for visiting.</small></body></html>"""
