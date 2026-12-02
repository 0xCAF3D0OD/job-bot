"""Mes alertes (docs/20 §1) : recherches à suivre, liens par site, état d'après le journal."""

from datetime import UTC, datetime
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select

from jobbot import accounts, welcome
from jobbot.alerts import service, trades
from jobbot.collect import public_search
from jobbot.core.filter import RemotePolicy
from jobbot.db.models import AlertSearch, AlertSetup, Search, Site
from jobbot.filtering.service import load_criteria
from jobbot.mail import addresses, site_codes
from jobbot.runtime import Runtime
from jobbot.sources.sites import followed

# /api/alerts/refresh (bouton « Collecter ») existe déjà : préfixe distinct.
router = APIRouter(prefix="/api/alert-searches", tags=["alerts"])

Terms = Annotated[str, Field(min_length=1, max_length=120)]
Place = Annotated[str, Field(max_length=80)]


def _runtime(request: Request) -> Runtime:
    runtime: Runtime = request.app.state.runtime
    return runtime


class AlertCell(BaseModel):
    site: str
    # Recherche déjà remplie sur le site (page du site pour un site ajouté), ou rien.
    url: str | None
    status: Literal["received", "created", "pending", "todo"]
    received_at: datetime | None
    created_at: datetime | None
    # « Reçue, aucune offre lue » (Kevin, 2.12) : false quand les e-mails de l'alerte sont arrivés
    # sans qu'aucune offre soit lue ; null sans e-mail reçu. Pas encore affiché (planche à venir).
    offers_read: bool | None = None
    # Même recherche en télétravail (docs/26 §5), si tu l'acceptes et si le site le permet.
    remote_url: str | None = None


class AlertSearchOut(BaseModel):
    id: int
    terms: str
    location: str | None
    active: bool
    cells: list[AlertCell]


class AlertSite(BaseModel):
    slug: str
    name: str
    # Adresses d'expédition, pour écrire le filtre de transfert.
    senders: list[str]
    # Recherche pré-remplie possible (jobup, jobs.ch, LinkedIn, Indeed).
    prefilled: bool


class ToConfirm(BaseModel):
    """Un site demande de confirmer l'alerte (docs/65 §3) : le lien est à ouvrir soi-même."""

    search_id: int
    site: str
    subject: str | None
    received_at: datetime
    url: str


class SiteCodeOut(BaseModel):
    """Un code de vérification d'un site (docs/112), montré 30 minutes."""

    search_id: int
    site: str
    code: str
    received_at: datetime


class AlertsPage(BaseModel):
    # L'adresse à donner aux sites pour ce compte (docs/65 §3), si la collecte est configurée ;
    # le dossier lu, pour l'exploitant seulement (c'est sa boîte).
    mailbox: str | None
    folder: str | None
    # Adresse propre au compte (boite+code@…), et non la boîte de l'exploitant.
    personal_address: bool = False
    sites: list[AlertSite]
    searches: list[AlertSearchOut]
    to_confirm: list[ToConfirm] = []
    codes: list[SiteCodeOut] = []
    # Les e-mails des sites arrivent dans la boîte des invités, à part (docs/113).
    guest_mailbox: bool = False
    # « Tes critères ont changé, pas encore tes alertes. » (bug 9) : une alerte existe et les
    # postes ou les lieux ne donnent plus les recherches proposées la dernière fois.
    criteria_changed: bool = False


class AlertSearchIn(BaseModel):
    terms: Terms
    location: Place | None = None


class AlertSearchUpdate(BaseModel):
    terms: Terms | None = None
    location: Place | None = None
    active: bool | None = None


