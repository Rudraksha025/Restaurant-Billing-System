from shared.common_utils.api import fetch, record, row
from src.models import RestaurantSettings


def current(db):
    return row(fetch(db, RestaurantSettings, 1))


def save(db, data):
    obj = fetch(db, RestaurantSettings, 1, lock=True)
    for k, v in data.model_dump().items():
        setattr(obj, k, v)
    return record(db, obj, "settings_updated")
