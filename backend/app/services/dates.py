from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

MEXICO_CITY = ZoneInfo("America/Mexico_City")


def date_in_mexico(moment: datetime) -> date:
    return moment.astimezone(MEXICO_CITY).date()


def today_in_mexico() -> date:
    """El servidor suele usar UTC, que cambia de día seis horas antes."""
    return date_in_mexico(datetime.now(UTC))
