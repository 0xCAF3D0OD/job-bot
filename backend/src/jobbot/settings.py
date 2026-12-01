"""Configuration : uniquement des variables d'environnement préfixées JOBBOT_.

Chaque secret accepte une variante `_FILE` (chemin d'un fichier qui contient la valeur),
pour les secrets Docker et les Secrets Kubernetes montés en fichier.
"""

import ipaddress
import os
from enum import StrEnum
from pathlib import Path
from typing import Any, Literal

from pydantic import Field, SecretStr, ValidationError, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_PREFIX = "JOBBOT_"

# Variables dont la valeur peut être lue depuis un fichier (JOBBOT_<NOM>_FILE).
SECRET_FIELDS = (
    "database_url",
    "worker_database_url",
    "migrate_database_url",
    "imap_password",
    "guest_imap_password",
    "anthropic_api_key",
    "ntfy_topic",
    "backup_passphrase",
    "payrexx_api_secret",
    "payrexx_webhook_key",
    "getemall_client_secret",
    "oauth_google_client_secret",
    "oauth_microsoft_client_secret",
    "oauth_apple_private_key",
)


class Env(StrEnum):
    DEV = "dev"
    PROD = "prod"


class LogFormat(StrEnum):
    CONSOLE = "console"
    JSON = "json"


