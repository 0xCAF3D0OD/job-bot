"""Tri manuel des offres, candidatures envoyées et coordonnées (docs/08-candidatures.md).

Les coordonnées de Kevin servent à l'en-tête des documents (0.5.0-b) : elles restent en base
locale et ne sont jamais envoyées à l'IA.
"""

from dataclasses import asdict
from datetime import UTC, date, datetime
from typing import Annotated, Literal

from fastapi import APIRouter, BackgroundTasks, HTTPException, Query, Request, status
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import func, or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot import accounts
from jobbot.api.routes.contacts import ContactOut
from jobbot.api.routes.interviews import InterviewOut, PlannedOut, Round
from jobbot.api.routes.orp import mark_changed
from jobbot.auth import address
from jobbot.auth.service import Window
from jobbot.db.models import (
    Application,
    ApplicationMethod,
    ApplicationStatus,
    Contact,
    Document,
    DraftKind,
    Evaluation,
    Interview,
    Offer,
    OfferLink,
    OfferStatus,
    Setting,
)
from jobbot.filtering.duplicates import group_duplicates
from jobbot.followups import remind
from jobbot.followups import service as followups
from jobbot.letters.contact_guess import guess_contact
from jobbot.letters.document import Identity as LetterIdentity
from jobbot.letters.service import IDENTITY_KEYS, current_draft, load_identity
from jobbot.log import get_logger
from jobbot.runtime import Runtime
from jobbot.scoring.service import SET_ASIDE, score_if_unscored

router = APIRouter(prefix="/api", tags=["applications"])
log = get_logger(__name__)

ShortText = Annotated[str, Field(max_length=300)]


def _runtime(request: Request) -> Runtime:
    runtime: Runtime = request.app.state.runtime
    return runtime


def _clean(value: str | None) -> str | None:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


# --- Tri manuel des offres --------------------------------------------------------------


class OfferStatusIn(BaseModel):
    # « applied » se pose en créant une candidature, pas ici.
    status: Literal["to_review", "later", "ignored", "preparing"]


class OfferStatusOut(BaseModel):
    id: int
    status: OfferStatus


@router.patch("/offers/{offer_id}/status", operation_id="setOfferStatus")
async def set_offer_status(request: Request, offer_id: int, body: OfferStatusIn) -> OfferStatusOut:
    async with _runtime(request).sessionmaker.begin() as session:
        offer = await session.get(Offer, offer_id)
        if offer is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "offre introuvable")
        has_application = await session.scalar(
            select(Application.id).where(Application.offer_id == offer_id)
        )
        if has_application:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "une candidature est enregistrée pour cette offre : la supprimer d'abord",
            )
        recovered = offer.status in SET_ASIDE and body.status not in SET_ASIDE
        offer.status = body.status
    # Offre écartée que la personne garde ou prépare : sa note part maintenant (A2).
    if recovered:
        await score_if_unscored(_runtime(request), offer_id)
    return OfferStatusOut(id=offer_id, status=OfferStatus(body.status))


class OffersDiscardIn(BaseModel):
    # Sélection multiple (§72q, Kevin le 19.11) : les offres cochées, écartées en un appel.
    ids: Annotated[list[int], Field(min_length=1, max_length=500)]


class OffersDiscardOut(BaseModel):
    ignored: list[int]
    # Introuvables (ou d'un autre compte), ou qui ont une candidature : laissées telles quelles.
    skipped: list[int]


