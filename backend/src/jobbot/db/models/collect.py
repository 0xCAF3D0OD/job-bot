"""Collecte (0.2) : recherches, offres, liens et apparitions d'une offre."""

import uuid
from datetime import UTC, datetime
from enum import StrEnum

from sqlalchemy import (
    BigInteger,
    ColumnElement,
    DateTime,
    Double,
    ForeignKey,
    Text,
    UniqueConstraint,
    and_,
    event,
    false,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from jobbot.core.contract import Contract, classify_contract
from jobbot.core.geo import locate
from jobbot.db.base import Base
from jobbot.db.models.common import account_column

# --- Collecte (0.2) -------------------------------------------------------------------


class Source(StrEnum):
    JOBUP = "jobup"
    INDEED = "indeed"
    JOBROOM = "jobroom"
    JOBSCH = "jobsch"
    LINKEDIN = "linkedin"
    UNKNOWN = "unknown"


class ParseStatus(StrEnum):
    PARSED = "parsed"  # analysé, au moins une offre
    EMPTY = "empty"  # analysé, aucune offre
    UNRECOGNIZED = "unrecognized"  # aucun analyseur pour cet e-mail
    FAILED = "failed"  # l'analyseur a levé une erreur


class OfferStatus(StrEnum):
    NEW = "new"
    FILTERED_OUT = "filtered_out"
    TO_REVIEW = "to_review"
    LATER = "later"
    IGNORED = "ignored"
    PREPARING = "preparing"
    APPLIED = "applied"


class Search(Base):
    """Une alerte reçue par e-mail = une recherche exécutée par un site (journal ORP)."""

    __tablename__ = "searches"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    source: Mapped[str] = mapped_column(Text)
    message_id: Mapped[str] = mapped_column(Text, unique=True)
    imap_uid: Mapped[int | None] = mapped_column(BigInteger)
    received_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    subject: Mapped[str | None] = mapped_column(Text)
    alert_label: Mapped[str | None] = mapped_column(Text)
    raw_key: Mapped[str] = mapped_column(Text)
    parse_status: Mapped[str] = mapped_column(Text)
    parser_version: Mapped[str | None] = mapped_column(Text)
    error: Mapped[str | None] = mapped_column(Text)
    results_count: Mapped[int] = mapped_column(default=0)
    new_offers_count: Mapped[int] = mapped_column(default=0)
    # La copie brute de l'e-mail effacée (alertes des invités, 90 jours, docs/120 §2).
    raw_purged_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Recommandations écartées, hors métier (docs/116 §3).
    off_topic_count: Mapped[int] = mapped_column(default=0, server_default="0")
    # Le nombre d'offres que l'e-mail annonce (« 10 nouvelles offres »), null s'il n'en dit rien :
    # « 2 sur 10 » à côté de results_count (Kevin, 2.12).
    announced_count: Mapped[int | None]
    # Un site demande de confirmer l'alerte (docs/65 §3) : son lien, et quand c'est fait.
    confirm_url: Mapped[str | None] = mapped_column(Text)
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Autre chose qu'une alerte (docs/112) : « code » de vérification ou « message » du site ;
    # le code lu est effacé au bout de 30 minutes.
    kind: Mapped[str | None] = mapped_column(Text, index=True)
    code: Mapped[str | None] = mapped_column(Text)
    collected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    job_run_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("job_runs.run_id", ondelete="SET NULL")
    )


# Une recherche publique faite par jobA1 (docs/104, 0.80.0) se range dans le journal, mais
# n'est pas une alerte reçue : ni preuve de recherche ORP, ni signe qu'une alerte marche. De
# même pour un code ou un message d'un site (docs/112).
PUBLIC_SEARCH_PREFIX = "public:"


# Le lien d'une offre trouvée par la recherche web des premières offres (docs/104) : un
# intitulé et une adresse, jamais lus ni notés tant qu'aucune autre source ne la montre.
WEB_LINK_SOURCE = "web"


# Offre ajoutée à la main (formulaire « Ajouter une offre », extension) : docs/111.
MANUAL_LINK_SOURCE = "manual"


# L'e-mail d'un expéditeur qui n'est aucun site (Stripe, une banque…) : ni copie, ni objet, ni
# lien ; seul son Message-ID reste, pour que la collecte ne le relise pas. Hors du journal.
IGNORED_KIND = "ignored"


