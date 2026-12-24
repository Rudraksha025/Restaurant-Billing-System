from decimal import Decimal

from pydantic import Field

from shared.common_utils.api import Name, Note, Payload


class SettingsInput(Payload):
    restaurant_name: Name
    address: Note | None = None
    phone: str | None = Field(None, max_length=20)
    tax_rate: Decimal = Field(
        ge=0, le=100, max_digits=5, decimal_places=2, allow_inf_nan=False
    )
