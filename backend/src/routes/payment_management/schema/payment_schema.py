from typing import Literal

from pydantic import Field

from shared.common_utils.api import Money, Payload


class PaymentInput(Payload):
    payment_method: Literal["cash", "card", "upi"]
    amount: Money = Field(gt=0)
    reference_number: str | None = Field(None, max_length=100)
