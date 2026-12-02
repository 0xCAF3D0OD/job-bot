"""Mes alertes (docs/20 §1) : recherches proposées, adresses de recherche par site, état.

La plateforme ne crée pas d'alerte sur les sites (comptes, protections contre les robots) :
elle ouvre la recherche déjà remplie et vérifie ensuite, dans le journal, que l'alerte arrive.
"""

from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from urllib.parse import urlencode

from sqlalchemy import or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot.alerts import trades
from jobbot.core.normalize import normalize_text
from jobbot.db.models import (
    IGNORED_KIND,
    PUBLIC_SEARCH_PREFIX,
    AlertSearch,
    AlertSetup,
    Offer,
    OfferStatus,
    ParseStatus,
    Search,
    Setting,
    Site,
    received_alert,
)
from jobbot.filtering.service import load_criteria
from jobbot.news import domain
from jobbot.sources.sites import followed

PROPOSED_KEY = "alert_searches_proposed"
MAX_PROPOSED = 8
# « Créée » depuis 24 heures sans alerte reçue : rappel sur Aujourd'hui (docs/121 §B.3).
WAIT_BEFORE_REMINDER = timedelta(hours=24)
# « J'ai créé l'alerte » n'est qu'une déclaration (Kevin, 18.11) : l'alerte n'est active qu'avec
# un e-mail du site arrivé dans la boîte jobA1 (code de vérification, message ou alerte). Le code
# arrive souvent juste avant le clic : on accepte un e-mail reçu jusqu'à un jour avant.
PROOF_BEFORE_SETUP = timedelta(days=1)

# Page de résultats déjà remplie, d'où l'on crée l'alerte (adresses vérifiées le 2026-10-07,
# sauf Indeed, qui refuse les lectures automatiques).
SEARCH_URLS: dict[str, tuple[str, str, str]] = {
    "jobup": ("https://www.jobup.ch/fr/emplois/?", "term", "location"),
    "jobsch": ("https://www.jobs.ch/fr/offres-emplois/?", "term", "location"),
    "linkedin": ("https://www.linkedin.com/jobs/search/?", "keywords", "location"),
    "indeed": ("https://ch-fr.indeed.com/jobs?", "q", "l"),
}


def search_url(site: Site, terms: str, location: str | None) -> str | None:
    """Recherche déjà remplie sur le site ; sinon la page du site (sites ajoutés)."""
    known = SEARCH_URLS.get(site.slug)
    if known is None:
        return site.url if site.url and site.url.startswith("https://") else None
    base, term_key, location_key = known
    query = {term_key: terms}
    if location:
        query[location_key] = location
    return base + urlencode(query)


# Recherche en télétravail (docs/26 §5) : seulement là où le site l'offre par l'adresse.
# LinkedIn : f_WT=2 (télétravail), lieu « Switzerland » pour les postes ouverts depuis la Suisse.
REMOTE_SEARCH_URLS: dict[str, str] = {
    "linkedin": "https://www.linkedin.com/jobs/search/?",
}


def remote_search_url(site: Site, terms: str) -> str | None:
    if site.slug not in REMOTE_SEARCH_URLS:
        return None
    query = {"keywords": terms, "location": "Switzerland", "f_WT": "2"}
    return REMOTE_SEARCH_URLS[site.slug] + urlencode(query)


# Google Emplois (docs/144) : la personne ouvre elle-même la liste d'offres que Google réunit
# (jobup, jobs.ch, Jooble…), choisit une annonce et l'ajoute par son lien. jobA1 ne lit pas
# Google : ses conditions interdisent les recherches automatiques.
GOOGLE_JOBS_URL = "https://www.google.com/search?"


def google_jobs_url(terms: str, location: str | None) -> str:
    words = f"{terms} emploi {location}" if location else f"{terms} emploi"
    return GOOGLE_JOBS_URL + urlencode({"q": words, "udm": "8"})


@dataclass(frozen=True)
class GoogleJobs:
    """La carte « Des offres pour toi, en attendant » (docs/144, accord de Kevin du 15.11) :
    le métier et le lieu montrés dans la pastille, et l'adresse qui ne contient qu'eux."""

    terms: str
    location: str | None
    url: str


# « Masquer » sur la carte Google Emplois d'Aujourd'hui : retenu pour le compte, elle ne revient
# plus ; le lien de Candidatures vide n'est pas concerné.
GOOGLE_JOBS_HIDDEN_KEY = "google_jobs_hidden"


