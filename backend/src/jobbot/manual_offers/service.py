"""Ajouter, compléter ou relire une offre : doublons, métier, limite du jour, texte complet des
offres reçues."""

import asyncio
import re
import secrets
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from urllib.parse import urlsplit

from sqlalchemy import func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot.core.filter import canton_of
from jobbot.core.normalize import (
    NormalizedOffer,
    normalize_company,
    normalize_offer,
    normalize_text,
    normalize_title,
    parse_rate,
)
from jobbot.db.models import EnrichStatus, Evaluation, Offer, OfferLink, OfferStatus
from jobbot.filtering.duplicates import _links, link_key
from jobbot.filtering.service import run_filter
from jobbot.letters.service import load_identity
from jobbot.manual_offers import fetch
from jobbot.manual_offers.common import (
    MAX_TEXT,
    NO_LINK,
    READ_ATTEMPTS,
    READ_STATUSES,
    SOURCE,
    Draft,
    NoAnnouncement,
    OfferNotFound,
    ReadProblem,
    _load,
    log,
)
from jobbot.manual_offers.extract import draft_from_posting, job_posting, main_text
from jobbot.manual_offers.read_ai import read_with_ai
from jobbot.news import domain
from jobbot.runtime import Runtime
from jobbot.scoring import service as scoring_service

DAILY_LIMIT = 20


async def trade(session: AsyncSession) -> tuple[str | None, list[str]]:
    """Le métier (premier mot de « Mon domaine », posé par l'accueil) et tous les mots."""
    words = [w.strip() for w in await domain.keywords(session) if w.strip()]
    return (words[0] if words else None), words


def about_trade(words: list[str], *texts: str | None) -> bool:
    """L'annonce parle-t-elle du métier ? Un mot-clé entier, ou le début (5 lettres) d'un de
    ses mots : « développeur » reconnaît « développeuse », « Entwickler » « Entwicklerin »."""
    if domain.matched(words, *texts):
        return True
    haystack = f" {normalize_text(' '.join(t for t in texts if t))}"
    stems = {w[:5] for k in words for w in normalize_text(k).split() if len(w) >= 4}
    return any(f" {stem}" in haystack for stem in stems)


async def _complete(session: AsyncSession, draft: Draft) -> Draft:
    """La cohérence avec le poste et une offre déjà là (même lien, ou même titre et entreprise)."""
    draft.trade, words = await trade(session)
    if words:
        draft.matches_trade = about_trade(words, draft.title, draft.description)
    existing = await same_link(session, draft.url)
    kind = "link" if existing is not None else None
    if existing is None:
        existing = await same_offer(
            session, normalize_offer(draft.title, draft.company, draft.location)
        )
        kind = "post" if existing is not None else None
    draft.existing_kind = kind
    if existing is not None and (offer := await session.get(Offer, existing)) is not None:
        draft.existing_title, draft.existing_company = offer.title, offer.company
        draft.existing_added = offer.first_seen_at
    draft.existing_offer_id = existing
    draft.fillable = await _fillable(session, existing, draft) if existing is not None else []
    return draft


async def same_link(session: AsyncSession, url: str | None) -> int | None:
    """L'offre qui a déjà cette page (lien d'alerte, annonce chez l'employeur, formulaire), comparée
    comme dans le fil : hôte sans www, chemin sans / final, identifiant de l'annonce (#810).
    L'offre gardée d'un groupe de doublons, pas une offre rattachée."""
    page = link_key(url)
    if page is None:
        return None
    offers = list(await session.scalars(select(Offer).order_by(Offer.id)))
    links = await _links(session, offers)
    for offer in offers:
        if page in links.get(offer.id, ()):
            return offer.duplicate_of or offer.id
    return None


async def same_offer(session: AsyncSession, norm: NormalizedOffer) -> int | None:
    """L'offre déjà là : même empreinte, ou même poste chez la même entreprise ailleurs
    (une offre de LinkedIn sans lieu, la même sur la page de l'employeur avec son lieu), une
    candidature spontanée comprise (décision de Kevin du 16.11)."""
    existing = await session.scalar(select(Offer.id).where(Offer.fingerprint == norm.fingerprint))
    if existing is not None or not norm.company_key:
        return existing
    rows = await session.execute(
        select(Offer.id, Offer.title, Offer.company)
        .where(Offer.company.is_not(None))
        .order_by(Offer.first_seen_at.desc())
    )
    for offer_id, title, company in rows:
        if (
            normalize_company(company) == norm.company_key
            and normalize_title(title) == norm.title_key
        ):
            return int(offer_id)
    return None