class StorageBackend(StrEnum):
    LOCAL = "local"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix=ENV_PREFIX,
        # .env à la racine du dépôt (lancement depuis backend/) ou dans le dossier courant.
        # En production, aucun fichier : seules les variables d'environnement comptent.
        env_file=("../.env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: SecretStr
    # Trois accès à la base (docs/78 §3.1) : l'API par `database_url` (rôle jobbot_app), le
    # worker par le sien (jobbot_worker, qui écrit aussi les tables communes), et
    # `jobbot migrate`, `demo-seed`, `set-password` par celui du propriétaire des tables. Vides :
    # `database_url`, comme avant 0.64.
    worker_database_url: SecretStr | None = None
    migrate_database_url: SecretStr | None = None
    env: Env = Env.DEV
    api_host: str = "127.0.0.1"
    api_port: int = Field(default=8000, ge=1, le=65535)
    worker_http_port: int = Field(default=8001, ge=1, le=65535)
    log_level: str = "INFO"
    log_format: LogFormat | None = None
    scheduler_enabled: bool = True
    storage_backend: StorageBackend = StorageBackend.LOCAL
    storage_path: Path = Path("./data")
    # Sauvegardes (docs/82) : leur dossier (un dossier synchronisé hors de l'ordinateur, de
    # préférence), et la phrase qui les chiffre. Sans phrase, aucune sauvegarde n'est faite.
    backup_path: Path = Path("./sauvegardes")
    backup_passphrase: SecretStr | None = None
    cors_origins: list[str] = Field(default_factory=list)
    version: str = "dev"

    # Collecte des alertes (0.2). Sans utilisateur ni mot de passe, la collecte est inactive.
    imap_host: str = "imap.gmail.com"
    imap_port: int = Field(default=993, ge=1, le=65535)
    imap_user: str = ""
    imap_password: SecretStr | None = None
    imap_folder: str = "INBOX"
    imap_backfill_days: int = Field(default=30, ge=1, le=365)
    # La boîte des invités (docs/113, 0.83.0) : une vraie boîte du domaine des alertes
    # (« alertes@joba1.ch », chez Infomaniak), lue par jobA1 et vidée après chaque copie.
    # L'exploitant n'y reçoit plus les e-mails des invités.
    guest_imap_host: str = "mail.infomaniak.com"
    guest_imap_port: int = Field(default=993, ge=1, le=65535)
    guest_imap_user: str = ""
    guest_imap_password: SecretStr | None = None
    guest_imap_folder: str = "INBOX"
    # Adresse où arrivent les alertes (docs/65 §3) ; vide : celle de la boîte (JOBBOT_IMAP_USER).
    # Un compte invité reçoit à « boite+code@domaine », livré dans la même boîte.
    mail_address: str = ""
    # Domaine des adresses d'alerte des comptes invités (docs/104, 0.79.0) : rempli, un invité
    # reçoit à « nom-code@domaine » (une redirection « catch-all » du domaine vers la boîte) au
    # lieu de « boite+code@… », qui montrait l'adresse de l'exploitant. Vide : comme avant.
    # Une adresse entière (« alertes@joba1.ch », 0.82.3) : sans « catch-all », une seule
    # redirection suffit ; l'invité reçoit à « alertes+nom-code@joba1.ch ».
    alert_domain: str = ""

    # La recherche publique de jobup pour les premières offres (docs/104, 0.80.0). Coupée par
    # défaut depuis la 0.82.4 : les conditions d'utilisation de jobup (déc. 2025, §7)
    # interdisent les robots et l'accès automatisé hors de leurs outils officiels.
    public_search_enabled: bool = False
    # Les premières offres par la recherche web de l'IA (docs/104, « Premières offres par le
    # web ») : intitulé et lien seulement, aucune page d'annonce ouverte, aucune note. Coupée
    # par défaut ; demande une clé d'IA. Sans effet si `public_search_enabled` est allumé.
    web_first_offers_enabled: bool = False

    # Lecture des pages d'offres jobup après la collecte (docs/05). false : désactivée.
    enrich_enabled: bool = True

    # Note et résumé des offres par l'IA (docs/06). Sans clé, aucune note.
    anthropic_api_key: SecretStr | None = None
    llm_model: str = "claude-opus-5"
    # La notation peut prendre un modèle moins cher (docs/125 : une note à ~0,005 $ au lieu de
    # ~0,03 $) ; vide : le modèle principal. À choisir après `jobbot score-compare`.
    llm_score_model: str | None = None
    llm_effort: Literal["low", "medium", "high"] = "low"
    # Rédaction des lettres (docs/08 §6) : plus de soin que la notation.
    llm_writing_effort: Literal["low", "medium", "high"] = "medium"

    # Les e-mails envoyés aux personnes (« Mot de passe oublié », décision du 1.12.2026) :
    # une boîte d'envoi du domaine (« noreply@joba1.ch », chez Infomaniak, avec SPF, DKIM et
    # DMARC). Sans utilisateur ni mot de passe, rien ne part : l'écran ne change pas, et le
    # journal le dit sans adresse ni jeton. Port 465 : TLS direct ; un autre port : STARTTLS.
    smtp_host: str = "mail.infomaniak.com"
    smtp_port: int = Field(default=465, ge=1, le=65535)
    smtp_user: str = ""
    smtp_password: SecretStr | None = None
    # L'expéditeur affiché ; vide : la boîte d'envoi (JOBBOT_SMTP_USER).
    smtp_from: str = ""
    # Le refus des mots de passe fuités (Have I Been Pwned, k-anonyme) : seuls les 5 premiers
    # caractères de l'empreinte SHA-1 partent. Coupé dans les tests (aucun accès réseau).
    pwned_check: bool = True

    # Notifications ntfy (docs/06 §5). Sujet secret : quiconque le connaît lit les messages.
    ntfy_url: str = "https://ntfy.sh"
    ntfy_topic: SecretStr | None = None
    # Adresse de l'interface, pour le lien des notifications.
    public_url: str = "http://localhost:5173"

    # Le paiement de Plus par Payrexx (docs/125 §6). Rien n'est proposé tant que
    # `billing_enabled` n'est pas vrai : à n'activer qu'après la relecture des conditions.
    billing_enabled: bool = False
    payrexx_instance: str | None = None
    payrexx_api_secret: SecretStr | None = None
    # La clé de signature des webhooks (Payrexx, rubrique Webhooks), différente du secret de l'API.
    payrexx_webhook_key: SecretStr | None = None

    # « Se connecter avec jobA1 » depuis Get'emAll (docs/140). Sans secret ni adresse de retour,
    # rien n'est proposé. Les adresses de retour sont fixées ici, par environnement (production,
    # staging, poste de développement) : jamais lues dans la requête.
    getemall_client_secret: SecretStr | None = None
    getemall_redirect_uris: list[str] = Field(default_factory=list)

    # Se connecter avec Google, Microsoft ou Apple (OpenID Connect ; docs/65, complément du
    # 2026-11-05).
    # Un fournisseur n'est proposé que si tout ce qui le concerne est rempli. Les secrets ne
    # vivent que dans l'environnement du serveur (ou leur fichier `_FILE`), jamais dans git.
    oauth_google_client_id: str = ""
    oauth_google_client_secret: SecretStr | None = None
    oauth_microsoft_client_id: str = ""
    oauth_microsoft_client_secret: SecretStr | None = None
    # « common » : comptes personnels et professionnels ; ou l'id d'un seul annuaire.
    oauth_microsoft_tenant: str = "common"
    # Apple : l'identifiant du service (Services ID), de l'équipe, de la clé et la clé .p8.
    oauth_apple_service_id: str = ""
    oauth_apple_team_id: str = ""
    oauth_apple_key_id: str = ""
    oauth_apple_private_key: SecretStr | None = None

    # Connexion (docs/18 §1) : sans session, l'API ne sert que les Actualités.
    # false seulement pour un essai local : toutes les pages redeviennent ouvertes.
    auth_enabled: bool = True
    # Intermédiaires (reverse proxy) dont l'API croit l'en-tête X-Forwarded-For : l'adresse
    # réelle du visiteur sert à limiter les essais de connexion (docs/78 §2). « * » : tous,
    # seulement si l'API n'est joignable que par son intermédiaire (conteneur).
    trusted_proxies: str = "127.0.0.1"

    # Démo publique (docs/72) : installation à part, sans connexion, en lecture seule, sur le
    # compte fictif rempli par `jobbot demo-seed`. Jamais sur une vraie plateforme.
    demo: bool = False
    # Adresse d'une démo en ligne : « La plateforme » propose « Voir la démo » (toute installation).
    demo_url: str | None = None

    @field_validator("backup_path")
    @classmethod
    def _home(cls, value: Path) -> Path:
        # « ~/Library/… » dans .env : le dossier de la personne, pas un dossier nommé « ~ ».
        return value.expanduser()

    @field_validator("worker_database_url", "migrate_database_url", mode="before")
    @classmethod
    def _empty_is_unset(cls, value: object) -> object:
        # Variable laissée vide : l'adresse de l'API.
        return None if value == "" else value

    @field_validator("database_url", "worker_database_url", "migrate_database_url")
    @classmethod
    def _check_database_url(cls, value: SecretStr | None) -> SecretStr | None:
        if value is not None and not value.get_secret_value().startswith("postgresql+psycopg://"):
            raise ValueError("doit commencer par postgresql+psycopg://")
        return value

    @model_validator(mode="after")
    def _derive(self) -> "Settings":
        if self.demo and (self.llm_configured or self.imap_configured or self.ntfy_configured):
            # Une démo publique ne doit ni dépenser d'IA, ni lire une boîte, ni notifier.
            raise ValueError(
                "JOBBOT_DEMO : retirer de cette installation la clé de l'IA, la boîte e-mail "
                "et ntfy"
            )
        if not self.auth_enabled and (self.is_prod or not _loopback(self.api_host)):
            # Sans connexion, toute requête agit au nom de l'exploitant (docs/78 §2).
            raise ValueError(
                "JOBBOT_AUTH_ENABLED=false : seulement pour un essai sur son ordinateur "
                "(JOBBOT_API_HOST=127.0.0.1, JOBBOT_ENV=dev)"
            )
        self.log_level = self.log_level.upper()
        if self.log_format is None:
            self.log_format = LogFormat.JSON if self.env is Env.PROD else LogFormat.CONSOLE
        return self

    @property
    def is_prod(self) -> bool:
        return self.env is Env.PROD

    @property
    def imap_configured(self) -> bool:
        password = self.imap_password.get_secret_value() if self.imap_password else ""
        return bool(self.imap_user.strip() and password)

    @property
    def guest_imap_configured(self) -> bool:
        password = self.guest_imap_password.get_secret_value() if self.guest_imap_password else ""
        return bool(self.guest_imap_user.strip() and password)

    @property
    def backup_configured(self) -> bool:
        phrase = self.backup_passphrase.get_secret_value() if self.backup_passphrase else ""
        return bool(phrase.strip())

    @property
    def billing_ready(self) -> bool:
        return bool(
            self.billing_enabled
            and self.payrexx_instance
            and self.payrexx_api_secret
            and self.payrexx_webhook_key
        )

    @property
    def getemall_ready(self) -> bool:
        secret = (
            self.getemall_client_secret.get_secret_value() if self.getemall_client_secret else ""
        )
        return bool(secret.strip() and self.getemall_redirect_uris)

    @property
    def oauth_providers(self) -> list[str]:
        """Les fournisseurs de connexion configurés, dans l'ordre de la page de connexion."""

        def filled(value: SecretStr | None) -> bool:
            return bool(value and value.get_secret_value().strip())

        ready = {
            "apple": bool(
                self.oauth_apple_service_id.strip()
                and self.oauth_apple_team_id.strip()
                and self.oauth_apple_key_id.strip()
                and filled(self.oauth_apple_private_key)
            ),
            "google": bool(
                self.oauth_google_client_id.strip() and filled(self.oauth_google_client_secret)
            ),
            "microsoft": bool(
                self.oauth_microsoft_client_id.strip()
                and filled(self.oauth_microsoft_client_secret)
                and self.oauth_microsoft_tenant.strip()
            ),
        }
        if self.demo or not self.auth_enabled:
            return []
        return [name for name, ok in ready.items() if ok]

    @property
    def score_model(self) -> str:
        return self.llm_score_model or self.llm_model

    @property
    def llm_configured(self) -> bool:
        key = self.anthropic_api_key.get_secret_value() if self.anthropic_api_key else ""
        return bool(key.strip())

    @property
    def ntfy_configured(self) -> bool:
        topic = self.ntfy_topic.get_secret_value() if self.ntfy_topic else ""
        return bool(topic.strip())

    @property
    def sqlalchemy_url(self) -> str:
        return self.database_url.get_secret_value()

    def url_for(self, access: str) -> str:
        """L'adresse de la base pour l'API (`app`), le worker ou les commandes du propriétaire
        (`admin`)."""
        chosen = {"worker": self.worker_database_url, "admin": self.migrate_database_url}.get(
            access
        )
        return chosen.get_secret_value() if chosen else self.sqlalchemy_url

    @property
    def libpq_url(self) -> str:
        """URL sans le suffixe de pilote SQLAlchemy, pour psycopg et procrastinate."""
        return libpq(self.sqlalchemy_url)


def _loopback(host: str) -> bool:
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return host == "localhost"


def libpq(url: str) -> str:
    return url.replace("postgresql+psycopg://", "postgresql://", 1)


class ConfigError(Exception):
    """Configuration invalide : le message nomme les variables fautives."""


def _values_from_files() -> dict[str, Any]:
    values: dict[str, Any] = {}
    for field in SECRET_FIELDS:
        var = f"{ENV_PREFIX}{field.upper()}_FILE"
        path = os.environ.get(var)
        if not path:
            continue
        try:
            values[field] = Path(path).read_text(encoding="utf-8").strip()
        except OSError as exc:
            raise ConfigError(f"{var} : impossible de lire {path} ({exc.strerror})") from exc
    return values


def load_settings() -> Settings:
    try:
        return Settings(**_values_from_files())
    except ValidationError as exc:
        lines = []
        for err in exc.errors():
            loc = err["loc"]
            name = f"{ENV_PREFIX}{str(loc[0]).upper()}" if loc else "configuration"
            msg = "variable obligatoire absente" if err["type"] == "missing" else err["msg"]
            msg = msg.removeprefix("Value error, ")
            lines.append(f"{name} : {msg}")
        raise ConfigError("\n".join(lines)) from exc
