"""Le compteur « export_droits » (§72s ; accord de Kevin du 19.11.2026, 13 h 52)

Revision ID: 0099
Revises: 0098
Create Date: 2026-11-30

`usage_counts` : un total par jour et par événement, rien d'autre. Ni compte, ni adresse IP, ni
navigateur, ni contenu : la requête qui l'incrémente part sans cookie ni corps, une fois le PDF
remis (docs/regles-securite-donnees.md, J-1). Table technique (policies.py) : elle ne contient
aucune donnée d'un compte, donc ni séparation ni export avec le compte.

Retour arrière : la table est supprimée avec ses totaux.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0099"
down_revision: str | None = "0098"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "usage_counts",
        sa.Column("day", sa.Date(), primary_key=True),
        sa.Column("event", sa.Text(), primary_key=True),
        sa.Column("count", sa.Integer(), nullable=False, server_default="0"),
        sa.CheckConstraint("event in ('export_droits')", name="usage_counts_event_values"),
        sa.CheckConstraint("count >= 0", name="usage_counts_count_positive"),
    )


def downgrade() -> None:
    op.drop_table("usage_counts")
