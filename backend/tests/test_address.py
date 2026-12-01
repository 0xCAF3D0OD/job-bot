"""L'adresse e-mail confirmée (décision de Kevin du 1.12.2026, 12 h 35) : rien ne part tout
seul, lien de 24 heures à usage unique enregistré haché avec l'empreinte de l'adresse, limite
de 3 envois par heure, l'ancienne adresse prévenue, une notification par adresse, et un lien de
confirmation qui ne choisit jamais de mot de passe."""

from collections.abc import AsyncIterator
from typing import Any

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select, text
from structlog.testing import capture_logs

from jobbot.api.app import create_app
from jobbot.api.routes import applications as application_routes
from jobbot.auth import address, passwords, service
from jobbot.db.models import AccountLink, Notification, User
from jobbot.mail import send as mail
from jobbot.runtime import Runtime

from .conftest import admin_engine, make_settings

PASSWORD = "un-mot-de-passe-de-test"
FIRST = "camille@exemple.ch"
SECOND = "camille.martin@exemple.ch"


async def reset_accounts() -> None:
    async with admin_engine().begin() as conn:
        await conn.execute(text("DELETE FROM users WHERE id <> (SELECT min(id) FROM users)"))
        await conn.execute(text("TRUNCATE sessions, account_links"))
        await conn.execute(text("UPDATE users SET username = 'proprietaire', password_hash = '!'"))


@pytest.fixture
async def rt() -> AsyncIterator[Runtime]:
    runtime = Runtime.create(make_settings(auth_enabled=True))
    application_routes.confirmation_limit.hits.clear()
    await reset_accounts()
    async with runtime.sessionmaker.begin() as session:
        session.add(User(username="camille", password_hash=passwords.hash_password(PASSWORD)))
    yield runtime
    await reset_accounts()
    await runtime.dispose()


@pytest.fixture
def outbox(monkeypatch: pytest.MonkeyPatch) -> list[dict[str, Any]]:
    sent: list[dict[str, Any]] = []

    async def fake_send(settings: Any, to: str, subject: str, text: str, *, kind: str) -> bool:
        sent.append({"to": to, "subject": subject, "text": text, "kind": kind})
        return True

    monkeypatch.setattr(mail, "send", fake_send)
    return sent


@pytest.fixture
async def camille(rt: Runtime) -> AsyncIterator[AsyncClient]:
    app = create_app(rt.settings, rt)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://localhost") as api:
        r = await api.post("/api/auth/login", json={"username": "camille", "password": PASSWORD})
        assert r.status_code == 204
        yield api


def token_of(message: dict[str, Any]) -> str:
    url = next(line for line in message["text"].splitlines() if "/adresse/" in line)
    return str(url.rsplit("/", 1)[1])


async def confirmed(rt: Runtime) -> tuple[str | None, Any]:
    async with admin_engine().connect() as conn:
        row = (
            await conn.execute(
                text(
                    "SELECT email_confirmed, email_confirmed_at FROM users "
                    "WHERE username = 'camille'"
                )
            )
        ).one()
    return row[0], row[1]


async def notifications(rt: Runtime) -> list[str]:
    async with admin_engine().connect() as conn:
        rows = await conn.execute(
            text("SELECT kind FROM notifications WHERE kind = 'email_unconfirmed'")
        )
        return [r[0] for r in rows]


async def test_saving_sends_nothing_but_reminds_once(
    rt: Runtime, camille: AsyncClient, outbox: list[dict[str, Any]]
) -> None:
    saved = await camille.put("/api/identity", json={"email": FIRST})
    assert saved.json()["email_status"] == "unconfirmed"
    assert outbox == [] and await notifications(rt) == ["email_unconfirmed"]
    # Même adresse, autre champ : pas de second rappel.
    await camille.put("/api/identity", json={"email": FIRST, "phone": "079 000 00 00"})
    assert await address.remind(rt, await _id(rt)) is False
    assert await notifications(rt) == ["email_unconfirmed"]
    assert (await camille.get("/api/identity")).json()["email_status"] == "unconfirmed"


