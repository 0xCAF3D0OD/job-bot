"""Connexion (docs/18 §1) : comptes, sessions, routes réservées, essais limités, CSRF."""

from collections.abc import AsyncIterator, MutableMapping
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select, text, update
from structlog.testing import capture_logs

from jobbot import __main__ as cli
from jobbot.api.app import create_app
from jobbot.api.routes import auth as auth_routes
from jobbot.auth import passwords, service
from jobbot.auth.middleware import cross_site, is_public, secure_cookie
from jobbot.cli import comptes
from jobbot.db.models import User, UserSession
from jobbot.runtime import Runtime

from .conftest import admin_engine, make_settings

PASSWORD = "un-mot-de-passe-de-test"


@pytest.fixture
async def rt() -> AsyncIterator[Runtime]:
    runtime = Runtime.create(make_settings(auth_enabled=True))
    auth_routes.throttle.failures.clear()
    await reset_accounts(runtime)
    yield runtime
    await reset_accounts(runtime)
    await runtime.dispose()


async def reset_accounts(runtime: Runtime) -> None:
    """Aucun compte utilisable : seul reste celui de l'exploitant, sans mot de passe (docs/65),
    qui garde les données des autres tests."""
    async with admin_engine().begin() as conn:
        await conn.execute(text("DELETE FROM users WHERE id <> (SELECT min(id) FROM users)"))
        await conn.execute(text("TRUNCATE sessions"))
        await conn.execute(text("UPDATE users SET username = 'proprietaire', password_hash = '!'"))


async def add_user(rt: Runtime, username: str = "camille") -> None:
    async with rt.sessionmaker.begin() as session:
        session.add(User(username=username, password_hash=passwords.hash_password(PASSWORD)))


def client(rt: Runtime) -> AsyncClient:
    app = create_app(rt.settings, rt)
    # « localhost » : cookie sans l'attribut Secure, renvoyé en HTTP par le client de test.
    return AsyncClient(transport=ASGITransport(app=app), base_url="http://localhost")


def test_passwords() -> None:
    stored = passwords.hash_password(PASSWORD)
    assert stored.startswith("scrypt$") and PASSWORD not in stored
    assert passwords.verify_password(PASSWORD, stored)
    assert not passwords.verify_password("autre chose", stored)
    assert not passwords.verify_password(PASSWORD, "n'importe quoi")
    assert passwords.hash_password(PASSWORD) != stored  # sel aléatoire
    assert passwords.check_strength("court") and passwords.check_strength(" espace-au-debut")
    assert passwords.check_strength(PASSWORD) is None


def test_rules() -> None:
    # « Mon domaine » n'est pas public ; « Tes données » et la connexion, si.
    assert not is_public("GET", "/api/news/preferences") and not is_public("GET", "/api/offers")
    assert is_public("GET", "/api/privacy") and not is_public("PUT", "/api/privacy")
    assert is_public("POST", "/api/auth/login")
    assert cross_site("POST", {"sec-fetch-site": "cross-site"})
    assert not cross_site("POST", {"sec-fetch-site": "same-origin"})
    assert not cross_site("GET", {"sec-fetch-site": "cross-site"})
    assert cross_site("POST", {"origin": "https://piege.example", "host": "jobbot.example"})
    assert not cross_site("POST", {"origin": "https://jobbot.example", "host": "jobbot.example"})
    assert not cross_site("POST", {})
    assert not secure_cookie({"host": "localhost:5173"})
    assert secure_cookie({"host": "abc.devtunnels.ms"})


def test_fifteen_characters() -> None:
    """15 caractères au moins pour tout nouveau mot de passe (décision de Kevin du 1.12.2026)."""
    assert passwords.check_strength("a" * 14) == "au moins 15 caractères"
    assert passwords.check_strength("a" * 15) is None


