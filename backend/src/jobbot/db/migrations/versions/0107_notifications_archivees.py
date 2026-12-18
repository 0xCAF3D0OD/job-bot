"""Archiver une notification (planches Notifications du 17.12.2026 ; accord de Kevin du 18.12.2026)

Revision ID: 0107
Revises: 0106
Create Date: 2026-12-18

`notifications.archived_at` : vide par défaut. Une notification archivée (« ⋯ », appui long ou
glisser, sur téléphone) sort de la liste et du compteur « Non lues », sans être marquée comme lue :
« Annuler » la remet comme avant.

Colonne d'une table déjà cloisonnée (`notifications`) : la règle `account_isolation` s'applique,
l'export et la suppression du compte la prennent avec la ligne. Aucun écran ne montre les archives ;
une notification archivée part avec les autres au bout de 90 jours (`notify.inbox.purge`). Rien de
modifié dans les lignes existantes. Retour arrière : la colonne est retirée, les notifications
archivées reviennent dans la liste.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0107"
down_revision: str | None = "0106"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "notifications", sa.Column("archived_at", sa.DateTime(timezone=True), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("notifications", "archived_at")