async def _page(runtime: Runtime) -> AlertsPage:
    settings = runtime.settings
    # Un métier hors de la liste : les recherches demandées à l'IA, une fois (docs/121 §B).
    if not settings.demo:
        await trades.prepare(runtime)
    async with runtime.sessionmaker.begin() as session:
        address = await addresses.account_address(session, settings)
        owner = await accounts.is_owner(session)
        pending = list(
            await session.scalars(
                select(Search)
                .where(Search.confirm_url.is_not(None), Search.confirmed_at.is_(None))
                .order_by(Search.received_at.desc())
                .limit(10)
            )
        )
        # Démo : les recherches fictives sont déjà là, rien ne s'écrit (docs/76 §1).
        if not settings.demo:
            await service.propose(session)
            await session.flush()
        changed = not settings.demo and await service.criteria_changed(session)
        sites = list(await session.scalars(select(Site).where(followed()).order_by(Site.id)))
        searches = list(
            await session.scalars(
                select(AlertSearch)
                .where(AlertSearch.removed_at.is_(None))
                .order_by(AlertSearch.active.desc(), AlertSearch.id)
            )
        )
        rows = [(s, await service.cells(session, s, sites)) for s in searches]
        accepts_remote = (await load_criteria(session)).remote_policy is not RemotePolicy.REFUSE
    by_slug = {s.slug: s for s in sites}

    def cell(search: AlertSearch, found: service.Cell) -> AlertCell:
        remote = (
            service.remote_search_url(by_slug[found.site], search.terms)
            if accepts_remote and found.site in by_slug
            else None
        )
        return AlertCell(**found.__dict__, remote_url=remote)

    codes = await site_codes.current(runtime)
    return AlertsPage(
        criteria_changed=changed,
        codes=[SiteCodeOut(**c.__dict__) for c in codes],
        guest_mailbox=settings.guest_imap_configured and not owner,
        mailbox=address,
        folder=settings.imap_folder if address and owner else None,
        personal_address=bool(address) and not owner,
        to_confirm=[
            ToConfirm(
                search_id=p.id,
                site=p.source,
                subject=p.subject,
                received_at=p.received_at,
                url=p.confirm_url or "",
            )
            for p in pending
        ],
        sites=[
            AlertSite(
                slug=s.slug,
                name=s.name,
                senders=list(s.senders or []),
                prefilled=s.slug in service.SEARCH_URLS,
            )
            for s in sites
        ],
        searches=[
            AlertSearchOut(
                id=s.id,
                terms=s.terms,
                location=s.location,
                active=s.active,
                cells=[cell(s, c) for c in found],
            )
            for s, found in rows
        ],
    )


@router.post(
    "/confirmations/{search_id}",
    operation_id="markAlertConfirmed",
    responses={404: {"description": "E-mail introuvable"}},
)
async def mark_confirmed(request: Request, search_id: int) -> AlertsPage:
    """La personne a ouvert le lien de confirmation : il quitte la liste."""
    runtime = _runtime(request)
    async with runtime.sessionmaker.begin() as session:
        search = await session.get(Search, search_id)
        if search is None or search.confirm_url is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "e-mail introuvable")
        search.confirmed_at = datetime.now(UTC)
    return await _page(runtime)


@router.post("/update-searches", operation_id="updateAlertSearchesFromCriteria")
async def update_searches(request: Request) -> AlertsPage:
    """« Mettre à jour » (bug 9) : les recherches proposées suivent de nouveau les postes et les
    lieux, avec la règle d'avant la première alerte. Une alerte déjà créée n'est jamais effacée."""
    runtime = _runtime(request)
    if not runtime.settings.demo:
        async with runtime.sessionmaker.begin() as session:
            await service.update_searches(session)
    return await _page(runtime)


@router.get("", operation_id="listAlertSearches")
async def list_alert_searches(request: Request) -> AlertsPage:
    return await _page(_runtime(request))


@router.post("", operation_id="addAlertSearch", status_code=status.HTTP_201_CREATED)
async def add_alert_search(request: Request, body: AlertSearchIn) -> AlertsPage:
    terms = " ".join(body.terms.split())
    location = " ".join((body.location or "").split()) or None
    async with _runtime(request).sessionmaker.begin() as session:
        # La même recherche, retirée plus tôt : elle revient (ses e-mails ne sont plus ignorés).
        removed = await session.scalar(
            select(AlertSearch)
            .where(
                AlertSearch.removed_at.is_not(None),
                func.lower(AlertSearch.terms) == terms.lower(),
                func.lower(func.coalesce(AlertSearch.location, "")) == (location or "").lower(),
            )
            .limit(1)
        )
        if removed is not None:
            removed.removed_at, removed.active = None, True
        else:
            session.add(AlertSearch(terms=terms, location=location))
    return await _page(_runtime(request))


class FollowIn(BaseModel):
    terms: Terms


class FollowOut(BaseModel):
    # Les recherches créées (ou déjà là) pour ces mots : « Annuler » les retire.
    ids: list[int]
    created: list[int]
    terms: str
    locations: list[str]
    # Les sites suivis, et ceux où l'alerte reste à créer (cellules « todo ») : tant qu'il en
    # reste, rien n'arrive de ce site ; la confirmation ne dit jamais « suivie » trop tôt.
    sites: list[str]
    todo: list[str]


