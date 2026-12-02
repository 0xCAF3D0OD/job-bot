"""Le nombre d'offres annoncé par l'e-mail d'alerte (accord de Kevin du 02.12.2026)

Revision ID: 0101
Revises: 0100
Create Date: 2026-12-02

`searches.announced_count` : le nombre que l'e-mail annonce (« 10 nouvelles offres d'emploi
trouvées »), à côté des offres réellement lues (`results_count`), pour l'état « 2 sur 10 » de la
planche AlertesRecues. Null quand l'e-mail n'annonce rien. Un nombre, rien d'autre : il suit la
ligne de l'alerte (même RLS, même export, même effacement).

Retour arrière : la colonne est supprimée.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0101"
down_revision: str | None = "0100"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("searches", sa.Column("announced_count", sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column("searches", "announced_count")
