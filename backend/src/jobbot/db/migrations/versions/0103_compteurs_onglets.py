"""Les compteurs « Onglets désynchronisés » (bug 7 ; décision de Kevin du 2.12.2026,
docs/decisions/2026-12-02-1120-signal-onglets.md)

Revision ID: 0103
Revises: 0101
Create Date: 2026-12-02

`usage_counts` accepte deux événements de plus : `onglet_sans_id` (une écriture arrivée sans
l'identifiant du compte de l'onglet) et `onglet_refus` (une écriture refusée parce que l'onglet
affichait un autre compte). Un total par jour, rien d'autre : ni compte, ni chemin, ni adresse IP
(docs/regles-securite-donnees.md, C-1, C-2).

Le réglage commun `onglets_sel` est tiré ici, une fois, au hasard : le sel de l'empreinte qui sert
d'identifiant de compte à l'onglet (jobbot.auth.tabs). L'API ne fait que le lire.

Retour arrière : les totaux de ces deux événements et le sel sont effacés, puis la contrainte
revient à « export_droits » seul.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0103"
down_revision: str | None = "0101"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_constraint("usage_counts_event_values", "usage_counts", type_="check")
    op.create_check_constraint(
        "usage_counts_event_values",
        "usage_counts",
        "event in ('export_droits', 'onglet_sans_id', 'onglet_refus')",
    )
    op.execute(
        "insert into platform_settings (key, value) select 'onglets_sel',"
        " to_jsonb(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))"
        " on conflict (key) do nothing"
    )


def downgrade() -> None:
    op.execute("delete from usage_counts where event in ('onglet_sans_id', 'onglet_refus')")
    op.execute("delete from platform_settings where key = 'onglets_sel'")
    op.drop_constraint("usage_counts_event_values", "usage_counts", type_="check")
    op.create_check_constraint(
        "usage_counts_event_values", "usage_counts", "event in ('export_droits')"
    )
