"""« Remplacer ton CV ? » côté serveur (bug 8, accord de Kevin du 2.12.2026, docs/decisions/
2026-12-02-1210-remplacer-cv.md)

Revision ID: 0101
Revises: 0100
Create Date: 2026-12-02

- `documents.replaces_id` : le CV que ce nouveau document remplacera quand sa lecture aura
  réussi. Tant que la lecture n'a pas réussi, l'ancien document reste entier ; si elle échoue,
  le nouveau est retiré et rien ne change. Vide une fois le remplacement fait. Même compte que
  le document (RLS de `documents`) ; l'ancien effacé, la colonne repasse à NULL.

Retour arrière : la colonne est retirée ; un remplacement en attente n'aura pas lieu, les deux
documents restent.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0101"
down_revision: str | None = "0100"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "documents",
        sa.Column(
            "replaces_id",
            sa.BigInteger(),
            sa.ForeignKey("documents.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )


def downgrade() -> None:
    op.drop_column("documents", "replaces_id")
