"""L'encart « alerte illisible » de la liste Offres (paquet listes-80 du 18.12 ; Kevin, 18.12,
22 h 31) : seul le nombre d'alertes dont le dernier e-mail, de moins de 7 jours, n'a pas pu
être lu. Données inventées."""

from datetime import UTC, datetime, timedelta

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text, update

from jobbot.api.app import create_app
from jobbot.auth import passwords
from jobbot.db.models import ParseStatus, Search, User
from jobbot.runtime import Runtime

from .conftest import admin_engine, make_settings

NOW = datetime.now(UTC)
GUEST = "alertes-autre"
PASSWORD = "un-mot-de-passe-solide"


@pytest.fixture(autouse=True)
async def empty_searches() -> None:
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE searches, offers, job_runs, llm_calls CASCADE"))


async def _mail(runtime: Runtime, name: str, label: str, days: float, status: ParseStatus) -> None:
    async with runtime.sessionmaker.begin() as session:
        session.add(
            Search(
                source="jobup",
                message_id=f"<{name}@exemple.ch>",
                received_at=NOW - timedelta(days=days),
                subject="Alerte inventée",
                alert_label=label,
                raw_key=f"exemple/{name}.eml",
                parse_status=status,
            )
        )


async def _count(client: AsyncClient) -> int:
    response = await client.get("/api/searches/unreadable")
    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"count"}  # ni adresse, ni objet, ni contenu
    return int(body["count"])


async def test_latest_unreadable_mail_counts(runtime: Runtime, client: AsyncClient) -> None:
    await _mail(runtime, "a1", "DevOps Lausanne", 3, ParseStatus.PARSED)
    await _mail(runtime, "a2", "DevOps Lausanne", 1, ParseStatus.FAILED)
    await _mail(runtime, "b1", "SRE Genève", 2, ParseStatus.UNRECOGNIZED)
    await _mail(runtime, "c1", "Cloud Vaud", 1, ParseStatus.EMPTY)
    assert await _count(client) == 2
    # Ouvrir la page ne change rien.
    assert await _count(client) == 2


async def test_newer_mail_read_clears_the_alert(runtime: Runtime, client: AsyncClient) -> None:
    await _mail(runtime, "a1", "DevOps Lausanne", 2, ParseStatus.FAILED)
    await _mail(runtime, "a2", "DevOps Lausanne", 1, ParseStatus.PARSED)
    assert await _count(client) == 0


async def test_after_seven_days_the_alert_no_longer_counts(
    runtime: Runtime, client: AsyncClient
) -> None:
    await _mail(runtime, "a1", "DevOps Lausanne", 8, ParseStatus.FAILED)
    await _mail(runtime, "b1", "SRE Genève", 6.5, ParseStatus.FAILED)
    assert await _count(client) == 1


async def test_problem_solved_clears_the_alert(runtime: Runtime, client: AsyncClient) -> None:
    await _mail(runtime, "a1", "DevOps Lausanne", 1, ParseStatus.FAILED)
    await _mail(runtime, "b1", "SRE Genève", 1, ParseStatus.UNRECOGNIZED)
    assert await _count(client) == 2
    async with runtime.sessionmaker.begin() as session:
        # Relecture réussie pour l'une ; l'autre n'est plus suivie (alerte retirée).
        await session.execute(
            update(Search)
            .where(Search.message_id == "<a1@exemple.ch>")
            .values(parse_status="parsed")
        )
        await session.execute(
            update(Search).where(Search.message_id == "<b1@exemple.ch>").values(kind="stopped")
        )
    assert await _count(client) == 0


async def test_second_account_sees_nothing(runtime: Runtime, client: AsyncClient) -> None:
    """C-4 : un autre compte, connecté, ne compte pas les alertes du premier."""
    await _mail(runtime, "a1", "DevOps Lausanne", 1, ParseStatus.FAILED)
    secured = Runtime.create(make_settings(auth_enabled=True))
    async with secured.sessionmaker.begin() as session:
        session.add(User(username=GUEST, password_hash=passwords.hash_password(PASSWORD)))
    try:
        app = create_app(secured.settings, secured)
        async with AsyncClient(
            transport=ASGITransport(app=app), base_url="http://localhost"
        ) as api:
            login = {"username": GUEST, "password": PASSWORD}
            assert (await api.post("/api/auth/login", json=login)).status_code == 204
            assert await _count(api) == 0
    finally:
        async with secured.engine.begin() as conn:
            await conn.execute(text("DELETE FROM users WHERE username = :u"), {"u": GUEST})
        await secured.dispose()
    assert await _count(client) == 1
