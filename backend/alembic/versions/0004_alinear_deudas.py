"""Alinea las deudas con las decisiones de producto (ADR-0006)

Revision ID: 0004
Revises: 0003
"""

import sqlalchemy as sa

from alembic import op

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None

# En SQL para que también funcione al generar la migración sin conexión.
STOP_IF_DATA_WOULD_BE_LOST = """
DO $$
BEGIN
  -- Sin este bloqueo, un pago sin confirmar pasaría inadvertido y se borraría con la tabla.
  LOCK TABLE debts, debt_payments IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM debt_payments) THEN
    RAISE EXCEPTION 'debt_payments tiene registros; respáldalos antes de migrar';
  END IF;
  IF EXISTS (SELECT 1 FROM debts WHERE currency <> 'MXN') THEN
    RAISE EXCEPTION 'hay deudas en una moneda distinta de MXN';
  END IF;
END $$
"""


def _rename(table: str, kind: str, old: str, new: str) -> None:
    op.execute(f"ALTER TABLE {table} RENAME {kind} {old} TO {new}")


def upgrade() -> None:
    op.execute(STOP_IF_DATA_WOULD_BE_LOST)
    op.drop_table("debt_payments")
    op.drop_column("debts", "currency")

    _rename("creditor_institutions", "COLUMN", "key", "code")
    _rename(
        "creditor_institutions",
        "CONSTRAINT",
        "uq_creditor_institutions_key",
        "uq_creditor_institutions_code",
    )
    _rename("debts", "COLUMN", "custom_creditor", "custom_creditor_name")
    _rename(
        "debts",
        "CONSTRAINT",
        "ck_debts_custom_creditor_not_blank",
        "ck_debts_custom_creditor_name_not_blank",
    )
    op.drop_constraint("fk_debts_institution_id_creditor_institutions", "debts")
    _rename("debts", "COLUMN", "institution_id", "creditor_id")
    op.execute("ALTER INDEX ix_debts_institution_id RENAME TO ix_debts_creditor_id")
    op.create_foreign_key(
        "fk_debts_creditor_id_creditor_institutions",
        "debts",
        "creditor_institutions",
        ["creditor_id"],
        ["id"],
        ondelete="RESTRICT",
    )


def downgrade() -> None:
    op.drop_constraint("fk_debts_creditor_id_creditor_institutions", "debts")
    op.execute("ALTER INDEX ix_debts_creditor_id RENAME TO ix_debts_institution_id")
    _rename("debts", "COLUMN", "creditor_id", "institution_id")
    op.create_foreign_key(
        "fk_debts_institution_id_creditor_institutions",
        "debts",
        "creditor_institutions",
        ["institution_id"],
        ["id"],
    )
    _rename(
        "debts",
        "CONSTRAINT",
        "ck_debts_custom_creditor_name_not_blank",
        "ck_debts_custom_creditor_not_blank",
    )
    _rename("debts", "COLUMN", "custom_creditor_name", "custom_creditor")
    _rename(
        "creditor_institutions",
        "CONSTRAINT",
        "uq_creditor_institutions_code",
        "uq_creditor_institutions_key",
    )
    _rename("creditor_institutions", "COLUMN", "code", "key")

    op.add_column(
        "debts", sa.Column("currency", sa.String(3), nullable=False, server_default="MXN")
    )
    op.alter_column("debts", "currency", server_default=None)
    timestamp = sa.DateTime(timezone=True)
    op.create_table(
        "debt_payments",
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("debt_id", sa.UUID(), nullable=False),
        sa.Column("amount", sa.Numeric(14, 2), nullable=False),
        sa.Column("paid_on", sa.Date(), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("created_at", timestamp, server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", timestamp, server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint("amount > 0", name=op.f("ck_debt_payments_amount_positive")),
        sa.ForeignKeyConstraint(
            ["debt_id"], ["debts.id"], name=op.f("fk_debt_payments_debt_id_debts")
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_debt_payments_user_id_users")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_debt_payments")),
    )
    op.create_index("ix_debt_payments_debt_id", "debt_payments", ["debt_id"])
    op.create_index("ix_debt_payments_user_id", "debt_payments", ["user_id"])
