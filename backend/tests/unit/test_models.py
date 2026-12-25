import pytest
from sqlalchemy import CheckConstraint

from app.models import Base


@pytest.mark.parametrize(
    ("table", "constraint"),
    [
        ("categories", "ck_categories_flowkind"),
        ("transactions", "ck_transactions_flowkind"),
        ("transactions", "ck_transactions_nature"),
        ("creditor_institutions", "ck_creditor_institutions_institutionkind"),
    ],
)
def test_enums_tienen_check_en_bd(table: str, constraint: str) -> None:
    checks = {
        str(c.name)
        for c in Base.metadata.tables[table].constraints
        if isinstance(c, CheckConstraint)
    }
    assert constraint in checks