async def first_search(session: AsyncSession) -> GoogleJobs | None:
    """La recherche Google Emplois d'un compte qui démarre : la première alerte active, sinon la
    première recherche du métier avec le premier lieu ; None sans métier ni alerte."""
    search = await session.scalar(
        select(AlertSearch).where(AlertSearch.active.is_(True)).order_by(AlertSearch.id).limit(1)
    )
    if search is not None:
        terms, location = search.terms, search.location
    else:
        found = await trades.searches_for(session)
        if not found:
            return None
        criteria = await load_criteria(session)
        places = [loc for loc in criteria.locations if not is_canton(loc)]
        terms, location = found[0], places[0] if places else None
    return GoogleJobs(terms=terms, location=location, url=google_jobs_url(terms, location))


async def google_jobs(
    session: AsyncSession, has_offers: bool | None = None, *, card: bool = True
) -> GoogleJobs | None:
    """Google Emplois tant qu'aucune offre n'est arrivée (la même règle que les premiers pas) et
    qu'un métier (ou une alerte) donne une recherche. « Masquer » ne vaut que pour la carte
    d'Aujourd'hui (card) : le lien de Candidatures vide reste (Kevin, 15.11)."""
    if has_offers is None:
        visible = select(Offer.id).where(Offer.status != OfferStatus.FILTERED_OUT).limit(1)
        has_offers = await session.scalar(visible) is not None
    if has_offers:
        return None
    hidden = card and await session.scalar(
        select(Setting.value).where(Setting.key == GOOGLE_JOBS_HIDDEN_KEY)
    )
    return None if hidden else await first_search(session)


async def hide_google_jobs(session: AsyncSession, hidden: bool) -> None:
    await session.execute(
        insert(Setting)
        .values(key=GOOGLE_JOBS_HIDDEN_KEY, value=hidden)
        .on_conflict_do_update(index_elements=["user_id", "key"], set_={"value": hidden})
    )


def is_canton(value: str) -> bool:
    """« VD », « GE » : un code de canton n'est pas un lieu de recherche utile sur les sites."""
    return len(value) == 2 and value.isalpha() and value.isupper()


async def alert_exists(session: AsyncSession) -> bool:
    """Une alerte existe dès que la personne a dit l'avoir créée sur un site, ou qu'un e-mail
    d'alerte est arrivé : à partir de là, ses recherches ne changent plus en silence."""
    if await session.scalar(select(AlertSetup.search_id).limit(1)) is not None:
        return True
    return await session.scalar(select(Search.id).where(received_alert()).limit(1)) is not None


async def _wanted(session: AsyncSession) -> list[tuple[str, str | None]]:
    """Chaque poste choisi (tel qu'écrit, le premier d'abord) avec chaque lieu de « Ce que je
    cherche » (au plus 8) ; à défaut de poste ou de métier, « Mon domaine », comme avant."""
    keywords = await trades.searches_for(session) or (await domain.keywords(session))[:4]
    criteria = await load_criteria(session)
    places = [loc for loc in criteria.locations if not is_canton(loc)][:4]
    locations: list[str | None] = list(places) if places else [None]
    pairs = [(keyword, location) for keyword in keywords for location in locations]
    return pairs[:MAX_PROPOSED]


async def propose(session: AsyncSession) -> None:
    """Les recherches proposées suivent les postes et les lieux tant qu'aucune alerte n'existe
    (Kevin, 1.12, bug 9) : à chaque changement, celles que jobA1 avait proposées et que la
    personne n'a ni modifiées ni retirées sont remplacées. Une recherche qu'elle a ajoutée ou
    modifiée reste. Dès qu'une alerte existe, plus rien ne change ici : l'encart « Tes critères
    ont changé » le dit, et « Mettre à jour » applique la même règle (`update_searches`)."""
    saved = await session.scalar(select(Setting.value).where(Setting.key == PROPOSED_KEY))
    if saved is not None and await alert_exists(session):
        return
    wanted = await _wanted(session)
    if isinstance(saved, dict) and saved.get("pairs") == [list(p) for p in wanted]:
        return
    await _replace_proposed(session, saved, wanted, keep=set())


