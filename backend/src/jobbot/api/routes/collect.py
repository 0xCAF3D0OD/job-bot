"""Journal des recherches, offres collectées et lancement manuel de la collecte."""

from collections.abc import Sequence
from datetime import UTC, date, datetime, timedelta
from typing import Annotated, Any, Literal

from fastapi import APIRouter, HTTPException, Query, Request, Response, status
from sqlalchemy import ColumnElement, Time, and_, case, cast, func, not_, or_, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot.agency import (
    MARKED_AGENCIES,
    NO_CORRECTIONS,
    NOT_AGENCIES,
    AgencyKind,
    Corrections,
    Duplicate,
    agency_kind,
    company_key,
    duplicate,
    load_corrections,
    recent_applications,
)
from jobbot.api.deps import get_runtime
from jobbot.api.routes.collect_filters import (
    DISTANCE_CHOICES,
    FAR_BELOW,
    IN_PROGRESS,
    PERMANENT_AFTER,
    RATE_CHOICES,
    TO_REVIEW,
    _distance_condition,
    _distance_facets,
    _distance_km,
    _filters,
    _home,
    _rate_condition,
    _view_condition,
)
from jobbot.api.routes.collect_schemas import (
    CollectResponse,
    DoubtOut,
    Facet,
    HeroTintOut,
    NearFacets,
    OfferCounts,
    OfferFacets,
    OfferLinkOut,
    OfferOut,
    OfferPage,
    SearchDetail,
    SearchOffer,
    SearchOut,
    SearchPage,
    SiteSlug,
    UnreadableAlerts,
)
from jobbot.collect.service import reparse
from jobbot.core.contract import Contract
from jobbot.core.filter import Criteria, languages_to_check, remote_location
from jobbot.core.orp import LOCAL_TZ
from jobbot.db.models import (
    IGNORED_KIND,
    Application,
    CompanyLogo,
    Draft,
    Evaluation,
    Offer,
    OfferLink,
    OfferSighting,
    OfferStatus,
    ParseStatus,
    Search,
    Setting,
    received_alert,
)
from jobbot.employer import service as employer_service
from jobbot.filtering.duplicates import applied_before, sent_on
from jobbot.filtering.service import load_criteria
from jobbot.llm.scoring import PART_MAX, profile_hash
from jobbot.log import get_logger
from jobbot.logos.color import tint
from jobbot.registry.service import name_key
from jobbot.runtime import Runtime
from jobbot.scoring.service import active_profile
from jobbot.worker.queue import enqueue
from jobbot.worker.tasks.collect import COLLECT_JOB

router = APIRouter(prefix="/api", tags=["collect"])
log = get_logger(__name__)


async def _links(runtime: Runtime, offer_ids: list[int]) -> dict[int, list[OfferLinkOut]]:
    """Liens de chaque offre, avec ceux de ses doublons (docs/30 §3), sans répétition."""
    links: dict[int, list[OfferLinkOut]] = {i: [] for i in offer_ids}
    if not offer_ids:
        return links
    async with runtime.sessionmaker() as session:
        rows = await session.execute(
            select(OfferLink, func.coalesce(Offer.duplicate_of, Offer.id))
            .join(Offer, Offer.id == OfferLink.offer_id)
            .where(or_(Offer.id.in_(offer_ids), Offer.duplicate_of.in_(offer_ids)))
            .order_by(OfferLink.id)
        )
        for link, owner in rows:
            target = owner if owner in links else link.offer_id
            out = OfferLinkOut.model_validate(link)
            if target in links and all(
                (x.source, x.url) != (out.source, out.url) for x in links[target]
            ):
                links[target].append(out)
    return links


def _doubts(
    offer: Offer, evaluation: Evaluation | None, agency: AgencyKind | None = None
) -> list["DoubtOut"]:
    """Signaux « à vérifier » (docs/30 §2) ; rien n'est écarté pour autant."""
    found: list[DoubtOut] = []
    if offer.spontaneous:
        return found
    since = offer.seen_since or offer.first_seen_at
    age = datetime.now(UTC) - since
    if offer.expired_at is None and age > PERMANENT_AFTER:
        found.append(
            DoubtOut(
                kind="permanent",
                text=f"Annonce permanente : vue dans les alertes depuis {age.days} jours.",
            )
        )
    if not (offer.company or "").strip():
        found.append(
            DoubtOut(kind="hidden_employer", text="Employeur caché : aucune entreprise indiquée.")
        )
    elif agency is not None:
        found.append(
            DoubtOut(
                kind="hidden_employer",
                text="Employeur caché : annonce d'agence, employeur non nommé.",
            )
        )
    for signal in (evaluation.scam_signals if evaluation else None) or []:
        found.append(
            DoubtOut(
                kind="scam",
                text=f"Arnaque possible : {signal.get('reason', '')}",
                excerpt=signal.get("excerpt") or None,
            )
        )
    return found