async def _fillable(session: AsyncSession, offer_id: int, draft: Draft) -> list[str]:
    offer = await session.get(Offer, offer_id)
    if offer is None:
        return []
    fields = [
        name
        for name in ("company", "location", "description")
        if not (getattr(offer, name) or "").strip() and (getattr(draft, name) or "").strip()
    ]
    if draft.url and await _manual_link(session, offer_id) is None:
        fields.append("url")
    return fields


async def _manual_link(session: AsyncSession, offer_id: int) -> OfferLink | None:
    return await session.scalar(
        select(OfferLink).where(OfferLink.offer_id == offer_id, OfferLink.source == SOURCE)
    )


async def fill(runtime: Runtime, offer_id: int, draft: Draft) -> dict[str, str]:
    """Compléter l'offre déjà là avec l'annonce relue : seulement ses champs vides, rien n'est
    remplacé ni effacé. Le texte arrivé, la note faite sur l'extrait est refaite (docs/111)."""
    async with runtime.sessionmaker.begin() as session:
        # Relue sous la RLS du compte : l'id vient de la recherche du doublon, jamais du client.
        offer = await session.get(Offer, offer_id)
        if offer is None:
            return {}
        filled: dict[str, str] = {}
        company = (draft.company or "").strip()[:300]
        if not (offer.company or "").strip() and company:
            offer.company = company
            filled["company"] = company
        location = (draft.location or "").strip()[:300]
        if not (offer.location or "").strip() and location:
            offer.location = location
            offer.canton = offer.canton or canton_of(location)
            if offer.rate_min is None:
                offer.rate_min, offer.rate_max = parse_rate(location)
            filled["location"] = location
        description = (draft.description or "").strip()
        if not (offer.description or "").strip() and description:
            offer.description = description
            offer.snippet = offer.snippet or description[:500]
            filled["description"] = description
        if draft.url and await _manual_link(session, offer_id) is None:
            session.add(
                OfferLink(offer_id=offer_id, source=SOURCE, external_id=None, url=draft.url)
            )
            filled["url"] = draft.url
    log.info("manual_offer_filled", offer=offer_id, fields=list(filled))
    return filled


async def unfill(runtime: Runtime, offer_id: int, values: dict[str, str]) -> list[str]:
    """« Annuler » après « Ouvrir l'offre » (Kevin, 17.11) : remet vides les champs que `fill`
    a remplis. Un champ n'est vidé que s'il porte encore exactement la valeur écrite : ce qui a
    changé depuis reste, et rien d'autre n'est touché. L'offre est relue sous la RLS du compte."""
    reverted: list[str] = []
    async with runtime.sessionmaker.begin() as session:
        offer = await session.get(Offer, offer_id)
        if offer is None:
            return []
        if (company := values.get("company")) and offer.company == company:
            offer.company = None
            reverted.append("company")
        if (location := values.get("location")) and offer.location == location:
            offer.location = None
            if offer.canton and offer.canton == canton_of(location):
                offer.canton = None
            if offer.rate_min is not None and (offer.rate_min, offer.rate_max) == parse_rate(
                location
            ):
                offer.rate_min = offer.rate_max = None
            reverted.append("location")
        if (description := values.get("description")) and offer.description == description:
            offer.description = None
            if offer.snippet == description[:500]:
                offer.snippet = None
            reverted.append("description")
        if url := values.get("url"):
            link = await _manual_link(session, offer_id)
            if link is not None and link.url == url:
                await session.delete(link)
                reverted.append("url")
    log.info("manual_offer_unfilled", offer=offer_id, fields=reverted)
    return reverted


async def read(runtime: Runtime, url: str | None, text: str | None) -> Draft:
    """La fiche de l'annonce, à relire avant de l'ajouter."""
    if url:
        page = await fetch.fetch_page(url)
        posting = job_posting(page)
        draft = draft_from_posting(posting, url) if posting else None
        if draft is None:
            body = main_text(page)
            if len(body) < 200:
                raise ReadProblem(
                    "Cette page ne montre pas d'annonce lisible : colle le texte de l'annonce.",
                    paste=True,
                )
            draft = await read_with_ai(runtime, body, url)
    elif text and text.strip():
        draft = await read_with_ai(runtime, text, None)
    else:
        raise ReadProblem("Colle le lien ou le texte de l'annonce.")
    async with runtime.sessionmaker() as session:
        return await _complete(session, draft)


