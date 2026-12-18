"""Notifications et actualités."""

from datetime import datetime

from sqlalchemy import (
    BigInteger,
    DateTime,
    ForeignKey,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from jobbot.db.base import Base
from jobbot.db.models.common import account_column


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
    # Archivée (planches Notifications du 17.12) : hors de la liste et du compteur, gardée 90 jours.
    archived_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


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
