from fastapi import APIRouter, Query

from shared.common_utils.api import DB
from src.models import Category, MenuItem

from ..controllers import menu_controller as ctrl
from ..schema.menu_schema import CategoryInput, MenuInput

router = APIRouter(tags=["Menu"])


@router.get("/categories")
def categories(db: DB):
    return ctrl.categories(db)


@router.post("/categories", status_code=201)
def create_category(data: CategoryInput, db: DB):
    return ctrl.save(db, Category, data)


@router.put("/categories/{key}")
def update_category(key: int, data: CategoryInput, db: DB):
    return ctrl.save(db, Category, data, key)


@router.delete("/categories/{key}")
def disable_category(key: int, db: DB):
    return ctrl.disable(db, Category, key)


@router.get("/menu-items")
def menu(
    db: DB,
    category_id: int | None = None,
    q: str = Query("", max_length=150),
    available_only: bool = False,
):
    return ctrl.items(db, category_id, q.strip(), available_only)


@router.post("/menu-items", status_code=201)
def create_item(data: MenuInput, db: DB):
    return ctrl.save(db, MenuItem, data)


@router.put("/menu-items/{key}")
def update_item(key: int, data: MenuInput, db: DB):
    return ctrl.save(db, MenuItem, data, key)


@router.delete("/menu-items/{key}")
def disable_item(key: int, db: DB):
    return ctrl.disable(db, MenuItem, key)
