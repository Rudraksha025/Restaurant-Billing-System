from fastapi import APIRouter

from shared.common_utils.api import DB

from ..controllers import settings_controller as ctrl
from ..schema.settings_schema import SettingsInput

router = APIRouter(prefix="/settings", tags=["Settings"])


@router.get("")
def settings(db: DB):
    return ctrl.current(db)


@router.put("")
def update_settings(data: SettingsInput, db: DB):
    return ctrl.save(db, data)