async def _evaluations(runtime: Runtime, offer_ids: list[int]) -> dict[int, Evaluation]:
    if not offer_ids:
        return {}
    async with runtime.sessionmaker() as session:
        rows = await session.scalars(select(Evaluation).where(Evaluation.offer_id.in_(offer_ids)))
        return {evaluation.offer_id: evaluation for evaluation in rows}


def _evaluation_fields(
    evaluation: Evaluation | None, current_hash: str | None
) -> dict[str, object]:
    if evaluation is None:
        return {}
    fields: dict[str, object] = {
        "filter_reasons": [r["message"] for r in evaluation.filter_reasons],
        "score_error": evaluation.score_error,
        "score_final": evaluation.score_final
        if evaluation.score_final in ("sans_texte", "reponse_vide", "erreur")
        else None,
    }
    if evaluation.scored_at is not None:
        fields |= {
            "score": evaluation.score,
            "summary_role": evaluation.summary_role,
            "summary_asks": evaluation.summary_asks,
            "summary_offers": evaluation.summary_offers,
            "summary_partial": evaluation.summary_partial,
            "keywords_role": evaluation.keywords_role or [],
            "keywords_asks": evaluation.keywords_asks or [],
            "keywords_offers": evaluation.keywords_offers or [],
            "strengths": evaluation.strengths,
            "gaps": evaluation.gaps,
            "why": evaluation.why,
            "level": evaluation.level if evaluation.level in ("above", "below") else None,
            "level_detail": evaluation.level_detail,
            "score_parts": [
                {**part, "max": PART_MAX[part["key"]]}
                for part in evaluation.score_parts or []
                if part.get("key") in PART_MAX
            ],
            "score_tip": evaluation.score_tip,
            "passages": evaluation.passages or [],
            "scored_at": evaluation.scored_at,
            "score_stale": current_hash is not None and evaluation.profile_hash != current_hash,
        }
    return fields


def _offer_out(
    offer: Offer,
    links: list[OfferLinkOut],
    evaluation: Evaluation | None = None,
    current_hash: str | None = None,
    corrections: Corrections = NO_CORRECTIONS,
    sent: list[Duplicate] | None = None,
    posts: dict[tuple[str, str], list[tuple[date, int | None]]] | None = None,
) -> OfferOut:
    agency = agency_kind(offer, corrections)
    found = duplicate(offer, sent) if agency and sent else None
    remote: dict[str, object] = {}
    if evaluation is not None and evaluation.remote:
        remote = {
            "remote": evaluation.remote,
            "remote_days": evaluation.remote_days,
            "remote_region": evaluation.remote_region,
            "remote_from_switzerland": evaluation.remote_from_switzerland,
        }
    elif remote_location(offer.location):
        remote = {"remote": "full"}
    return OfferOut.model_validate(
        {
            **_columns(offer),
            # Une offre ajoutée par son texte n'a pas de lien : rien à ouvrir.
            "links": [link for link in links if link.url],
            "added_by_you": any(link.source == "manual" for link in links),
            **_evaluation_fields(evaluation, current_hash),
            **remote,
            "doubts": _doubts(offer, evaluation, agency),
            "agency": agency,
            "agency_duplicate": (
                {"title": found.title, "company": found.company, "sent_at": found.sent_at}
                if found
                else None
            ),
            "text_reading": text_reading(offer),
            "applied_before": sent_on(offer, posts or {}),
        }
    )


async def _sent_if_agency(
    session: AsyncSession, offers: Sequence[Offer], corrections: Corrections
) -> list[Duplicate]:
    """Les candidatures des 90 derniers jours, lues seulement si une offre est une agence."""
    if not any(agency_kind(o, corrections) for o in offers):
        return []
    return await recent_applications(session, datetime.now(LOCAL_TZ).date())


def text_reading(offer: Offer) -> str | None:
    """L'état de la lecture automatique de l'annonce complète, pour la carte de la note."""
    if offer.spontaneous:
        return None
    if offer.description:
        return "done" if offer.text_read == "done" else None
    return "refused" if offer.text_read == "refused" else "reading"


def _columns(offer: Offer) -> dict[str, object]:
    return {c.key: getattr(offer, c.key) for c in Offer.__table__.columns}


