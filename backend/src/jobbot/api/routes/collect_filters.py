"""Filtres SQL de la liste des offres (sortis de routes/collect.py, lot S3 de l'audit)."""

from collections.abc import Sequence
from datetime import timedelta

from sqlalchemy import ColumnElement, and_, func, not_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot.agency import (
    NO_CORRECTIONS,
    Corrections,
    agency_condition,
)
from jobbot.api.routes.collect_schemas import Facet
from jobbot.core.geo import EARTH_KM, Point, locate, locate_zip
from jobbot.core.normalize import normalize_text
from jobbot.db.models import (
    Evaluation,
    Offer,
    OfferLink,
    OfferStatus,
    Setting,
)

PERMANENT_AFTER = timedelta(days=30)


# « À examiner » regroupe les offres retenues par le filtre et celles qui n'y sont pas encore
# passées : une offre n'est jamais cachée faute d'avoir été filtrée.
TO_REVIEW = (OfferStatus.NEW, OfferStatus.TO_REVIEW)


# Les choix du filtre « Distance » (planche Filtres) : 15, 30 et 50 km à vol d'oiseau.
DISTANCE_CHOICES = (15, 30, 50)


UNKNOWN_PLACE = "unknown"


def _distance_facets(row: Sequence[int] | None) -> list[Facet]:
    """Les nombres « all », « 15 », « 30 », « 50 » et « unknown » ; vides sans domicile reconnu."""
    if row is None:
        return []
    keys = ("all", *map(str, DISTANCE_CHOICES), UNKNOWN_PLACE)
    return [Facet(value=key, count=int(count)) for key, count in zip(keys, row, strict=True)]


def _distance_km(home: Point) -> ColumnElement[float]:
    """La distance à vol d'oiseau entre le domicile et l'offre (haversine, comme core.geo)."""
    lat, lon = func.radians(Offer.latitude), func.radians(Offer.longitude)
    home_lat, home_lon = func.radians(home.lat), func.radians(home.lon)
    h = func.power(func.sin((lat - home_lat) / 2), 2) + func.cos(home_lat) * func.cos(
        lat
    ) * func.power(func.sin((lon - home_lon) / 2), 2)
    return 2 * EARTH_KM * func.asin(func.least(1.0, func.sqrt(h)))


def _distance_condition(home: Point | None, distance: str | None) -> ColumnElement[bool] | None:
    """« 30 km » : les offres situées à 30 km ou moins ; « Lieu non précisé » : les autres.
    Sans domicile reconnu, aucun filtre de km : rien ne disparaît sans le dire."""
    if distance == UNKNOWN_PLACE:
        return Offer.latitude.is_(None)
    if distance is None or home is None:
        return None
    return and_(Offer.latitude.is_not(None), _distance_km(home) <= int(distance))


async def _home(session: AsyncSession) -> tuple[str | None, Point | None]:
    """La commune des coordonnées de la personne et son point : numéro postal d'abord, sinon le
    nom de la commune. Lu pour le calcul seulement, jamais journalisé (R-1)."""
    rows = {
        row.key: row.value
        for row in await session.scalars(
            select(Setting).where(Setting.key.in_(("identity_postcode", "identity_city")))
        )
    }
    city = rows.get("identity_city") if isinstance(rows.get("identity_city"), str) else None
    postcode = rows.get("identity_postcode")
    point = locate_zip(postcode if isinstance(postcode, str) else None) or locate(city)
    label = (city or "").strip() or (postcode if isinstance(postcode, str) else None)
    return (label, point) if point else (None, None)


# Les choix du filtre « Taux d'activité » (section 31 du 16.11) : dès 60, dès 80, 100 %.
RATE_CHOICES = (60, 80, 100)


def _rate_condition(min_rate: int) -> ColumnElement[bool]:
    """« Dès n % » : une offre sans taux connu reste visible."""
    return or_(Offer.rate_max.is_(None), Offer.rate_max >= min_rate)


# Accents retirés côté base, sans extension PostgreSQL (unaccent n'est pas toujours installé).
_ACCENTED = "àâäáãåéèêëíìîïóòôöõúùûüçñÿ"


_PLAIN = "aaaaaaeeeeiiiiooooouuuucny"


def _searchable() -> ColumnElement[str]:
    text = func.concat_ws(
        " ",
        Offer.title,
        Offer.company,
        Offer.location,
        Offer.snippet,
        Offer.employment_type,
        Offer.description,
    )
    return func.translate(func.lower(text), _ACCENTED, _PLAIN)


def _escape_like(term: str) -> str:
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _doubtful(corrections: Corrections) -> ColumnElement[bool]:
    """Les mêmes signaux que `_doubts`, en SQL, pour « Masquer les offres à vérifier »."""
    scam = Offer.id.in_(
        select(Evaluation.offer_id).where(func.jsonb_array_length(Evaluation.scam_signals) > 0)
    )
    permanent = and_(
        Offer.expired_at.is_(None),
        func.coalesce(Offer.seen_since, Offer.first_seen_at) < func.now() - PERMANENT_AFTER,
    )
    hidden = or_(
        Offer.company.is_(None),
        func.btrim(Offer.company) == "",
        agency_condition(corrections),
    )
    return and_(Offer.spontaneous.is_(False), or_(scam, permanent, hidden))


