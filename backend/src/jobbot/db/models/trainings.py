"""Formations et leurs marques."""

from datetime import date, datetime
from typing import Any

from sqlalchemy import (
    BigInteger,
    Date,
    DateTime,
    ForeignKey,
    Text,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from jobbot.db.base import Base
from jobbot.db.models.common import account_column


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