@router.get("/searches", operation_id="listSearches")
async def list_searches(
    request: Request,
    source: Annotated[str | None, Query(max_length=30)] = None,
    parse_status: ParseStatus | None = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> SearchPage:
    runtime = get_runtime(request)
    # Un e-mail qui ne vient d'aucun site n'est pas une alerte : rien à montrer.
    query = select(Search).where(Search.kind.is_distinct_from(IGNORED_KIND))
    if source is not None:
        query = query.where(Search.source == source)
    if parse_status is not None:
        query = query.where(Search.parse_status == parse_status)
    async with runtime.sessionmaker() as session:
        total = await session.scalar(select(func.count()).select_from(query.subquery()))
        rows = await session.scalars(
            query.order_by(Search.received_at.desc(), Search.id.desc()).limit(limit).offset(offset)
        )
        items = [SearchOut.model_validate(row) for row in rows]
    return SearchPage(items=items, total=total or 0)


# « Pas pu être lu » : non reconnue ou en échec d'analyse (planches AlertesRecues).
UNREADABLE = (ParseStatus.UNRECOGNIZED, ParseStatus.FAILED)


@router.post(
    "/searches/{search_id}/reread",
    operation_id="rereadSearch",
    responses={409: {"description": "l'alerte a déjà été lue"}},
)
async def reread_search(request: Request, search_id: int) -> SearchOut:
    """« Réessayer » (Kevin, 02.12.2026, docs/decisions/2026-12-02-2100-relecture-erreurs.md) :
    relit une alerte « Pas pu être lu » avec la relecture de `jobbot reparse`. Sans doublon, sans
    effet si on la relance, hors de la limite de la personne (lecture d'alerte, comme la
    collecte). Renvoie l'alerte dans son nouvel état ; encore illisible, elle reste telle quelle."""
    runtime = get_runtime(request)
    async with runtime.sessionmaker() as session:
        search = await session.get(Search, search_id)
        if search is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "alerte introuvable")
        if search.parse_status not in UNREADABLE:
            raise HTTPException(status.HTTP_409_CONFLICT, "alerte déjà lue")
    await reparse(runtime, search_id=search_id)
    async with runtime.sessionmaker() as session:
        return SearchOut.model_validate(await session.get_one(Search, search_id))


# L'encart « N alertes e-mail n'ont pas pu être lues » de la liste Offres (paquet listes-80 du
# 18.12 ; Kevin, 18.12, 22 h 31) : une alerte compte si son dernier e-mail reçu, de moins de
# 7 jours, n'a pas pu être lu. Elle ne compte plus dès qu'un e-mail plus récent est lu, que les
# 7 jours passent ou que la relecture réussit ; ouvrir une page n'y change rien. Seul le nombre
# part : ni adresse, ni objet, ni contenu d'e-mail.
UNREADABLE_ALERT_DAYS = 7


@router.get("/searches/unreadable", operation_id="countUnreadableAlerts")
async def count_unreadable_alerts(request: Request) -> UnreadableAlerts:
    runtime = get_runtime(request)
    since = datetime.now(UTC) - timedelta(days=UNREADABLE_ALERT_DAYS)
    # Une alerte : son site et son libellé. Le dernier e-mail de la fenêtre est aussi son
    # dernier tout court.
    latest = (
        select(
            Search.parse_status,
            func.row_number()
            .over(
                partition_by=(Search.source, func.coalesce(Search.alert_label, "")),
                order_by=(Search.received_at.desc(), Search.id.desc()),
            )
            .label("rank"),
        )
        .where(received_alert(), Search.received_at >= since)
        .subquery()
    )
    async with runtime.sessionmaker() as session:
        count = await session.scalar(
            select(func.count())
            .select_from(latest)
            .where(latest.c.rank == 1, latest.c.parse_status.in_(list(UNREADABLE)))
        )
    return UnreadableAlerts(count=count or 0)


@router.get("/searches/{search_id}", operation_id="getSearch")
async def get_search(request: Request, search_id: int) -> SearchDetail:
    runtime = get_runtime(request)
    async with runtime.sessionmaker() as session:
        search = await session.get(Search, search_id)
        if search is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "alerte introuvable")
        rows = (
            await session.execute(
                select(Offer, OfferSighting.is_first)
                .join(OfferSighting, OfferSighting.offer_id == Offer.id)
                .where(OfferSighting.search_id == search_id)
                .order_by(OfferSighting.position)
            )
        ).all()
    links = await _links(runtime, [offer.id for offer, _ in rows])
    offers = [
        SearchOffer.model_validate({**_columns(offer), "links": links[offer.id], "is_first": first})
        for offer, first in rows
    ]
    return SearchDetail.model_validate(
        {**SearchOut.model_validate(search).model_dump(), "offers": offers}
    )


