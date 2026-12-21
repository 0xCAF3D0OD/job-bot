"""`jobbot reparer-titres` : les offres déjà en base dont le texte a été abîmé par l'encodage
avant #1271 (« â€“ », « Â »), réparées avec la même fonction que l'import (Kevin, 21.12).

Toutes les sources (alerte, lien, extension), sans IA. Un champ n'est jamais vidé : `repair`
ne fait que remplacer une suite abîmée par son caractère. Rejouable : un texte déjà réparé ne
change plus. Fonctions sans sortie : la commande décide de ce qu'elle affiche.
"""

from dataclasses import dataclass, field

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot import accounts
from jobbot.core.encoding import repair
from jobbot.core.filter import canton_of
from jobbot.core.normalize import normalize_offer
from jobbot.db.models import Offer
from jobbot.runtime import Runtime

FIELDS = ("title", "company", "location", "snippet", "description", "text_read")
# Les premiers octets d'une suite UTF-8 lue en Windows-1252 (« Â » à « ô ») : un filtre large,
# `repair` décide ensuite.
SUSPECT = "[Â-ô]"
EXAMPLES = 5


@dataclass
class RepairResult:
    offers: int = 0
    # (avant, après) du titre, pour l'essai à blanc demandé par Kevin.
    examples: list[tuple[str, str]] = field(default_factory=list)


def repaired(offer: Offer) -> dict[str, str]:
    """Les champs de `offer` que la réparation change, avec leur nouvelle valeur."""
    changes: dict[str, str] = {}
    for name in FIELDS:
        value = getattr(offer, name)
        fixed = repair(value)
        # Jamais un champ vide par-dessus un champ rempli (Kevin, 21.12).
        if value and fixed and fixed != value:
            changes[name] = fixed
    return changes


async def _apply(session: AsyncSession, offer: Offer, changes: dict[str, str]) -> None:
    title = changes.get("title", offer.title)
    company = changes.get("company", offer.company)
    location = changes.get("location", offer.location)
    before = normalize_offer(offer.title, offer.company, offer.location)
    norm = normalize_offer(title, company, location)
    # L'empreinte suit la clé réparée, sauf si une autre offre la porte déjà.
    if norm.fingerprint != before.fingerprint:
        taken = await session.scalar(
            select(Offer.id).where(Offer.fingerprint == norm.fingerprint, Offer.id != offer.id)
        )
        if taken is None:
            offer.fingerprint = norm.fingerprint
    point = (offer.latitude, offer.longitude)
    for name, value in changes.items():
        setattr(offer, name, value)
    # Canton et coordonnées seulement si le lieu change vraiment : l'ORM recalcule le point à
    # chaque écriture du lieu (`_locate`), on le remet sinon.
    if norm.location_key != before.location_key:
        offer.canton = canton_of(location)
    else:
        offer.latitude, offer.longitude = point


async def repair_account(runtime: Runtime, *, write: bool, examples: int = 0) -> RepairResult:
    """Le compte en cours (`accounts.use`) : ses offres abîmées, comptées, réparées si `write`."""
    result = RepairResult()
    columns = [getattr(Offer, name) for name in FIELDS]
    async with runtime.sessionmaker.begin() as session:
        offers = await session.scalars(
            select(Offer).where(or_(*(c.op("~")(SUSPECT) for c in columns))).order_by(Offer.id)
        )
        for offer in offers.all():
            changes = repaired(offer)
            if not changes:
                continue
            result.offers += 1
            if "title" in changes and len(result.examples) < examples:
                result.examples.append((offer.title, changes["title"]))
            if write:
                await _apply(session, offer, changes)
        if not write:
            await session.rollback()
    return result


async def repair_all(runtime: Runtime, *, write: bool) -> dict[int, RepairResult]:
    """Chaque compte actif, sous sa propre RLS, comme `reparse_all`. 5 exemples en tout."""
    async with runtime.sessionmaker() as session:
        account_ids = await accounts.account_ids(session)
    results: dict[int, RepairResult] = {}
    left = EXAMPLES
    for account in account_ids:
        with accounts.use(account):
            results[account] = await repair_account(runtime, write=write, examples=left)
        left -= len(results[account].examples)
    return results