async def criteria_changed(session: AsyncSession) -> bool:
    """« Tes critères ont changé, pas encore tes alertes. » (bug 9, planches AlertesTelCriteres
    et AlertesOrdinateurCriteres) : une alerte existe, et les postes ou les lieux ne donnent plus
    les recherches proposées la dernière fois."""
    saved = await session.scalar(select(Setting.value).where(Setting.key == PROPOSED_KEY))
    if not isinstance(saved, dict) or not await alert_exists(session):
        return False
    return bool(saved.get("pairs") != [list(p) for p in await _wanted(session)])


async def update_searches(session: AsyncSession) -> None:
    """« Mettre à jour » (bug 9, accord de Kevin du 2.12) : exactement la règle d'avant la première
    alerte (`propose`), sans autre combinaison de poste et de lieu. Une recherche dont l'alerte est déjà
    créée ou reçue sur un site n'est jamais effacée ; une ajoutée ou modifiée par la personne
    reste."""
    saved = await session.scalar(select(Setting.value).where(Setting.key == PROPOSED_KEY))
    # Ancien réglage (proposé une seule fois) : on ne sait pas lesquelles venaient de jobA1,
    # aucune n'est retirée.
    if not isinstance(saved, dict):
        saved = {"pairs": [], "ids": []}
    wanted = await _wanted(session)
    sites = list(await session.scalars(select(Site).where(followed())))
    keep: set[int] = set()
    for search in await session.scalars(
        select(AlertSearch).where(AlertSearch.removed_at.is_(None))
    ):
        if any(cell.status != "todo" for cell in await cells(session, search, sites)):
            keep.add(search.id)
    await _replace_proposed(session, saved, wanted, keep=keep)


async def _replace_proposed(
    session: AsyncSession, saved: object, wanted: list[tuple[str, str | None]], *, keep: set[int]
) -> None:
    """Les recherches proposées la dernière fois et restées telles quelles laissent la place
    aux nouvelles ; celles de `keep` (une alerte s'y rattache) restent."""
    current = list(
        await session.scalars(
            select(AlertSearch).where(AlertSearch.removed_at.is_(None)).order_by(AlertSearch.id)
        )
    )
    kept_ids: list[int] = []
    if isinstance(saved, dict):
        # Les recherches proposées la dernière fois, restées telles quelles.
        proposed = {(p[0], p[1]) for p in saved.get("pairs") or []}
        ids = set(saved.get("ids") or [])
        ours = [s for s in current if s.id in ids and (s.terms, s.location) in proposed]
        kept_ids = [s.id for s in ours if s.id in keep]
        stale = [s for s in ours if s.id not in keep]
    else:
        # Ancien réglage (True, proposé une seule fois) et aucune alerte : on ne sait pas
        # lesquelles venaient de jobA1, toutes l'étaient avant la première alerte.
        stale = [s for s in current if s.id not in keep] if saved is not None else []
    # Toutes les proposées repartent, pour que l'ordre suive celui des postes (le premier poste
    # donne la première recherche) ; aucune alerte ne s'y rattache.
    for search in stale:
        await session.delete(search)
    present = {(s.terms, s.location) for s in current if s not in stale}
    added: list[AlertSearch] = []
    for terms, location in wanted:
        if (terms, location) not in present:
            search = AlertSearch(terms=terms, location=location)
            session.add(search)
            added.append(search)
    await session.flush()
    value = {"pairs": [list(p) for p in wanted], "ids": kept_ids + [s.id for s in added]}
    statement = insert(Setting).values(key=PROPOSED_KEY, value=value)
    await session.execute(
        statement.on_conflict_do_update(
            index_elements=["user_id", "key"], set_={"value": statement.excluded.value}
        )
    )


@dataclass(frozen=True)
class Cell:
    site: str
    url: str | None
    status: str  # received | created | pending | todo
    received_at: datetime | None
    created_at: datetime | None
    # « Reçue, aucune offre lue » (Kevin, 2.12) : les e-mails de cette alerte sont arrivés, mais
    # aucun n'a donné d'offre (format inconnu de l'analyseur). None : rien reçu. L'écran garde
    # son affichage en attendant la planche.
    offers_read: bool | None = None


def _received(searches: list[Search], site: str, terms: str) -> datetime | None:
    """Dernière alerte de ce site dont l'objet ou le libellé contient tous les mots."""
    latest: datetime | None = None
    for row in searches:
        if row.source == site and _matches(terms, row.alert_label, row.subject):
            latest = max(latest, row.received_at) if latest else row.received_at
    return latest


