from fastapi import APIRouter

from shared.common_utils.api import DB

from ..controllers import table_controller as ctrl
from ..schema.table_schema import TableInput

router = APIRouter(prefix="/tables", tags=["Tables"])


@router.get("")
def tables(db: DB):
    return ctrl.tables(db)


@router.post("", status_code=201)
def add_table(data: TableInput, db: DB):
    return ctrl.save(db, data)


@router.put("/{key}")
def update_table(key: int, data: TableInput, db: DB):
    return ctrl.save(db, data, key)
