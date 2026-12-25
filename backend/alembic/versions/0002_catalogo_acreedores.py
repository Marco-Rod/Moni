"""Catálogo inicial de instituciones acreedoras

Fuentes y criterios: docs/creditor-catalog.md

Revision ID: 0002
Revises: 0001
"""

import uuid

import sqlalchemy as sa

from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None

# El id se deriva de la clave: es el mismo en cualquier instalación.
NAMESPACE = uuid.UUID("d32358df-afc6-4762-8bca-2ab76470e78c")

BANKS = [
    ("actinver", "Actinver"),
    ("afirme", "Afirme"),
    ("banamex", "Banamex"),
    ("banca-mifel", "Banca Mifel"),
    ("banco-azteca", "Banco Azteca"),
    ("banco-base", "Banco Base"),
    ("banco-bineo", "Banco Bineo"),
    ("banco-del-bajio", "Banco del Bajío"),
    ("banco-plata", "Banco Plata"),
    ("banco-s3", "Banco S3"),
    ("bancoppel", "BanCoppel"),
    ("bancrea", "Bancrea"),
    ("banfeliz", "Banfeliz"),
    ("bank-of-america", "Bank of America"),
    ("bank-of-china", "Bank of China"),
    ("bankaool", "Bankaool"),
    ("banorte", "Banorte"),
    ("banregio", "Banregio"),
    ("bansi", "Bansí"),
    ("barclays", "Barclays"),
    ("bbva-mexico", "BBVA México"),
    ("biafirme", "BIAfirme"),
    ("bnp-paribas-mexico", "BNP Paribas México"),
    ("citi-mexico", "Citi México"),
    ("compartamos", "Compartamos"),
    ("consubanco", "Consubanco"),
    ("covalto", "Covalto"),
    ("credit-suisse", "Credit Suisse"),
    ("donde-banco", "Dondé Banco"),
    ("hey-banco", "Hey Banco"),
    ("hsbc", "HSBC"),
    ("icbc", "ICBC"),
    ("inbursa", "Inbursa"),
    ("inmobiliario-mexicano", "Inmobiliario Mexicano"),
    ("intercam-banco", "Intercam Banco"),
    ("invex", "Invex"),
    ("jp-morgan", "J.P. Morgan"),
    ("kapital", "Kapital"),
    ("keb-hana-mexico", "KEB Hana México"),
    ("mizuho-bank", "Mizuho Bank"),
    ("monex", "Monex"),
    ("mufg-bank", "MUFG Bank"),
    ("multiva", "Multiva"),
    ("nubank", "Nubank"),
    ("openbank", "Openbank"),
    ("pagatodo", "Pagatodo"),
    ("revolut-bank", "Revolut Bank"),
    ("sabadell", "Sabadell"),
    ("santander", "Santander"),
    ("scotiabank", "Scotiabank"),
    ("shinhan", "Shinhan"),
    ("uala", "Ualá"),
    ("ve-por-mas", "Ve por Más"),
    ("volkswagen-bank", "Volkswagen Bank"),
]

FINANCIALS = [
    ("didi", "DiDi (Sofiexpress)"),
    ("finsus", "Finsus"),
    ("fonacot", "Fonacot"),
    ("fovissste", "Fovissste"),
    ("infonavit", "Infonavit"),
    ("klar", "Klar"),
    ("libertad", "Libertad Servicios Financieros"),
    ("stori", "Stori"),
]

table = sa.table(
    "creditor_institutions",
    sa.column("id", sa.UUID()),
    sa.column("key", sa.String()),
    sa.column("name", sa.String()),
    sa.column("kind", sa.String()),
)


def upgrade() -> None:
    op.bulk_insert(
        table,
        [
            {"id": uuid.uuid5(NAMESPACE, key), "key": key, "name": name, "kind": kind}
            for kind, institutions in (("bank", BANKS), ("financial", FINANCIALS))
            for key, name in institutions
        ],
    )


def downgrade() -> None:
    # Si alguna deuda usa una institución, la llave foránea detiene el downgrade.
    keys = [key for key, _ in BANKS + FINANCIALS]
    op.execute(sa.delete(table).where(table.c.key.in_(keys)))