@router.post("/offers/discard", operation_id="discardOffers")
async def discard_offers(request: Request, body: OffersDiscardIn) -> OffersDiscardOut:
    """« Écarter N offres » (§72q) : chaque offre passe par la même écriture que l'écart d'une offre
    seule, donc la même date de mise à l'écart (`_stamp_set_aside`) ; une offre déjà écartée garde
    sa date. Rien n'est écrit pour une offre qui a une candidature."""
    wanted = list(dict.fromkeys(body.ids))
    async with _runtime(request).sessionmaker.begin() as session:
        offers = (await session.scalars(select(Offer).where(Offer.id.in_(wanted)))).all()
        applied = set(
            await session.scalars(
                select(Application.offer_id).where(Application.offer_id.in_(wanted))
            )
        )
        ignored: list[int] = []
        for offer in offers:
            if offer.id in applied or offer.status == OfferStatus.APPLIED:
                continue
            offer.status = OfferStatus.IGNORED
            ignored.append(offer.id)
    done = set(ignored)
    log.info("offers_discarded", count=len(ignored), skipped=len(wanted) - len(ignored))
    return OffersDiscardOut(
        ignored=[i for i in wanted if i in done], skipped=[i for i in wanted if i not in done]
    )


class OfferExpiryIn(BaseModel):
    expired: bool


class OfferExpiryOut(BaseModel):
    id: int
    expired_at: datetime | None
    expiry_source: str | None
    expiry_override: str | None


@router.patch(
    "/offers/{offer_id}/expiry",
    operation_id="setOfferExpiry",
    responses={409: {"description": "Candidature déjà envoyée"}},
)
async def set_offer_expiry(request: Request, offer_id: int, body: OfferExpiryIn) -> OfferExpiryOut:
    """« Signaler comme expirée » ou « Pas expirée » (docs/11 §1) : le choix de Kevin passe
    avant la détection automatique, dans les deux sens."""
    async with _runtime(request).sessionmaker.begin() as session:
        offer = await session.get(Offer, offer_id)
        if offer is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "offre introuvable")
        if offer.status == OfferStatus.APPLIED:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "candidature envoyée : l'offre n'est plus modifiée"
            )
        if body.expired:
            offer.expired_at = datetime.now(UTC)
            offer.expiry_source, offer.expiry_override = "manual", "expired"
        else:
            offer.expired_at = offer.expiry_source = None
            offer.expiry_override = "alive"
        return OfferExpiryOut(
            id=offer.id,
            expired_at=offer.expired_at,
            expiry_source=offer.expiry_source,
            expiry_override=offer.expiry_override,
        )


class OfferAddressIn(BaseModel):
    # None ou vide : efface l'adresse.
    address: Annotated[str, Field(max_length=300)] | None = None


class OfferAddressOut(BaseModel):
    id: int
    company_address: str | None
    company_address_source: str | None


@router.patch("/offers/{offer_id}/address", operation_id="setOfferAddress")
async def set_offer_address(
    request: Request, offer_id: int, body: OfferAddressIn
) -> OfferAddressOut:
    """Adresse corrigée ou saisie par Kevin : prioritaire sur toute source automatique."""
    address = "\n".join(line.strip() for line in (body.address or "").splitlines() if line.strip())
    async with _runtime(request).sessionmaker.begin() as session:
        offer = await session.get(Offer, offer_id)
        if offer is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "offre introuvable")
        offer.company_address = address or None
        offer.company_address_source = "manual" if address else None
        offer.company_address_url = None
        return OfferAddressOut(
            id=offer.id,
            company_address=offer.company_address,
            company_address_source=offer.company_address_source,
        )


# --- Candidatures ---------------------------------------------------------------------


