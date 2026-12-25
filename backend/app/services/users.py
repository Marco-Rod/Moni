import uuid

from sqlalchemy.orm import Session

from app.models import User

# Lo crea la migración 0003.
LOCAL_USER_ID = uuid.UUID("c31cc52d-17c4-4db7-b185-e6721efc90ab")


def get_local_user(db: Session) -> User | None:
    return db.get(User, LOCAL_USER_ID)
