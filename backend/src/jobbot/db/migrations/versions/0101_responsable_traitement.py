"""Le responsable du traitement et le contact affiché, séparés (décision de Kevin du 2.12.2026,
11 h 50)

Revision ID: 0101
Revises: 0100
Create Date: 2026-12-02

Les mentions de la page « Protection des données » tenaient dans un seul texte, la clé
`privacy_contact` des réglages de la plateforme. Elles passent à deux clés :

- `responsable_traitement` : nom et adresse de contact du responsable du traitement (nLPD
  art. 19 al. 2), obligatoire, affiché sur la page « Protection des données » ;
- `contact_affiche` : le contact de l'aide et des liens « Une question », facultatif (vide,
  ils reprennent le responsable).

Le texte actuel est recopié dans les deux, seulement là où la clé n'existe pas encore : rien
n'est perdu, et relancer la copie ne change rien (un texte déjà modifié reste tel quel).
L'ancienne clé est gardée telle quelle, pour le retour arrière.

Retour arrière : le responsable du traitement redevient le texte unique, puis les deux clés
sont effacées.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0101"
down_revision: str | None = "0100"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# Une instruction par clé ; aussi lancée par les tests (test_account_data.py).
COPY = [
    "insert into platform_settings (key, value) "
    f"select '{key}', value from platform_settings where key = 'privacy_contact' "
    "on conflict (key) do nothing"
    for key in ("responsable_traitement", "contact_affiche")
]


def upgrade() -> None:
    for statement in COPY:
        op.execute(statement)


def downgrade() -> None:
    op.execute(
        "insert into platform_settings (key, value) "
        "select 'privacy_contact', value from platform_settings "
        "where key = 'responsable_traitement' "
        "on conflict (key) do update set value = excluded.value"
    )
    op.execute(
        "delete from platform_settings where key in ('responsable_traitement', 'contact_affiche')"
    )
