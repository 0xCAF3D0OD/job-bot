"""Couleur de l'entreprise tirée de son logo (fiche teintée, décision de Kevin du 18.12)

Revision ID: 0108
Revises: 0107
Create Date: 2026-12-18

- `company_logos.color` : la couleur vive la plus présente du logo (« #RRGGBB »), « » si le logo
  n'en a pas, NULL tant qu'elle n'est pas calculée (logos téléchargés avant cette version : la
  tâche des logos la calcule depuis le fichier gardé). Donnée publique (table commune), aucune
  donnée d'un compte (regles-securite-donnees D-1).
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0108"
down_revision: str | None = "0107"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("company_logos", sa.Column("color", sa.Text()))


def downgrade() -> None:
    op.drop_column("company_logos", "color")
