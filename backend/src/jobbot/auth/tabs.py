"""Le compte affiché par l'onglet (bug 7 de l'audit du 1.12 ; décision de Kevin du 2.12,
docs/decisions/2026-12-02-1120-signal-onglets.md, point A).

Chaque écriture envoyée par l'application porte, dans l'en-tête `X-JobA1-Compte`, l'identifiant
du compte que l'onglet affiche (lu dans /api/auth/me). Si un autre compte s'est connecté entre-
temps dans un autre onglet, le cookie est celui du nouveau compte : l'identifiant ne correspond
plus, la requête est refusée (409 « compte_change ») et l'onglet montre sa barre « Recharger ».
Rien n'est alors écrit dans le mauvais compte.

L'identifiant est opaque : une empreinte HMAC du numéro du compte, avec un sel propre à
l'installation (réglage commun `onglets_sel`, tiré au hasard par la migration 0101). Il ne révèle ni
le numéro ni le nom du compte, et ne sert qu'à cette comparaison.

Une requête sans identifiant passe encore jusqu'à `REQUIRED_FROM` (14 jours après la mise en
production), le temps que les onglets ouverts avant la mise à jour se rechargent ; ensuite, elle
est refusée comme une requête d'un autre compte. L'extension (routes /api/extension/, jeton à
part) garde l'exception jusqu'à sa prochaine version, qui enverra aussi l'identifiant.

Deux totaux par jour, sans aucune donnée de compte (table `usage_counts`, docs/regles-securite-
donnees.md C-1, C-2) : les écritures sans identifiant (`onglet_sans_id`) et les refus
(`onglet_refus`). Ils s'affichent dans Administration, Plateforme, « Onglets désynchronisés ».
"""

import hashlib
import hmac
from datetime import date
from typing import Any

from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot import platform
from jobbot.db.models import UsageCount
from jobbot.followups.service import local_today
from jobbot.log import get_logger

log = get_logger(__name__)

HEADER = "x-joba1-compte"
# 14 jours après la mise en production du 3.12.2026 (décision du 2.12, conditions du point A).
# Si la mise en production a lieu plus tard, cette date avance d'autant.
REQUIRED_FROM = date(2026, 12, 17)
SALT_KEY = "onglets_sel"
MISSING = "onglet_sans_id"
REFUSED = "onglet_refus"
DETAIL = "compte_change"

_salt: str | None = None


async def salt(session: AsyncSession) -> str | None:
    """Le sel de l'installation, tiré par la migration 0101, lu une fois puis gardé en mémoire.
    Absent (base mal migrée) : None, et aucun identifiant n'est donné ni accepté."""
    global _salt
    if _salt is None:
        value = await platform.get(session, SALT_KEY)
        if not isinstance(value, str) or not value:
            log.error("tab_salt_missing")
            return None
        _salt = value
    return _salt


def reset() -> None:
    """Tests : oublie le sel gardé en mémoire (une base neuve en tire un autre)."""
    global _salt
    _salt = None


def tag(installation_salt: str, user_id: int) -> str:
    digest = hmac.new(installation_salt.encode(), str(user_id).encode(), hashlib.sha256)
    return digest.hexdigest()[:24]


async def account_tag(session: AsyncSession, user_id: int) -> str | None:
    found = await salt(session)
    return tag(found, user_id) if found else None


def required(today: date | None = None) -> bool:
    """Après la date de fin de l'exception, l'identifiant est obligatoire."""
    return (today or local_today()) >= REQUIRED_FROM


async def count(session: AsyncSession, event: str) -> None:
    """+1 au total du jour de l'événement ; ni compte, ni chemin, ni adresse."""
    await session.execute(
        insert(UsageCount)
        .values(day=local_today(), event=event, count=1)
        .on_conflict_do_update(
            index_elements=["day", "event"], set_={"count": UsageCount.count + 1}
        )
    )


def refusal() -> dict[str, Any]:
    return {"detail": DETAIL}
