"""« Mot de passe oublié » et l'adresse confirmée (accords de Kevin du 1.12.2026, 12 h 28 et
12 h 35)

Revision ID: 0100
Revises: 0099
Create Date: 2026-12-01

- `users.email_confirmed`, `users.email_confirmed_at` : l'adresse e-mail que la personne a
  confirmée par le lien reçu, et quand. Vide : aucune adresse confirmée, donc aucun lien
  « Mot de passe oublié » ne part. Aucune adresse n'est confirmée d'office. Sur le compte, pour
  qu'on la retrouve depuis la page de connexion sans lire le profil ; exportée avec le compte
  (`account.py`), effacée avec lui.
- `account_links.kind` accepte « forgot » (lien de 30 minutes demandé depuis la page de
  connexion) et « confirm » (lien de 24 heures qui confirme l'adresse). Les deux visent un
  compte, comme une réinitialisation.
- `account_links.address_hash` : l'empreinte SHA-256 de l'adresse à confirmer (jamais l'adresse
  elle-même) ; si l'adresse change entre-temps, le lien ne confirme rien.

Retour arrière : les liens « forgot » et « confirm » sont effacés (ils ne valent que 30 minutes
ou 24 heures), les adresses confirmées aussi, puis les contraintes reprennent leurs valeurs.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0100"
down_revision: str | None = "0099"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("email_confirmed", sa.Text()))
    op.add_column("users", sa.Column("email_confirmed_at", sa.DateTime(timezone=True)))
    op.create_index("users_email_confirmed_lower", "users", [sa.text("lower(email_confirmed)")])
    op.add_column("account_links", sa.Column("address_hash", sa.Text()))
    op.drop_constraint("account_links_kind_check", "account_links", type_="check")
    op.drop_constraint("account_links_user_check", "account_links", type_="check")
    op.create_check_constraint(
        "account_links_kind_check",
        "account_links",
        "kind in ('invite', 'reset', 'forgot', 'confirm')",
    )
    op.create_check_constraint(
        "account_links_user_check", "account_links", "(kind = 'invite') = (user_id is null)"
    )
    op.create_check_constraint(
        "account_links_address_check",
        "account_links",
        "(kind = 'confirm') = (address_hash is not null)",
    )


def downgrade() -> None:
    op.execute("delete from account_links where kind in ('forgot', 'confirm')")
    op.drop_constraint("account_links_address_check", "account_links", type_="check")
    op.drop_constraint("account_links_kind_check", "account_links", type_="check")
    op.drop_constraint("account_links_user_check", "account_links", type_="check")
    op.create_check_constraint(
        "account_links_kind_check", "account_links", "kind in ('invite', 'reset')"
    )
    op.create_check_constraint(
        "account_links_user_check", "account_links", "(kind = 'reset') = (user_id is not null)"
    )
    op.drop_column("account_links", "address_hash")
    op.drop_index("users_email_confirmed_lower", table_name="users")
    op.drop_column("users", "email_confirmed_at")
    op.drop_column("users", "email_confirmed")
