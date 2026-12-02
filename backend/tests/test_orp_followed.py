"""Sans ORP (Kevin, 1.12, audit de l'onboarding, bug 21) : « Non » à « Es-tu inscrit à l'ORP ? »
cache les blocs ORP ; un objectif ORP réglé les rend."""

from collections.abc import AsyncIterator

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text

from jobbot.api.app import create_app
from jobbot.auth import passwords
from jobbot.db.models import User
from jobbot.runtime import Runtime

from .conftest import admin_engine, make_settings

PASSWORD = "un-mot-de-passe-solide"


@pytest.fixture
async def api() -> AsyncIterator[AsyncClient]:
    runtime = Runtime.create(make_settings(auth_enabled=True))
    async with runtime.sessionmaker.begin() as session:
        session.add(User(username="marc-sans-orp", password_hash=passwords.hash_password(PASSWORD)))
    app = create_app(runtime.settings, runtime)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://localhost") as client:
        await client.post(
            "/api/auth/login", json={"username": "marc-sans-orp", "password": PASSWORD}
        )
        yield client
    async with admin_engine().begin() as conn:
        await conn.execute(text("DELETE FROM users WHERE username = 'marc-sans-orp'"))
    await runtime.dispose()


async def followed(api: AsyncClient) -> tuple[bool, bool]:
    me = (await api.get("/api/auth/me")).json()
    today = (await api.get("/api/today")).json()
    return me["orp_followed"], today["orp_followed"]


async def test_no_orp_hides_it_and_a_target_brings_it_back(api: AsyncClient) -> None:
    # Pas encore répondu : rien ne disparaît.
    assert await followed(api) == (True, True)
    await api.put("/api/welcome", json={"goal": "job"})
    assert await followed(api) == (False, False)
    today = (await api.get("/api/today")).json()
    assert today["orp_due_month"] is None and today["orp_due_date"] is None
    settings = (await api.get("/api/settings")).json()
    response = await api.put("/api/settings", json={**settings, "orp_monthly_target": 10})
    assert response.status_code == 200
    assert await followed(api) == (True, True)
    # Effacer l'objectif, c'est ne plus être inscrit (ligne « Suivi ORP » du profil, 2.12).
    await api.put("/api/settings", json={**settings, "orp_monthly_target": None})
    assert await followed(api) == (False, False)
    # Enregistrer d'autres réglages ne change rien.
    await api.put("/api/settings", json={**settings, "orp_monthly_target": None, "orp_due_day": 6})
    assert await followed(api) == (False, False)