@router.post("/follow", operation_id="followSearch", status_code=status.HTTP_201_CREATED)
async def follow_search(request: Request, body: FollowIn) -> FollowOut:
    """« Suivre cette recherche » (recherche globale) : les mots tapés, avec les lieux du profil.

    Une recherche d'alerte par lieu (comme les recherches proposées) ; une recherche déjà suivie
    n'est pas doublée. Elle ne crée l'alerte sur aucun site : les sites encore à créer sont rendus,
    calculés à partir des cellules réelles."""
    terms = " ".join(body.terms.split())
    async with _runtime(request).sessionmaker.begin() as session:
        criteria = await load_criteria(session)
        places = [loc for loc in criteria.locations if not service.is_canton(loc)][:4]
        locations: list[str | None] = list(places) if places else [None]
        existing = list(await session.scalars(select(AlertSearch)))
        ids: list[int] = []
        created: list[int] = []
        searches: list[AlertSearch] = []
        for location in locations:
            same = next(
                (
                    s
                    for s in existing
                    if s.terms.lower() == terms.lower()
                    and (s.location or "").lower() == (location or "").lower()
                ),
                None,
            )
            if same is None:
                same = AlertSearch(terms=terms, location=location)
                session.add(same)
                await session.flush()
                created.append(same.id)
            elif not same.active:
                same.active, same.removed_at = True, None
            ids.append(same.id)
            searches.append(same)
        sites = list(await session.scalars(select(Site).where(followed()).order_by(Site.id)))
        todo: set[str] = set()
        for search in searches:
            for cell in await service.cells(session, search, sites):
                if cell.status == "todo":
                    todo.add(cell.site)
    names = {s.slug: s.name for s in sites}
    return FollowOut(
        ids=ids,
        created=created,
        terms=terms,
        locations=[loc for loc in locations if loc],
        sites=[s.name for s in sites],
        todo=[names[slug] for slug in names if slug in todo],
    )


@router.patch("/{search_id}", operation_id="updateAlertSearch")
async def update_alert_search(
    request: Request, search_id: int, body: AlertSearchUpdate
) -> AlertsPage:
    async with _runtime(request).sessionmaker.begin() as session:
        search = await session.get(AlertSearch, search_id)
        if search is None or search.removed_at is not None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "recherche introuvable")
        if body.terms is not None:
            search.terms = " ".join(body.terms.split())
        if body.location is not None:
            search.location = " ".join(body.location.split()) or None
        if body.active is not None:
            search.active = body.active
    return await _page(_runtime(request))


@router.delete("/{search_id}", operation_id="deleteAlertSearch")
async def delete_alert_search(request: Request, search_id: int) -> AlertsPage:
    async with _runtime(request).sessionmaker.begin() as session:
        search = await session.get(AlertSearch, search_id)
        if search is None or search.removed_at is not None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "recherche introuvable")
        # Retirée, pas effacée (Kevin, 17.11) : en pause et hors de la page, la ligne permet
        # d'ignorer les e-mails que le site envoie encore pour elle.
        search.active, search.removed_at = False, datetime.now(UTC)
    return await _page(_runtime(request))


@router.put("/{search_id}/sites/{site}", operation_id="markAlertCreated")
async def mark_alert_created(request: Request, search_id: int, site: str) -> AlertsPage:
    """« J'ai créé l'alerte » sur ce site."""
    async with _runtime(request).sessionmaker.begin() as session:
        search = await session.get(AlertSearch, search_id)
        if search is None or search.removed_at is not None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "recherche introuvable")
        try:
            marked = await service.mark_created(session, [search_id], site)
        except service.UnknownSite:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "site inconnu") from None
    # Le site envoie souvent sa confirmation, parfois ses premières offres, dans les minutes qui
    # suivent : le relevé rapide les lit sans attendre le relevé des 2 heures (docs/144).
    if marked:
        await site_codes.expect(_runtime(request))
    return await _page(_runtime(request))


@router.delete("/{search_id}/sites/{site}", operation_id="unmarkAlertCreated")
async def unmark_alert_created(request: Request, search_id: int, site: str) -> AlertsPage:
    async with _runtime(request).sessionmaker.begin() as session:
        setup = await session.get(AlertSetup, (search_id, site))
        if setup is not None:
            await session.delete(setup)
    return await _page(_runtime(request))


class FirstOffersOut(BaseModel):
    # Rien encore, en file, faite, sans résultat, ou impossible faute de métier.
    status: Literal["none", "queued", "done", "failed", "no_trade", "disabled"]
    at: datetime | None = None
    found: int = 0
    new: int = 0
    queries: list[str] = []
    # D'où viennent ces offres : la recherche publique de jobup, ou la recherche web de l'IA
    # (intitulé et lien seulement, offres non notées).
    provider: Literal["jobup", "web"] | None = None


class FirstOffersStart(FirstOffersOut):
    result: Literal["queued", "already_queued", "no_trade", "too_soon", "disabled"]


