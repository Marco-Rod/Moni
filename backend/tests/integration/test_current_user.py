import pytest
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.services.users import LOCAL_USER_ID


def test_entrega_el_usuario_local(session: Session) -> None:
    user = get_current_user(session)
    assert (user.id, user.email, user.currency) == (LOCAL_USER_ID, "local@moni.invalid", "MXN")


def test_explica_que_hacer_si_falta(session: Session) -> None:
    session.delete(get_current_user(session))
    session.flush()
    with pytest.raises(HTTPException) as error:
        get_current_user(session)
    assert error.value.status_code == 503
    assert "make migrate" in error.value.detail
