"""Ce que partagent les fichiers de l'ajout d'offre : le brouillon lu, les erreurs de lecture,
l'offre à lire et le journal."""

from dataclasses import dataclass, field
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot.core.encoding import repair
from jobbot.db.models import MANUAL_LINK_SOURCE, Offer, OfferLink, OfferStatus
from jobbot.log import get_logger

log = get_logger("jobbot.manual_offers")


SOURCE = MANUAL_LINK_SOURCE


MAX_TEXT = 20_000


# Le lecteur d'alertes rattache chaque offre à un lien : un texte collé sans lien en reçoit un.
NO_LINK = "https://annonce-collee.invalid/"


class ReadProblem(Exception):
    """Ce qui empêche de lire l'annonce, en code du catalogue (jobbot/api/erreurs.py) avec ses
    nombres dans `values` ; `paste` : proposer de coller son texte. `reason` : un
    code court, journalisé par domaine (prompt du 10 novembre, PR 13) et gardé sur l'offre ;
    `transient` : un autre essai peut réussir (site lent ou injoignable)."""

    def __init__(
        self,
        message: str,
        *,
        paste: bool = False,
        reason: str = "unreadable",
        transient: bool = False,
        **values: int,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.values = values
        self.paste = paste
        self.reason = reason
        self.transient = transient


@dataclass
class Draft:
    title: str
    company: str | None = None
    location: str | None = None
    description: str | None = None
    url: str | None = None
    # Le contrat, quand la page le dit (« Durée indéterminée ») ; sinon la personne le note.
    contract: str | None = None
    # « page » : lue dans le balisage de la page ; « ia » : lue par l'IA.
    read_by: str = "page"
    # Cohérence avec le poste (docs/111) : les mots du métier trouvés dans l'annonce.
    trade: str | None = None
    matches_trade: bool = True
    existing_offer_id: int | None = None
    # Décision de Kevin du 16.11 : « link », même lien (doublon sûr, on l'ouvre) ; « post », même
    # poste chez la même entreprise, lien différent (doublon probable, « Ajouter quand même »).
    existing_kind: str | None = None
    existing_title: str | None = None
    existing_company: str | None = None
    existing_added: datetime | None = None
    # Ce que l'annonce peut apporter à l'offre déjà là : ses champs vides (docs/111).
    fillable: list[str] = field(default_factory=list)

    def __post_init__(self) -> None:
        # Page lue par son lien ou par l'extension : texte abîmé (« â€“ ») réparé à l'import.
        self.title = repair(self.title) or self.title
        self.company = repair(self.company)
        self.location = repair(self.location)
        self.description = repair(self.description)


class OfferNotFound(Exception):
    """Offre absente pour ce compte (RLS) : 404."""


class NoAnnouncement(Exception):
    """Candidature spontanée : il n'y a pas d'annonce à compléter."""


async def _load(session: AsyncSession, offer_id: int) -> tuple[Offer, list[str]]:
    # L'id vient du client : relu sous la RLS du compte en cours (C-5).
    offer = await session.get(Offer, offer_id)
    if offer is None:
        raise OfferNotFound
    if offer.spontaneous:
        raise NoAnnouncement
    links = list(
        await session.scalars(
            select(OfferLink.url).where(OfferLink.offer_id == offer_id).order_by(OfferLink.id)
        )
    )
    return offer, links


# Une lecture, puis un seul nouvel essai.
READ_ATTEMPTS = 2


# Statuts dont l'annonce complète sert encore (comme la revérification des offres, docs/10).
READ_STATUSES = (OfferStatus.NEW, OfferStatus.TO_REVIEW, OfferStatus.LATER, OfferStatus.PREPARING)


def text_read_planned(offer: Offer) -> bool:
    """La lecture de l'annonce complète est encore prévue (tâche « enrich », mêmes conditions
    que `read_pending_texts`) : l'offre attend son texte avant d'être notée, au lieu de passer
    en « Pas de note » (offres jobup notées avant leur lecture, diagnostic du 3.12.2026)."""
    return (
        offer.description is None
        and not offer.spontaneous
        and offer.status in READ_STATUSES
        and offer.expired_at is None
        and offer.text_read is None
        and offer.text_read_attempts < READ_ATTEMPTS
    )
