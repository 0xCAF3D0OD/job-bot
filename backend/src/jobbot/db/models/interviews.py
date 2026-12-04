"""Entretiens et entraînements."""

from datetime import date, datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    ColumnElement,
    Date,
    DateTime,
    ForeignKey,
    Numeric,
    SmallInteger,
    Text,
    func,
    or_,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from jobbot.db.base import Base
from jobbot.db.models.common import account_column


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