# --- Ajouter ----------------------------------------------------------------------------


async def added_today(session: AsyncSession) -> int:
    since = datetime.now(UTC) - timedelta(days=1)
    count = await session.scalar(
        select(func.count(func.distinct(OfferLink.offer_id)))
        .join(Offer, Offer.id == OfferLink.offer_id)
        .where(OfferLink.source == SOURCE, Offer.first_seen_at >= since)
    )
    return int(count or 0)


async def add(runtime: Runtime, draft: Draft, *, separate: bool = False) -> int:
    """L'offre ajoutée, puis le filtre. La note suit, même écartée par les critères (mise en
    file par la route, ou tout de suite par l'extension). Une offre écartée par les critères
    est gardée : c'est ton choix, la raison s'affiche (docs/111).
    `separate` : « Ajouter comme nouvelle offre » (extension, docs/142 §3) ; même poste chez la
    même entreprise, mais une autre annonce : son empreinte (unique) reçoit un suffixe."""
    now = datetime.now(UTC)
    norm = normalize_offer(draft.title, draft.company, draft.location)
    rate_min, rate_max = norm.rate_min, norm.rate_max
    if rate_min is None and draft.location:
        rate_min, rate_max = parse_rate(draft.location)
    async with runtime.sessionmaker.begin() as session:
        existing = None if separate else await same_offer(session, norm)
        if existing is not None:
            return existing
        if await added_today(session) >= DAILY_LIMIT:
            raise ReadProblem(f"{DAILY_LIMIT} offres ajoutées en 24 heures : c'est le maximum.")
        fingerprint = norm.fingerprint
        if separate:
            fingerprint = f"{fingerprint}:separee-{secrets.token_hex(4)}"
        offer = Offer(
            fingerprint=fingerprint,
            title=draft.title.strip()[:300],
            company=(draft.company or "").strip()[:300] or None,
            location=(draft.location or "").strip()[:300] or None,
            rate_min=rate_min,
            rate_max=rate_max,
            canton=canton_of(draft.location),
            employment_type=(draft.contract or "").strip()[:100] or None,
            snippet=(draft.description or "")[:500] or None,
            description=draft.description,
            status=OfferStatus.NEW,
            first_seen_at=now,
            seen_since=now,
            last_seen_at=now,
            enrich_status=EnrichStatus.SKIPPED,
        )
        session.add(offer)
        await session.flush()
        session.add(
            OfferLink(offer_id=offer.id, source=SOURCE, external_id=None, url=draft.url or "")
        )
        offer_id = offer.id
    await run_filter(runtime)
    log.info("manual_offer_added", offer=offer_id, read_by=draft.read_by)
    return int(offer_id)


# Les liens essayés, au plus (employeur, puis annonces d'origine).
MAX_LINKS = 3


def offer_urls(offer: Offer, links: list[str]) -> list[str]:
    """Les liens à lire, dans l'ordre : l'annonce chez l'employeur, puis celles des alertes."""
    seen: list[str] = []
    for url in [offer.employer_url, *links]:
        if url and url.startswith("https://") and not url.startswith(NO_LINK) and url not in seen:
            seen.append(url)
    return seen[:MAX_LINKS]


async def clean_pasted(session: AsyncSession, text: str) -> str:
    """Le texte collé nettoyé comme à l'ajout (espaces resserrés, nom de la personne retiré)."""
    identity = await load_identity(session)
    clean = " ".join(text.split())
    for name in (identity.name or "").split():
        if len(name) > 2:
            clean = re.sub(re.escape(name), "[nom retiré]", clean, flags=re.IGNORECASE)
    return clean[:MAX_TEXT]


# --- Lecture automatique de l'annonce complète (prompt du 10 novembre, PR 13) -----------------
# Une offre venue d'une alerte avec un lien est lue en arrière-plan (tâche « enrich ») : la page,
# puis son contenu principal, le robots.txt respecté, 15 secondes au plus par lecture et un seul
# nouvel essai si le site est lent ou injoignable. Un refus (robots.txt, connexion demandée,
# page retirée, pas d'annonce lisible) est définitif : la fiche propose de coller le texte.
# `offers.text_read` : NULL tant que la lecture est à faire, « done » (texte complet lu ou
# collé), « refused » ; `text_read_reason` garde la raison, journalisée aussi par domaine.