async def count_pending(
    session: AsyncSession, conditions: Sequence[ColumnElement[bool]] = (), *, near: bool = False
) -> int:
    """« À traiter » (docs/139, C2) : à examiner, plus tard et en préparation.

    Le seul calcul de ce nombre : la phrase de la liste et la pastille du segment le lisent ici.
    `near` : sans les offres « Loin », comme la liste du téléphone (la pastille de la barre du bas).
    """
    pending = _view_condition("pending")
    query = select(func.count()).select_from(Offer).where(Offer.duplicate_of.is_(None), *conditions)
    if near:
        far = (
            select(Evaluation.id)
            .where(
                Evaluation.offer_id == Offer.id,
                Evaluation.scored_at.is_not(None),
                Evaluation.score < FAR_BELOW,
            )
            .exists()
        )
        query = query.where(~far)
    return int(await session.scalar(query.where(pending) if pending is not None else query) or 0)


@router.get("/offers", operation_id="listOffers")
async def list_offers(
    request: Request,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
    sort: Literal["recent", "day", "popular", "score", "activity"] = "recent",
    view: Literal[
        "to_review", "pending", "filtered_out", "later", "in_progress", "expired", "all"
    ] = "all",
    q: Annotated[str | None, Query(max_length=200)] = None,
    min_score: Annotated[int | None, Query(ge=1, le=100)] = None,
    max_score: Annotated[int | None, Query(ge=0, le=99)] = None,
    sources: Annotated[list[SiteSlug], Query(max_length=20)] = [],  # noqa: B006
    cantons: Annotated[list[str], Query(max_length=26)] = [],  # noqa: B006
    min_rate: Annotated[int | None, Query(ge=1, le=100)] = None,
    external_only: bool = False,
    remote: Literal["partial", "full"] | None = None,
    hide_doubtful: bool = False,
    hide_agencies: bool = False,
    with_filtered_out: bool = False,
    with_expired: bool = False,
    basis: Literal["sure", "provisional"] | None = None,
    contracts: Annotated[list[Contract], Query(max_length=5)] = [],  # noqa: B006
    distance: Literal["15", "30", "50", "unknown"] | None = None,
    hide_far: bool = False,
) -> OfferPage:
    """`recent` : dernières offres apparues ; `popular` : offres vues dans le plus d'alertes ;
    `score` : meilleure note de l'IA d'abord (offres non notées à la fin).
    `view` : à examiner, écartées par le filtre, ou toutes. Les autres paramètres sont des
    filtres d'affichage ; les compteurs par statut et les facettes en tiennent compte."""
    runtime = get_runtime(request)
    async with runtime.sessionmaker() as session:
        corrections = await load_corrections(session)
        home_name, home = await _home(session)
    place = _distance_condition(home, distance)
    score = (
        select(Evaluation.score)
        .where(Evaluation.offer_id == Offer.id, Evaluation.scored_at.is_not(None))
        .scalar_subquery()
    )
    # Dernière action (docs/14 §3) : date d'envoi de la candidature (avec l'heure de
    # l'enregistrement), sinon dernière lettre ou dernier CV, sinon arrivée de l'offre.
    sent = (
        select(func.max(Application.sent_at + cast(Application.created_at, Time)))
        .where(Application.offer_id == Offer.id)
        .scalar_subquery()
    )
    drafted = (
        select(func.max(func.coalesce(Draft.edited_at, Draft.created_at)))
        .where(Draft.offer_id == Offer.id)
        .scalar_subquery()
    )
    activity = func.coalesce(sent, drafted, Offer.first_seen_at)
    # Jour de réception, heure suisse : les offres d'un même jour, la mieux notée d'abord.
    day = func.date(func.timezone(LOCAL_TZ.key, Offer.first_seen_at))
    order: tuple[ColumnElement[Any], ...] = {
        "day": (day.desc(), score.desc().nulls_last(), Offer.first_seen_at.desc(), Offer.id.desc()),
        "popular": (Offer.seen_count.desc(), Offer.last_seen_at.desc(), Offer.id.desc()),
        "score": (score.desc().nulls_last(), Offer.first_seen_at.desc(), Offer.id.desc()),
        "activity": (activity.desc(), Offer.id.desc()),
    }.get(sort, (Offer.first_seen_at.desc(), Offer.id.desc()))
    if view == "pending":
        # À traiter : les offres en préparation d'abord (docs/139, C2), puis l'ordre du tri.
        first: ColumnElement[Any] = case((Offer.status == OfferStatus.PREPARING, 0), else_=1)
        order = (first, *order)
    conditions = _filters(
        q,
        sources,
        cantons,
        min_rate,
        external_only,
        remote,
        hide_doubtful,
        hide_agencies,
        corrections,
        contracts,
        place=place,
    )
    filtered = len(conditions)
    # Sans le filtre de note : base de la courbe des notes.
    without_score = [*conditions]
    if min_score is not None:
        conditions.append(score >= min_score)
    if max_score is not None:
        conditions.append(score <= max_score)
    view_condition = _view_condition(view, with_filtered_out, with_expired)
    # « Note » : provisoire = notée sans le texte de l'annonce (la pastille « Provisoire » de la
    # fiche) ; sûre = notée sur l'annonce complète. Les nombres se comptent sans ce filtre.
    provisional = and_(
        score.is_not(None),
        func.coalesce(Offer.description, "") == "",
        Offer.spontaneous.is_(False),
    )
    sure = and_(score.is_not(None), not_(provisional))
    # Téléphone (Kevin, 18.11, choix a) : sans filtre de note, la liste cache les offres « Loin »
    # (note sous FAR_BELOW) et « Afficher n offres » ne les compte pas. Les nombres sous les choix
    # (Statut, Type de note, Taux) les retirent aussi : le choix actif égale toujours le bouton.
    # Une offre pas encore notée reste visible. La liste et son total ne changent pas.
    near: list[ColumnElement[bool]] = (
        [or_(score.is_(None), score >= FAR_BELOW)]
        if hide_far and min_score is None and max_score is None
        else []
    )
    without_basis = [*conditions, *([view_condition] if view_condition is not None else [])]
    if basis is not None:
        conditions.append(provisional if basis == "provisional" else sure)
    listed = [*conditions, *([view_condition] if view_condition is not None else [])]
    # Facettes : calculées sans le filtre qu'elles décrivent, pour pouvoir élargir le choix.
    without_sources = _filters(
        q,
        [],
        cantons,
        min_rate,
        external_only,
        remote,
        hide_doubtful,
        hide_agencies,
        corrections,
        contracts,
        place=place,
    )
    without_cantons = _filters(
        q,
        sources,
        [],
        min_rate,
        external_only,
        remote,
        hide_doubtful,
        hide_agencies,
        corrections,
        contracts,
        place=place,
    )
    for bound in (
        *([score >= min_score] if min_score is not None else []),
        *([score <= max_score] if max_score is not None else []),
    ):
        without_sources.append(bound)
        without_cantons.append(bound)
    if basis is not None:
        for others in (without_score, without_sources, without_cantons):
            others.append(provisional if basis == "provisional" else sure)
    if view_condition is not None:
        without_score.append(view_condition)
    if view_condition is not None:
        without_sources.append(view_condition)
        without_cantons.append(view_condition)
    # Sans le filtre du taux : les nombres sous chaque choix (§65), le choix actif donnant le
    # même nombre que « Afficher n offres ». Les filtres de note et de type de note restent.
    without_rate = [
        *_filters(
            q,
            sources,
            cantons,
            None,
            external_only,
            remote,
            hide_doubtful,
            hide_agencies,
            corrections,
            contracts,
            place=place,
        ),
        *conditions[filtered:],
        *([view_condition] if view_condition is not None else []),
    ]
    # Sans le filtre du contrat, de la même façon : « CDI · 120 », le total des choix cochés
    # donnant « Afficher n offres ».
    without_contract = [
        *_filters(
            q,
            sources,
            cantons,
            min_rate,
            external_only,
            remote,
            hide_doubtful,
            hide_agencies,
            corrections,
            place=place,
        ),
        *conditions[filtered:],
        *([view_condition] if view_condition is not None else []),
    ]
    # Sans le filtre de distance : le nombre sous chaque choix, « Lieu non précisé » compris.
    without_distance = [
        *_filters(
            q,
            sources,
            cantons,
            min_rate,
            external_only,
            remote,
            hide_doubtful,
            hide_agencies,
            corrections,
            contracts,
        ),
        *conditions[filtered:],
        *([view_condition] if view_condition is not None else []),
    ]

    async with runtime.sessionmaker() as session:
        # « À traiter » sans les filtres : « 12 sur 38 offres », une seule source (docs/139).
        pending_all = await count_pending(session)
        # « À traiter » avec les filtres : la pastille du panneau, le même nombre que la liste.
        pending_condition = _view_condition("pending", with_filtered_out, with_expired)
        assert pending_condition is not None  # « pending » a toujours sa condition
        pending = int(
            await session.scalar(
                select(func.count()).select_from(Offer).where(*conditions, pending_condition)
            )
            or 0
        )
        # Le total décrit ce que la liste montre : la vue et les filtres, rien d'autre.
        total = int(
            await session.scalar(select(func.count()).select_from(Offer).where(*listed)) or 0
        )
        expired_flag = Offer.expired_at.is_not(None)
        grouped = (
            await session.execute(
                select(Offer.status, expired_flag, func.count())
                .where(*conditions)
                .group_by(Offer.status, expired_flag)
            )
        ).all()
        offers = list(
            await session.scalars(
                select(Offer).where(*listed).order_by(*order).limit(limit).offset(offset)
            )
        )
        source_rows = (
            await session.execute(
                select(OfferLink.source, func.count(func.distinct(OfferLink.offer_id)))
                .join(Offer, Offer.id == OfferLink.offer_id)
                .where(*without_sources)
                .group_by(OfferLink.source)
            )
        ).all()
        # LEAST ignore les valeurs vides : une offre non notée reste hors des tranches.
        bucket = case((score.is_(None), None), else_=func.least(score / 5, 19))
        score_rows = (
            await session.execute(
                select(bucket, func.count()).where(*without_score).group_by(bucket)
            )
        ).all()
        canton_rows = (
            await session.execute(
                select(Offer.canton, func.count())
                .where(Offer.canton.is_not(None), *without_cantons)
                .group_by(Offer.canton)
            )
        ).all()
        basis_row = (
            await session.execute(
                select(
                    func.count().filter(sure),
                    func.count().filter(provisional),
                ).where(*without_basis)
            )
        ).one()
        rate_row = (
            await session.execute(
                select(
                    func.count(),
                    *(func.count().filter(_rate_condition(rate)) for rate in RATE_CHOICES),
                ).where(*without_rate)
            )
        ).one()

        async def distance_counts(*where: ColumnElement[bool]) -> Sequence[int] | None:
            if home is None:
                return None
            return tuple(
                (
                    await session.execute(
                        select(
                            func.count(),
                            *(
                                func.count().filter(
                                    Offer.latitude.is_not(None), _distance_km(home) <= km
                                )
                                for km in DISTANCE_CHOICES
                            ),
                            func.count().filter(Offer.latitude.is_(None)),
                        ).where(*where)
                    )
                ).one()
            )

        distance_row = await distance_counts(*without_distance)
        contract_rows = dict(
            (
                await session.execute(
                    select(Offer.contract, func.count())
                    .where(*without_contract)
                    .group_by(Offer.contract)
                )
            ).all()
        )
        near_facets: NearFacets | None = None
        if near:
            near_rows = (
                await session.execute(
                    select(Offer.status, expired_flag, func.count())
                    .where(*conditions, *near)
                    .group_by(Offer.status, expired_flag)
                )
            ).all()
            near_pending = int(
                await session.scalar(
                    select(func.count())
                    .select_from(Offer)
                    .where(*conditions, *near, pending_condition)
                )
                or 0
            )
            near_basis = (
                await session.execute(
                    select(func.count().filter(sure), func.count().filter(provisional)).where(
                        *without_basis, *near
                    )
                )
            ).one()
            near_rate = (
                await session.execute(
                    select(
                        func.count(),
                        *(func.count().filter(_rate_condition(rate)) for rate in RATE_CHOICES),
                    ).where(*without_rate, *near)
                )
            ).one()
            near_contracts = dict(
                (
                    await session.execute(
                        select(Offer.contract, func.count())
                        .where(*without_contract, *near)
                        .group_by(Offer.contract)
                    )
                ).all()
            )
            near_live: dict[str, int] = {}
            for offer_status, expired, count in near_rows:
                if not expired or offer_status in IN_PROGRESS:
                    near_live[offer_status] = near_live.get(offer_status, 0) + count
            near_facets = NearFacets(
                views=[
                    Facet(value="pending", count=near_pending),
                    Facet(value="to_review", count=sum(near_live.get(s, 0) for s in TO_REVIEW)),
                    Facet(value="later", count=near_live.get(OfferStatus.LATER, 0)),
                    Facet(value="in_progress", count=near_live.get(OfferStatus.PREPARING, 0)),
                ],
                sure=int(near_basis[0]),
                provisional=int(near_basis[1]),
                rates=[
                    Facet(value=str(value), count=int(count))
                    for value, count in zip(
                        ("all", *map(str, RATE_CHOICES)), near_rate, strict=True
                    )
                ],
                contracts=[
                    Facet(value=contract.value, count=int(near_contracts.get(contract.value, 0)))
                    for contract in Contract
                ],
                distances=_distance_facets(await distance_counts(*without_distance, *near)),
            )

    live: dict[str, int] = {}
    for offer_status, expired, count in grouped:
        if not expired or offer_status in IN_PROGRESS:
            live[offer_status] = live.get(offer_status, 0) + count
    counts = OfferCounts(
        to_review=sum(live.get(s, 0) for s in TO_REVIEW),
        pending=pending,
        pending_all=pending_all,
        filtered_out=live.get(OfferStatus.FILTERED_OUT, 0),
        later=live.get(OfferStatus.LATER, 0),
        in_progress=live.get(OfferStatus.PREPARING, 0),
        expired=sum(c for s, e, c in grouped if e and s not in IN_PROGRESS),
        all=sum(live.values()),
    )
    histogram = [0] * 20
    unscored = 0
    for index, count in score_rows:
        if index is None:
            unscored += count
        else:
            histogram[int(index)] += count
    facets = OfferFacets(
        scores=histogram,
        unscored=unscored,
        sure=int(basis_row[0]),
        provisional=int(basis_row[1]),
        rates=[
            Facet(value=str(value), count=int(count))
            for value, count in zip(("all", *map(str, RATE_CHOICES)), rate_row, strict=True)
        ],
        contracts=[
            Facet(value=contract.value, count=int(contract_rows.get(contract.value, 0)))
            for contract in Contract
        ],
        distance_from=home_name,
        distances=_distance_facets(distance_row),
        near=near_facets,
        sources=[Facet(value=str(v), count=c) for v, c in sorted(source_rows)],
        cantons=[
            Facet(value=str(v), count=c)
            for v, c in sorted(canton_rows, key=lambda row: (-row[1], row[0]))
        ],
    )
    return OfferPage(
        items=await offers_out(runtime, offers, corrections),
        total=total,
        counts=counts,
        facets=facets,
    )


