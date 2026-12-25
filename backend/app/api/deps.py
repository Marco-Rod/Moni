from datetime import date
from typing import Annotated

from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import User
from app.services.dates import today_in_mexico
from app.services.users import get_local_user

DbSession = Annotated[Session, Depends(get_db)]


def get_current_user(db: DbSession) -> User:
    """Único punto que decide quién es el usuario; aquí se integrará el inicio de sesión."""
    user = get_local_user(db)
    if user is None:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "Falta el usuario local. Ejecuta `make migrate` y vuelve a intentarlo.",
        )
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
# Dependencia para que las pruebas fijen la fecha.
Today = Annotated[date, Depends(today_in_mexico)]