READ_TIMEOUT_SECONDS = 15


READ_RETRY_AFTER = timedelta(minutes=10)


READ_PER_RUN = 20


READ_DELAY_SECONDS = 2.0


TEXT_DONE = "done"


TEXT_REFUSED = "refused"


# Remplaçable dans les tests (pas d'attente réelle).
read_sleep: Callable[[float], Awaitable[None]] = asyncio.sleep


def _host(url: str) -> str:
    return (urlsplit(url).hostname or "").removeprefix("www.")


async def _read_first(offer_id: int, urls: list[str]) -> tuple[str, str]:
    """Le texte du premier lien lisible et ce lien ; sinon ReadProblem (le premier problème
    passager s'il y en a un : un autre essai peut réussir)."""
    problems: list[ReadProblem] = []
    for url in urls:
        try:
            return await asyncio.wait_for(fetch.read_link(url), READ_TIMEOUT_SECONDS), url
        except TimeoutError:
            problem = ReadProblem(
                "La page met trop de temps à répondre : colle le texte de l'annonce.",
                paste=True,
                reason="timeout",
                transient=True,
            )
        except ReadProblem as exc:
            problem = exc
        # La raison par domaine, pour voir quels sites posent problème (jamais le texte, J-1).
        log.info(
            "offer_text_read_failed",
            offer=offer_id,
            domain=_host(url),
            reason=problem.reason,
            transient=problem.transient,
        )
        problems.append(problem)
    return_problem = next((p for p in problems if p.transient), problems[-1])
    raise return_problem


async def _record_read(
    runtime: Runtime, offer_id: int, *, status: str | None, reason: str | None, attempt: bool
) -> None:
    async with runtime.sessionmaker.begin() as session:
        await session.execute(
            update(Offer)
            .where(Offer.id == offer_id)
            .values(
                text_read=status,
                text_read_reason=reason,
                text_read_at=datetime.now(UTC),
                text_read_attempts=Offer.text_read_attempts + (1 if attempt else 0),
            )
        )


async def store_description(runtime: Runtime, offer_id: int, text: str, source: str) -> None:
    """Le texte complet enregistré : la note n'est plus partielle. L'offre repasse par le filtre
    (le texte peut révéler un contrat ou une langue)."""
    async with runtime.sessionmaker.begin() as session:
        offer, _links = await _load(session, offer_id)
        offer.description = text
        if not offer.snippet:
            offer.snippet = text[:500]
        offer.text_read = TEXT_DONE
        offer.text_read_reason = None
        offer.text_read_at = datetime.now(UTC)
        # Le texte arrivé change ce que l'IA lit : un état final « Pas de note » (sans texte, ou
        # échecs sur l'extrait) est levé, la tâche de notation reprend l'offre (Kevin, 8.12.2026).
        await session.execute(
            update(Evaluation)
            .where(Evaluation.offer_id == offer_id, Evaluation.score_final.is_not(None))
            .values(score_final=None, score_attempts=0)
        )
    await run_filter(runtime)
    log.info("offer_description_completed", offer=offer_id, source=source)


async def save_description(runtime: Runtime, offer_id: int, text: str, source: str) -> int | None:
    """Le texte complet enregistré, puis l'offre renotée tout de suite. Rend la nouvelle note
    (None : pas d'IA ou plafond, elle suivra au prochain passage)."""
    await store_description(runtime, offer_id, text, source)
    if not runtime.settings.llm_configured:
        return None
    return await scoring_service.score_offer(runtime, offer_id)


async def check_offer(runtime: Runtime, offer_id: int) -> None:
    """L'offre existe pour ce compte et a une annonce ; sinon OfferNotFound ou NoAnnouncement."""
    async with runtime.sessionmaker() as session:
        await _load(session, offer_id)