async def test_older_short_password_still_logs_in(rt: Runtime) -> None:
    """Un mot de passe de 12 caractères choisi avant reste valable jusqu'au prochain changement."""
    old = "douze-signes"
    async with rt.sessionmaker.begin() as session:
        session.add(User(username="camille", password_hash=passwords.hash_password(old)))
    async with client(rt) as api:
        response = await api.post("/api/auth/login", json={"username": "camille", "password": old})
        assert response.status_code == 204


def _mentions(logs: list[MutableMapping[str, Any]], word: str) -> list[MutableMapping[str, Any]]:
    return [entry for entry in logs if any(word in str(v) for v in entry.values())]


async def test_login_logs_never_hold_the_username(rt: Runtime) -> None:
    """Décision de Kevin du 2.12.2026 : un journal de connexion garde le numéro du compte (et
    l'adresse IP, pour protéger les connexions), jamais l'identifiant, même tapé de travers."""
    await add_user(rt, "camille-journal")
    async with rt.sessionmaker() as session:
        camille = await session.scalar(select(User.id).where(User.username == "camille-journal"))
    async with client(rt) as api:
        with capture_logs() as logs:
            ok = await api.post(
                "/api/auth/login", json={"username": "camille-journal", "password": PASSWORD}
            )
            wrong = await api.post(
                "/api/auth/login", json={"username": "camille-journal", "password": "pas-le-bon"}
            )
            unknown = await api.post(
                "/api/auth/login", json={"username": "inconnu-journal", "password": PASSWORD}
            )
    assert ok.status_code == 204 and wrong.status_code == unknown.status_code == 401
    assert not _mentions(logs, "camille-journal")
    assert not _mentions(logs, "inconnu-journal")
    events = [(e["event"], e.get("account")) for e in logs if str(e["event"]).startswith("login")]
    assert events == [
        ("login_succeeded", camille),
        ("login_failed", camille),
        ("login_failed", None),
    ]


async def test_pages_reserved_until_login(rt: Runtime) -> None:
    async with client(rt) as api:
        me = (await api.get("/api/auth/me")).json()
        assert me == {
            "authenticated": False,
            "username": None,
            "setup_needed": True,
            "auth_enabled": True,
            "is_owner": False,
            "welcome": "done",
            "orp_followed": True,
            "account_tag": None,
            "demo": False,
            "demo_url": None,
        }
        assert (
            await api.post("/api/auth/login", json={"username": "x", "password": "y"})
        ).status_code == 409
        await add_user(rt)
        assert (await api.get("/api/auth/me")).json()["setup_needed"] is False
        # Réservé : offres, candidatures, ORP, formations, profils, réglages, modifications.
        for path in (
            "/api/offers",
            "/api/applications",
            "/api/orp",
            "/api/trainings",
            "/api/profiles",
            "/api/settings",
            "/api/inbox",
        ):
            assert (await api.get(path)).status_code == 401, path
        assert (await api.post("/api/inbox/read-all")).status_code == 401
        assert (await api.get("/api/news/preferences")).status_code == 401
        # Ouvert : les mentions de « Tes données ».
        assert (await api.get("/api/privacy")).status_code == 200
        # Ouvert : le compteur de l'export « Tes droits » (§72s), envoyé sans cookie ; la page
        # elle-même reste réservée.
        assert (await api.post("/api/droits/export")).status_code == 204
        assert (await api.get("/api/droits")).status_code == 401
        assert (await api.post("/api/droits/situation")).status_code == 401

        bad = await api.post("/api/auth/login", json={"username": "camille", "password": "faux"})
        assert bad.status_code == 401
        good = await api.post(
            "/api/auth/login", json={"username": " Camille ", "password": PASSWORD}
        )
        assert good.status_code == 204
        cookie = good.headers["set-cookie"]
        assert "HttpOnly" in cookie and "SameSite=Lax" in cookie and "Max-Age=2592000" in cookie
        assert "Secure" not in cookie  # localhost
        assert (await api.get("/api/auth/me")).json()["username"] == "camille"
        orp = await api.get("/api/orp")
        assert orp.status_code == 200
        # Rien du compte ne reste dans le cache du navigateur (incident du 2026-11-09).
        assert orp.headers["cache-control"] == "no-store"
        assert (await api.get("/api/applications")).headers["cache-control"] == "no-store"

        assert (await api.post("/api/auth/logout")).status_code == 204
        refused = await api.get("/api/orp")
        assert refused.status_code == 401
        assert refused.headers["cache-control"] == "no-store"
        assert "candidatures" not in refused.text.lower()
        assert (await api.get("/api/applications")).status_code == 401
    async with rt.sessionmaker() as session:
        assert list(await session.scalars(select(UserSession))) == []


