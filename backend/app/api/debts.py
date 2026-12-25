import uuid
from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.deps import CurrentUser, DbSession, Today
from app.schemas.debts import DebtCreate, DebtFilters, DebtListOut, DebtOut, DebtUpdate
from app.services import debts
from app.services.debt_list import list_debts

router = APIRouter(prefix="/debts", tags=["debts"])


@router.get("")
def read_all(
    filters: Annotated[DebtFilters, Query()], db: DbSession, user: CurrentUser, today: Today
) -> DebtListOut:
    return DebtListOut.from_list(list_debts(db, user.id, filters.to_query(), today), today)


@router.post("", status_code=status.HTTP_201_CREATED)
def create(data: DebtCreate, db: DbSession, user: CurrentUser, today: Today) -> DebtOut:
    return DebtOut.from_debt(debts.create_debt(db, user.id, data.model_dump()), today)


@router.get("/{debt_id}")
def read(debt_id: uuid.UUID, db: DbSession, user: CurrentUser, today: Today) -> DebtOut:
    return DebtOut.from_debt(debts.get_debt(db, user.id, debt_id), today)


@router.patch("/{debt_id}")
def update(
    debt_id: uuid.UUID, data: DebtUpdate, db: DbSession, user: CurrentUser, today: Today
) -> DebtOut:
    values = data.model_dump(exclude_unset=True)
    return DebtOut.from_debt(debts.update_debt(db, user.id, debt_id, values), today)


@router.delete("/{debt_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(debt_id: uuid.UUID, db: DbSession, user: CurrentUser) -> None:
    debts.delete_debt(db, user.id, debt_id)