async def test_confirmation_link(
    rt: Runtime, camille: AsyncClient, outbox: list[dict[str, Any]]
) -> None:
    assert (await camille.post("/api/identity/email/confirmation")).status_code == 409
    await camille.put("/api/identity", json={"email": FIRST})
    with capture_logs() as logs:
        r = await camille.post("/api/identity/email/confirmation")
    assert r.status_code == 204 and [m["to"] for m in outbox] == [FIRST]
    assert outbox[0]["kind"] == "email_confirm" and "24 heures" in outbox[0]["text"]
    token = token_of(outbox[0])
    assert token not in repr(logs) and FIRST not in repr(logs)
    async with admin_engine().connect() as conn:
        link = (await conn.execute(select(AccountLink).where(AccountLink.kind == "confirm"))).one()
    assert link.token_hash == service.token_hash(token)
    assert link.address_hash == address.address_hash(FIRST) and FIRST not in link.address_hash

    # Le lien de confirmation ne choisit jamais de mot de passe (il part à une adresse pas
    # encore vérifiée).
    async with AsyncClient(
        transport=ASGITransport(app=create_app(rt.settings, rt)), base_url="http://localhost"
    ) as stranger:
        assert (await stranger.get(f"/api/auth/links/{token}")).status_code == 404
        hijack = await stranger.post(f"/api/auth/links/{token}", json={"password": "x" * 20})
        assert hijack.status_code == 404
        # Sans session : le lien s'ouvre dans un autre navigateur.
        assert (await stranger.post(f"/api/auth/email/confirm/{token}")).status_code == 204
        assert (await stranger.post(f"/api/auth/email/confirm/{token}")).status_code == 410
    email, at = await confirmed(rt)
    assert email == FIRST and at is not None
    assert (await camille.get("/api/identity")).json()["email_status"] == "confirmed"
    assert (await camille.post("/api/identity/email/confirmation")).status_code == 409


async def test_link_is_dead_once_the_address_changes(
    rt: Runtime, camille: AsyncClient, outbox: list[dict[str, Any]]
) -> None:
    await camille.put("/api/identity", json={"email": FIRST})
    await camille.post("/api/identity/email/confirmation")
    token = token_of(outbox[0])
    await camille.put("/api/identity", json={"email": SECOND})
    r = await camille.post(f"/api/auth/email/confirm/{token}")
    assert r.status_code == 410 and (await confirmed(rt))[0] is None


async def test_three_sends_per_hour(
    rt: Runtime, camille: AsyncClient, outbox: list[dict[str, Any]]
) -> None:
    await camille.put("/api/identity", json={"email": FIRST})
    for _ in range(3):
        assert (await camille.post("/api/identity/email/confirmation")).status_code == 204
    blocked = await camille.post("/api/identity/email/confirmation")
    assert blocked.status_code == 429 and int(blocked.headers["retry-after"]) > 0
    assert len(outbox) == 3
    # Un nouveau lien remplace le précédent.
    async with admin_engine().connect() as conn:
        count = await conn.scalar(text("SELECT count(*) FROM account_links WHERE kind = 'confirm'"))
    assert count == 1


async def test_replacing_a_confirmed_address_warns_the_old_one(
    rt: Runtime, camille: AsyncClient, outbox: list[dict[str, Any]]
) -> None:
    await camille.put("/api/identity", json={"email": FIRST})
    async with admin_engine().begin() as conn:
        await conn.execute(
            text(
                "UPDATE users SET email_confirmed = :a, email_confirmed_at = now() "
                "WHERE username = 'camille'"
            ),
            {"a": FIRST},
        )
    # Même adresse, autre écriture : rien ne change.
    await camille.put("/api/identity", json={"email": " CAMILLE@exemple.ch"})
    assert outbox == [] and (await confirmed(rt))[0] == FIRST

    with capture_logs() as logs:
        saved = await camille.put("/api/identity", json={"email": SECOND})
    assert saved.json()["email_status"] == "unconfirmed"
    assert [(m["to"], m["kind"]) for m in outbox] == [(FIRST, "email_changed")]
    assert "http" not in outbox[0]["text"]  # aucun lien d'action
    assert FIRST not in repr(logs) and SECOND not in repr(logs)
    assert await confirmed(rt) == (None, None)
    # La nouvelle adresse a son rappel.
    async with admin_engine().connect() as conn:
        found = list(
            await conn.scalars(
                select(Notification.link).where(Notification.kind == "email_unconfirmed")
            )
        )
    assert found[-1] == "/profil?onglet=coordonnees"


async def test_export_carries_the_confirmed_address() -> None:
    from jobbot.api.routes.account import ACCOUNT_FIELDS

    assert {"email_confirmed", "email_confirmed_at"} <= set(ACCOUNT_FIELDS)


async def _id(rt: Runtime) -> int:
    async with admin_engine().connect() as conn:
        return int(await conn.scalar(text("SELECT id FROM users WHERE username = 'camille'")) or 0)