class ApplicationBase(BaseModel):
    sent_at: date
    method: ApplicationMethod = ApplicationMethod.ELECTRONIQUE
    assigned_by_orp: bool = False
    company: Annotated[str, Field(min_length=1, max_length=300)]
    company_address: ShortText | None = None
    contact_name: ShortText | None = None
    contact_phone: ShortText | None = None
    contact_email: Annotated[str, Field(max_length=200)] | None = None
    job_title: Annotated[str, Field(min_length=1, max_length=300)]
    location: ShortText | None = None
    rate_text: ShortText | None = None
    # Formulaire de l'employeur, annonce ou adresse e-mail utilisée (docs/13 §2).
    application_url: Annotated[str, Field(max_length=1000)] | None = None

    @field_validator("company", "job_title")
    @classmethod
    def _required(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("ne doit pas être vide")
        return stripped

    @field_validator(
        "company_address",
        "contact_name",
        "contact_phone",
        "contact_email",
        "location",
        "rate_text",
        "application_url",
    )
    @classmethod
    def _strip(cls, value: str | None) -> str | None:
        return _clean(value)


class ApplicationIn(ApplicationBase):
    offer_id: int | None = None


class ApplicationUpdate(ApplicationBase):
    status: ApplicationStatus = ApplicationStatus.EN_ATTENTE
    status_reason: ShortText | None = None
    status_at: date | None = None
    interview_at: datetime | None = None
    # Lieu ou lien de l'entretien (texte libre : adresse, « Visio », lien Teams…).
    interview_place: Annotated[str, Field(max_length=1000)] | None = None
    # Format de l'entretien (PR 41). Non envoyé : le format enregistré reste ; sans date
    # d'entretien, il est effacé.
    interview_format: Literal["telephone", "visio", "sur_place"] | None = None

    @field_validator("interview_place")
    @classmethod
    def _strip_place(cls, value: str | None) -> str | None:
        return _clean(value)


class ApplicationOut(ApplicationUpdate):
    model_config = ConfigDict(from_attributes=True)

    id: int
    offer_id: int | None
    letter_draft_id: int | None
    cv_draft_id: int | None
    orp_month: str
    reminded_at: datetime | None
    # Date de la relance (docs/38).
    followed_up_at: date | None = None
    # Le jour où relancer, choisi dans l'étape « Suivre » (docs/124 §G) ; vide : 10 jours après.
    follow_up_on: date | None = None
    created_at: datetime
    # « Quel entretien ? » de l'entretien prévu (§72p) ; rempli par « Ajouter un entretien ».
    interview_round: Round | None = None
    # Retours d'entretien (docs/23), dans l'ordre des entretiens ; remplis par la liste.
    interviews: list["InterviewOut"] = []
    # Entretiens prévus gardés à côté du suivant, sans point fait (§72p) ; remplis par la liste.
    planned: list[PlannedOut] = []
    # Poste entièrement à distance (docs/26 §6), d'après la note de l'offre ; rempli par la liste.
    remote_full: bool = False
    remote_region: str | None = None
    # Prises de contact dans l'entreprise (docs/31 §4) ; rempli par la liste.
    contacts: list[ContactOut] = []
    # Candidature spontanée (docs/39 §3).
    spontaneous: bool = False


class ApplicationPrefill(ApplicationBase):
    offer_id: int


class MonthSummary(BaseModel):
    month: str
    count: int
    # Objectif fixé par le conseiller ORP (Réglages) ; None s'il n'est pas saisi.
    target: int | None


def _rate_text(offer: Offer) -> str | None:
    if offer.rate_min is None or offer.rate_max is None:
        return None
    if offer.rate_max >= 100:
        if offer.rate_min >= 100:
            return "plein temps"
        return f"plein temps ou temps partiel ({offer.rate_min}-{offer.rate_max} %)"
    if offer.rate_min == offer.rate_max:
        return f"temps partiel ({offer.rate_max} %)"
    return f"temps partiel ({offer.rate_min}-{offer.rate_max} %)"


def _one_line(address: str | None) -> str | None:
    if not address:
        return None
    return ", ".join(part.strip() for part in address.splitlines() if part.strip())


# Les limites de ApplicationBase : la proposition les respecte toujours, sinon « J'ai postulé »
# échoue sur une offre dont un champ est trop long (lien d'alerte Indeed, adresse relevée par l'IA).
SHORT_MAX = 300
URL_MAX = 1000


def _short(value: object, limit: int = SHORT_MAX) -> str | None:
    """Un texte d'une ligne coupé à la limite du champ ; None s'il est vide ou n'est pas un texte
    (les coordonnées relevées par l'IA ne sont pas garanties)."""
    if not isinstance(value, str):
        return None
    text = " ".join(value.split())
    if len(text) <= limit:
        return text or None
    return text[: limit - 1].rstrip() + "…"


def _text(value: object) -> str | None:
    return value if isinstance(value, str) else None


def _first_url(*urls: str | None) -> str | None:
    """Le premier lien qui tient dans le champ : un lien coupé ne mènerait nulle part."""
    return next((url for url in urls if url and len(url) <= URL_MAX), None)


@router.get("/offers/{offer_id}/application-prefill", operation_id="getApplicationPrefill")
async def get_application_prefill(request: Request, offer_id: int) -> ApplicationPrefill:
    """Valeurs proposées pour « Marquer comme envoyée »."""
    async with _runtime(request).sessionmaker() as session:
        offer = await session.get(Offer, offer_id)
        letter = await current_draft(session, offer_id)
        first_link = await session.scalar(
            select(OfferLink.url).where(OfferLink.offer_id == offer_id).order_by(OfferLink.id)
        )
    if offer is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "offre introuvable")
    # Coordonnées de l'employeur relevées par l'IA dans l'annonce, pendant la rédaction.
    employer = (letter.content.get("employer") if letter else None) or {}
    return ApplicationPrefill(
        offer_id=offer.id,
        sent_at=followups.local_today(),
        # Adresse connue de l'offre (annonce, registre, saisie), sinon celle relevée par l'IA.
        # Champ sur une ligne : « Rue 1, 1003 Lausanne » (l'adresse est gardée sur deux lignes).
        company_address=_short(_one_line(offer.company_address or _text(employer.get("address")))),
        contact_name=_short(employer.get("contact_name")),
        contact_phone=_short(employer.get("contact_phone")),
        company=_short(offer.company) or "Entreprise non indiquée",
        job_title=_short(offer.title) or "Poste non indiqué",
        location=_short(offer.location),
        rate_text=_rate_text(offer),
        application_url=_first_url(offer.employer_url, offer.apply_url, first_link),
    )