REMOTE_WORDS = ("remote", "home office", "homeoffice", "teletravail", "télétravail")


def _remote_condition(remote: str | None) -> ColumnElement[bool] | None:
    """`partial` : au moins partiel (partiel ou complet) ; `full` : entièrement à distance.
    Un lieu « Remote » compte comme complet, même avant la notation."""
    if remote is None:
        return None
    wanted = ("hybrid", "full") if remote == "partial" else ("full",)
    by_ai = Offer.id.in_(select(Evaluation.offer_id).where(Evaluation.remote.in_(wanted)))
    by_location = or_(*(Offer.location.ilike(f"%{word}%") for word in REMOTE_WORDS))
    return or_(by_ai, by_location)


def _filters(
    q: str | None,
    sources: list[str],
    cantons: list[str],
    min_rate: int | None,
    external_only: bool,
    remote: str | None = None,
    hide_doubtful: bool = False,
    hide_agencies: bool = False,
    corrections: Corrections = NO_CORRECTIONS,
    contracts: Sequence[str] = (),
    place: ColumnElement[bool] | None = None,
) -> list[ColumnElement[bool]]:
    """Filtres d'affichage : ils changent ce que l'on voit, n'écartent rien (docs/06 §7).
    Un doublon n'apparaît jamais : son offre gardée porte tous ses liens (docs/30 §3)."""
    conditions: list[ColumnElement[bool]] = [Offer.duplicate_of.is_(None)]
    if hide_doubtful:
        conditions.append(_doubtful(corrections).is_(False))
    if hide_agencies:
        # « Masquer les agences de placement » (section 35 du 16.11) : les mêmes que la pastille.
        conditions.append(not_(agency_condition(corrections)))
    if (remote_filter := _remote_condition(remote)) is not None:
        conditions.append(remote_filter)
    if q:
        searchable = _searchable()
        for term in normalize_text(q).split()[:8]:
            conditions.append(searchable.like(f"%{_escape_like(term)}%", escape="\\"))
    if sources:
        conditions.append(
            Offer.id.in_(select(OfferLink.offer_id).where(OfferLink.source.in_(sources)))
        )
    if cantons:
        conditions.append(Offer.canton.in_([c.upper() for c in cantons]))
    if min_rate is not None:
        conditions.append(_rate_condition(min_rate))
    if contracts:
        # Plusieurs choix : l'une des catégories. « Non précisé » est un choix comme les autres,
        # jamais une offre écartée en silence.
        conditions.append(Offer.contract.in_(contracts))
    if place is not None:
        conditions.append(place)
    if external_only:
        conditions.append(Offer.apply_kind == "external")
    return conditions


IN_PROGRESS = (OfferStatus.PREPARING, OfferStatus.APPLIED)


def _view_condition(
    view: str, with_filtered_out: bool = False, with_expired: bool = False
) -> ColumnElement[bool] | None:
    """Une offre expirée n'apparaît que dans « Expirées », sauf si elle est en cours."""
    live = Offer.expired_at.is_(None)
    if view == "to_review":
        return and_(Offer.status.in_(TO_REVIEW), live)
    if view == "pending":
        # En préparation, elle reste à traiter même retirée : un bandeau le dit dans la fiche.
        # « Masquer les offres écartées » coupé (docs/139, C2) : elles s'y ajoutent.
        shown = (
            *TO_REVIEW,
            OfferStatus.LATER,
            *((OfferStatus.FILTERED_OUT,) if with_filtered_out else ()),
        )
        # « Afficher aussi : Expirées » (docs/139, 5e) : la vue « Expirées » s'y ajoute.
        expired = and_(Offer.expired_at.is_not(None), Offer.status.not_in(IN_PROGRESS))
        return or_(
            and_(Offer.status.in_(shown), live),
            Offer.status == OfferStatus.PREPARING,
            *((expired,) if with_expired else ()),
        )
    if view == "filtered_out":
        return and_(Offer.status == OfferStatus.FILTERED_OUT, live)
    if view == "later":
        return and_(Offer.status == OfferStatus.LATER, live)
    if view == "in_progress":
        # En préparation seulement : les candidatures envoyées sont dans Envoyées
        # (section 38 du 16.11).
        return Offer.status == OfferStatus.PREPARING
    if view == "expired":
        return and_(Offer.expired_at.is_not(None), Offer.status.not_in(IN_PROGRESS))
    return or_(live, Offer.status.in_(IN_PROGRESS))


# Les offres « Loin » (note sous 50) : cachées de la liste sur téléphone tant qu'aucun filtre
# de note n'est posé (maquette Candidatures, Kevin 2026-11-06). Une offre sans note n'est pas
# « Loin ».
FAR_BELOW = 50
