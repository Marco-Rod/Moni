import pytest
from alembic.config import Config
from sqlalchemy import Connection, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from alembic import command
from app.models import Debt, User
from app.services.users import LOCAL_USER_ID


def test_downgrade_no_borra_un_usuario_con_datos(
    migrated_connection: Connection, alembic_config: Config
) -> None:
    session = Session(migrated_connection)
    session.add(Debt(user_id=LOCAL_USER_ID, custom_creditor_name="Mamá", current_balance=1))
    session.commit()
    with pytest.raises(IntegrityError):
        command.downgrade(alembic_config, "0002")
    migrated_connection.rollback()
    assert migrated_connection.scalars(select(User.id)).all() == [LOCAL_USER_ID]