def _first_out(value: dict[str, object], provider: str | None) -> FirstOffersOut:
    found, new, queries, at = (value.get(k) for k in ("found", "new", "queries", "at"))
    raw = value.get("status")
    return FirstOffersOut(
        provider=provider if provider in ("jobup", "web") else None,
        status=raw if raw in ("queued", "done", "failed", "no_trade") else "none",
        at=datetime.fromisoformat(at) if isinstance(at, str) else None,
        found=found if isinstance(found, int) else 0,
        new=new if isinstance(new, int) else 0,
        queries=[q for q in queries if isinstance(q, str)] if isinstance(queries, list) else [],
    )


@router.get("/first-offers", operation_id="getFirstOffers")
async def get_first_offers(request: Request) -> FirstOffersOut:
    """Les premières offres (docs/104, 0.80.0) : la recherche publique de jobup.

    Rattrapage (0.80.1) : un invité qui a fini son accueil avant la 0.80.0 ne l'a jamais eue ;
    elle part à sa première visite de la page Offres ou Alertes, une seule fois.
    """
    runtime = _runtime(request)
    # Coupée (0.82.4) : ni recherche ni carte ; les offres déjà trouvées restent.
    provider = public_search.provider(runtime.settings)
    if provider is None:
        return FirstOffersOut(status="disabled")
    async with runtime.sessionmaker() as session:
        current = await public_search.state(session)
        missed = (
            not current
            and not runtime.settings.demo
            and not await accounts.is_owner(session)
            and welcome.status(await welcome.state(session)) == "done"
        )
    if missed:
        await public_search.request(runtime, first_only=True)
        async with runtime.sessionmaker() as session:
            current = await public_search.state(session)
    return _first_out(current, provider)


@router.post("/first-offers", operation_id="startFirstOffers", status_code=status.HTTP_202_ACCEPTED)
async def start_first_offers(request: Request) -> FirstOffersStart:
    """« Chercher sur jobup maintenant » : relance la recherche publique (une fois par heure)."""
    runtime = _runtime(request)
    result = await public_search.request(runtime)
    async with runtime.sessionmaker() as session:
        current = _first_out(
            await public_search.state(session), public_search.provider(runtime.settings)
        )
    return FirstOffersStart(**current.model_dump(), result=result)


# --- Les codes et les messages des sites (docs/112) -----------------------------------------


class ExpectCodeOut(BaseModel):
    # Toujours True depuis le relevé partagé (15.11) : plus de limite par compte.
    queued: bool
    # La boîte invités a raté ses 3 dernières lectures : l'étape du code le dit (15.11, 19 h 02).
    mailbox_down: bool = False


@router.post("/expect-code", operation_id="expectSiteCode", status_code=status.HTTP_202_ACCEPTED)
async def expect_code(request: Request) -> ExpectCodeOut:
    """« J'attends un code » : la boîte relevée toutes les 15 secondes pendant 5 minutes."""
    return ExpectCodeOut(queued=await site_codes.expect(_runtime(request)))


@router.post("/watch-code", operation_id="watchSiteCode", status_code=status.HTTP_202_ACCEPTED)
async def watch_code(request: Request) -> ExpectCodeOut:
    """L'étape « Recopie le code » attend : relancée chaque minute, page visible, elle prolonge
    son attente de 75 secondes, 10 minutes au plus ; le relevé partagé tourne tant qu'un compte
    attend."""
    runtime = _runtime(request)
    return ExpectCodeOut(
        queued=await site_codes.expect(runtime, watch=True),
        mailbox_down=await site_codes.guest_box_down(runtime),
    )


class LastCodeOut(BaseModel):
    """Le dernier code d'un site (section 15 du paquet du 15.11) : le code, l'heure, la durée."""

    code: str
    received_at: datetime
    valid_minutes: int


@router.get("/codes/last", operation_id="lastSiteCode")
async def last_code(request: Request, site: str = "jobup") -> LastCodeOut | None:
    """Le dernier code du site pour le compte connecté, ou rien ; ni objet ni texte de l'e-mail."""
    found = await site_codes.last(_runtime(request), site)
    return LastCodeOut(**found.__dict__) if found else None


class SiteMessageOut(BaseModel):
    id: int
    site: str
    subject: str | None
    received_at: datetime


class SiteMessageText(BaseModel):
    text: str


@router.get("/messages", operation_id="listSiteMessages")
async def list_messages(request: Request) -> list[SiteMessageOut]:
    """Les messages des sites des 30 derniers jours (bienvenue, alerte modifiée…)."""
    return [SiteMessageOut(**m.__dict__) for m in await site_codes.messages(_runtime(request))]


@router.get("/messages/{search_id}", operation_id="getSiteMessage")
async def get_message(request: Request, search_id: int) -> SiteMessageText:
    text = await site_codes.message_text(_runtime(request), search_id)
    if text is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "message introuvable")
    return SiteMessageText(text=text)
