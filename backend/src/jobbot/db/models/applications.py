"""Candidatures (0.5) : candidatures, brouillons, affirmations interdites, étapes du compte."""

from datetime import date, datetime
from enum import StrEnum
from typing import Any

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Integer,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from jobbot.db.base import Base
from jobbot.db.models.common import CURRENT_ACCOUNT, account_column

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
