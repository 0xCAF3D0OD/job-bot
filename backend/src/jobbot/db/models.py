"""Tables de la version 0.1. Les suivantes arrivent avec leurs versions (cadrage §5)."""

import uuid
from datetime import UTC, date, datetime
from decimal import Decimal
from enum import StrEnum
from typing import Any

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    ColumnElement,
    Date,
    DateTime,
    Double,
    ForeignKey,
    ForeignKeyConstraint,
    Integer,
    Numeric,
    SmallInteger,
    Text,
    UniqueConstraint,
    and_,
    event,
    false,
    func,
    or_,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from jobbot.core.contract import Contract, classify_contract
from jobbot.core.geo import locate
from jobbot.db.base import Base

# Compte de la ligne (docs/65) : tiré du compte en cours ; la base ne montre que les siennes.
CURRENT_ACCOUNT = text("nullif(current_setting('app.user_id', true), '')::bigint")


def account_column() -> Mapped[int]:
    return mapped_column(
        BigInteger,
        ForeignKey("users.id", ondelete="CASCADE"),
        server_default=CURRENT_ACCOUNT,
        index=True,
    )


class Setting(Base):
    """Réglages métier modifiables dans l'interface (seuils, objectif ORP…)."""

    __tablename__ = "settings"

    user_id: Mapped[int] = account_column()

    key: Mapped[str] = mapped_column(Text, primary_key=True)
    value: Mapped[Any] = mapped_column(JSONB, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class JobRunStatus(StrEnum):
    RUNNING = "running"
    SUCCESS = "success"
    FAILURE = "failure"


class JobRun(Base):
    """Une exécution de tâche du worker (ou de `jobbot run-job`)."""

    __tablename__ = "job_runs"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    job: Mapped[str] = mapped_column(Text, index=True)
    run_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), unique=True, default=uuid.uuid4)
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    status: Mapped[str] = mapped_column(Text, default=JobRunStatus.RUNNING)
    items_in: Mapped[int | None]
    items_out: Mapped[int | None]
    error: Mapped[str | None] = mapped_column(Text)
    # Les comptes pour qui la tâche a échoué (docs/78 §3.4).
    failed_accounts: Mapped[list[int] | None] = mapped_column(ARRAY(BigInteger))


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


# --- Prérequis et filtre (0.3) --------------------------------------------------------


class Criterion(Base):
    """Une règle de prérequis par ligne (docs/04 §8), valeur en JSON."""

    __tablename__ = "criteria"

    user_id: Mapped[int] = account_column()

    kind: Mapped[str] = mapped_column(Text, primary_key=True)
    value: Mapped[Any] = mapped_column(JSONB, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class Evaluation(Base):
    """Résultat du filtre pour une offre ; la note IA s'y ajoutera en 0.4."""

    __tablename__ = "evaluations"
    __table_args__ = (UniqueConstraint("user_id", "offer_id"),)

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    offer_id: Mapped[int] = mapped_column(ForeignKey("offers.id", ondelete="CASCADE"))
    filter_passed: Mapped[bool]
    # Liste de {"rule": …, "message": …}
    filter_reasons: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    criteria_hash: Mapped[str] = mapped_column(Text)
    # Note et résumé de l'IA (0.4).
    score: Mapped[int | None] = mapped_column(SmallInteger)
    summary_role: Mapped[str | None] = mapped_column(Text)
    summary_asks: Mapped[str | None] = mapped_column(Text)
    summary_offers: Mapped[str | None] = mapped_column(Text)
    # Vrai si le résumé est fait sur l'extrait de l'alerte, faute de texte complet.
    summary_partial: Mapped[bool] = mapped_column(default=False)
    strengths: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    gaps: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    # Étiquettes des cartes (docs/11 §3) ; keywords_asks : [{text, covered}].
    keywords_role: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    keywords_asks: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    keywords_offers: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    # Télétravail relevé par l'IA (docs/26 §2) : onsite | hybrid | full | unknown ; jours par
    # semaine (partiel) ; d'où on peut travailler (« Europe », « US only ») et si c'est ouvert
    # depuis la Suisse (None : non précisé).
    # Pourquoi cette note, en une phrase, et le niveau visé (score-v5, docs/121 §C) :
    # above | below | None.
    why: Mapped[str | None] = mapped_column(Text)
    level: Mapped[str | None] = mapped_column(Text)
    level_detail: Mapped[str | None] = mapped_column(Text)
    # Les cinq parts de la note et l'action qui la ferait monter (score-v7, PR 18 du 10 novembre).
    score_parts: Mapped[Any] = mapped_column(
        JSONB, nullable=False, default=list, server_default="[]"
    )
    score_tip: Mapped[Any] = mapped_column(JSONB)
    # Passages de l'annonce qui correspondent au profil (score-v8, lot du 11 novembre au soir) :
    # les citations de l'IA retrouvées dans l'annonce, écrites comme dans l'annonce.
    passages: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list, server_default="[]")
    remote: Mapped[str | None] = mapped_column(Text)
    remote_days: Mapped[int | None] = mapped_column(SmallInteger)
    remote_region: Mapped[str | None] = mapped_column(Text)
    remote_from_switzerland: Mapped[bool | None]
    # Signes d'arnaque relevés par l'IA à la notation (docs/30 §2) : [{reason, excerpt}].
    scam_signals: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    model: Mapped[str | None] = mapped_column(Text)
    prompt_version: Mapped[str | None] = mapped_column(Text)
    profile_hash: Mapped[str | None] = mapped_column(Text)
    scored_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    score_error: Mapped[str | None] = mapped_column(Text)
    # Essais de note manqués d'affilée (erreur, réponse vide) ; remis à 0 par une note réussie.
    score_attempts: Mapped[int] = mapped_column(
        SmallInteger, nullable=False, default=0, server_default="0"
    )
    # État final « Note impossible » (A2 du 13 novembre) : « sans_texte » (rien à lire, aucun
    # appel), « reponse_vide » ou « erreur » (après MAX_ATTEMPTS essais), ou « a_rattraper »
    # (jamais notée avant cette version : reprise par `jobbot rattraper-notes`). Plus reprise.
    score_final: Mapped[str | None] = mapped_column(Text)
    # Notification ntfy envoyée pour cette note (une seule fois par offre).
    notified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    evaluated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


