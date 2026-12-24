from pydantic import Field, PositiveInt

from shared.common_utils.api import Money, Name, Note, Payload


class CategoryInput(Payload):
    name: str = Field(min_length=1, max_length=100)
    description: Note | None = None
    is_active: bool = True


class MenuInput(Payload):
    category_id: PositiveInt
    name: Name
    price: Money = Field(gt=0)
    description: Note | None = None
    is_available: bool = True