@router.get("/applications", operation_id="listApplications")
async def list_applications(
    request: Request,
    month: Annotated[str | None, Query(pattern=r"^\d{4}-\d{2}$")] = None,
    # La candidature d'une offre (l'étape « Suivre » de Préparer, docs/124 §G).
    offer: int | None = None,
) -> list[ApplicationOut]:
    query = select(Application).order_by(Application.sent_at.desc(), Application.id.desc())
    if month:
        query = query.where(Application.orp_month == month)
    if offer is not None:
        query = query.where(Application.offer_id == offer)
    async with _runtime(request).sessionmaker() as session:
        applications = list(await session.scalars(query))
        interviews: dict[int, list[InterviewOut]] = {}
        planned: dict[int, list[PlannedOut]] = {}
        for row in await session.scalars(
            select(Interview)
            .where(Interview.application_id.in_([a.id for a in applications]))
            .order_by(Interview.held_at.nulls_last(), Interview.scheduled_at, Interview.id)
        ):
            if row.held_at is None and row.scheduled_at is not None:
                planned.setdefault(row.application_id, []).append(PlannedOut.model_validate(row))
            else:
                interviews.setdefault(row.application_id, []).append(
                    InterviewOut.model_validate(row)
                )
        contacts: dict[int, list[ContactOut]] = {}
        by_offer = {a.offer_id: a.id for a in applications if a.offer_id}
        for contact in await session.scalars(
            select(Contact)
            .where(
                or_(
                    Contact.application_id.in_([a.id for a in applications]),
                    Contact.offer_id.in_(list(by_offer)),
                )
            )
            .order_by(Contact.contacted_on)
        ):
            owner = contact.application_id or by_offer.get(contact.offer_id or -1)
            if owner is not None:
                contacts.setdefault(owner, []).append(ContactOut.model_validate(contact))
        spontaneous = set(
            await session.scalars(
                select(Offer.id).where(
                    Offer.id.in_([a.offer_id for a in applications if a.offer_id]),
                    Offer.spontaneous.is_(True),
                )
            )
        )
        remote = {
            offer_id: region
            for offer_id, region in (
                await session.execute(
                    select(Evaluation.offer_id, Evaluation.remote_region).where(
                        Evaluation.offer_id.in_([a.offer_id for a in applications if a.offer_id]),
                        Evaluation.remote == "full",
                    )
                )
            ).all()
        }
    return [
        ApplicationOut.model_validate(a).model_copy(
            update={
                "interviews": interviews.get(a.id, []),
                "planned": planned.get(a.id, []),
                "remote_full": a.offer_id in remote,
                "remote_region": remote.get(a.offer_id) if a.offer_id else None,
                "contacts": contacts.get(a.id, []),
                "spontaneous": a.offer_id in spontaneous,
            }
        )
        for a in applications
    ]


