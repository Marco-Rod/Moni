"""Abonos y deudas liquidadas (ADR-0009)

Revision ID: 0005
Revises: 0004
"""

import sqlalchemy as sa

from alembic import op

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None

# En SQL para que también funcione al generar la migración sin conexión.
STOP_IF_DATA_WOULD_BE_LOST = """
DO $$
BEGIN
  LOCK TABLE debts, debt_payments, debt_payment_changes IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM debt_payments) OR EXISTS (SELECT 1 FROM debt_payment_changes) THEN
    RAISE EXCEPTION 'hay abonos registrados; respáldalos antes de revertir';
  END IF;
  IF EXISTS (SELECT 1 FROM debts WHERE current_balance = 0) THEN
    RAISE EXCEPTION 'hay deudas liquidadas; la versión anterior no las admite';
  END IF;
END $$
"""


def upgrade() -> None:
    op.drop_constraint("ck_debts_balance_positive", "debts")
    op.create_check_constraint(
        op.f("ck_debts_balance_not_negative"), "debts", "current_balance >= 0"
    )
    timestamp = sa.DateTime(timezone=True)
    now = sa.text("now()")
    op.create_table(
        "debt_payments",
        sa.Column("debt_id", sa.UUID(), nullable=False),
        sa.Column("request_id", sa.UUID(), nullable=False),
        sa.Column("amount", sa.Numeric(14, 2), nullable=False),
        sa.Column("paid_on", sa.Date(), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("created_at", timestamp, server_default=now, nullable=False),
        sa.Column("updated_at", timestamp, server_default=now, nullable=False),
        sa.CheckConstraint("amount > 0", name=op.f("ck_debt_payments_amount_positive")),
        sa.ForeignKeyConstraint(
            ["debt_id"],
            ["debts.id"],
            name=op.f("fk_debt_payments_debt_id_debts"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_debt_payments")),
        # También sirve de índice por deuda.
        sa.UniqueConstraint("debt_id", "request_id", name=op.f("uq_debt_payments_debt_id")),
    )
    op.create_table(
        "debt_payment_changes",
        sa.Column("debt_id", sa.UUID(), nullable=False),
        sa.Column("payment_id", sa.UUID(), nullable=False),
        sa.Column("request_id", sa.UUID(), nullable=False),
        sa.Column("change", sa.String(20), nullable=False),
        sa.Column("amount", sa.Numeric(14, 2), nullable=False),
        sa.Column("paid_on", sa.Date(), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("changed_at", timestamp, server_default=now, nullable=False),
        sa.Column("id", sa.UUID(), nullable=False),
        sa.CheckConstraint(
            "change IN ('corrected', 'deleted')", name=op.f("ck_debt_payment_changes_paymentchange")
        ),
        sa.ForeignKeyConstraint(
            ["debt_id"],
            ["debts.id"],
            name=op.f("fk_debt_payment_changes_debt_id_debts"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_debt_payment_changes")),
    )
    op.create_index(op.f("ix_debt_payment_changes_debt_id"), "debt_payment_changes", ["debt_id"])


def downgrade() -> None:
    op.execute(STOP_IF_DATA_WOULD_BE_LOST)
    op.drop_table("debt_payment_changes")
    op.drop_table("debt_payments")
    op.drop_constraint("ck_debts_balance_not_negative", "debts")
    op.create_check_constraint(op.f("ck_debts_balance_positive"), "debts", "current_balance > 0")
