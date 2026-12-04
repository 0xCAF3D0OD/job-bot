"""Documents et blocs de profil (0.3), état de la lecture complète d'une offre."""

from datetime import datetime
from enum import StrEnum
from typing import Any

from sqlalchemy import (
    BigInteger,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    SmallInteger,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import Mapped, mapped_column

from jobbot.db.base import Base
from jobbot.db.models.common import account_column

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
