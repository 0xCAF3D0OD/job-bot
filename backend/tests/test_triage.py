"""Le tri du jour : 3 offres fixées par le serveur, la même liste partout (Kevin, 9.12.2026)."""

from collections.abc import AsyncIterator
from datetime import UTC, date, datetime, timedelta

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select, text, update

from jobbot import accounts
from jobbot.api.app import create_app
from jobbot.db.base import read_only
from jobbot.db.models import Evaluation, Offer, OfferStatus, Setting, User
from jobbot.runtime import Runtime
from jobbot.settings import Settings
from jobbot.triage import service

from .conftest import admin_engine

NOW = datetime(2026, 12, 9, 8, 0, tzinfo=UTC)
TODAY = date(2026, 12, 9)


async def add(runtime: Runtime, n: int, score: int | None, **extra: object) -> int:
    async with runtime.sessionmaker.begin() as session:
        offer = Offer(
            fingerprint=f"t{n}",
            title=f"Offre {n}",
            company="Acme SA",
            first_seen_at=NOW + timedelta(minutes=n),
            last_seen_at=NOW,
            status=extra.pop("status", OfferStatus.TO_REVIEW),
            **extra,
        )
        session.add(offer)
        await session.flush()
        session.add(
            Evaluation(
                offer_id=offer.id,
                filter_passed=True,
                criteria_hash="x",
                score=score,
                scored_at=NOW if score is not None else None,
            )
        )
        return offer.id


async def seven(runtime: Runtime) -> list[int]:
    """7 offres non vues, notées de 90 à 30 : les 3 premières font le tri du jour."""
    return [await add(runtime, n, 90 - 10 * n) for n in range(7)]


@pytest.fixture
async def api(runtime: Runtime, settings: Settings) -> AsyncIterator[AsyncClient]:
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE offers CASCADE"))
        await conn.execute(text("DELETE FROM settings WHERE key = 'triage_day'"))
    app = create_app(settings, runtime)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


def ids(body: dict[str, object]) -> list[int]:
    return [o["id"] for o in body["offers"]]  # type: ignore[attr-defined]


async def test_seven_unseen_offers_make_a_triage_of_three(
    api: AsyncClient, runtime: Runtime, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(service, "local_day", lambda: TODAY)
    offers = await seven(runtime)
    await add(runtime, 9, None)  # pas encore notée : jamais dans le tri
    body = (await api.get("/api/triage")).json()
    assert body["day"] == "2026-12-09"
    assert ids(body) == offers[:3]
    # Les 4 autres restent dans Candidatures, Offres (vue « à examiner »).
    listed = (await api.get("/api/offers", params={"view": "to_review"})).json()
    assert listed["counts"]["to_review"] == 8


async def test_same_list_on_both_devices_and_after_reload(
    api: AsyncClient, runtime: Runtime, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Le téléphone et l'ordinateur font chacun leur demande : la même liste, même si de
    meilleures offres arrivent entre-temps ou si une offre est triée."""
    monkeypatch.setattr(service, "local_day", lambda: TODAY)
    offers = await seven(runtime)
    phone = ids((await api.get("/api/triage")).json())
    await add(runtime, 20, 99)
    await api.patch(f"/api/offers/{offers[0]}/status", json={"status": "later"})
    desk = (await api.get("/api/triage")).json()
    assert ids(desk) == phone == offers[:3]
    # L'offre triée reste dans la liste, avec son statut : le tri reprend à la suivante.
    assert [o["status"] for o in desk["offers"]] == ["later", "to_review", "to_review"]
    reload = ids((await api.get("/api/triage")).json())
    assert reload == phone


async def test_next_day_gives_a_new_list(
    api: AsyncClient, runtime: Runtime, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(service, "local_day", lambda: TODAY)
    offers = await seven(runtime)
    assert ids((await api.get("/api/triage")).json()) == offers[:3]
    for offer in offers[:3]:
        await api.patch(f"/api/offers/{offer}/status", json={"status": "ignored"})
    monkeypatch.setattr(service, "local_day", lambda: TODAY + timedelta(days=1))
    body = (await api.get("/api/triage")).json()
    assert body["day"] == "2026-12-10"
    assert ids(body) == offers[3:6]


async def test_expired_offer_leaves_without_replacement(
    api: AsyncClient, runtime: Runtime, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(service, "local_day", lambda: TODAY)
    offers = await seven(runtime)
    assert ids((await api.get("/api/triage")).json()) == offers[:3]
    async with runtime.sessionmaker.begin() as session:
        await session.execute(update(Offer).where(Offer.id == offers[1]).values(expired_at=NOW))
    assert ids((await api.get("/api/triage")).json()) == [offers[0], offers[2]]


async def test_day_runs_from_midnight_to_midnight_in_zurich() -> None:
    # 23 h 30 UTC le 9 décembre = 0 h 30 le 10 à Zurich.
    assert service.local_day(datetime(2026, 12, 9, 23, 30, tzinfo=UTC)) == date(2026, 12, 10)
    assert service.local_day(datetime(2026, 12, 9, 22, 59, tzinfo=UTC)) == date(2026, 12, 9)


async def test_empty_list_is_not_fixed(
    api: AsyncClient, runtime: Runtime, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Le matin, sans offre notée : rien n'est fixé, la première offre notée remplit le tri."""
    monkeypatch.setattr(service, "local_day", lambda: TODAY)
    assert ids((await api.get("/api/triage")).json()) == []
    offer = await add(runtime, 1, 80)
    assert ids((await api.get("/api/triage")).json()) == [offer]


async def test_another_account_has_its_own_list(
    api: AsyncClient, runtime: Runtime, monkeypatch: pytest.MonkeyPatch
) -> None:
    """C-1, C-4 : la liste d'un compte n'est ni lue ni remplacée par un autre."""
    monkeypatch.setattr(service, "local_day", lambda: TODAY)
    offers = await seven(runtime)
    assert ids((await api.get("/api/triage")).json()) == offers[:3]
    async with admin_engine().begin() as conn:
        await conn.execute(text("DELETE FROM users WHERE username = 'compte-tri'"))
    async with runtime.sessionmaker.begin() as session:
        guest = User(username="compte-tri", password_hash="!")
        session.add(guest)
        await session.flush()
        guest_id = guest.id
    try:
        with accounts.use(guest_id):
            async with runtime.sessionmaker.begin() as session:
                assert await service.day_offers(session, TODAY) == []
                stored = select(Setting).where(Setting.key == "triage_day")
                assert await session.scalar(stored) is None
        assert ids((await api.get("/api/triage")).json()) == offers[:3]
    finally:
        async with admin_engine().begin() as conn:
            await conn.execute(text("DELETE FROM users WHERE username = 'compte-tri'"))


async def test_public_demo_reads_without_writing(
    runtime: Runtime, monkeypatch: pytest.MonkeyPatch
) -> None:
    """La démo publique est en lecture seule : la liste est calculée, rien n'est gardé."""
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE offers CASCADE"))
        await conn.execute(text("DELETE FROM settings WHERE key = 'triage_day'"))
    offers = await seven(runtime)
    with read_only():
        async with runtime.sessionmaker.begin() as session:
            assert [o.id for o in await service.day_offers(session, TODAY)] == offers[:3]
    async with runtime.sessionmaker() as session:
        assert await session.scalar(select(Setting).where(Setting.key == "triage_day")) is None
