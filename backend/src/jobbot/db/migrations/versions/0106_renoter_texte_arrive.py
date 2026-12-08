"""Renoter les offres « sans texte » qui ont reçu leur texte (décision de Kevin du 8.12.2026)

Revision ID: 0106
Revises: 0105
Create Date: 2026-12-08

Diagnostic du 3.12 : la notation passait avant la lecture de l'annonce. Une offre d'alerte sans
extrait (jobup) recevait l'état final « sans_texte », puis son texte complet arrivait quelques
minutes plus tard sans que rien la remette dans la file. Le code l'évite désormais (la notation
attend la lecture prévue, l'arrivée du texte lève l'état final). Cette migration libère les offres
déjà bloquées : état final « sans_texte » alors que le texte ou l'extrait est là. La tâche de
notation les reprend au passage suivant ; chacune compte dans la formule du mois.

Aucune donnée lue ni envoyée ailleurs : deux colonnes de `evaluations` remises à leur valeur de
départ (docs/regles-securite-donnees.md).

Retour arrière : rien à refaire. Les offres renotées gardent leur note ; une offre encore sans
note sera de nouveau classée par la notation si elle n'a toujours rien à lire.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0106"
down_revision: str | None = "0105"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        UPDATE evaluations e SET score_final = NULL, score_attempts = 0
          FROM offers o
         WHERE o.id = e.offer_id AND o.user_id = e.user_id
           AND e.score_final = 'sans_texte'
           AND (btrim(coalesce(o.description, '')) <> '' OR btrim(coalesce(o.snippet, '')) <> '')
        """
    )


def downgrade() -> None:
    pass
