from decimal import Decimal

from shared.common_utils.api import Money, Payload


class InvoiceInput(Payload):
    discount_amount: Money = Decimal("0.00")
