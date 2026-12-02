"""Adresse d'alerte sans « + » (décision de Kevin du 2.12,
docs/decisions/2026-12-02-1155-adresse-sans-plus.md).

Indeed retire tout ce qui suit le « + » : les invités reçoivent « nom-code@joba1.ch », que le
catch-all du domaine fait suivre à la boîte des invités. Seule une adresse qui correspond à un
code existant est acceptée ; tout autre e-mail est retiré de la boîte sans rien garder de lui,
sauf un compteur par jour.
"""

from collections.abc import AsyncIterator
from datetime import UTC, datetime
from pathlib import Path

import pytest
from sqlalchemy import select, text
from structlog.testing import capture_logs

from jobbot import accounts, platform
from jobbot.collect import service
from jobbot.db.models import Search
from jobbot.mail import addresses
from jobbot.runtime import Runtime
from jobbot.settings import Settings

from .conftest import admin_engine, make_settings
from .emails import make_email
from .test_collect import FakeMailbox
from .test_guest_box import FakeGuestBox, _amy, _messages

NOW = datetime.now(UTC)
SECRET_SENDER = "personne-privee@exemple-prive.ch"
SECRET_SUBJECT = "Objet tres personnel 7731"


def _settings(tmp_path: Path) -> Settings:
    return make_settings(
        imap_user="kevin@example.com",
        imap_password="secret-de-test",
        guest_imap_user="alertes@example.ch",
        guest_imap_password="secret-invites",
        # Le domaine seul : le format « nom-code@domaine », pour un domaine avec catch-all.
        alert_domain="example.ch",
        storage_path=tmp_path,
    )


@pytest.fixture
async def rt(tmp_path: Path) -> AsyncIterator[Runtime]:
    runtime = Runtime.create(_settings(tmp_path), "worker")
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE searches, offers, job_runs CASCADE"))
        await conn.execute(
            text(
                "DELETE FROM platform_settings WHERE key IN "
                "('guest_box_failures', 'fast_reads', 'guest_rejected_daily')"
            )
        )
    yield runtime
    async with admin_engine().begin() as conn:
        await conn.execute(text("DELETE FROM users WHERE username = 'amy-boite'"))
    await runtime.dispose()


@pytest.fixture
def guest_box(monkeypatch: pytest.MonkeyPatch) -> FakeGuestBox:
    owner, guest = FakeMailbox(), FakeGuestBox()
    monkeypatch.setattr(service, "mailbox_factory", lambda _settings: owner)
    monkeypatch.setattr(service, "guest_mailbox_factory", lambda _settings: guest)
    return guest


def _mail(message_id: str, to: str, *, sender: str = "noreply@jobs.ch", subject: str) -> bytes:
    return make_email(message_id=message_id, sender=sender, received_at=NOW, subject=subject, to=to)


async def _all_message_ids() -> set[str]:
    """Tous les e-mails gardés, tous comptes confondus (sans la RLS)."""
    async with admin_engine().connect() as conn:
        return {str(m) for m in await conn.scalars(text("SELECT message_id FROM searches"))}


async def test_new_address_has_no_plus(rt: Runtime) -> None:
    """Le nouveau format, et un code assez long et aléatoire pour ne pas être deviné."""
    amy = await _amy(rt)
    with accounts.use(amy):
        async with rt.sessionmaker.begin() as session:
            address = await addresses.account_address(session, rt.settings)
    assert address == "amy-boite-fictif02@example.ch"
    assert "+" not in address
    assert addresses.CODE_LENGTH >= 8 and len(addresses.CODE_ALPHABET) == 36


async def test_both_formats_routed_and_unknown_rejected(
    rt: Runtime, guest_box: FakeGuestBox, account: int
) -> None:
    amy = await _amy(rt)
    # Le nouveau format, et l'ancien, déjà donné aux sites : tous deux chez Amy.
    guest_box.add(
        _mail("<nouveau@x>", "amy-boite-fictif02@example.ch", subject="Bienvenue"), "<nouveau@x>"
    )
    guest_box.add(
        _mail("<ancien@x>", "alertes+amy-fictif02@example.ch", subject="Bienvenue"), "<ancien@x>"
    )
    # Le code d'Indeed, à la nouvelle adresse.
    guest_box.add(
        _mail(
            "<indeed@x>",
            "amy-boite-fictif02@example.ch",
            sender="no-reply@indeed.com",
            subject="Votre code de vérification Indeed : 482913",
        ),
        "<indeed@x>",
    )
    # Le catch-all reçoit aussi n'importe quoi : un code inventé, une adresse sans code, la
    # boîte elle-même (le compte Indeed créé sans « + »).
    for mid, to in (
        ("<devine@x>", "amy-zzzzzzzz@example.ch"),
        ("<contact@x>", "contact@example.ch"),
        ("<boite@x>", "alertes@example.ch"),
    ):
        guest_box.add(_mail(mid, to, sender=SECRET_SENDER, subject=SECRET_SUBJECT), mid)

    with capture_logs() as logs, accounts.use(None):
        result = await service.collect(rt)

    assert (result.fetched, result.new_searches, result.unrouted) == (6, 3, 3)
    assert await _messages(rt, amy) == ["<nouveau@x>", "<ancien@x>", "<indeed@x>"]
    with accounts.use(amy):
        async with rt.sessionmaker() as session:
            code = await session.scalar(select(Search).where(Search.kind == "code"))
    assert code is not None and (code.source, code.code) == ("indeed", "482913")
    assert amy in result.code_accounts

    # Rejetés : ni ligne en base (dans aucun compte), ni copie, ni reste dans la boîte.
    assert await _all_message_ids() == {"<nouveau@x>", "<ancien@x>", "<indeed@x>"}
    assert guest_box.rejected == ["<boite@x>", "<contact@x>", "<devine@x>"]
    assert guest_box.emails == []
    stored = "\n".join(
        p.read_text(errors="ignore") for p in rt.settings.storage_path.rglob("*") if p.is_file()
    )
    assert SECRET_SENDER not in stored and SECRET_SUBJECT not in stored
    # Ni expéditeur, ni objet, ni adresse dans le journal (J-1).
    journal = repr(logs)
    for secret in (SECRET_SENDER, SECRET_SUBJECT, "zzzzzzzz", "contact@"):
        assert secret not in journal
    # Seul un compteur par jour reste.
    async with rt.sessionmaker() as session:
        daily = await platform.get(session, service.REJECTED_KEY)
    assert daily == {NOW.date().isoformat(): 3}

    # Une deuxième collecte ajoute au même jour.
    guest_box.add(_mail("<encore@x>", "x@example.ch", subject=SECRET_SUBJECT), "<encore@x>")
    with accounts.use(None):
        await service.collect(rt)
    async with rt.sessionmaker() as session:
        daily = await platform.get(session, service.REJECTED_KEY)
    assert daily == {NOW.date().isoformat(): 4}