# L'alerte d'une recherche que la personne a retirée ou ne suit plus (Kevin, 17.11) : gardée au
# journal du site, mais ni ses offres ni elle ne comptent (ni Offres, ni preuve ORP).
STOPPED_KIND = "stopped"


def received_alert() -> ColumnElement[bool]:
    return and_(Search.message_id.not_like(f"{PUBLIC_SEARCH_PREFIX}%"), Search.kind.is_(None))


class Offer(Base):
    __tablename__ = "offers"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    fingerprint: Mapped[str] = mapped_column(Text, unique=True)
    title: Mapped[str] = mapped_column(Text)
    company: Mapped[str | None] = mapped_column(Text)
    location: Mapped[str | None] = mapped_column(Text)
    rate_min: Mapped[int | None]
    rate_max: Mapped[int | None]
    snippet: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text, default=OfferStatus.NEW)
    first_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    seen_count: Mapped[int] = mapped_column(default=1)
    # Lecture de la page de l'offre (jobup seulement, docs/05).
    apply_url: Mapped[str | None] = mapped_column(Text)
    apply_kind: Mapped[str | None] = mapped_column(Text)
    description: Mapped[str | None] = mapped_column(Text)
    employment_type: Mapped[str | None] = mapped_column(Text)
    # Filtre « Contrat » (issue #468) : la catégorie tirée d'`employment_type`, sans devinette
    # (jobbot.core.contract) ; « non_precise » quand le site ne le dit pas clairement.
    contract: Mapped[str] = mapped_column(
        Text, default=Contract.UNSPECIFIED, server_default=Contract.UNSPECIFIED.value
    )
    enrich_status: Mapped[str] = mapped_column(Text, default="pending")
    # Canton (« VD »), déduit du lieu ou appris des autres offres de la même ville.
    canton: Mapped[str | None] = mapped_column(Text, index=True)
    # Filtre « Distance depuis… » (issue #468) : le point du lieu (jobbot.core.geo, numéros postaux
    # GeoNames), vide quand le lieu n'est pas reconnu sans ambiguïté (« Lieu non précisé »).
    latitude: Mapped[float | None] = mapped_column(Double)
    longitude: Mapped[float | None] = mapped_column(Double)
    enrich_attempts: Mapped[int] = mapped_column(default=0)
    enriched_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Lecture automatique de l'annonce complète (prompt du 10 novembre, PR 13) : NULL à faire,
    # « done » (lue ou collée), « refused » (le site bloque, page retirée, pas de lien) ; la raison
    # en code court (« robots », « blocked », « no-text », « gone », « timeout »…), le nombre
    # d'essais (2 au plus) et le dernier. Niveau « Personnelle » (D-1), comme le reste de l'offre.
    text_read: Mapped[str | None] = mapped_column(Text)
    text_read_reason: Mapped[str | None] = mapped_column(Text)
    text_read_attempts: Mapped[int] = mapped_column(default=0, server_default="0")
    text_read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Offre retirée (docs/10 §1) : page jobup introuvable (« page ») ou plus vue dans aucune
    # alerte depuis 30 jours (« age », pour les sites qu'on ne peut pas vérifier).
    expired_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), index=True)
    expiry_source: Mapped[str | None] = mapped_column(Text)
    # Choix de Kevin (docs/11 §1) : « expired » ou « alive », prioritaire sur la détection.
    expiry_override: Mapped[str | None] = mapped_column(Text)
    # Adresse de l'entreprise (docs/12 §2) et sa source : page, registry, letter ou manual.
    company_address: Mapped[str | None] = mapped_column(Text)
    company_address_source: Mapped[str | None] = mapped_column(Text)
    # Page où l'IA a trouvé l'adresse (source « web »), pour vérifier d'un clic.
    company_address_url: Mapped[str | None] = mapped_column(Text)
    # Logo relevé sur la page de l'offre ou dans l'e-mail d'alerte, et site de l'entreprise
    # (docs/14 §4) ; le logo lui-même est téléchargé une fois par entreprise.
    logo_url: Mapped[str | None] = mapped_column(Text)
    company_website: Mapped[str | None] = mapped_column(Text)
    # Candidature spontanée (docs/39) : offre créée par toi, sans annonce ; jamais notée.
    spontaneous: Mapped[bool] = mapped_column(default=False, server_default=false())
    spontaneous_reason: Mapped[str | None] = mapped_column(Text)
    # Annonce chez l'employeur (docs/20 §2) : adresse vérifiée, d'où elle vient
    # (site | ats | web), résultat de la recherche (found | not_found | agency | gone).
    employer_url: Mapped[str | None] = mapped_column(Text)
    employer_url_source: Mapped[str | None] = mapped_column(Text)
    employer_status: Mapped[str | None] = mapped_column(Text)
    employer_checked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Dernière revérification de la page jobup.
    checked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Offres douteuses (docs/30) : doublon rattaché à l'offre gardée (caché des listes), et
    # première apparition de l'annonce, doublons compris (« annonce permanente »).
    duplicate_of: Mapped[int | None] = mapped_column(
        ForeignKey("offers.id", ondelete="SET NULL"), index=True
    )
    seen_since: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # §30 du 16.11 (décision de Kevin, 13 h 53) : le moment de la mise à l'écart (par la personne,
    # Trier, l'assistant ou les critères), pour « Écartée le 12 nov. ». Vidée quand l'offre revient
    # dans le tri ; posée à nouveau à chaque nouvelle mise à l'écart. Pas de rattrapage : vide pour
    # une offre écartée avant la colonne. Niveau « Personnelle » (D-1), comme le reste de l'offre ;
    # cloisonnée par la RLS de la table, exportée et effacée avec la ligne.
    set_aside_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