# --- Documents et blocs de profil (0.3) -----------------------------------------------


class ChunkKind(StrEnum):
    EXPERIENCE = "experience"
    COMPETENCE = "competence"
    FORMATION = "formation"
    PREFERENCE = "preference"
    REDHIBITOIRE = "redhibitoire"
    TON = "ton"


class Document(Base):
    """Document déposé par Kevin (CV, certificats…). Le fichier est dans le stockage."""

    __tablename__ = "documents"
    __table_args__ = (
        # Même compte que le document (docs/78 §3.3) ; la migration 0104 ne remet à NULL que
        # replaces_id à l'effacement de l'ancien.
        ForeignKeyConstraint(
            ["user_id", "replaces_id"],
            ["documents.user_id", "documents.id"],
            name="documents_replaces_id_fkey",
            ondelete="SET NULL",
        ),
    )

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    filename: Mapped[str] = mapped_column(Text)
    doc_type: Mapped[str] = mapped_column(Text)
    size: Mapped[int]
    sha256: Mapped[str] = mapped_column(Text, unique=True)
    storage_key: Mapped[str] = mapped_column(Text)
    text_status: Mapped[str] = mapped_column(Text)
    extracted_text: Mapped[str] = mapped_column(Text, default="")
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    # « certificate » : un certificat de travail, lu par jobA1 (docs/87).
    kind: Mapped[str | None] = mapped_column(Text)
    # La lecture par l'IA qui continue hors de la page (PR 21 du 10 novembre) : NULL (jamais
    # demandée), « reading », « done », « unavailable », « unreadable ». Les blocs proposés
    # restent ici jusqu'au choix de la personne, puis sont effacés (`read_result` à NULL).
    read_state: Mapped[str | None] = mapped_column(Text)
    read_started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    read_result: Mapped[Any] = mapped_column(JSONB, nullable=True)
    # « Remplacer ton CV ? » (bug 8, 0104) : le CV que celui-ci remplacera quand sa lecture
    # aura réussi ; vide une fois le remplacement fait, ou s'il n'y en a pas.
    replaces_id: Mapped[int | None] = mapped_column(BigInteger)


class ScoreCorrection(Base):
    """« Cette note ne me correspond pas » (docs/114) : une correction par offre, et le bloc de
    profil qu'elle a ajouté, le cas échéant."""

    __tablename__ = "score_corrections"
    __table_args__ = (
        ForeignKeyConstraint(
            ["user_id", "offer_id"],
            ["offers.user_id", "offers.id"],
            name="score_corrections_offer_id_fkey",
            ondelete="CASCADE",
        ),
        ForeignKeyConstraint(
            ["user_id", "chunk_id"],
            ["profile_chunks.user_id", "profile_chunks.id"],
            name="score_corrections_chunk_id_fkey",
            ondelete="SET NULL",
        ),
        UniqueConstraint("user_id", "offer_id", name="score_corrections_offer_key"),
    )

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    offer_id: Mapped[int] = mapped_column(BigInteger)
    # « high » (trop haute) ou « low » (trop basse).
    direction: Mapped[str] = mapped_column(Text)
    reason: Mapped[str] = mapped_column(Text)
    note: Mapped[str | None] = mapped_column(Text)
    score_before: Mapped[int | None] = mapped_column(SmallInteger)
    chunk_id: Mapped[int | None] = mapped_column(BigInteger)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class CertificateReading(Base):
    """La lecture d'un certificat de travail (docs/87) : les formules repérées, la note, le
    conseil ; la lecture de l'IA si elle a été demandée."""

    __tablename__ = "certificate_readings"
    __table_args__ = (
        ForeignKeyConstraint(
            ["user_id", "document_id"],
            ["documents.user_id", "documents.id"],
            name="certificate_readings_document_id_fkey",
            ondelete="CASCADE",
        ),
        UniqueConstraint("user_id", "document_id", name="certificate_readings_document_key"),
    )

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    document_id: Mapped[int] = mapped_column(BigInteger)
    language: Mapped[str | None] = mapped_column(Text)
    # 4 très bon, 3 bon, 2 suffisant, 1 à revoir ; None sans formule de prestation.
    grade: Mapped[int | None] = mapped_column(SmallInteger)
    # attach | on_request | correct
    advice: Mapped[str] = mapped_column(Text)
    passages: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    notes: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    rules_version: Mapped[str] = mapped_column(Text)
    ai: Mapped[Any | None] = mapped_column(JSONB)
    ai_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class ProfileChunk(Base):
    """Bloc de profil : la seule source de vérité de l'IA sur Kevin (cadrage §3)."""

    __tablename__ = "profile_chunks"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    document_id: Mapped[int | None] = mapped_column(ForeignKey("documents.id", ondelete="SET NULL"))
    kind: Mapped[str] = mapped_column(Text)
    title: Mapped[str] = mapped_column(Text)
    content: Mapped[str] = mapped_column(Text)
    tags: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)
    active: Mapped[bool] = mapped_column(default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
    # D'où vient le bloc : « correction » s'il a été ajouté en corrigeant une note (docs/114).
    origin: Mapped[str | None] = mapped_column(Text)


class EnrichStatus(StrEnum):
    PENDING = "pending"
    OK = "ok"
    EXPIRED = "expired"
    FAILED = "failed"
    SKIPPED = "skipped"  # pas de page lisible (offre Indeed)


# --- Note IA (0.4) --------------------------------------------------------------------


class LlmCall(Base):
    """Un appel facturé à l'IA (direct ou résultat d'un lot), pour le budget mensuel."""

    __tablename__ = "llm_calls"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    purpose: Mapped[str] = mapped_column(Text)
    offer_id: Mapped[int | None] = mapped_column(ForeignKey("offers.id", ondelete="SET NULL"))
    model: Mapped[str] = mapped_column(Text)
    batch_id: Mapped[str | None] = mapped_column(Text)
    input_tokens: Mapped[int] = mapped_column(default=0)
    cache_read_tokens: Mapped[int] = mapped_column(default=0)
    cache_write_tokens: Mapped[int] = mapped_column(default=0)
    output_tokens: Mapped[int] = mapped_column(default=0)
    cost_usd: Mapped[Decimal] = mapped_column(Numeric(10, 5))
    cost_chf: Mapped[Decimal] = mapped_column(Numeric(10, 5))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )


