"""Cloche des alertes (docs/15 §1) : API, collecte en échec, nettoyage."""

from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select, text

from jobbot.api.app import create_app
from jobbot.db.models import JobRun, JobRunStatus, Notification
from jobbot.mail.imap import MailboxError
from jobbot.notify import inbox
from jobbot.notify import service as notify
from jobbot.runtime import Runtime
from jobbot.settings import Settings

from .conftest import admin_engine


@pytest.fixture
async def rt(runtime: Runtime) -> AsyncIterator[Runtime]:
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE notifications"))
    yield runtime


async def test_inbox_api(rt: Runtime, settings: Settings) -> None:
    for n in range(22):
        await notify.deliver(
            rt, notify.Message(title=f"Alerte {n}", message="texte"), kind="offers", link="/offres"
        )
    app = create_app(settings, rt)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as api:
        box = (await api.get("/api/inbox")).json()
        assert box["unread"] == 22 and len(box["items"]) == 20
        assert box["items"][0]["title"] == "Alerte 21"  # la plus récente en haut
        first = box["items"][0]["id"]
        after = (await api.post(f"/api/inbox/{first}/read")).json()
        assert after["unread"] == 21 and after["items"][0]["read_at"] is not None
        assert (await api.post("/api/inbox/read-all")).json()["unread"] == 0
        assert (await api.post("/api/inbox/999999/read")).status_code == 404


async def test_archived_notification_leaves_the_list_and_the_count(
    rt: Runtime, settings: Settings
) -> None:
    """Planches Notifications du 17.12 : archivée, elle sort de la liste et de « Non lues » sans
    être marquée comme lue, et « Tout marquer comme lu » ne la touche pas."""
    for n in range(3):
        await notify.deliver(
            rt,
            notify.Message(title=f"Alerte {n}", message="texte"),
            kind="offers",
            link="/candidatures/offres",
        )
    app = create_app(settings, rt)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as api:
        box = (await api.get("/api/inbox")).json()
        first = box["items"][0]["id"]
        after = (await api.post(f"/api/inbox/{first}/archive")).json()
        assert after["unread"] == 2 and first not in [i["id"] for i in after["items"]]
        assert (
            await api.post(f"/api/inbox/{first}/archive")
        ).status_code == 200  # deux fois : rien
        assert (await api.post("/api/inbox/999999/archive")).status_code == 404
        await api.post("/api/inbox/read-all")
    async with rt.sessionmaker() as session:
        archived = await session.get(Notification, first)
    assert archived is not None and archived.archived_at is not None and archived.read_at is None


async def test_archive_never_reaches_another_account(rt: Runtime, settings: Settings) -> None:
    """La notification d'un autre compte n'existe pas pour soi : 404, rien d'archivé (C-4)."""
    guest = "compte-archive"
    async with admin_engine().begin() as conn:
        await conn.execute(text("DELETE FROM users WHERE username = :u"), {"u": guest})
        guest_id = (
            await conn.execute(
                text("INSERT INTO users (username, password_hash) VALUES (:u, 'x') RETURNING id"),
                {"u": guest},
            )
        ).scalar_one()
        theirs = (
            await conn.execute(
                text(
                    "INSERT INTO notifications (user_id, kind, title, message)"
                    " VALUES (:g, 'offers', 'Alerte', '') RETURNING id"
                ),
                {"g": guest_id},
            )
        ).scalar_one()
    try:
        app = create_app(settings, rt)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as api:
            assert (await api.post(f"/api/inbox/{theirs}/archive")).status_code == 404
        async with admin_engine().begin() as conn:
            archived = await conn.scalar(
                text("SELECT archived_at FROM notifications WHERE id = :i"), {"i": theirs}
            )
        assert archived is None
    finally:
        async with admin_engine().begin() as conn:
            await conn.execute(text("DELETE FROM users WHERE id = :id"), {"id": guest_id})


async def test_collect_failure_alert_is_throttled_and_safe(rt: Runtime) -> None:
    error = MailboxError("auth", "AUTHENTICATIONFAILED secret-de-test")
    assert await inbox.collect_failed(rt, error) is True
    assert await inbox.collect_failed(rt, error) is False  # pas plus d'une toutes les 6 h
    async with rt.sessionmaker() as session:
        [alert] = (await session.scalars(select(Notification))).all()
    assert alert.kind == "collect_failed" and alert.link == "/reglages/diagnostic"
    assert "secret" not in alert.message and "mot de passe" in alert.message


async def test_network_cut_alerts_only_when_it_lasts(rt: Runtime, clean_job_runs: None) -> None:
    """Coupure réseau isolée : rien ; deuxième échec de suite : alerte ; collecte rétablie :
    l'alerte est marquée lue."""
    cut = MailboxError("connection", "connexion IMAP interrompue (ConnectionResetError)")
    async with rt.sessionmaker.begin() as session:
        session.add(JobRun(job="collect", status=JobRunStatus.SUCCESS))
    assert await inbox.collect_failed(rt, cut) is False
    async with rt.sessionmaker.begin() as session:
        session.add(JobRun(job="collect", status=JobRunStatus.FAILURE))
        session.add(JobRun(job="score", status=JobRunStatus.SUCCESS))  # autre tâche : ignorée
    assert await inbox.collect_failed(rt, cut) is True
    async with rt.sessionmaker() as session:
        [alert] = (await session.scalars(select(Notification))).all()
    assert "injoignable" in alert.message and alert.read_at is None

    assert await inbox.collect_recovered(rt) == 1
    assert await inbox.collect_recovered(rt) == 0
    async with rt.sessionmaker() as session:
        assert (await session.scalar(select(Notification.read_at))) is not None


async def test_purge_old_alerts(rt: Runtime) -> None:
    async with rt.sessionmaker.begin() as session:
        session.add_all(
            [
                Notification(
                    kind="offers",
                    title="vieille",
                    created_at=datetime.now(UTC) - timedelta(days=91),
                ),
                Notification(kind="offers", title="récente"),
            ]
        )
    assert await inbox.purge(rt) == 1
    async with rt.sessionmaker() as session:
        assert list(await session.scalars(select(Notification.title))) == ["récente"]