async def offers_out(
    runtime: Runtime, offers: Sequence[Offer], corrections: Corrections | None = None
) -> list[OfferOut]:
    """Les offres telles que la liste les rend : liens, note, logo, langues à vérifier. Partagé
    par la page Offres et le tri du jour (`/api/triage`)."""
    ids = [offer.id for offer in offers]
    links, evaluations = await _links(runtime, ids), await _evaluations(runtime, ids)
    async with runtime.sessionmaker() as session:
        if corrections is None:
            corrections = await load_corrections(session)
        current_hash = profile_hash(await active_profile(session))
        criteria = await load_criteria(session)
        recent = await _sent_if_agency(session, offers, corrections)
        posts = await applied_before(session)
    logos = await _logo_keys(runtime)
    return [
        _with_languages(
            _with_logo(
                _offer_out(
                    o, links[o.id], evaluations.get(o.id), current_hash, corrections, recent, posts
                ),
                logos,
            ),
            o,
            criteria,
        )
        for o in offers
    ]


@router.get("/offers/{offer_id}", operation_id="getOffer")
async def get_offer(request: Request, offer_id: int) -> OfferOut:
    runtime = get_runtime(request)
    async with runtime.sessionmaker() as session:
        offer = await session.get(Offer, offer_id)
        if offer is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "offre introuvable")
        current_hash = profile_hash(await active_profile(session))
        criteria = await load_criteria(session)
        corrections = await load_corrections(session)
        sent = await _sent_if_agency(session, [offer], corrections)
        posts = await applied_before(session)
    links, evaluations = await _links(runtime, [offer_id]), await _evaluations(runtime, [offer_id])
    out = _offer_out(
        offer, links[offer_id], evaluations.get(offer_id), current_hash, corrections, sent, posts
    )
    return _with_languages(_with_logo(out, await _logo_keys(runtime)), offer, criteria)