class LlmBatch(Base):
    """Lot de notes envoyé à l'API (rattrapage, renotation) : moitié prix, résultat différé."""

    __tablename__ = "llm_batches"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    provider_batch_id: Mapped[str] = mapped_column(Text, unique=True)
    status: Mapped[str] = mapped_column(Text, default="in_progress")  # in_progress|ended|failed
    offer_ids: Mapped[list[int]] = mapped_column(ARRAY(BigInteger))
    # Consignes avec lesquelles le lot a été envoyé (« score-v1 », « score-v2 »…).
    prompt_version: Mapped[str] = mapped_column(Text, default="score-v1")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


# --- Candidatures (0.5) ---------------------------------------------------------------


class ApplicationMethod(StrEnum):
    """Mode de candidature, au sens du formulaire ORP."""

    ELECTRONIQUE = "electronique"
    ECRIT = "ecrit"
    TELEPHONE = "telephone"
    PERSONNEL = "personnel"


class ApplicationStatus(StrEnum):
    EN_ATTENTE = "en_attente"
    RELANCEE = "relancee"
    # L'employeur a répondu, sans entretien ni refus (Kevin, 18.11.2026, migration 0096).
    REPONSE = "reponse"
    ENTRETIEN = "entretien"
    REFUS = "refus"
    ENGAGEMENT = "engagement"
    SANS_REPONSE = "sans_reponse"


