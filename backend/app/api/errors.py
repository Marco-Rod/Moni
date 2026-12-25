"""Errores en español, con un formato que la interfaz puede asociar a cada campo."""

from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.services.errors import ConflictError, InvalidFieldError, NotFoundError

MESSAGES = {
    "missing": "Este campo es obligatorio.",
    "extra_forbidden": "Este campo no está permitido.",
    "greater_than": "Debe ser mayor que {gt}.",
    "greater_than_equal": "Debe ser mayor o igual que {ge}.",
    "decimal_max_places": "Usa como máximo {decimal_places} decimales.",
    "decimal_max_digits": "La cantidad es demasiado grande.",
    "decimal_whole_digits": "La cantidad es demasiado grande.",
    "string_too_long": "Usa como máximo {max_length} caracteres.",
    "string_type": "Debe ser un texto.",
    "enum": "Elige una opción válida.",
    "json_invalid": "El contenido no es JSON válido.",
}


class FieldErrorOut(BaseModel):
    field: str | None
    message: str


class ValidationErrorOut(BaseModel):
    detail: list[FieldErrorOut]


def _message(error: dict[str, Any]) -> str:
    context = error.get("ctx", {})
    kind = error["type"]
    if kind == "value_error":
        return str(context["error"])
    if kind.startswith("uuid_"):
        return "El identificador no es válido."
    if kind.startswith("date_"):
        return "La fecha no existe."
    return MESSAGES.get(kind, "El valor no es válido.").format(**context)


def _field(error: dict[str, Any]) -> str | None:
    location = error["loc"][1:]  # La primera parte es "body", "path" o "query".
    return str(location[0]) if location and error["type"] != "json_invalid" else None


def _unprocessable(errors: list[dict[str, str | None]]) -> JSONResponse:
    return JSONResponse({"detail": errors}, status_code=422)


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    def invalid_request(_: Request, exc: RequestValidationError) -> JSONResponse:
        return _unprocessable([{"field": _field(e), "message": _message(e)} for e in exc.errors()])

    @app.exception_handler(InvalidFieldError)
    def invalid_field(_: Request, exc: InvalidFieldError) -> JSONResponse:
        return _unprocessable([{"field": exc.field, "message": exc.message}])

    @app.exception_handler(ConflictError)
    def conflict(_: Request, exc: ConflictError) -> JSONResponse:
        return JSONResponse({"detail": str(exc)}, status_code=409)

    @app.exception_handler(NotFoundError)
    def not_found(_: Request, exc: NotFoundError) -> JSONResponse:
        return JSONResponse({"detail": str(exc)}, status_code=404)