def _offers_read(searches: list[Search], site: str, terms: str) -> bool | None:
    """Une alerte de ce site pour ces mots a-t-elle donné au moins une offre ? None : aucune
    alerte reçue."""
    matching = [
        row
        for row in searches
        if row.source == site and _matches(terms, row.alert_label, row.subject)
    ]
    if not matching:
        return None
    return any(row.parse_status == ParseStatus.PARSED for row in matching)


def _matches(terms: str, label: str | None, subject: str | None) -> bool:
    """Tous les mots de la recherche dans le libellé ou l'objet de l'alerte."""
    words = normalize_text(terms).split()
    text = f" {normalize_text(f'{label or ""} {subject or ""}')} "
    return bool(words) and all(f" {word} " in text for word in words)


async def stopped(session: AsyncSession, label: str | None, subject: str | None) -> bool:
    """L'alerte d'une recherche retirée ou que la personne ne suit plus (Kevin, 17.11) : ses mots
    sont dans le libellé ou l'objet, et ceux d'aucune recherche suivie. Un e-mail qu'on ne peut
    rattacher à aucune recherche est gardé, par prudence."""
    searches = list(await session.scalars(select(AlertSearch)))
    if any(s.active and _matches(s.terms, label, subject) for s in searches):
        return False
    return any(not s.active and _matches(s.terms, label, subject) for s in searches)


async def cells(session: AsyncSession, search: AlertSearch, sites: list[Site]) -> list[Cell]:
    since = datetime.now(UTC) - timedelta(days=60)
    journal = list(
        await session.scalars(
            select(Search).where(
                Search.received_at >= since,
                Search.source.in_([s.slug for s in sites]),
                received_alert(),
            )
        )
    )
    setups = {
        s.site: s.created_at
        for s in await session.scalars(select(AlertSetup).where(AlertSetup.search_id == search.id))
    }
    found: list[Cell] = []
    for site in sites:
        received = _received(journal, site.slug, search.terms)
        created = setups.get(site.slug)
        if received:
            status = "received"
        elif created:
            status = "created" if await site_heard(session, site.slug, created) else "pending"
        else:
            status = "todo"
        found.append(
            Cell(
                site.slug,
                search_url(site, search.terms, search.location),
                status,
                received,
                created,
                _offers_read(journal, site.slug, search.terms),
            )
        )
    return found


async def site_heard(session: AsyncSession, site: str, since: datetime) -> bool:
    """Un e-mail de ce site est arrivé pour le compte depuis la déclaration (un jour de marge) :
    un code, un message ou une alerte ; ni la recherche publique, ni un e-mail ignoré."""
    query = select(Search.id).where(
        Search.source == site,
        Search.received_at >= since - PROOF_BEFORE_SETUP,
        Search.message_id.not_like(f"{PUBLIC_SEARCH_PREFIX}%"),
        or_(Search.kind.is_(None), Search.kind != IGNORED_KIND),
    )
    return bool(await session.scalar(select(query.exists())))


class UnknownSite(Exception):
    """Le site n'est pas dans la liste des sites (404)."""


async def mark_created(session: AsyncSession, search_ids: list[int], site: str) -> list[int]:
    """« J'ai créé l'alerte » sur ce site, pour ces recherches (assistant des alertes,
    extension) : rend celles qui étaient encore à faire."""
    if await session.scalar(select(Site.id).where(Site.slug == site)) is None:
        raise UnknownSite
    marked: list[int] = []
    for search_id in search_ids:
        if await session.get(AlertSetup, (search_id, site)) is None:
            session.add(AlertSetup(search_id=search_id, site=site))
            marked.append(search_id)
    return marked


async def waiting(session: AsyncSession) -> int:
    """Alertes déclarées créées depuis 24 heures ou plus qui n'ont encore rien envoyé, à
    confirmer ou non (rappel)."""
    sites = list(await session.scalars(select(Site).where(followed())))
    limit = datetime.now(UTC) - WAIT_BEFORE_REMINDER
    count = 0
    for search in await session.scalars(select(AlertSearch).where(AlertSearch.active.is_(True))):
        for cell in await cells(session, search, sites):
            if (
                cell.status in ("created", "pending")
                and cell.created_at
                and cell.created_at <= limit
            ):
                count += 1
    return count
