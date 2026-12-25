import uuid

from fastapi import APIRouter, status

from app.api.deps import CurrentUser, DbSession
from app.models import Debt
from app.schemas.debts import DebtCreate, DebtOut, DebtUpdate
from app.services import debts

router = APIRouter(prefix="/debts", tags=["debts"])


@router.post("", response_model=DebtOut, status_code=status.HTTP_201_CREATED)
def create(data: DebtCreate, db: DbSession, user: CurrentUser) -> Debt:
    return debts.create_debt(db, user.id, data.model_dump())


@router.get("/{debt_id}", response_model=DebtOut)
def read(debt_id: uuid.UUID, db: DbSession, user: CurrentUser) -> Debt:
    return debts.get_debt(db, user.id, debt_id)


@router.patch("/{debt_id}", response_model=DebtOut)
def update(debt_id: uuid.UUID, data: DebtUpdate, db: DbSession, user: CurrentUser) -> Debt:
    return debts.update_debt(db, user.id, debt_id, data.model_dump(exclude_unset=True))


@router.delete("/{debt_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(debt_id: uuid.UUID, db: DbSession, user: CurrentUser) -> None:
    debts.delete_debt(db, user.id, debt_id)