def _with_languages(out: OfferOut, offer: Offer, criteria: Criteria) -> OfferOut:
    """« Langue à vérifier » (PR 17) : langues exigées par l'annonce, au niveau non renseigné."""
    text = f"{offer.title} {offer.description or offer.snippet or ''}"
    out.languages_to_check = languages_to_check(text, criteria)
    return out


async def _logo_keys(runtime: Runtime) -> dict[str, str]:
    """Entreprises qui ont un logo, et sa couleur (« » sans couleur vive ou pas calculée)."""
    async with runtime.sessionmaker() as session:
        return {
            key: color or ""
            for key, color in (
                await session.execute(
                    select(CompanyLogo.name_key, CompanyLogo.color).where(
                        CompanyLogo.storage_key.is_not(None)
                    )
                )
            ).all()
        }


def _with_logo(out: OfferOut, logos: dict[str, str]) -> OfferOut:
    if out.company and (key := name_key(out.company)) in logos:
        out.has_logo = True
        # Teinte du haut de la fiche, calculée ici une fois pour toutes (logos/color.py) : le
        # navigateur n'a qu'à la poser (décision de Kevin du 18.12).
        light, dark = tint(logos[key], "light"), tint(logos[key], "dark")
        if light and dark:
            out.hero_tint = HeroTintOut(light=light, dark=dark)
    return out