@router.get("/applications/summary", operation_id="getApplicationsSummary")
async def get_applications_summary(
    request: Request,
    month: Annotated[str | None, Query(pattern=r"^\d{4}-\d{2}$")] = None,
) -> MonthSummary:
    month = month or followups.local_today().strftime("%Y-%m")
    async with _runtime(request).sessionmaker() as session:
        count = await session.scalar(
            select(func.count()).select_from(Application).where(Application.orp_month == month)
        )
        target = await session.scalar(
            select(Setting.value).where(Setting.key == "orp_monthly_target")
        )
    return MonthSummary(month=month, count=count or 0, target=int(target) if target else None)


@router.post(
    "/applications",
    operation_id="createApplication",
    status_code=status.HTTP_201_CREATED,
    responses={409: {"description": "Candidature déjà enregistrée pour cette offre"}},
)
async def create_application(request: Request, body: ApplicationIn) -> ApplicationOut:
    async with _runtime(request).sessionmaker.begin() as session:
        if body.offer_id is not None:
            offer = await session.get(Offer, body.offer_id)
            if offer is None:
                raise HTTPException(status.HTTP_404_NOT_FOUND, "offre introuvable")
            existing = await session.scalar(
                select(Application.id).where(Application.offer_id == body.offer_id)
            )
            if existing:
                raise HTTPException(
                    status.HTTP_409_CONFLICT,
                    "une candidature est déjà enregistrée pour cette offre",
                )
            offer.status = OfferStatus.APPLIED
            letter = await current_draft(session, body.offer_id, DraftKind.LETTER)
            cv = await current_draft(session, body.offer_id, DraftKind.CV)
        else:
            letter = cv = None
        application = Application(
            **body.model_dump(),
            orp_month=body.sent_at.strftime("%Y-%m"),
            letter_draft_id=letter.id if letter else None,
            cv_draft_id=cv.id if cv else None,
        )
        session.add(application)
        await mark_changed(session, {application.orp_month})
        await session.flush()
        # Doublon sûr (décision de Kevin du 16.11) : la même annonce vue sur un autre site sort
        # aussitôt de la liste, sans attendre la prochaine relève.
        await group_duplicates(session)
        await session.refresh(application)
        out = ApplicationOut.model_validate(application)
    log.info("application_created", application_id=out.id, offer_id=out.offer_id)
    return out


@router.put("/applications/{application_id}", operation_id="updateApplication")
async def update_application(
    request: Request, application_id: int, body: ApplicationUpdate
) -> ApplicationOut:
    async with _runtime(request).sessionmaker.begin() as session:
        application = await session.get(Application, application_id)
        if application is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "candidature introuvable")
        before = application.orp_month
        values = body.model_dump()
        if values["interview_at"] is None:
            values["interview_format"] = None
            application.interview_round = None
        elif "interview_format" not in body.model_fields_set:
            del values["interview_format"]
        if values["status"] != application.status and values["status_at"] is None:
            values["status_at"] = followups.local_today()
        # Passée à la main en « Relancée » : la date de cette relance (docs/38). Effacée au
        # retour en « En attente » ; gardée après une réponse, le bilan s'en sert (docs/42).
        if values["status"] == ApplicationStatus.EN_ATTENTE:
            application.followed_up_at = None
        elif application.status != ApplicationStatus.RELANCEE or not application.followed_up_at:
            application.followed_up_at = values["status_at"] or followups.local_today()
        for key, value in values.items():
            setattr(application, key, value)
        application.orp_month = body.sent_at.strftime("%Y-%m")
        await mark_changed(session, {before, application.orp_month})
        await session.flush()
        await session.refresh(application)
        return ApplicationOut.model_validate(application)


