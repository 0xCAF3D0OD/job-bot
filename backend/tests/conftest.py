"""Les tests utilisent une vraie base PostgreSQL, distincte de celle de développement.

URL : JOBBOT_TEST_DATABASE_URL, par défaut la base locale `jobbot_test` (créée par `make setup`).
Le schéma public est recréé au début de la session, puis les migrations sont appliquées.
"""

import os
import tempfile
from collections.abc import AsyncIterator, Iterator
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import create_engine, text
from sqlalchemy.ext.asyncio import AsyncEngine, create_async_engine
from sqlalchemy.pool import NullPool

from jobbot import accounts
from jobbot.api.app import create_app
from jobbot.api.routes import trainings as trainings_routes
from jobbot.auth import tabs
from jobbot.db.schema import upgrade
from jobbot.rhythm import service as rhythm
from jobbot.runtime import Runtime
from jobbot.settings import Settings

TEST_DATABASE_URL = os.environ.get(
    "JOBBOT_TEST_DATABASE_URL", "postgresql+psycopg://localhost:5432/jobbot_test"
)
UNREACHABLE_DATABASE_URL = "postgresql+psycopg://jobbot@127.0.0.1:1/jobbot"


def admin_engine() -> AsyncEngine:
    """Le propriétaire des tables, pour vider les tables entre deux tests (TRUNCATE) : l'API
    n'en a plus le droit (docs/78 §3.1). Sans réserve de connexions, valable dans chaque
    boucle d'événements."""
    return create_async_engine(TEST_DATABASE_URL, poolclass=NullPool)


# Les sauvegardes et la liste des comptes supprimés des tests : jamais dans le dépôt.
TEST_BACKUP_PATH = Path(tempfile.mkdtemp(prefix="jobbot-test-sauvegardes-"))


def make_settings(**overrides: object) -> Settings:
    """Configuration de test, indépendante du .env du poste (boîte IMAP comprise)."""
    values: dict[str, object] = {
        "database_url": TEST_DATABASE_URL,
        "version": "test",
        "imap_user": "",
        "imap_password": None,
        "enrich_enabled": False,  # aucun accès réseau réel depuis les tests
        "anthropic_api_key": None,  # aucun appel à l'IA réelle depuis les tests
        "ntfy_topic": None,  # aucune notification réelle depuis les tests
        "smtp_user": "",  # aucun e-mail réel depuis les tests
        "smtp_password": None,
        "pwned_check": False,  # aucun appel à Have I Been Pwned depuis les tests
        "auth_enabled": False,  # la connexion a ses propres tests (test_auth.py)
        "backup_path": TEST_BACKUP_PATH,
        "_env_file": None,
    }
    values.update(overrides)
    return Settings(**values)  # type: ignore[arg-type]


@pytest.fixture(scope="session")
def settings() -> Settings:
    return make_settings()


@pytest.fixture(scope="session", autouse=True)
def migrated_database(settings: Settings) -> Iterator[None]:
    engine = create_engine(settings.sqlalchemy_url)
    with engine.begin() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))
    engine.dispose()
    upgrade(settings)
    yield


# Un mardi à 10 h, heure suisse : un jour de recherche, après l'heure du message des offres
# (docs/86). Sans cela, les notifications dépendraient du jour où les tests tournent.
RHYTHM_NOW = datetime(2026, 10, 20, 10, 0, tzinfo=ZoneInfo("Europe/Zurich"))


@pytest.fixture(autouse=True)
def rhythm_clock(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(rhythm, "now", lambda: RHYTHM_NOW)


@pytest.fixture(autouse=True)
def tab_header_optional(monkeypatch: pytest.MonkeyPatch) -> None:
    """Les tests écrivent sans l'en-tête X-JobA1-Compte : l'exception reste ouverte pour eux, quelle
    que soit la date du jour (bug 7). test_onglets.py règle lui-même la date de fin."""
    monkeypatch.setattr(tabs, "REQUIRED_FROM", date.max)
    # Plusieurs tests vident platform_settings : le sel de la migration 0105 est fixé ici.
    monkeypatch.setattr(tabs, "_salt", "sel-des-tests")


@pytest.fixture(autouse=True)
def catalog_resync() -> None:
    """Un test qui vide la table des formations ne laisse pas les suivants sans catalogue."""
    trainings_routes._synced = False


@pytest.fixture(scope="session")
async def runtime(settings: Settings) -> AsyncIterator[Runtime]:
    rt = Runtime.create(settings)
    yield rt
    await rt.dispose()


@pytest.fixture(autouse=True)
async def account(runtime: Runtime) -> AsyncIterator[int]:
    """Chaque test agit au nom de l'exploitant (docs/65), comme l'API sans connexion."""
    async with runtime.sessionmaker.begin() as session:
        owner = await accounts.owner_id(session)
    accounts.set_current(owner)
    yield owner
    accounts.set_current(None)


@pytest.fixture
async def client(settings: Settings, runtime: Runtime) -> AsyncIterator[AsyncClient]:
    app = create_app(settings, runtime)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


@pytest.fixture
async def clean_job_runs(runtime: Runtime) -> None:
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE job_runs CASCADE"))


@pytest.fixture
async def offline_client() -> AsyncIterator[AsyncClient]:
    """API dont la base est injoignable."""
    settings = make_settings(database_url=UNREACHABLE_DATABASE_URL)
    runtime = Runtime.create(settings)
    app = create_app(settings, runtime)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c
    await runtime.dispose()


@pytest.fixture(autouse=True)
def no_registry_network(monkeypatch: pytest.MonkeyPatch) -> list[str]:
    """Aucun appel au registre IDE pendant les tests ; les noms cherchés sont notés."""
    from jobbot.registry import service as registry_service
    from jobbot.registry import uid

    searched: list[str] = []

    async def fake_search(name: str) -> list[uid.RegistryCompany]:
        searched.append(name)
        return []

    async def no_sleep(_seconds: float) -> None:
        return None

    monkeypatch.setattr(uid, "search", fake_search)
    monkeypatch.setattr(registry_service, "sleep", no_sleep)
    return searched


@pytest.fixture(autouse=True)
def no_logo_network(monkeypatch: pytest.MonkeyPatch) -> None:
    """Aucun téléchargement de logo pendant les tests (un test peut remplacer _get)."""
    from jobbot.logos import service as logos

    async def refuse(*_args: object, **_kwargs: object) -> tuple[bytes, str]:
        raise logos.Refused("réseau coupé pendant les tests")

    async def no_sleep(_seconds: float) -> None:
        return None

    monkeypatch.setattr(logos, "_get", refuse)
    monkeypatch.setattr(logos, "sleep", no_sleep)
