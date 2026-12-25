"""Usuario local único (ADR-0007)

Revision ID: 0003
Revises: 0002
"""

import uuid

import sqlalchemy as sa

from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None

# Debe coincidir con LOCAL_USER_ID en app/services/users.py.
LOCAL_USER_ID = uuid.UUID("c31cc52d-17c4-4db7-b185-e6721efc90ab")

table = sa.table(
    "users",
    sa.column("id", sa.UUID()),
    sa.column("email", sa.String()),
    sa.column("name", sa.String()),
    sa.column("currency", sa.String()),
)


def upgrade() -> None:
    op.bulk_insert(
        table,
        [
            {
                "id": LOCAL_USER_ID,
                "email": "local@moni.invalid",  # .invalid nunca es un dominio real
                "name": "Usuario local",
                "currency": "MXN",
            }
        ],
    )


def downgrade() -> None:
    # Si el usuario ya tiene datos, las llaves foráneas detienen el downgrade.
    op.execute(sa.delete(table).where(table.c.id == LOCAL_USER_ID))