@router.delete(
    "/applications/{application_id}",
    operation_id="deleteApplication",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_application(request: Request, application_id: int) -> None:
    """Annule une candidature enregistrée par erreur ; l'offre revient « en préparation »."""
    async with _runtime(request).sessionmaker.begin() as session:
        application = await session.get(Application, application_id)
        if application is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "candidature introuvable")
        if application.offer_id is not None:
            offer = await session.get(Offer, application.offer_id)
            if offer is not None:
                offer.status = OfferStatus.PREPARING
        await mark_changed(session, {application.orp_month})
        await session.delete(application)


async def declare_in_job_room(
    session: AsyncSession, application_id: int, declared: bool
) -> Application:
    """Marque la candidature saisie dans Job-Room aujourd'hui, ou l'annule (docs/70 §6)."""
    application = await session.get(Application, application_id)
    if application is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "candidature introuvable")
    if not declared:
        application.job_room_at = None
    elif application.job_room_at is None:
        application.job_room_at = followups.local_today()
    return application


@router.put(
    "/applications/{application_id}/job-room",
    operation_id="markDeclaredInJobRoom",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def mark_declared(request: Request, application_id: int) -> None:
    async with _runtime(request).sessionmaker.begin() as session:
        await declare_in_job_room(session, application_id, True)


@router.delete(
    "/applications/{application_id}/job-room",
    operation_id="unmarkDeclaredInJobRoom",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def unmark_declared(request: Request, application_id: int) -> None:
    async with _runtime(request).sessionmaker.begin() as session:
        await declare_in_job_room(session, application_id, False)


# --- Coordonnées ----------------------------------------------------------------------


class Identity(BaseModel):
    name: ShortText | None = None
    street: ShortText | None = None
    # NPA suisse : quatre chiffres.
    postcode: Annotated[str, Field(max_length=20)] | None = None
    city: ShortText | None = None
    phone: ShortText | None = None
    email: ShortText | None = None
    # Pour les formulaires en ligne (docs/25), facultatifs.
    linkedin: Annotated[str, Field(max_length=300)] | None = None
    website: Annotated[str, Field(max_length=300)] | None = None
    availability: ShortText | None = None
    salary: ShortText | None = None
    permit: ShortText | None = None
    # Récapitulatif du 11 novembre, PR 44 : le délai de préavis ; et le salaire, rempli seul dans un
    # formulaire (« auto », par défaut) ou seulement après accord (« demander »).
    notice: ShortText | None = None
    salary_mode: Literal["auto", "demander"] | None = None
    # L'adresse e-mail confirmée ou non (décision du 1.12.2026) : seulement dans la réponse,
    # ignoré à l'enregistrement.
    email_status: Literal["none", "unconfirmed", "confirmed"] | None = None

    @field_validator(
        "name",
        "street",
        "postcode",
        "city",
        "phone",
        "email",
        "linkedin",
        "website",
        "availability",
        "salary",
        "permit",
        "notice",
    )
    @classmethod
    def _strip(cls, value: str | None) -> str | None:
        return _clean(value)

    @field_validator("linkedin", "website")
    @classmethod
    def _url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if not value.startswith(("http://", "https://")):
            value = "https://" + value
        if " " in value or "." not in value:
            raise ValueError("adresse web attendue")
        return value

    @field_validator("postcode")
    @classmethod
    def _postcode(cls, value: str | None) -> str | None:
        if value is not None and not (len(value) == 4 and value.isdigit()):
            raise ValueError("NPA attendu : quatre chiffres")
        return value


@router.get("/identity", operation_id="getIdentity")
async def get_identity(request: Request) -> Identity:
    async with _runtime(request).sessionmaker() as session:
        identity = await load_identity(session)
        email_status = await address.status(session)
    return _identity_out(identity, email_status)


def _identity_out(identity: LetterIdentity, email_status: address.Status) -> Identity:
    found = asdict(identity)
    if found.get("salary_mode") not in ("auto", "demander"):
        found["salary_mode"] = "auto"
    return Identity(**found, email_status=email_status)


@router.put("/identity", operation_id="saveIdentity")
async def put_identity(request: Request, body: Identity, tasks: BackgroundTasks) -> Identity:
    """Enregistre les champs envoyés ; un champ absent de la demande garde sa valeur (une réponse
    des formulaires de candidature s'enregistre seule, PR 44), un champ `null` est vidé. Une
    adresse e-mail changée perd sa confirmation (décision du 1.12.2026) : rien ne lui est
    envoyé tant que la personne ne touche pas « Envoyer le lien »."""
    runtime = _runtime(request)
    async with runtime.sessionmaker.begin() as session:
        before = await address.profile_address(session)
        for field, key in IDENTITY_KEYS.items():
            if field not in body.model_fields_set:
                continue
            value = getattr(body, field)
            await session.execute(
                insert(Setting)
                .values(key=key, value=value)
                .on_conflict_do_update(index_elements=["user_id", "key"], set_={"value": value})
            )
        identity = await load_identity(session)
        email_status = await address.status(session)
    account = accounts.current()
    if account is not None and address.normalize(before) != address.normalize(identity.email):
        tasks.add_task(address.address_saved, runtime, account)
    return _identity_out(identity, email_status)


# « Envoyer le lien » : 3 envois par heure et par compte (décision du 1.12.2026).
confirmation_limit = Window(limit=3, period_s=3600)


@router.post(
    "/identity/email/confirmation",
    operation_id="sendEmailConfirmation",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        409: {"description": "Aucune adresse à confirmer"},
        429: {"description": "Trop d'envois : attendre"},
    },
)
async def send_email_confirmation(request: Request, tasks: BackgroundTasks) -> None:
    """Envoie le lien « Confirme ton adresse » à l'adresse des Coordonnées. Si l'envoi ne peut
    pas se faire (boîte d'envoi pas encore configurée), la réponse est la même et le journal le
    dit, sans l'adresse."""
    runtime = _runtime(request)
    account = accounts.current()
    async with runtime.sessionmaker() as session:
        current = await address.status(session)
    if account is None or current != "unconfirmed":
        raise HTTPException(status.HTTP_409_CONFLICT, "aucune adresse à confirmer")
    wait = confirmation_limit.take(f"account:{account}")
    if wait:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            f"trop d'envois : réessaie dans {wait // 60 + 1} min",
            headers={"Retry-After": str(wait)},
        )
    tasks.add_task(address.send_confirmation, runtime, account)


