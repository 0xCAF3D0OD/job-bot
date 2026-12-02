"""Un onglet resté sur un autre compte n'écrit jamais dans le compte connecté (bug 7 de l'audit du
1.12 ; décision de Kevin du 2.12, docs/decisions/2026-12-02-1120-signal-onglets.md, point A).

Léa se connecte, puis Antonio se connecte dans un autre onglet du même navigateur : le cookie est
désormais celui d'Antonio. L'onglet de Léa envoie encore l'identifiant de Léa : 409, rien n'est
écrit chez Antonio. Les totaux du jour ne gardent rien des comptes."""

from collections.abc import AsyncIterator
from datetime import date

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text

from jobbot.api.app import create_app
from jobbot.auth import passwords, tabs
from jobbot.db.models import User
from jobbot.runtime import Runtime

from .conftest import admin_engine, make_settings

PASSWORD = "un-mot-de-passe-solide"
NAMES = ("lea-onglets", "antonio-onglets")


@pytest.fixture
async def browser() -> AsyncIterator[AsyncClient]:
    runtime = Runtime.create(make_settings(auth_enabled=True))
    async with runtime.sessionmaker.begin() as session:
        for name in NAMES:
            session.add(User(username=name, password_hash=passwords.hash_password(PASSWORD)))
    async with admin_engine().begin() as conn:
        await conn.execute(
            text("DELETE FROM usage_counts WHERE event IN ('onglet_sans_id', 'onglet_refus')")
        )
    app = create_app(runtime.settings, runtime)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://localhost") as client:
        yield client
    async with admin_engine().begin() as conn:
        await conn.execute(
            text("DELETE FROM users WHERE username IN ('lea-onglets', 'antonio-onglets')")
        )
    await runtime.dispose()


async def login(browser: AsyncClient, name: str) -> str:
    response = await browser.post("/api/auth/login", json={"username": name, "password": PASSWORD})
    assert response.status_code == 204
    tag = (await browser.get("/api/auth/me")).json()["account_tag"]
    assert isinstance(tag, str) and len(tag) == 24
    return str(tag)


async def counts() -> dict[str, int]:
    async with admin_engine().begin() as conn:
        rows = await conn.execute(
            text(
                "SELECT event, count FROM usage_counts"
                " WHERE event IN ('onglet_sans_id', 'onglet_refus')"
            )
        )
        return {str(event): int(total) for event, total in rows}


async def target(browser: AsyncClient) -> object:
    return (await browser.get("/api/settings")).json()["orp_monthly_target"]


async def test_lea_tab_never_writes_into_antonio(browser: AsyncClient) -> None:
    lea = await login(browser, "lea-onglets")
    settings = (await browser.get("/api/settings")).json()
    antonio = await login(browser, "antonio-onglets")
    assert lea != antonio
    # L'identifiant ne dit rien du compte : ni son numéro, ni son nom.
    assert "lea" not in lea and "antonio" not in antonio

    # L'onglet de Léa enregistre « 10 recherches par mois » : refusé, rien chez Antonio.
    body = {**settings, "orp_monthly_target": 10}
    refused = await browser.put("/api/settings", json=body, headers={"X-JobA1-Compte": lea})
    assert refused.status_code == 409
    assert refused.json() == {"detail": "compte_change"}
    assert await target(browser) is None

    # L'onglet d'Antonio, avec son identifiant : enregistré chez lui.
    saved = await browser.put("/api/settings", json=body, headers={"X-JobA1-Compte": antonio})
    assert saved.status_code == 200
    assert await target(browser) == 10

    # Léa, de retour : son compte n'a pas reçu l'écriture refusée.
    await login(browser, "lea-onglets")
    assert await target(browser) is None
    assert await counts() == {"onglet_refus": 1}


async def test_missing_id_passes_until_the_end_date(
    browser: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    await login(browser, "lea-onglets")
    settings = (await browser.get("/api/settings")).json()
    monkeypatch.setattr(tabs, "REQUIRED_FROM", date(2999, 1, 1))
    assert (await browser.put("/api/settings", json=settings)).status_code == 200
    assert await counts() == {"onglet_sans_id": 1}


async def test_missing_id_after_the_end_date_is_refused(
    browser: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    lea = await login(browser, "lea-onglets")
    settings = (await browser.get("/api/settings")).json()
    monkeypatch.setattr(tabs, "REQUIRED_FROM", date(2000, 1, 1))
    body = {**settings, "orp_monthly_target": 10}
    refused = await browser.put("/api/settings", json=body)
    assert refused.status_code == 409
    assert await target(browser) is None
    assert await counts() == {"onglet_sans_id": 1, "onglet_refus": 1}
    # Avec l'identifiant, l'écriture passe ; la connexion et la déconnexion n'en demandent pas.
    ok = await browser.put("/api/settings", json=body, headers={"X-JobA1-Compte": lea})
    assert ok.status_code == 200
    assert (await browser.post("/api/auth/logout")).status_code in (200, 204)
