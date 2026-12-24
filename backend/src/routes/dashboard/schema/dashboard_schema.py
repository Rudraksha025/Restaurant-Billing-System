from pydantic import BaseModel

from ...reports.schema.report_schema import SalesReport


class Dashboard(BaseModel):
    today: SalesReport
    last_seven_days: list[dict]
    tables: dict[str, int]
    open_orders: int
    unpaid_invoices: int
    recent_orders: list[dict]
