from pydantic import Field

from shared.common_utils.api import Payload


class TableInput(Payload):
    table_number: str = Field(min_length=1, max_length=20)
    capacity: int = Field(ge=1, le=1000)
    is_active: bool = True
    reserved: bool = False
