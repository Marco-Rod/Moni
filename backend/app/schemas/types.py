import re
from datetime import date
from decimal import Decimal
from typing import Annotated, Any

from pydantic import AfterValidator, BeforeValidator, Field, StringConstraints, WithJsonSchema

_DECIMAL = re.compile(r"-?[0-9]+(\.[0-9]+)?")
_ISO_DATE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")


def _decimal_text(value: Any) -> Any:
    """Exige texto: un número JSON ya pudo perder precisión como float."""
    if value is None:
        raise ValueError("Este campo es obligatorio.")
    if not isinstance(value, str) or not _DECIMAL.fullmatch(value.strip()):
        raise ValueError('Escribe la cantidad como texto, por ejemplo "1234.50".')
    return value.strip()


def _iso_date(value: Any) -> Any:
    if not isinstance(value, str) or not _ISO_DATE.fullmatch(value):
        raise ValueError("Escribe la fecha como AAAA-MM-DD.")
    return value


def _no_nul(value: str) -> str:
    if "\x00" in value:
        raise ValueError("El texto contiene un carácter no permitido.")
    return value


def _empty_to_none(value: Any) -> Any:
    return None if isinstance(value, str) and not value.strip() else value


def _decimal_schema(example: str) -> WithJsonSchema:
    return WithJsonSchema({"type": "string", "examples": [example]})


PositiveMoney = Annotated[
    Decimal,
    Field(gt=0, max_digits=14, decimal_places=2),
    BeforeValidator(_decimal_text),
    _decimal_schema("1234.50"),
]
AnnualRate = Annotated[
    Decimal,
    Field(ge=0, max_digits=7, decimal_places=4),
    BeforeValidator(_decimal_text),
    _decimal_schema("45.5"),
]
IsoDate = Annotated[date, BeforeValidator(_iso_date)]
Text = Annotated[str, StringConstraints(strip_whitespace=True), AfterValidator(_no_nul)]
ShortText = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=120), AfterValidator(_no_nul)
]
# Un opcional vacío o en blanco equivale a no tenerlo.
EmptyToNone = BeforeValidator(_empty_to_none)
