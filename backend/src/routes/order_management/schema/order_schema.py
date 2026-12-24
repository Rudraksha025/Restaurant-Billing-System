from typing import Literal

from pydantic import Field, PositiveInt, model_validator

from shared.common_utils.api import Note, Payload

OrderType = Literal["dine_in", "takeaway"]
Status = Literal["draft", "placed", "completed", "cancelled"]


class Line(Payload):
    menu_item_id: PositiveInt
    quantity: int = Field(ge=1, le=999, strict=True)
    special_instructions: Note | None = None


class Basket(Payload):
    items: list[Line] = Field(min_length=1, max_length=100)
    notes: Note | None = None


class NewOrder(Basket):
    order_type: OrderType
    table_id: PositiveInt | None = None

    @model_validator(mode="after")
    def table_rule(self):
        if (self.order_type == "dine_in") != (self.table_id is not None):
            raise ValueError("Dine-in requires a table. Takeaway must omit it.")
        return self