async def read_full_text(runtime: Runtime, offer_id: int, *, rescore: bool) -> int | None:
    """Lit l'annonce complète de l'offre par ses liens et enregistre le résultat sur l'offre.
    `rescore` : la renoter tout de suite (lecture demandée depuis la fiche) ; sinon la tâche de
    notation qui suit la collecte s'en charge, en lot. ReadProblem si la lecture échoue ; son
    `transient` reste vrai seulement si un nouvel essai est encore prévu."""
    async with runtime.sessionmaker() as session:
        offer, links = await _load(session, offer_id)
        urls = offer_urls(offer, links)
        attempts = offer.text_read_attempts
    if not urls:
        await _record_read(runtime, offer_id, status=TEXT_REFUSED, reason="no-link", attempt=True)
        log.info(
            "offer_text_read_failed", offer=offer_id, domain=None, reason="no-link", transient=False
        )
        raise ReadProblem(
            "Cette offre n'a pas de lien : colle le texte de l'annonce.",
            paste=True,
            reason="no-link",
        )
    try:
        found, url = await _read_first(offer_id, urls)
    except ReadProblem as exc:
        final = not exc.transient or attempts + 1 >= READ_ATTEMPTS
        await _record_read(
            runtime,
            offer_id,
            status=TEXT_REFUSED if final else None,
            reason=exc.reason,
            attempt=True,
        )
        exc.transient = not final
        raise
    log.info("offer_text_read", offer=offer_id, domain=_host(url))
    if rescore:
        return await save_description(runtime, offer_id, found, "page")
    await store_description(runtime, offer_id, found, "page")
    return None


NOT_AN_ANNOUNCEMENT = "Cette page ne contient pas d'annonce lisible."


async def read_given_link(runtime: Runtime, offer_id: int, url: str) -> int | None:
    """« Donner l'annonce » (paquet du 11 novembre, PR 25) : la lecture automatique a échoué, la
    personne donne le lien de l'annonce chez l'employeur. Même moteur que la lecture automatique
    (https, jamais une adresse privée, robots.txt respecté, 15 secondes au plus), puis l'offre
    est renotée. Le lien n'est pas gardé : seul le texte lu l'est. ReadProblem si la page ne se
    lit pas ; l'état de l'offre ne change pas (elle reste « à coller »)."""
    await check_offer(runtime, offer_id)
    try:
        found = await asyncio.wait_for(fetch.read_link(url), READ_TIMEOUT_SECONDS)
    except TimeoutError:
        problem = ReadProblem(
            "La page met trop de temps à répondre.", paste=True, reason="timeout", transient=True
        )
    except ReadProblem as exc:
        problem = exc
        if exc.reason == "no-text":
            problem = ReadProblem(NOT_AN_ANNOUNCEMENT, paste=True, reason="no-text")
    else:
        log.info("offer_text_read", offer=offer_id, domain=_host(url), given=True)
        return await save_description(runtime, offer_id, found, "page")
    # La raison par domaine, jamais l'adresse entière ni le texte (J-1).
    log.info(
        "offer_text_read_failed",
        offer=offer_id,
        domain=_host(url),
        reason=problem.reason,
        transient=problem.transient,
        given=True,
    )
    raise problem


async def read_offer(runtime: Runtime, offer_id: int) -> int | None:
    """Lecture demandée depuis la fiche : le premier lien lisible, l'offre renotée ; sinon
    ReadProblem."""
    return await read_full_text(runtime, offer_id, rescore=True)


@dataclass
class TextReadResult:
    tried: int = 0
    done: int = 0
    refused: int = 0


async def read_pending_texts(runtime: Runtime) -> TextReadResult:
    """Les annonces complètes à lire pour le compte en cours (C-6) : offres sans texte complet,
    encore utiles, jamais lues ou en attente de leur nouvel essai. Une à la fois, 2 s entre deux."""
    result = TextReadResult()
    retry_before = datetime.now(UTC) - READ_RETRY_AFTER
    async with runtime.sessionmaker() as session:
        ids = list(
            await session.scalars(
                select(Offer.id)
                .where(
                    Offer.description.is_(None),
                    Offer.spontaneous.is_(False),
                    Offer.status.in_(READ_STATUSES),
                    Offer.expired_at.is_(None),
                    Offer.text_read.is_(None),
                    Offer.text_read_attempts < READ_ATTEMPTS,
                    or_(Offer.text_read_at.is_(None), Offer.text_read_at < retry_before),
                )
                .order_by(Offer.first_seen_at.desc(), Offer.id.desc())
                .limit(READ_PER_RUN)
            )
        )
    for index, offer_id in enumerate(ids):
        if index:
            await read_sleep(READ_DELAY_SECONDS)
        result.tried += 1
        try:
            await read_full_text(runtime, offer_id, rescore=False)
        except ReadProblem as exc:
            if not exc.transient:
                result.refused += 1
            continue
        except (OfferNotFound, NoAnnouncement):
            continue
        result.done += 1
    if result.tried:
        log.info("offer_texts_read", tried=result.tried, done=result.done, refused=result.refused)
    return result