# Les états « écartée » (par les critères ou par la personne), comme SET_ASIDE de la notation.
_SET_ASIDE_STATES = (OfferStatus.FILTERED_OUT, OfferStatus.IGNORED)


@event.listens_for(Offer.status, "set")
def _stamp_set_aside(offer: Offer, value: object, old: object, _initiator: object) -> None:
    """Une seule règle pour toutes les écritures de l'état (route, Trier, assistant, filtre) :
    entrer dans un état écarté (ou passer de l'un à l'autre) pose la date ; en sortir la vide ;
    réécrire le même état ne change rien."""
    if value == old:
        return
    offer.set_aside_at = datetime.now(UTC) if value in _SET_ASIDE_STATES else None


@event.listens_for(Offer.employment_type, "set")
def _classify_contract(offer: Offer, value: object, _old: object, _initiator: object) -> None:
    """Filtre « Contrat » : une offre créée ou modifiée par l'ORM garde sa catégorie à jour. Une
    mise à jour en masse (`update(Offer)`, enrich) passe `contract` elle-même."""
    offer.contract = classify_contract(value if isinstance(value, str) else None)


@event.listens_for(Offer.location, "set")
def _locate(offer: Offer, value: object, _old: object, _initiator: object) -> None:
    """Filtre « Distance » : une offre créée ou modifiée par l'ORM garde son point à jour. Un
    `insert(Offer)` (la collecte) passe `latitude` et `longitude` lui-même."""
    point = locate(value if isinstance(value, str) else None)
    offer.latitude, offer.longitude = (point.lat, point.lon) if point else (None, None)


class OfferLink(Base):
    """Où trouver l'offre : un lien par site."""

    __tablename__ = "offer_links"

    user_id: Mapped[int] = account_column()
    __table_args__ = (UniqueConstraint("user_id", "offer_id", "source"),)

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    offer_id: Mapped[int] = mapped_column(ForeignKey("offers.id", ondelete="CASCADE"))
    source: Mapped[str] = mapped_column(Text)
    external_id: Mapped[str | None] = mapped_column(Text)
    url: Mapped[str] = mapped_column(Text)


class OfferSighting(Base):
    """Dans quelles alertes l'offre est apparue."""

    __tablename__ = "offer_sightings"

    user_id: Mapped[int] = account_column()

    offer_id: Mapped[int] = mapped_column(
        ForeignKey("offers.id", ondelete="CASCADE"), primary_key=True
    )
    search_id: Mapped[int] = mapped_column(
        ForeignKey("searches.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    position: Mapped[int]
    # Vrai si l'offre est apparue pour la première fois dans cette alerte.
    is_first: Mapped[bool] = mapped_column(default=False)
