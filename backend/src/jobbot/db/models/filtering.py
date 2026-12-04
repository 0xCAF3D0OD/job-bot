"""Prérequis et filtre (0.3)."""

from datetime import datetime
from typing import Any

from sqlalchemy import (
    BigInteger,
    DateTime,
    ForeignKey,
    SmallInteger,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from jobbot.db.base import Base
from jobbot.db.models.common import account_column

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
