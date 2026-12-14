"""Le tri du jour (décision de Kevin du 9.12.2026, docs/regles-ecrans.md §7).

Trois offres au plus, les mieux notées parmi celles à examiner, fixées à la première ouverture du
jour (de minuit à minuit, heure de Zurich), sur l'un ou l'autre appareil, puis inchangées jusqu'au
lendemain : le téléphone et l'ordinateur lisent la même liste. Une offre retirée ou expirée en
cours de journée sort de la liste sans être remplacée ; une offre triée y reste, avec son statut,
pour que le tri reprenne là où il s'était arrêté.

La liste est gardée dans les réglages du compte (`settings`, clé `triage_day`) : des numéros
d'offres du compte, donnée personnelle (docs/regles-securite-donnees.md §1), cloisonnée par la
RLS, exportée et effacée avec les autres réglages. Une liste vide n'est pas fixée : si aucune
offre n'est encore notée le matin, la première offre notée dans la journée remplit le tri.
"""

from collections.abc import Sequence
from datetime import date, datetime
from typing import Any

from sqlalchemy import or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot.core.orp import LOCAL_TZ
from jobbot.db.base import READ_ONLY
from jobbot.db.models import Evaluation, Offer, OfferStatus, Setting

DOSE = 3
KEY = "triage_day"
# Les offres pas encore vues (comme la vue « à examiner » de la page Offres).
UNSEEN = (OfferStatus.NEW, OfferStatus.TO_REVIEW)


def local_day(now: datetime | None = None) -> date:
    """Le jour du tri, à Zurich : de minuit à minuit."""
    return (now or datetime.now(LOCAL_TZ)).astimezone(LOCAL_TZ).date()


async def _pick(session: AsyncSession) -> list[int]:
    """Les 3 meilleures offres notées encore à examiner, l'ordre de la page Offres (note, puis la
    plus récente)."""
    score = (
        select(Evaluation.score)
        .where(Evaluation.offer_id == Offer.id, Evaluation.scored_at.is_not(None))
        .scalar_subquery()
    )
    rows = await session.scalars(
        select(Offer.id)
        .where(Offer.status.in_(UNSEEN), Offer.expired_at.is_(None), score.is_not(None))
        .order_by(score.desc(), Offer.first_seen_at.desc(), Offer.id.desc())
        .limit(DOSE)
    )
    return list(rows)


def _ids(value: Any, day: date) -> list[int] | None:
    if isinstance(value, dict) and value.get("day") == day.isoformat():
        return [int(i) for i in value.get("offers") or []]
    return None


async def day_ids(session: AsyncSession, day: date) -> list[int]:
    """Les numéros des offres du jour, fixés à la première demande du jour. Deux appareils qui
    ouvrent en même temps reçoivent la même liste : l'écriture ne remplace qu'une liste d'un autre
    jour, puis on relit celle qui est gardée."""
    stored = await session.scalar(select(Setting.value).where(Setting.key == KEY))
    known = _ids(stored, day)
    if known is not None:
        return known
    picked = await _pick(session)
    if not picked or READ_ONLY.get():
        # Rien à fixer ; ou la démo publique, qui n'écrit jamais (docs/76 §1) : ses offres ne
        # bougent pas, la même liste revient à chaque demande.
        return picked
    value = {"day": day.isoformat(), "offers": picked}
    await session.execute(
        insert(Setting)
        .values(key=KEY, value=value)
        .on_conflict_do_update(
            index_elements=["user_id", "key"],
            set_={"value": value},
            where=or_(
                Setting.value["day"].astext.is_(None),
                Setting.value["day"].astext != day.isoformat(),
            ),
        )
    )
    kept = _ids(await session.scalar(select(Setting.value).where(Setting.key == KEY)), day)
    return kept if kept is not None else picked


async def day_offers(session: AsyncSession, day: date) -> Sequence[Offer]:
    """Les offres du jour encore en ligne, dans l'ordre de la liste : les retirées ou expirées
    sortent sans être remplacées."""
    ids = await day_ids(session, day)
    if not ids:
        return []
    found = {
        o.id: o
        for o in await session.scalars(
            select(Offer).where(Offer.id.in_(ids), Offer.expired_at.is_(None))
        )
    }
    return [found[i] for i in ids if i in found]
