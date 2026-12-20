"""« Mot de passe oublié » (décision de Kevin du 1.12.2026) : même réponse dans tous les cas,
lien de 30 minutes à usage unique enregistré haché, limites de demandes, règle du nouveau mot
de passe, sessions fermées, ni jeton ni adresse dans les journaux."""

from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta
from typing import Any

import httpx
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select, text, update
from structlog.testing import capture_logs

from jobbot.api.app import create_app
from jobbot.api.routes import auth as auth_routes
from jobbot.auth import passwords, service
from jobbot.db.models import AccountLink, User, UserSession
from jobbot.mail import send as mail
from jobbot.runtime import Runtime

from .conftest import admin_engine, make_settings

OLD = "un-ancien-mot-de-passe"
NEW = "un-nouveau-mot-de-passe-long"
ADDRESS = "camille@exemple.ch"


async def reset_accounts() -> None:
    async with admin_engine().begin() as conn:
        await conn.execute(text("DELETE FROM users WHERE id <> (SELECT min(id) FROM users)"))
        await conn.execute(text("TRUNCATE sessions, account_links"))
        await conn.execute(text("UPDATE users SET username = 'proprietaire', password_hash = '!'"))


@pytest.fixture
async def rt() -> AsyncIterator[Runtime]:
    runtime = Runtime.create(make_settings(auth_enabled=True))
    auth_routes.forgot_login_limit.hits.clear()
    auth_routes.forgot_ip_limit.hits.clear()
    await reset_accounts()
    async with runtime.sessionmaker.begin() as session:
        session.add(User(username="camille", password_hash=passwords.hash_password(OLD)))
    yield runtime
    await reset_accounts()
    await runtime.dispose()


@pytest.fixture
async def sent(rt: Runtime, monkeypatch: pytest.MonkeyPatch) -> list[dict[str, Any]]:
    """camille a confirmé son adresse, et les e-mails sont gardés au lieu de partir."""
    outbox: list[dict[str, Any]] = []

    async def fake_send(settings: Any, to: str, subject: str, text: str, *, kind: str) -> bool:
        outbox.append({"to": to, "subject": subject, "text": text, "kind": kind})
        return True

    monkeypatch.setattr(mail, "send", fake_send)
    async with admin_engine().begin() as conn:
        await conn.execute(
            text(
                "UPDATE users SET email_confirmed = :a, email_confirmed_at = now() "
                "WHERE username = 'camille'"
            ),
            {"a": ADDRESS},
        )
    return outbox


def client(rt: Runtime) -> AsyncClient:
    app = create_app(rt.settings, rt)
    return AsyncClient(transport=ASGITransport(app=app), base_url="http://localhost")


def token_of(message: dict[str, Any]) -> str:
    url = next(line for line in message["text"].splitlines() if "/nouveau-mot-de-passe/" in line)
    return str(url.rsplit("/", 1)[1])


async def forgot_links(rt: Runtime) -> list[AccountLink]:
    async with admin_engine().connect() as conn:
        rows = await conn.execute(text("SELECT * FROM account_links WHERE kind = 'forgot'"))
        return [AccountLink(**row._mapping) for row in rows]


def test_new_password_rule() -> None:
    assert passwords.check_new("a" * 14) == "mot_de_passe_court"
    assert passwords.check_new("quinze-car-ok!!") is None
    assert passwords.check_new("x" * 201) and passwords.check_new(" " + "a" * 20)
    # Aucune règle de composition : des minuscules seules suffisent.
    assert passwords.check_new("abcdefghijklmnopq") is None