@router.get("/identity/from-document/{document_id}", operation_id="guessIdentity")
async def guess_identity(request: Request, document_id: int) -> Identity:
    """Les coordonnées repérées en tête du CV, sur le serveur et sans IA (test du 10 novembre) :
    une proposition à vérifier, rien n'est enregistré. Le document est celui du compte (§2)."""
    async with _runtime(request).sessionmaker() as session:
        document = await session.get(Document, document_id)
    if document is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "document introuvable")
    found = guess_contact(document.extracted_text or "")
    return Identity(**asdict(found))


# --- L'image de profil (maquette du 8 novembre, docs/143 §6) ---------------------------------
# Seul le numéro de l'avatar choisi (1 à 8) est gardé, comme les coordonnées : dans les réglages
# du compte, donc exporté et effacé avec lui. Une photo importée reste dans le navigateur.

AVATAR_KEY = "profile_avatar"


class AvatarChoice(BaseModel):
    avatar: Annotated[int, Field(ge=1, le=8)] | None = None


@router.get("/profile-image", operation_id="getProfileImage")
async def get_profile_image(request: Request) -> AvatarChoice:
    async with _runtime(request).sessionmaker() as session:
        value = await session.scalar(select(Setting.value).where(Setting.key == AVATAR_KEY))
    return AvatarChoice(avatar=value if isinstance(value, int) and 1 <= value <= 8 else None)


