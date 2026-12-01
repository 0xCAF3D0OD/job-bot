"""Rappels ntfy des preuves ORP : objectif fin de mois, remise dès le 1er, veille (docs/09 §5)."""

from collections.abc import AsyncIterator
from datetime import UTC, date, datetime

import pytest
from sqlalchemy import select, text

from jobbot.db.models import Application, Notification, OrpMonth, Setting
from jobbot.notify import service as notify
from jobbot.notify.orp import notify_orp
from jobbot.notify.service import Message
from jobbot.runtime import Runtime
from jobbot.settings import Settings

from .conftest import admin_engine, make_settings


@pytest.fixture
def sent(monkeypatch: pytest.MonkeyPatch) -> list[Message]:
    messages: list[Message] = []

    async def fake_send(_settings: Settings, message: Message) -> None:
        messages.append(message)

    monkeypatch.setattr(notify, "send", fake_send)
    return messages


@pytest.fixture
async def rt() -> AsyncIterator[Runtime]:
    runtime = Runtime.create(make_settings(ntfy_topic="sujet-test"))
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE applications, orp_months, notifications CASCADE"))
        await conn.execute(
            text("DELETE FROM settings WHERE key IN ('orp_monthly_target', 'orp_due_day')")
        )
    async with runtime.sessionmaker.begin() as session:
        session.add(Setting(key="orp_monthly_target", value=20))
    yield runtime
    async with runtime.engine.begin() as conn:
        await conn.execute(
            text("DELETE FROM settings WHERE key IN ('orp_monthly_target', 'orp_due_day')")
        )
    await runtime.dispose()


async def add(
    rt: Runtime,
    sent_at: date,
    address: str | None = "Rue 1, 1000 Lausanne",
    job_room_at: date | None = None,
) -> None:
    async with rt.sessionmaker.begin() as session:
        session.add(
            Application(
                sent_at=sent_at,
                method="electronique",
                company="Acme SA",
                company_address=address,
                job_title="DevOps",
                orp_month=f"{sent_at:%Y-%m}",
                job_room_at=job_room_at,
            )
        )


async def test_under_target_five_days_before_month_end(rt: Runtime, sent: list[Message]) -> None:
    for day in (2, 9, 16):
        await add(rt, date(2026, 10, day))
    assert await notify_orp(rt, date(2026, 10, 26)) == 0
    assert await notify_orp(rt, date(2026, 10, 27)) == 1
    assert sent[0].title == "3 / 20 candidatures en octobre"
    assert "Il reste 5 jours" in sent[0].message
    assert await notify_orp(rt, date(2026, 10, 28)) == 0  # une seule fois


async def test_under_target_follows_month_length(rt: Runtime, sent: list[Message]) -> None:
    """Novembre a 30 jours : le rappel part le 26."""
    await add(rt, date(2026, 11, 2))
    assert await notify_orp(rt, date(2026, 11, 25)) == 0
    assert await notify_orp(rt, date(2026, 11, 26)) == 1


async def test_due_then_eve_then_nothing_once_submitted(rt: Runtime, sent: list[Message]) -> None:
    await add(rt, date(2026, 9, 3))
    await add(rt, date(2026, 9, 10), address=None)
    assert await notify_orp(rt, date(2026, 10, 1)) == 1
    # Deux lignes dans la cloche (Kevin, 01.12.2026, partie D).
    assert sent[0].title == "Justificatifs de septembre"
    assert sent[0].message == "Avant le 5 oct. · 1 ligne à compléter"
    assert sent[0].click and sent[0].click.endswith("/candidatures/suivi?mois=2026-09")
    assert await notify_orp(rt, date(2026, 10, 2)) == 0
    assert await notify_orp(rt, date(2026, 10, 4)) == 1
    assert sent[1].title == "Justificatifs de septembre" and sent[1].priority == 4
    assert sent[1].message == "Demain, 5 oct. · 1 ligne à compléter"
    assert await notify_orp(rt, date(2026, 10, 5)) == 0  # date limite passée

    # Mois de novembre : remis avant la date limite, aucun rappel de veille.
    await add(rt, date(2026, 11, 3))
    assert await notify_orp(rt, date(2026, 12, 1)) == 1
    async with rt.sessionmaker.begin() as session:
        record = await session.get(OrpMonth, "2026-11")
        assert record is not None
        record.submitted_at = datetime(2026, 12, 2, 9, 0, tzinfo=UTC)
    assert await notify_orp(rt, date(2026, 12, 4)) == 0


