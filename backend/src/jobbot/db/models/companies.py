"""Entreprises, sites d'emploi et logos."""

from datetime import datetime
from enum import StrEnum
from typing import Any

from sqlalchemy import (
    BigInteger,
    DateTime,
    ForeignKey,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import Mapped, mapped_column

from jobbot.db.base import Base
from jobbot.db.models.common import CURRENT_ACCOUNT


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
    # Couleur vive la plus présente du logo (« #RRGGBB »), « » s'il n'en a pas, None tant qu'elle
    # n'est pas calculée ; teinte le haut de la fiche (logos/color.py, 18.12). Niveau : publique.
    color: Mapped[str | None] = mapped_column(Text)