async def _correct_agency(request: Request, offer_id: int, *, agency: bool, keep: bool) -> OfferOut:
    """« Ce n'est pas une agence » (section 35 du 16.11) et « C'est une agence de placement »
    (Kevin, 16.11 23 h 33) : gardés pour l'entreprise de l'offre, dans ce compte seulement
    (réglages `not_agencies` et `agencies`). La dernière correction l'emporte : elle retire
    l'entreprise de l'autre liste. `keep=False` revient sur la correction. L'offre est relue sous
    la RLS du compte (C-5) : celle d'un autre compte donne 404."""
    async with get_runtime(request).sessionmaker.begin() as session:
        offer = await session.get(Offer, offer_id)
        key = company_key(offer.company) if offer is not None else ""
        if offer is None or not key:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "offre introuvable")
        current = await load_corrections(session)
        mine, other = (current.yes, current.no) if agency else (current.no, current.yes)
        lists = {
            MARKED_AGENCIES if agency else NOT_AGENCIES: mine | {key} if keep else mine - {key},
            NOT_AGENCIES if agency else MARKED_AGENCIES: other - {key} if keep else other,
        }
        for name, names in lists.items():
            value = sorted(names)
            await session.execute(
                pg_insert(Setting)
                .values(key=name, value=value)
                .on_conflict_do_update(index_elements=["user_id", "key"], set_={"value": value})
            )
    return await get_offer(request, offer_id)