class Application(Base):
    """Une candidature envoyée par Kevin : suivi et données du formulaire ORP (docs/08)."""

    __tablename__ = "applications"
    __table_args__ = (
        UniqueConstraint("user_id", "offer_id"),
        CheckConstraint(
            "interview_round in ('1', '2', 'final')", name="applications_interview_round_values"
        ),
    )

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    # Une candidature par offre, dans le compte (migration 0055).
    offer_id: Mapped[int | None] = mapped_column(ForeignKey("offers.id", ondelete="SET NULL"))
    sent_at: Mapped[date] = mapped_column(Date)
    method: Mapped[str] = mapped_column(Text)
    assigned_by_orp: Mapped[bool] = mapped_column(default=False)
    company: Mapped[str] = mapped_column(Text)
    company_address: Mapped[str | None] = mapped_column(Text)
    contact_name: Mapped[str | None] = mapped_column(Text)
    contact_phone: Mapped[str | None] = mapped_column(Text)
    # Demandé par le formulaire de saisie de Job-Room.
    contact_email: Mapped[str | None] = mapped_column(Text)
    # Date d'entretien pour laquelle le rappel « fais le point » est parti (docs/23 §1).
    interview_reminded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    job_title: Mapped[str] = mapped_column(Text)
    location: Mapped[str | None] = mapped_column(Text)
    # « plein temps » ou « temps partiel (80 %) », comme sur le formulaire ORP.
    rate_text: Mapped[str | None] = mapped_column(Text)
    # Formulaire de candidature ou annonce (ou e-mail utilisé), demandé par l'ORP (docs/13).
    application_url: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text, default=ApplicationStatus.EN_ATTENTE)
    status_reason: Mapped[str | None] = mapped_column(Text)
    status_at: Mapped[date | None] = mapped_column(Date)
    # Date de la relance (docs/38) : « Sans réponse » proposé 14 jours après.
    followed_up_at: Mapped[date | None] = mapped_column(Date)
    # Le jour où relancer, choisi dans l'étape « Suivre » (docs/124 §G) ; vide : 10 jours après.
    follow_up_on: Mapped[date | None] = mapped_column(Date)
    # Le message de relance écrit (décision de Kevin du 14.11) : écrit à la première ouverture,
    # gardé ensuite, modifiable ; « Réécrire » en demande un nouveau. Niveau : personnelle (D-1),
    # comme la candidature ; exporté et effacé avec elle.
    follow_up_subject: Mapped[str | None] = mapped_column(Text)
    follow_up_text: Mapped[str | None] = mapped_column(Text)
    interview_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Lieu ou lien de l'entretien (texte libre) ; affiché à la place de l'adresse de l'entreprise.
    interview_place: Mapped[str | None] = mapped_column(Text)
    # Format de l'entretien (PR 41) : « telephone », « visio », « sur_place » ; vide : non indiqué.
    interview_format: Mapped[str | None] = mapped_column(Text)
    # « Quel entretien ? » de l'entretien prévu (§72p, 0098) : « 1 », « 2 » ou « final ».
    interview_round: Mapped[str | None] = mapped_column(Text)
    reminded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # La dernière réponse de l'entreprise transférée par la personne (docs/146) : son type
    # (« entretien », « refus », « autre ») et sa date ; ni texte ni expéditeur. Le statut ne
    # change pas tout seul : la personne le choisit (migration 0088).
    reply_kind: Mapped[str | None] = mapped_column(Text)
    reply_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    orp_month: Mapped[str] = mapped_column(Text, index=True)
    # Saisie dans Job-Room le … (docs/70 §6) : par l'extension ou « Marquer comme déclarée ».
    job_room_at: Mapped[date | None] = mapped_column(Date)
    # Documents envoyés (docs/08 §5), retéléchargeables depuis la page Candidatures.
    letter_draft_id: Mapped[int | None] = mapped_column(
        ForeignKey("drafts.id", ondelete="SET NULL")
    )
    cv_draft_id: Mapped[int | None] = mapped_column(ForeignKey("drafts.id", ondelete="SET NULL"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class DraftKind(StrEnum):
    LETTER = "letter"
    CV = "cv"


class Draft(Base):
    """Une version de lettre (ou de CV) préparée pour une offre (docs/08 §3).

    `content` pour une lettre : {subject, paragraphs: [{text, chunk_ids}], employer: {...}}.
    Les coordonnées de Kevin n'y sont jamais : elles sont ajoutées à l'affichage.
    """

    __tablename__ = "drafts"

    user_id: Mapped[int] = account_column()
    __table_args__ = (UniqueConstraint("user_id", "offer_id", "kind", "version"),)

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    offer_id: Mapped[int] = mapped_column(ForeignKey("offers.id", ondelete="CASCADE"))
    kind: Mapped[str] = mapped_column(Text)
    version: Mapped[int] = mapped_column(Integer)
    language: Mapped[str] = mapped_column(Text)
    content: Mapped[Any] = mapped_column(JSONB)
    instruction: Mapped[str | None] = mapped_column(Text)
    model: Mapped[str | None] = mapped_column(Text)
    prompt_version: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    edited_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class ForbiddenClaim(Base):
    """Une affirmation marquée « Pas vrai » dans une lettre (30.10.2026) : la rédaction et la
    relecture la reçoivent comme interdite ; la personne la voit et peut la retirer (Profil)."""

    __tablename__ = "forbidden_claims"
    # La lettre d'où vient l'affirmation, du même compte (docs/78 §3.3).
    __table_args__ = (
        ForeignKeyConstraint(
            ["user_id", "draft_id"],
            ["drafts.user_id", "drafts.id"],
            name="forbidden_claims_draft_id_fkey",
            ondelete="SET NULL",
        ),
    )

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    text: Mapped[str] = mapped_column(Text)
    draft_id: Mapped[int | None] = mapped_column(BigInteger)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AccountMilestone(Base):
    """La date d'une étape, la première fois (test utilisateurs, 30.10.2026) : première alerte
    créée, première offre reçue, première candidature préparée, premières preuves exportées.
    Écrite par des déclencheurs de la base (migration 0072), jamais remplacée par une plus tardive.
    Une étape et une date, rien d'autre."""

    __tablename__ = "account_milestones"

    user_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("users.id", ondelete="CASCADE"),
        server_default=CURRENT_ACCOUNT,
        primary_key=True,
    )
    step: Mapped[str] = mapped_column(Text, primary_key=True)
    reached_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class OrpMonth(Base):
    """État de la remise des preuves ORP d'un mois (docs/09 §4)."""

    __tablename__ = "orp_months"

    user_id: Mapped[int] = account_column()

    month: Mapped[str] = mapped_column(Text, primary_key=True)
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    exported_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    changed_after_submit: Mapped[bool] = mapped_column(default=False)
    # Rappels ntfy déjà envoyés (0.6.0-b) : {"under_target": date, "due": date, "eve": date}.
    reminders_sent: Mapped[Any] = mapped_column(JSONB, default=dict)


class OrpMeeting(Base):
    """Un rendez-vous avec le conseiller ORP (docs/83) : sa date, et les questions préparées."""

    __tablename__ = "orp_meetings"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    # Lieu ou « visio » ; conseiller : facultatifs.
    place: Mapped[str | None] = mapped_column(Text)
    advisor: Mapped[str | None] = mapped_column(Text)
    # Questions au conseiller : [{key, text, checked}] ; `key` relie une question proposée à sa
    # règle (« funding:12 »), « custom:… » pour une question écrite à la main.
    questions: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # Après le rendez-vous (0.67.2) : ce qui a été convenu, noté quand `outcome_at` est rempli.
    outcome_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    agreed_target: Mapped[int | None] = mapped_column(Integer)
    # Mesures accordées : [{text, training_id}] ; une formation liée passe en « financement
    # accepté ».
    measures: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    assignments: Mapped[str | None] = mapped_column(Text)
    note: Mapped[str | None] = mapped_column(Text)
    # Rappel de la veille envoyé pour cette date : une date changée est rappelée à nouveau.
    reminded_for: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # La feuille rédigée par l'IA, sur demande.
    sheet_text: Mapped[str | None] = mapped_column(Text)


class Company(Base):
    """Recherche d'une entreprise dans le registre IDE, mise en cache (docs/12 §2.2)."""

    __tablename__ = "companies"

    # Nom normalisé, sans forme juridique : « moser vernet » pour « Moser Vernet & Cie SA ».
    name_key: Mapped[str] = mapped_column(Text, primary_key=True)
    uid: Mapped[str | None] = mapped_column(Text)
    address: Mapped[str | None] = mapped_column(Text)
    # Jusqu'à 3 propositions : {uid, name, street, zip_code, town, canton, active, address}.
    candidates: Mapped[Any] = mapped_column(JSONB, default=list)
    # « auto » : correspondance sûre ; « manual » : choisie par Kevin ; « web » : trouvée sur
    # Internet par l'IA ; None : à choisir.
    chosen_by: Mapped[str | None] = mapped_column(Text)
    looked_up_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    # Recherche sur Internet (0.7.2), faute de correspondance sûre dans le registre.
    source_url: Mapped[str | None] = mapped_column(Text)
    web_looked_up_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Page carrières et outil de recrutement reconnu (« greenhouse:gitlab »), docs/20 §2.
    careers_url: Mapped[str | None] = mapped_column(Text)
    ats: Mapped[str | None] = mapped_column(Text)
    careers_checked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class SiteReader(StrEnum):
    """Comment lire les alertes d'un site (docs/11 §2)."""

    JOBUP = "jobup"  # analyseur intégré
    INDEED = "indeed"  # analyseur intégré
    AI = "ai"  # l'IA lit l'e-mail d'alerte


class Site(Base):
    """Un site dont les alertes sont suivies : intégré (jobup, Indeed) ou ajouté par Kevin."""

    __tablename__ = "sites"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    # Identifiant court, repris dans searches.source et offer_links.source.
    slug: Mapped[str] = mapped_column(Text, unique=True)
    name: Mapped[str] = mapped_column(Text)
    # Adresses d'expédition des alertes ou domaines (« noreply@jobs.ch », « jobs.ch »).
    senders: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)
    url: Mapped[str | None] = mapped_column(Text)
    reader: Mapped[str] = mapped_column(Text)
    builtin: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AccountSite(Base):
    """Un site en pause pour un compte (docs/65) ; sans ligne, le site est suivi."""

    __tablename__ = "account_sites"

    user_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
        server_default=CURRENT_ACCOUNT,
    )
    site_id: Mapped[int] = mapped_column(
        ForeignKey("sites.id", ondelete="CASCADE"), primary_key=True
    )
    active: Mapped[bool] = mapped_column()


