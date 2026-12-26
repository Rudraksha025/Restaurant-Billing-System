from sqlalchemy import select

from shared.common_utils.api import check, fetch, record, row
from src.models import Category, MenuItem


def categories(db):
    return [row(c) for c in db.scalars(select(Category).order_by(Category.name))]



def items(db, category_id, q, available_only):
    stmt = select(MenuItem).join(Category)
    if category_id is not None:
        stmt = stmt.where(MenuItem.category_id == category_id)
    if q:
        stmt = stmt.where(MenuItem.name.contains(q, autoescape=True))
    if available_only:
        stmt = stmt.where(Category.is_active.is_(True), MenuItem.is_available.is_(True))
    return [row(m) for m in db.scalars(stmt.order_by(MenuItem.name, MenuItem.id))]


def save(db, model, data, key=None):
    values = data.model_dump()
    if model is MenuItem:
        category = fetch(db, Category, data.category_id, lock=True)
        check(category.is_active or not data.is_available, "Category is inactive")
        duplicate = select(MenuItem.id).where(
            MenuItem.category_id == data.category_id,
            MenuItem.name == data.name,
            MenuItem.id != key,
        )
        check(
            db.scalar(duplicate.with_for_update()) is None,
            "Item already exists in this category",
        )
    if key is None:
        obj = model(**values)
        db.add(obj)
    else:
        obj = fetch(db, model, key, lock=True)
        for k, v in values.items():
            setattr(obj, k, v)
    return record(db, obj, "create" if key is None else "update")


def disable(db, model, key):
    obj = fetch(db, model, key, lock=True)
    if model is Category:
        obj.is_active = False
    else:
        obj.is_available = False
    return record(db, obj, "disable")
