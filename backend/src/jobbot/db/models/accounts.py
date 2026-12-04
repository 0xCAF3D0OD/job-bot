"""Comptes : profil, utilisateurs, sessions, alertes, jetons, partenaires, contacts, paiements."""

from datetime import date, datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from jobbot.db.base import Base
from jobbot.db.models.common import account_column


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
    « onglet_refus » (bug 7, migration 0105). Rien d'autre."""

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
