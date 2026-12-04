"""Suivi ORP : mois et rendez-vous."""

from datetime import datetime
from typing import Any

from sqlalchemy import (
    BigInteger,
    DateTime,
    Integer,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from jobbot.db.base import Base
from jobbot.db.models.common import account_column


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
