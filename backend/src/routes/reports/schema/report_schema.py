from datetime import date

from pydantic import BaseModel


class SalesReport(BaseModel):
    start: date
    end: date
    currency: str = "INR"
    timezone: str = "Asia/Kolkata"
    revenue: str
    paid_orders: int
    average_bill: str
    tax: str
    discounts: str
    by_method: dict[str, str]
    daily: list[dict]
    top_items: list[dict]
