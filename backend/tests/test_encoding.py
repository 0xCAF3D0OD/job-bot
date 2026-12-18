"""Titres abîmés à l'import (« â€“ », « Â ») : T6 du contrôle des animations, 18.12.

Titre inventé : aucune donnée réelle (décision de Kevin du 18.12)."""

from datetime import UTC, datetime

import pytest

from jobbot.core.encoding import repair, utf8_body
from jobbot.mail.message import parse_email
from jobbot.manual_offers.common import Draft
from jobbot.sources.base import RawOffer

TITLE = "Ingénieure logicielle \u2013 Équipe Exemple\u00a0(80 %)"
DAMAGED = TITLE.encode("utf-8").decode("cp1252", errors="replace")
NOW = datetime(2026, 12, 18, tzinfo=UTC)


def test_damaged_title_looks_like_the_report() -> None:
    assert "â€“" in DAMAGED
    assert "Â\u00a0" in DAMAGED


def test_repair_gives_back_the_title() -> None:
    assert repair(DAMAGED) == TITLE


def test_repair_twice_damaged() -> None:
    twice = DAMAGED.encode("utf-8").decode("cp1252", errors="replace")
    assert repair(twice) == TITLE


@pytest.mark.parametrize(
    "healthy",
    [
        TITLE,
        "Développeur·euse à « temps partiel »",
        "NÃO é possível",
        "Größe Ä Ö Ü ß",
        "Prix : 100 € \u2013 120 €",
        "Â",
        "",
        None,
    ],
)
def test_healthy_text_is_unchanged(healthy: str | None) -> None:
    assert repair(healthy) == healthy


def _email(charset: str, body: bytes) -> bytes:
    return (
        b"From: alerte@exemple.ch\r\nSubject: Alerte\r\nMessage-ID: <1@exemple.ch>\r\n"
        b"Content-Type: text/html; charset=" + charset.encode() + b"\r\n"
        b"Content-Transfer-Encoding: 8bit\r\n\r\n" + body
    )


@pytest.mark.parametrize("charset", ["windows-1252", "iso-8859-1"])
def test_email_announced_single_byte_but_utf8(charset: str) -> None:
    raw = _email(charset, f"<p>{TITLE}</p>".encode())
    assert parse_email(raw, fallback_received=NOW).html == f"<p>{TITLE}</p>"


def test_email_really_windows_1252_stays() -> None:
    raw = _email("windows-1252", f"<p>{TITLE}</p>".encode("cp1252"))
    assert parse_email(raw, fallback_received=NOW).html == f"<p>{TITLE}</p>"


def test_utf8_body_keeps_declared_utf8() -> None:
    assert utf8_body(b"abc", "utf-8", "abc") == "abc"


def test_raw_offer_repaired_at_import() -> None:
    offer = RawOffer(title=DAMAGED, url="https://exemple.ch/1", company="ExempleÂ\u00a0SA")
    assert offer.title == TITLE
    assert offer.company == "Exemple\u00a0SA"


def test_draft_repaired_at_import() -> None:
    draft = Draft(title=DAMAGED, description=f"Poste : {DAMAGED}")
    assert draft.title == TITLE
    assert draft.description == f"Poste : {TITLE}"