async def test_sessions_expire_renew_and_close(rt: Runtime) -> None:
    await add_user(rt)
    async with client(rt) as api, client(rt) as other:
        for c in (api, other):
            await c.post("/api/auth/login", json={"username": "camille", "password": PASSWORD})
        # Session vieille de deux jours : prolongée, cookie renvoyé.
        async with rt.sessionmaker.begin() as session:
            await session.execute(
                update(UserSession).values(last_seen_at=datetime.now(UTC) - timedelta(days=2))
            )
        renewed = await api.get("/api/orp")
        assert renewed.status_code == 200 and "set-cookie" in renewed.headers
        assert "set-cookie" not in (await api.get("/api/orp")).headers
        # « Se déconnecter partout » ferme aussi l'autre navigateur.
        assert (await api.post("/api/auth/logout-all")).status_code == 204
        assert (await other.get("/api/orp")).status_code == 401
        assert (await api.post("/api/auth/logout-all")).status_code == 401
        # Session expirée : refusée et effacée.
        await other.post("/api/auth/login", json={"username": "camille", "password": PASSWORD})
        async with rt.sessionmaker.begin() as session:
            await session.execute(update(UserSession).values(expires_at=datetime.now(UTC)))
        assert (await other.get("/api/orp")).status_code == 401
    async with rt.sessionmaker() as session:
        assert list(await session.scalars(select(UserSession))) == []


async def test_attempts_are_throttled(rt: Runtime) -> None:
    await add_user(rt)
    async with client(rt) as api:
        for _ in range(service.FREE_ATTEMPTS):
            r = await api.post("/api/auth/login", json={"username": "camille", "password": "faux"})
            assert r.status_code == 401
        blocked = await api.post(
            "/api/auth/login", json={"username": "camille", "password": PASSWORD}
        )
        assert blocked.status_code == 429 and int(blocked.headers["retry-after"]) >= 1


async def test_cross_site_changes_refused(rt: Runtime) -> None:
    await add_user(rt)
    async with client(rt) as api:
        await api.post("/api/auth/login", json={"username": "camille", "password": PASSWORD})
        refused = await api.post("/api/inbox/read-all", headers={"Sec-Fetch-Site": "cross-site"})
        assert refused.status_code == 403
        assert (
            await api.post("/api/inbox/read-all", headers={"Sec-Fetch-Site": "same-origin"})
        ).status_code == 200


async def test_auth_disabled_opens_everything(runtime: Runtime) -> None:
    app = create_app(runtime.settings, runtime)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://localhost") as api:
        assert (await api.get("/api/orp")).status_code == 200
        assert (await api.get("/api/auth/me")).json()["auth_enabled"] is False


def test_set_password_command(
    rt: Runtime, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    answers = iter([PASSWORD, PASSWORD])
    monkeypatch.setattr(comptes, "cli_settings", lambda: rt.settings)
    monkeypatch.setattr("builtins.input", lambda _prompt: "camille")
    monkeypatch.setattr("getpass.getpass", lambda _prompt: next(answers))
    assert cli.main(["set-password"]) == 0
    output = capsys.readouterr().out
    assert "Compte créé pour « camille »" in output and PASSWORD not in output

    monkeypatch.setattr("getpass.getpass", lambda _prompt: "court")
    assert cli.main(["set-password"]) == 1
    assert "au moins 15 caractères" in capsys.readouterr().err
