from datetime import UTC, datetime, timedelta, timezone

IST = timezone(timedelta(hours=5, minutes=30))


def utcnow():
    """TiDB DATETIME columns hold UTC without an offset."""
    return datetime.now(UTC).replace(tzinfo=None)
