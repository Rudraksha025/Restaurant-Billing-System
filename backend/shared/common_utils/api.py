from datetime import UTC, datetime
from decimal import Decimal
from typing import Annotated
from uuid import uuid4

from fastapi import Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from shared.db_service.database import get_db
from src.models import AuditLog

DB = Annotated[Session, Depends(get_db, scope="function")]
Money = Annotated[
    Decimal, Field(ge=0, max_digits=12, decimal_places=2, allow_inf_nan=False)
]
Name = Annotated[str, Field(min_length=1, max_length=150)]
Note = Annotated[str, Field(max_length=500)]


class Payload(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


def check(ok, message, status=409):
    if not ok:
        raise HTTPException(status, message)


def fetch(db, model, key, lock=False):
    stmt = select(model).where(model.id == key)
    if lock:
        stmt = stmt.with_for_update().execution_options(populate_existing=True)
    obj = db.scalar(stmt)
    check(obj is not None, f"{model.__name__} not found", 404)
    return obj


def number(prefix):
    return f"{prefix}-{uuid4().hex[:16].upper()}"


def row(obj):
    """Serialize only mapped columns. Monetary values are strings with two decimals."""
    data = {}
    for col in obj.__table__.columns:
        value = getattr(obj, col.name)
        if isinstance(value, Decimal):
            value = f"{value:.2f}"
        if isinstance(value, datetime):
            value = value.replace(tzinfo=UTC).isoformat().replace("+00:00", "Z")
        data[col.name] = value
    return data


def record(db, obj, action, **details):
    db.flush()
    db.add(
        AuditLog(
            action=action,
            entity_type=obj.__tablename__,
            entity_id=obj.id,
            details=details or None,
        )
    )
    return row(obj)