async def test_due_mentions_job_room_only_when_used(rt: Runtime, sent: list[Message]) -> None:
    """Le compte « à déclarer » n'apparaît que si au moins une est déjà déclarée (docs/70 §6)."""
    await add(rt, date(2026, 9, 3))
    await add(rt, date(2026, 9, 10))
    assert await notify_orp(rt, date(2026, 10, 1)) == 1
    # Un chiffre, pas de consigne (§10.9).
    assert sent[0].message == "Avant le 5 oct. · 2 candidatures"

    await add(rt, date(2026, 9, 17), job_room_at=date(2026, 9, 18))
    assert await notify_orp(rt, date(2026, 10, 4)) == 1
    assert sent[1].message == "Demain, 5 oct. · 3 candidatures · 2 à déclarer dans Job-Room"


async def test_due_day_setting_and_no_ntfy(rt: Runtime, sent: list[Message]) -> None:
    async with rt.sessionmaker.begin() as session:
        session.add(Setting(key="orp_due_day", value=9))
    await add(rt, date(2026, 9, 3))
    await notify_orp(rt, date(2026, 10, 1))
    # Le vendredi 9 octobre 2026 est ouvrable (un samedi 10 serait reporté au lundi 12).
    assert sent[0].message.startswith("Avant le 9 oct. · ")

    # Sans ntfy : la veille de la date limite, l'alerte est dans la cloche seulement.
    silent = Runtime.create(make_settings())
    try:
        assert await notify_orp(silent, date(2026, 10, 8)) == 1
    finally:
        await silent.dispose()
    assert len(sent) == 1
    async with rt.sessionmaker() as session:
        links = list(await session.scalars(select(Notification.link).order_by(Notification.id)))
    assert links == ["/candidatures/suivi?mois=2026-09"] * 2


def test_justificatifs_elision() -> None:
    """« justificatif » à la place de « preuve » (lot 16.4), avec l'élision devant une voyelle."""
    from jobbot.notify.orp import _of

    assert _of("octobre") == "d'octobre"
    assert _of("septembre") == "de septembre"


async def test_deadline_moves_to_working_day_of_home_canton(
    rt: Runtime, sent: list[Message]
) -> None:
    """Le 5 septembre 2024 est le Jeûne genevois : à Genève, l'échéance passe au vendredi 6."""
    async with rt.sessionmaker.begin() as session:
        session.add(Setting(key="identity_postcode", value="1204"))
    await add(rt, date(2024, 8, 12))
    await notify_orp(rt, date(2024, 9, 2))  # le 1er est un dimanche (jour de repos)
    assert sent[0].message.startswith("Avant le 6 sept. · ")


# Le jour de repos coupe les incitations, jamais les échéances obligatoires (Kevin, 15.11.2026) :
# un jour de repos, le rappel part si la date limite tombe au plus tard le prochain jour normal ;
# sinon il est décalé à ce jour-là.
async def test_rest_day_deadline_tomorrow_is_sent(rt: Runtime, sent: list[Message]) -> None:
    """Dimanche 4 octobre 2026, date limite de septembre le lundi 5 : la veille part."""
    await add(rt, date(2026, 9, 10))
    assert await notify_orp(rt, date(2026, 10, 4)) == 1
    assert sent[0].title == "Justificatifs de septembre" and sent[0].priority == 4


async def test_rest_day_deadline_in_five_days_waits(rt: Runtime, sent: list[Message]) -> None:
    """Dimanche 1er novembre 2026, date limite d'octobre le vendredi 6 : décalé au lundi 2."""
    async with rt.sessionmaker.begin() as session:
        session.add(Setting(key="orp_due_day", value=6))
    await add(rt, date(2026, 10, 12))
    assert await notify_orp(rt, date(2026, 11, 1)) == 0
    assert sent == []
    async with rt.sessionmaker() as session:
        bell = await session.scalars(select(Notification).where(Notification.kind == "orp_due"))
        assert bell.all() == []  # décalé, pas seulement muet : rien non plus dans la cloche
    assert await notify_orp(rt, date(2026, 11, 2)) == 1
    assert sent[0].title == "Justificatifs d'octobre"
    assert sent[0].message.startswith("Avant le 6 nov. · ")