class CompanyLogo(Base):
    """Logo téléchargé d'une entreprise (nom normalisé), servi par la plateforme."""

    __tablename__ = "company_logos"

    name_key: Mapped[str] = mapped_column(Text, primary_key=True)
    # Fichier dans le stockage (logos/…), None si aucun logo utilisable n'a été trouvé.
    storage_key: Mapped[str | None] = mapped_column(Text)
    media_type: Mapped[str | None] = mapped_column(Text)
    source: Mapped[str | None] = mapped_column(Text)
    checked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    # Empreinte de la dernière image retenue ou refusée comme générique, gardée quand le logo
    # est retiré : la même image chez deux autres entreprises est celle de la source (docs/14
    # §4). Niveau : publique.
    sha256: Mapped[str | None] = mapped_column(Text, index=True)


class Notification(Base):
    """Alerte de la cloche (docs/15 §1) : la même que sur le téléphone, gardée 90 jours."""

    __tablename__ = "notifications"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    # offers, follow_up, orp_target, orp_due, budget, collect_failed, cv_read
    kind: Mapped[str] = mapped_column(Text)
    title: Mapped[str] = mapped_column(Text)
    message: Mapped[str] = mapped_column(Text, default="")
    # Page de la plateforme à ouvrir (« /candidatures?vue=orp&mois=2026-09 »).
    link: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class NewsSource(Base):
    """Source d'actualités (docs/15 §2) : flux RSS d'un site ou d'une chaîne YouTube."""

    __tablename__ = "news_sources"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    kind: Mapped[str] = mapped_column(Text)  # articles | videos
    name: Mapped[str] = mapped_column(Text)
    url: Mapped[str] = mapped_column(Text)
    feed_url: Mapped[str] = mapped_column(Text, unique=True)
    # Ne garder que les entrées dont l'auteur, le titre ou le texte contient ce texte.
    match: Mapped[str | None] = mapped_column(Text)
    # Pays (CH, FR, BE…, INT pour international) et langue (fr, de, en…) : filtres (docs/16 §3).
    country: Mapped[str | None] = mapped_column(Text)
    language: Mapped[str | None] = mapped_column(Text)
    # Toujours visible, même filtré sur « Mon domaine » (docs/16 §2).
    labour_market: Mapped[bool] = mapped_column(default=False)
    # Veille par recherche (docs/16 §4.2) : mots-clés suivis dans Google Actualités.
    query: Mapped[str | None] = mapped_column(Text)
    fetched_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    error: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class NewsItem(Base):
    """Article ou vidéo relevé dans une source, gardé 60 jours."""

    __tablename__ = "news_items"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    source_id: Mapped[int] = mapped_column(ForeignKey("news_sources.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(Text)
    url: Mapped[str] = mapped_column(Text, unique=True)
    summary: Mapped[str | None] = mapped_column(Text)
    image_url: Mapped[str | None] = mapped_column(Text)
    # Miniature téléchargée par la plateforme (news/…), servie sans appel au site d'origine.
    image_key: Mapped[str | None] = mapped_column(Text)
    # Langue du contenu, déduite du texte, sinon celle du flux ou de la source.
    language: Mapped[str | None] = mapped_column(Text)
    published_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Training(Base):
    """Formation du catalogue (docs/16 §5) : vérifiée (catalogue du dépôt) ou suggérée par l'IA."""

    __tablename__ = "trainings"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(Text)
    provider: Mapped[str] = mapped_column(Text)
    kind: Mapped[str] = mapped_column(Text)  # certification | cours | parcours | atelier
    format: Mapped[str] = mapped_column(Text)  # self_paced | live | in_person | exam | exam_online
    language: Mapped[str] = mapped_column(Text)
    price: Mapped[str] = mapped_column(Text)  # free | paid
    duration: Mapped[str | None] = mapped_column(Text)
    level: Mapped[str | None] = mapped_column(Text)  # beginner | intermediate | advanced
    # Unique par profil (docs/17) : une fois dans le catalogue, une fois par profil au plus.
    url: Mapped[str] = mapped_column(Text)
    # Mots-clés de la formation (Kubernetes, CKA…), comparés à « Mon domaine ».
    tags: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    description: Mapped[str | None] = mapped_column(Text)
    prep: Mapped[str | None] = mapped_column(Text)
    origin: Mapped[str] = mapped_column(Text)  # catalog | ai
    # Suggestion de l'IA : profil qui l'a demandée ; vide pour le catalogue.
    profile_id: Mapped[int | None] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"))
    # Suggestion de l'IA : à vérifier tant que Kevin ne l'a pas gardée ; écartée, elle reste
    # en base pour ne pas être reproposée.
    verified: Mapped[bool] = mapped_column(default=True)
    dismissed: Mapped[bool] = mapped_column(default=False)
    # Diplômes acceptés (Kevin, 16.11) : vide = sans diplôme ; sinon un au moins suffit
    # (soins_infirmiers, bachelor_hes_sante, bachelor_hes_social).
    prerequisites: Mapped[Any] = mapped_column(
        JSONB, nullable=False, default=list, server_default=text("'[]'::jsonb")
    )
    # Lien vérifié par le serveur (ok), à revérifier (5xx, délai, page de cookies) ou mort
    # (404, 410). Une fiche du catalogue ne s'affiche qu'une fois « ok ».
    link_status: Mapped[str] = mapped_column(
        Text, nullable=False, default="ok", server_default="ok"
    )
    link_next_check: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class TrainingMark(Base):
    """Suivi d'une formation : intéressé, en cours (progression libre), terminée."""

    __tablename__ = "training_marks"

    user_id: Mapped[int] = account_column()

    profile_id: Mapped[int] = mapped_column(
        ForeignKey("profiles.id", ondelete="CASCADE"), primary_key=True
    )
    training_id: Mapped[int] = mapped_column(
        ForeignKey("trainings.id", ondelete="CASCADE"), primary_key=True
    )
    status: Mapped[str] = mapped_column(Text)  # interested | in_progress | done
    progress: Mapped[str | None] = mapped_column(Text)
    # L'avancement par modules (B19) : « Module 6 sur 12 » ; contraintes dans la migration 0073.
    # Niveau : personnelle (D-1), comme le reste du suivi ; cloisonnée par la RLS de la table.
    modules_total: Mapped[int | None]
    modules_done: Mapped[int | None]
    done_at: Mapped[date | None] = mapped_column(Date)
    certified: Mapped[bool | None]
    # Bloc « formation » créé depuis la formation terminée (docs/37 §1).
    chunk_id: Mapped[int | None] = mapped_column(
        ForeignKey("profile_chunks.id", ondelete="SET NULL")
    )
    # Demande de financement à l'ORP (docs/37 §2) : requested | accepted | refused.
    funding_status: Mapped[str | None] = mapped_column(Text)
    funding_requested_at: Mapped[date | None] = mapped_column(Date)
    funding_reminded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class Profile(Base):
    """Profil d'essai (docs/17) : « Mon domaine », filtres et sources des Actualités.

    Le profil principal est celui de Kevin ; les autres sont fictifs, pour juger si les
    Actualités et les Formations conviennent à d'autres chercheurs d'emploi.
    """

    __tablename__ = "profiles"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(Text)
    occupation: Mapped[str | None] = mapped_column(Text)
    is_main: Mapped[bool] = mapped_column(default=False)
    # domain_keywords, domain_only, countries, languages (docs/16 §2-3).
    preferences: Mapped[Any] = mapped_column(JSONB, nullable=False, default=dict)
    news_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ProfileSource(Base):
    """Source d'actualités suivie par un profil ; une source sans abonné actif n'est pas relevée."""

    __tablename__ = "profile_sources"

    user_id: Mapped[int] = account_column()

    profile_id: Mapped[int] = mapped_column(
        ForeignKey("profiles.id", ondelete="CASCADE"), primary_key=True
    )
    source_id: Mapped[int] = mapped_column(
        ForeignKey("news_sources.id", ondelete="CASCADE"), primary_key=True
    )
    active: Mapped[bool] = mapped_column(default=True)


class User(Base):
    """Compte de connexion (docs/18 §1, docs/65) : le premier est l'exploitant, les autres
    sont invités par lui ou demandés depuis la page de connexion (docs/102)."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(Text, unique=True)
    # scrypt$n$r$p$sel$empreinte (base64) : jamais le mot de passe en clair.
    password_hash: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    password_changed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    # Fixé par l'exploitant (docs/65 §4) ; vide : le plafond par défaut d'un compte invité.
    ai_budget_chf: Mapped[Decimal | None] = mapped_column(Numeric(8, 2))
    # La formule (docs/125) : essentiel (gratuite) ou plus ; plus réglée par l'exploitant tant
    # que le paiement n'existe pas.
    plan: Mapped[str] = mapped_column(Text, default="essentiel", server_default="essentiel")
    # Plus payé (docs/125 §6) : jusqu'à cette date ; vide : Plus offert par l'exploitant.
    plan_until: Mapped[date | None] = mapped_column(Date)
    # Résilié : Plus dure jusqu'à `plan_until`, puis Essentiel.
    plan_cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    billing_gateway_id: Mapped[str | None] = mapped_column(Text)
    billing_subscription_id: Mapped[str | None] = mapped_column(Text)
    # Suspendu : plus de connexion ni de tâches, données gardées.
    suspended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Adresse de réception d'un compte invité : boite+code@domaine (docs/65 §3).
    mail_code: Mapped[str | None] = mapped_column(Text, unique=True)
    # Accepté par l'exploitant (docs/102) ; vide : une demande de compte en attente, sans
    # connexion ni tâches. Un compte invité ou créé autrement est accepté d'office.
    approved_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    # Le mot laissé avec la demande, effacé à l'acceptation.
    signup_note: Mapped[str | None] = mapped_column(Text)
    # L'adresse e-mail confirmée par le lien reçu (migration 0100), et quand. Seule adresse où
    # part un lien « Mot de passe oublié » ; vide tant que la personne n'a rien confirmé.
    email_confirmed: Mapped[str | None] = mapped_column(Text)
    email_confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Testeur invité de Get'emAll (docs/140) : seul un compte marqué par l'exploitant peut relier
    # l'app pendant la phase de test.
    getemall_tester: Mapped[bool] = mapped_column(default=False, server_default=text("false"))


class AccountLink(Base):
    """Lien à usage unique (docs/65 §2) : invitation (7 jours), réinitialisation (24 h),
    « Mot de passe oublié » (30 min) ou confirmation de l'adresse (24 h, migration 0100)."""

    __tablename__ = "account_links"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    kind: Mapped[str] = mapped_column(Text)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    token_hash: Mapped[str] = mapped_column(Text, unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Confirmation : l'empreinte de l'adresse à confirmer, jamais l'adresse (migration 0100).
    address_hash: Mapped[str | None] = mapped_column(Text)


class UsageCount(Base):
    """Un total par jour d'un événement : « export_droits » (§72s), « onglet_sans_id » et
    « onglet_refus » (bug 7, migration 0103). Rien d'autre."""

    __tablename__ = "usage_counts"

    day: Mapped[date] = mapped_column(Date, primary_key=True)
    event: Mapped[str] = mapped_column(Text, primary_key=True)
    count: Mapped[int] = mapped_column(Integer, server_default="0")


class PlatformSetting(Base):
    """Réglage de l'installation, commun à tous les comptes (plafond total de l'IA)."""

    __tablename__ = "platform_settings"

    key: Mapped[str] = mapped_column(Text, primary_key=True)
    value: Mapped[Any] = mapped_column(JSONB)


class UserSession(Base):
    """Session ouverte par une connexion ; le cookie porte le jeton, la base son empreinte."""

    __tablename__ = "sessions"

    token_hash: Mapped[str] = mapped_column(Text, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    last_seen_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    user_agent: Mapped[str | None] = mapped_column(Text)


class AlertSearch(Base):
    """Recherche à suivre par une alerte e-mail (docs/20 §1) : des mots et un lieu."""

    __tablename__ = "alert_searches"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    terms: Mapped[str] = mapped_column(Text)
    location: Mapped[str | None] = mapped_column(Text)
    active: Mapped[bool] = mapped_column(default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # Retirée par la personne (Kevin, 17.11) : la ligne reste, en pause et hors de la page, pour
    # que les e-mails que le site envoie encore pour elle soient ignorés (migration 0091).
    removed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class AlertSetup(Base):
    """« J'ai créé l'alerte » : la recherche est suivie sur ce site."""

    __tablename__ = "alert_setups"

    user_id: Mapped[int] = account_column()

    search_id: Mapped[int] = mapped_column(
        ForeignKey("alert_searches.id", ondelete="CASCADE"), primary_key=True
    )
    site: Mapped[str] = mapped_column(Text, primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Interview(Base):
    """Retour d'entretien (docs/23) : déroulé, ressenti, questions, enseignements, suite."""

    __tablename__ = "interviews"
    __table_args__ = (
        CheckConstraint(
            "feeling in ('bien', 'moyen', 'pas_bien')", name="interviews_feeling_values"
        ),
        CheckConstraint(
            "feeling is not null or rating is not null"
            " or (held_at is null and scheduled_at is not null)",
            name="interviews_feeling_or_rating",
        ),
        CheckConstraint("round in ('1', '2', 'final')", name="interviews_round_values"),
    )

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    application_id: Mapped[int] = mapped_column(
        ForeignKey("applications.id", ondelete="CASCADE"), index=True
    )
    kind: Mapped[str | None] = mapped_column(Text)
    held_at: Mapped[date | None] = mapped_column(Date)
    # Un entretien prévu gardé à côté d'un suivant (§72p, 0098) : sa date et son heure, son lieu et
    # son tour, sans `held_at` tant que son point n'est pas fait. Voir `Interview.reviewed`.
    scheduled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    place: Mapped[str | None] = mapped_column(Text)
    round: Mapped[str | None] = mapped_column(Text)
    format: Mapped[str | None] = mapped_column(Text)
    duration: Mapped[str | None] = mapped_column(Text)
    interviewers: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    people_count: Mapped[int | None] = mapped_column(SmallInteger)
    # Note sur 5 du formulaire complet ; facultative depuis « Faire le point » (0097), qui demande
    # seulement le ressenti en trois mots (`feeling`). Au moins l'un des deux.
    rating: Mapped[int | None] = mapped_column(SmallInteger)
    feeling: Mapped[str | None] = mapped_column(Text)
    notes: Mapped[str | None] = mapped_column(Text)
    stress: Mapped[int | None] = mapped_column(SmallInteger)
    interest: Mapped[str | None] = mapped_column(Text)
    outlook: Mapped[str | None] = mapped_column(Text)
    # [{text, difficult}]
    questions: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    salary_asked: Mapped[bool | None]
    salary_answer: Mapped[str | None] = mapped_column(Text)
    went_well: Mapped[str | None] = mapped_column(Text)
    went_badly: Mapped[str | None] = mapped_column(Text)
    to_prepare: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    my_questions: Mapped[str | None] = mapped_column(Text)
    missed_questions: Mapped[str | None] = mapped_column(Text)
    learned: Mapped[str | None] = mapped_column(Text)
    warnings: Mapped[str | None] = mapped_column(Text)
    next_step: Mapped[str | None] = mapped_column(Text)
    next_step_at: Mapped[date | None] = mapped_column(Date)
    thanks: Mapped[str | None] = mapped_column(Text)
    employer_feedback: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    @classmethod
    def reviewed(cls) -> ColumnElement[bool]:
        """Un retour d'entretien, pas un entretien prévu encore sans point (§72p, 0098) : les
        listes de retours, les enseignements et l'assistant ne lisent que ces lignes."""
        return or_(cls.held_at.is_not(None), cls.scheduled_at.is_(None))


class InterviewPractice(Base):
    """Entretien blanc avec l'IA (docs/75) : jamais compté comme un vrai entretien."""

    __tablename__ = "interview_practices"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    # Sans candidature : un entretien type, d'après le profil.
    application_id: Mapped[int | None] = mapped_column(
        ForeignKey("applications.id", ondelete="SET NULL"), index=True
    )
    kind: Mapped[str] = mapped_column(Text)
    tone: Mapped[str] = mapped_column(Text)
    language: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text, default="en_cours")
    # [{role: recruteur|candidat, text, question, relance, skipped}]
    turns: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    feedback: Mapped[Any | None] = mapped_column(JSONB)
    cost_chf: Mapped[Decimal] = mapped_column(Numeric(10, 5), default=Decimal(0))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class ChatConversation(Base):
    """Discussion avec l'assistant (docs/24 §4), gardée 30 jours après la dernière réplique."""

    __tablename__ = "chat_conversations"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )


class ChatMessage(Base):
    """Réplique d'une discussion : texte seulement (les lectures de données ne sont pas gardées)."""

    __tablename__ = "chat_messages"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    conversation_id: Mapped[int] = mapped_column(
        ForeignKey("chat_conversations.id", ondelete="CASCADE"), index=True
    )
    role: Mapped[str] = mapped_column(Text)  # user | assistant
    content: Mapped[str] = mapped_column(Text)
    # Page ouverte au moment de la question (/candidatures/suivi…).
    page: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ChatAction(Base):
    """Action proposée par l'assistant (docs/52) : faite seulement sur confirmation de Kevin.

    `previous` garde l'état d'avant pour « Annuler ».
    """

    __tablename__ = "chat_actions"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    conversation_id: Mapped[int] = mapped_column(
        ForeignKey("chat_conversations.id", ondelete="CASCADE"), index=True
    )
    # offer_status | offer_expiry | application_status
    kind: Mapped[str] = mapped_column(Text)
    target_id: Mapped[int] = mapped_column(BigInteger)
    value: Mapped[str] = mapped_column(Text)
    previous: Mapped[Any] = mapped_column(JSONB)
    label: Mapped[str] = mapped_column(Text)
    # proposed | done | undone | declined | stale
    state: Mapped[str] = mapped_column(Text, server_default="proposed")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class CalendarToken(Base):
    """Abonnement d'agenda (docs/40) : jeton secret révocable ; seule son empreinte est gardée."""

    __tablename__ = "calendar_tokens"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(Text)
    token_hash: Mapped[str] = mapped_column(Text, unique=True)
    # Adresse de la plateforme vue par le navigateur (tunnel, https), pour les liens.
    origin: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    last_used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class ExtensionToken(Base):
    """Jeton de l'extension du navigateur (docs/25 §4) : seule son empreinte est gardée."""

    __tablename__ = "extension_tokens"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(Text)
    token_hash: Mapped[str] = mapped_column(Text, unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    last_used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Jeton de liaison (« Relier ce navigateur ») : à lire dans les 2 minutes, puis effacé à la
    # première utilisation (docs/76 §1).
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class PartnerCode(Base):
    """Code d'autorisation d'une app partenaire (docs/140 §2) : 60 secondes, une seule lecture,
    seule son empreinte est gardée. Lié au PKCE (`code_challenge`) et à l'adresse de retour."""

    __tablename__ = "partner_codes"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    partner: Mapped[str] = mapped_column(Text)
    token_hash: Mapped[str] = mapped_column(Text, unique=True)
    code_challenge: Mapped[str] = mapped_column(Text)
    redirect_uri: Mapped[str] = mapped_column(Text)
    # La case ORP de la page de consentement (données sensibles, docs/140 §3).
    orp: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class PartnerLink(Base):
    """Liaison d'une app partenaire (docs/140 §2) : un identifiant propre à l'app, stable, et le
    jeton de lecture du suivi, dont seule l'empreinte est gardée. Une par compte et par app."""

    __tablename__ = "partner_links"
    __table_args__ = (UniqueConstraint("user_id", "partner", name="partner_links_partner_key"),)

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    partner: Mapped[str] = mapped_column(Text)
    # Tiré au hasard, jamais l'id du compte : l'app ne peut pas recouper deux comptes.
    subject: Mapped[str] = mapped_column(Text)
    token_hash: Mapped[str] = mapped_column(Text, unique=True)
    orp: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    authorized_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    last_used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class OauthLink(Base):
    """Compte Google, Microsoft ou Apple lié à un compte jobA1 (docs/65, complément du
    2026-11-05). Niveau : personnelle (le fournisseur et son identifiant) et coordonnées
    (l'e-mail donné par le fournisseur). Table de connexion : le lien est cherché par une
    fonction avant que le compte soit connu ; un compte ne voit que ses liens."""

    __tablename__ = "oauth_links"
    __table_args__ = (
        UniqueConstraint("provider", "subject", name="oauth_links_subject_key"),
        CheckConstraint(
            "provider in ('google', 'microsoft', 'apple')", name="oauth_links_provider_check"
        ),
    )

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    # google, microsoft ou apple.
    provider: Mapped[str] = mapped_column(Text)
    # L'identifiant stable du compte chez le fournisseur (`sub` du jeton d'identité).
    subject: Mapped[str] = mapped_column(Text)
    # L'e-mail du fournisseur, pour l'afficher dans Compte, Connexions ; chez Apple, il
    # n'arrive qu'à la première connexion (et peut être une adresse relais).
    email: Mapped[str | None] = mapped_column(Text)
    # Vérifié par le fournisseur (`email_verified`) : seul un e-mail vérifié lie un autre
    # fournisseur au même compte. Jamais pour Microsoft, qui ne le garantit pas.
    email_verified: Mapped[bool] = mapped_column(default=False, server_default=text("false"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    last_used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Contact(Base):
    """Prise de contact dans l'entreprise (docs/31 §4) : rattachée à l'offre et/ou à la candidature.
    Le nom de la personne reste ici ; il n'est jamais envoyé à l'IA."""

    __tablename__ = "contacts"

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    offer_id: Mapped[int | None] = mapped_column(
        ForeignKey("offers.id", ondelete="CASCADE"), index=True
    )
    application_id: Mapped[int | None] = mapped_column(
        ForeignKey("applications.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str | None] = mapped_column(Text)
    role: Mapped[str] = mapped_column(Text)  # recruiter | manager | team | alumni | other
    # linkedin_invite | linkedin_message | email | phone | in_person | other
    channel: Mapped[str] = mapped_column(Text)
    contacted_on: Mapped[date] = mapped_column(Date)
    answered_on: Mapped[date | None] = mapped_column(Date)
    note: Mapped[str | None] = mapped_column(Text)
    reminded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Payment(Base):
    """Un paiement de Plus reçu (docs/125 §6) : une transaction Payrexx confirmée."""

    __tablename__ = "payments"
    __table_args__ = (
        UniqueConstraint("user_id", "provider_ref", name="payments_provider_ref_key"),
    )

    user_id: Mapped[int] = account_column()

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    provider_ref: Mapped[str] = mapped_column(Text)
    amount_cents: Mapped[int] = mapped_column()
    currency: Mapped[str] = mapped_column(Text, default="CHF")
    paid_on: Mapped[date] = mapped_column(Date)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