async def test_pwned_check_sends_only_a_prefix() -> None:
    digest = "5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8"  # SHA-1 de « password »
    seen: list[httpx.Request] = []

    def answer(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(200, text=f"0000000000000000000000000000000000A:0\r\n{digest[5:]}:42")

    async with httpx.AsyncClient(transport=httpx.MockTransport(answer)) as c:
        assert await passwords.is_pwned("password", c)
        assert not await passwords.is_pwned("une-phrase-que-personne-n-a", c)
    assert seen[0].url.path.endswith("/range/5BAA6") and seen[0].headers["add-padding"] == "true"
    assert seen[0].url.path == "/range/5BAA6" and not seen[0].content

    def down(request: httpx.Request) -> httpx.Response:
        return httpx.Response(503)

    with capture_logs() as logs:
        async with httpx.AsyncClient(transport=httpx.MockTransport(down)) as c:
            assert not await passwords.is_pwned("password", c)
    assert logs[-1]["event"] == "pwned_check_unavailable"


async def test_mail_without_smtp_logs_without_address(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = make_settings()
    with capture_logs() as logs:
        assert not await mail.send(settings, ADDRESS, "Sujet", "Texte", kind="password_forgot")
    assert logs == [
        {"event": "mail_not_configured", "kind": "password_forgot", "log_level": "warning"}
    ]

    configured = make_settings(smtp_user="noreply@joba1.ch", smtp_password="secret")
    delivered: list[Any] = []
    monkeypatch.setattr(mail, "_deliver", lambda s, msg: delivered.append(msg))
    with capture_logs() as logs:
        assert await mail.send(configured, ADDRESS, "Sujet", "Texte", kind="password_forgot")
    msg = delivered[0]
    assert msg["To"] == ADDRESS and msg["From"] == "jobA1 <noreply@joba1.ch>"
    assert msg["Message-ID"].endswith("@joba1.ch>") and msg["Auto-Submitted"] == "auto-generated"
    assert ADDRESS not in repr(logs)


async def test_same_answer_whether_the_account_exists_or_not(
    rt: Runtime, sent: list[dict[str, Any]]
) -> None:
    async with client(rt) as api:
        with capture_logs() as logs:
            answers = [
                await api.post("/api/auth/password/forgot", json={"login": login})
                for login in ("camille", "personne", "proprietaire", "inconnu@exemple.ch")
            ]
    assert {(r.status_code, r.content) for r in answers} == {(204, b"")}
    # Seule camille a une adresse confirmée.
    assert len(sent) == 1 and sent[0]["to"] == ADDRESS and sent[0]["kind"] == "password_forgot"
    assert "« camille »" in sent[0]["text"] and "30 minutes" in sent[0]["text"]
    token = token_of(sent[0])
    assert token not in repr(logs) and ADDRESS not in repr(logs)
    [link] = await forgot_links(rt)
    assert link.token_hash == service.token_hash(token) and token not in link.token_hash
    assert timedelta(minutes=29) < link.expires_at - link.created_at <= timedelta(minutes=30)


async def test_confirmed_address_finds_the_account(rt: Runtime, sent: list[dict[str, Any]]) -> None:
    async with client(rt) as api:
        r = await api.post("/api/auth/password/forgot", json={"login": " Camille@Exemple.CH "})
    assert r.status_code == 204 and [m["to"] for m in sent] == [ADDRESS]
    assert "« camille »" in sent[0]["text"]


async def test_unconfirmed_address_gets_nothing(rt: Runtime, sent: list[dict[str, Any]]) -> None:
    async with admin_engine().begin() as conn:
        await conn.execute(text("UPDATE users SET email_confirmed = NULL"))
    async with client(rt) as api:
        for login in ("camille", ADDRESS):
            assert (
                await api.post("/api/auth/password/forgot", json={"login": login})
            ).status_code == 204
    assert sent == [] and await forgot_links(rt) == []


async def test_requests_are_limited(rt: Runtime, sent: list[dict[str, Any]]) -> None:
    async with client(rt) as api:
        for _ in range(4):
            r = await api.post("/api/auth/password/forgot", json={"login": " Camille "})
            assert r.status_code == 204
        # Une nouvelle demande remplace le lien précédent : un seul reste valable.
        assert len(sent) == 3 and len(await forgot_links(rt)) == 1
        for n in range(7):
            await api.post("/api/auth/password/forgot", json={"login": f"inconnu-{n}"})
        # 3 + 7 = 10 demandes depuis cette adresse IP : la suivante ne fait plus rien.
        auth_routes.forgot_login_limit.hits.clear()
        r = await api.post("/api/auth/password/forgot", json={"login": "camille"})
        assert r.status_code == 204 and len(sent) == 3


async def test_link_changes_the_password_once_and_closes_sessions(
    rt: Runtime, sent: list[dict[str, Any]], monkeypatch: pytest.MonkeyPatch
) -> None:
    async with client(rt) as other, client(rt) as api:
        login = await other.post("/api/auth/login", json={"username": "camille", "password": OLD})
        assert login.status_code == 204
        await api.post("/api/auth/password/forgot", json={"login": "camille"})
        token = token_of(sent[0])
        assert (await api.get(f"/api/auth/links/{token}")).json()["kind"] == "forgot"

        short = await api.post(f"/api/auth/links/{token}", json={"password": "a" * 14})
        assert short.status_code == 422 and short.json() == {
            "detail": "mot_de_passe_court",
            "min": 15,
        }

        rt.settings.pwned_check = True
        monkeypatch.setattr(passwords, "is_pwned", _always(True))
        leaked = await api.post(f"/api/auth/links/{token}", json={"password": NEW})
        assert leaked.status_code == 422 and leaked.json()["detail"] == passwords.PWNED_REFUSAL

        monkeypatch.setattr(passwords, "is_pwned", _always(False))
        with capture_logs() as logs:
            used = await api.post(f"/api/auth/links/{token}", json={"password": NEW})
        assert used.status_code == 204 and "set-cookie" in used.headers
        assert token not in repr(logs) and NEW not in repr(logs)
        assert any(e["event"] == "account_link_used" and e["kind"] == "forgot" for e in logs)
        # L'autre appareil est déconnecté ; seule la session ouverte par le lien reste.
        assert (await other.get("/api/auth/me")).json()["authenticated"] is False
        async with rt.sessionmaker() as session:
            assert len(list(await session.scalars(select(UserSession)))) == 1

        again = await api.post(f"/api/auth/links/{token}", json={"password": NEW + "-2"})
        assert again.status_code == 410

    async with client(rt) as api:
        ok = await api.post("/api/auth/login", json={"username": "camille", "password": NEW})
        assert ok.status_code == 204


async def test_expired_link_is_gone(rt: Runtime, sent: list[dict[str, Any]]) -> None:
    async with client(rt) as api:
        await api.post("/api/auth/password/forgot", json={"login": "camille"})
        token = token_of(sent[0])
        async with admin_engine().begin() as conn:
            await conn.execute(
                update(AccountLink).values(expires_at=datetime.now(UTC) - timedelta(seconds=1))
            )
        assert (await api.get(f"/api/auth/links/{token}")).status_code == 410
        r = await api.post(f"/api/auth/links/{token}", json={"password": NEW})
        assert r.status_code == 410


async def test_suspended_or_pending_accounts_get_nothing(
    rt: Runtime, sent: list[dict[str, Any]]
) -> None:
    async with admin_engine().begin() as conn:
        await conn.execute(text("UPDATE users SET suspended_at = now() WHERE username = 'camille'"))
    async with client(rt) as api:
        r = await api.post("/api/auth/password/forgot", json={"login": "camille"})
    assert r.status_code == 204 and sent == []


def _always(value: bool) -> Any:
    async def check(password: str, client: Any = None) -> bool:
        return value

    return check