@router.put("/profile-image", operation_id="saveProfileImage")
async def put_profile_image(request: Request, body: AvatarChoice) -> AvatarChoice:
    value = body.avatar
    async with _runtime(request).sessionmaker.begin() as session:
        await session.execute(
            insert(Setting)
            .values(key=AVATAR_KEY, value=value)
            .on_conflict_do_update(index_elements=["user_id", "key"], set_={"value": value})
        )
    return body


# --- Relancer une candidature (docs/38) ----------------------------------------------------


class FollowUpDraftOut(BaseModel):
    subject: str
    text: str
    language: Literal["fr", "de", "en"]
    # Faux : modèle simple, sans IA ; `reason` dit pourquoi.
    ai: bool
    reason: str | None
    # Vrai : le message gardé depuis une ouverture précédente, sans nouvel appel à l'IA.
    kept: bool = False
    # Vrai : l'IA n'a pas pu écrire ; le modèle simple n'est pas gardé (« Réessayer »).
    failed: bool = False


@router.post("/applications/{application_id}/follow-up/draft", operation_id="draftFollowUp")
async def draft_follow_up(
    request: Request, application_id: int, rewrite: bool = False
) -> FollowUpDraftOut:
    """Le message gardé, ou un nouveau (gardé à son tour) ; `rewrite` : « Réécrire »."""
    result = await followups.draft(_runtime(request), application_id, rewrite=rewrite)
    if result is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "candidature introuvable")
    return FollowUpDraftOut(
        subject=result.subject,
        text=result.text,
        language=result.language,
        ai=result.ai,
        reason=result.reason,
        kept=result.kept,
        failed=result.failed,
    )


class FollowUpDraftIn(BaseModel):
    subject: str = Field(max_length=300)
    text: str = Field(min_length=1, max_length=5_000)


@router.put("/applications/{application_id}/follow-up/draft", operation_id="keepFollowUp")
async def keep_follow_up(
    request: Request, application_id: int, body: FollowUpDraftIn
) -> FollowUpDraftIn:
    """« Modifier le message » : la version de la personne remplace celle qui est gardée."""
    if not await followups.keep(_runtime(request), application_id, body.subject, body.text):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "candidature introuvable")
    return body


class FollowUpDateIn(BaseModel):
    # Vide : la relance revient à 10 jours après l'envoi.
    follow_up_on: date | None = None


@router.patch("/applications/{application_id}/follow-up-date", operation_id="setFollowUpDate")
async def set_follow_up_date(
    request: Request, application_id: int, body: FollowUpDateIn
) -> ApplicationOut:
    """Le jour où relancer (docs/124 §G) : entre 5 et 30 jours après l'envoi."""
    async with _runtime(request).sessionmaker.begin() as session:
        application = await session.get(Application, application_id)
        if application is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "candidature introuvable")
        if body.follow_up_on is not None:
            days = (body.follow_up_on - application.sent_at).days
            if not remind.MIN_DAYS <= days <= remind.MAX_DAYS:
                raise HTTPException(
                    status.HTTP_422_UNPROCESSABLE_ENTITY,
                    f"entre {remind.MIN_DAYS} et {remind.MAX_DAYS} jours après l'envoi",
                )
        application.follow_up_on = body.follow_up_on
        # Une nouvelle date : le rappel pourra repartir à ce jour-là.
        application.reminded_at = None
        await session.flush()
        await session.refresh(application)
        return ApplicationOut.model_validate(application)


@router.post("/applications/{application_id}/follow-up", operation_id="markFollowedUp")
async def mark_followed_up(request: Request, application_id: int) -> ApplicationOut:
    async with _runtime(request).sessionmaker.begin() as session:
        application = await session.get(Application, application_id)
        if application is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "candidature introuvable")
        if application.status != ApplicationStatus.EN_ATTENTE:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "seule une candidature en attente se relance"
            )
        await followups.mark_followed_up(session, application)
        await session.flush()
        await session.refresh(application)
        return ApplicationOut.model_validate(application)