@router.post("/offers/{offer_id}/not-agency", operation_id="markNotAgency")
async def mark_not_agency(request: Request, offer_id: int) -> OfferOut:
    return await _correct_agency(request, offer_id, agency=False, keep=True)


@router.delete("/offers/{offer_id}/not-agency", operation_id="unmarkNotAgency")
async def unmark_not_agency(request: Request, offer_id: int) -> OfferOut:
    return await _correct_agency(request, offer_id, agency=False, keep=False)


@router.post("/offers/{offer_id}/agency", operation_id="markAgency")
async def mark_agency(request: Request, offer_id: int) -> OfferOut:
    return await _correct_agency(request, offer_id, agency=True, keep=True)


@router.delete("/offers/{offer_id}/agency", operation_id="unmarkAgency")
async def unmark_agency(request: Request, offer_id: int) -> OfferOut:
    return await _correct_agency(request, offer_id, agency=True, keep=False)


@router.post(
    "/offers/{offer_id}/employer",
    operation_id="findEmployerOffer",
    responses={409: {"description": "IA indisponible ou plafond atteint"}},
)
async def find_employer_offer(request: Request, offer_id: int) -> OfferOut:
    """« Chercher l'offre chez l'employeur » (docs/20 §2) : site, outil de recrutement,
    puis Internet ; peut prendre une trentaine de secondes."""
    runtime = get_runtime(request)
    async with runtime.sessionmaker() as session:
        if await session.get(Offer, offer_id) is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "offre introuvable")
    try:
        await employer_service.find(runtime, offer_id)
    except employer_service.EmployerUnavailable as exc:
        raise HTTPException(status.HTTP_409_CONFLICT, str(exc)) from None
    return await get_offer(request, offer_id)


@router.get(
    "/offers/{offer_id}/logo",
    operation_id="getOfferLogo",
    response_class=Response,
    responses={200: {"content": {"image/*": {}}}, 404: {"description": "Pas de logo"}},
)
async def get_offer_logo(request: Request, offer_id: int) -> Response:
    """Logo téléchargé par la plateforme ; le navigateur n'appelle aucun site tiers."""
    runtime = get_runtime(request)
    async with runtime.sessionmaker() as session:
        company = await session.scalar(select(Offer.company).where(Offer.id == offer_id))
        logo = await session.get(CompanyLogo, name_key(company)) if company else None
    if logo is None or not logo.storage_key or not logo.media_type:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "pas de logo")
    try:
        data = runtime.storage.get(logo.storage_key)
    except FileNotFoundError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "pas de logo") from None
    return Response(
        data,
        media_type=logo.media_type,
        headers={
            "Cache-Control": "private, max-age=86400",
            # Un SVG ne doit rien exécuter, même ouvert directement.
            "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
            "X-Content-Type-Options": "nosniff",
        },
    )


# « /collect » est bloqué par les bloqueurs de publicité (uBlock, EasyPrivacy), qui le
# prennent pour un traqueur d'audience : l'interface appelle « /alerts/refresh ».
@router.post("/collect", include_in_schema=False, status_code=status.HTTP_202_ACCEPTED)
@router.post(
    "/alerts/refresh",
    operation_id="startCollect",
    status_code=status.HTTP_202_ACCEPTED,
    responses={409: {"description": "Collecte non configurée"}},
)
async def start_collect(request: Request) -> CollectResponse:
    runtime = get_runtime(request)
    if not runtime.settings.imap_configured:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Collecte non configurée : renseigner JOBBOT_IMAP_USER et JOBBOT_IMAP_PASSWORD.",
        )
    queued = await enqueue(runtime.settings, COLLECT_JOB)
    log.info("collect_requested", queued=queued)
    return CollectResponse(result="queued" if queued else "already_queued")
