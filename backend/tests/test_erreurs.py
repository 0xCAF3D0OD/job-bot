"""Aucune erreur technique à l'écran (règle de Kevin du 20.12.2026).

Le serveur ne répond qu'avec un code du catalogue (jobbot/api/erreurs.py) ; le détail part dans
le journal. Une clé d'IA refusée, un crédit épuisé ou un quota dépassé préviennent l'exploitant
(cloche et téléphone), jamais la personne.
"""

import ast
import json
import re
from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

import anthropic
import httpx2
import pytest
from fastapi import HTTPException
from httpx import ASGITransport, AsyncClient
from pydantic import BaseModel
from sqlalchemy import select, text

from jobbot import platform
from jobbot.api import erreurs
from jobbot.api.app import create_app
from jobbot.assistant import service as assistant
from jobbot.db.models import Notification
from jobbot.notify import exploitant
from jobbot.runtime import Runtime
from jobbot.settings import Settings

from .conftest import admin_engine

SRC = Path(__file__).resolve().parents[1] / "src" / "jobbot"
FRONT = Path(__file__).resolve().parents[2] / "frontend" / "src" / "lib" / "erreursPhrases.ts"
# Ce qui ne doit jamais arriver à l'écran : fournisseur, variable, code HTTP, trace, exception.
TECHNICAL = re.compile(
    r"Anthropic|JOBBOT_|api[_ -]?key|x-api-key|Traceback|Exception|Error\b|HTTP|\b[45]\d\d\b"
    r"|timeout|délai",
    re.IGNORECASE,
)


@pytest.fixture
async def rt(runtime: Runtime) -> AsyncIterator[Runtime]:
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE notifications, chat_conversations, llm_calls CASCADE"))
        await conn.execute(
            text("DELETE FROM platform_settings WHERE key = :k"), {"k": exploitant.STATE_KEY}
        )
    exploitant._refused, exploitant._succeeded, exploitant._clear_until = None, False, None
    yield runtime
    exploitant._refused, exploitant._succeeded, exploitant._clear_until = None, False, None


async def alerts(runtime: Runtime) -> list[Notification]:
    async with runtime.sessionmaker() as session:
        found = await session.scalars(
            select(Notification)
            .where(Notification.kind == exploitant.KIND)
            .order_by(Notification.id)
        )
        return list(found)


# --- Le catalogue ---------------------------------------------------------------------------


def _literal_codes() -> list[tuple[str, int, str]]:
    """Chaque texte écrit en dur comme détail d'une erreur HTTP dans le code du serveur."""
    found = []
    for path in SRC.rglob("*.py"):
        tree = ast.parse(path.read_text(encoding="utf-8"))
        for node in ast.walk(tree):
            if not isinstance(node, ast.Call):
                continue
            name = getattr(node.func, "id", None) or getattr(node.func, "attr", None)
            if name not in {"HTTPException", "Erreur"}:
                continue
            args = list(node.args[1:2]) + [k.value for k in node.keywords if k.arg == "detail"]
            for arg in args:
                if isinstance(arg, ast.Constant) and isinstance(arg.value, str):
                    found.append((str(path.relative_to(SRC)), node.lineno, arg.value))
    return found


def test_every_written_detail_is_a_code_of_the_catalogue() -> None:
    written = _literal_codes()
    assert len(written) > 50
    outside = [w for w in written if w[2] not in erreurs.CODES]
    assert outside == [], "détails hors catalogue (ajouter le code à jobbot/api/erreurs.py)"


def test_every_code_has_a_sentence_in_the_interface() -> None:
    front = set(re.findall(r"^  (\w+):", FRONT.read_text(encoding="utf-8"), re.MULTILINE))
    missing = sorted(set(erreurs.CODES) - front)
    assert missing == [], "codes sans phrase dans frontend/src/lib/erreursPhrases.ts"


def test_a_code_outside_the_catalogue_cannot_be_raised() -> None:
    with pytest.raises(ValueError):
        erreurs.Erreur(409, "clé API Anthropic refusée : vérifier JOBBOT_ANTHROPIC_API_KEY")
    assert erreurs.depuis(409, RuntimeError("texte interne")).detail == "inconnu"


# --- Les réponses de l'API ------------------------------------------------------------------


class Body(BaseModel):
    count: int


async def test_api_errors_carry_only_a_code(
    settings: Settings, rt: Runtime, capfd: pytest.CaptureFixture[str]
) -> None:
    app = create_app(settings, rt)

    async def crash() -> None:
        raise RuntimeError("clé API Anthropic refusée : vérifier JOBBOT_ANTHROPIC_API_KEY")

    async def leak() -> None:
        raise HTTPException(409, "psycopg.OperationalError: connection refused")

    async def validate(body: Body) -> int:
        return body.count

    app.add_api_route("/api/test/crash", crash, methods=["GET"])
    app.add_api_route("/api/test/leak", leak, methods=["GET"])
    app.add_api_route("/api/test/validate", validate, methods=["POST"])
    transport = ASGITransport(app=app, raise_app_exceptions=False)
    async with AsyncClient(transport=transport, base_url="http://test") as api:
        crashed = await api.get("/api/test/crash")
        leaked = await api.get("/api/test/leak")
        invalid = await api.post("/api/test/validate", json={"count": "beaucoup"})
        unknown = await api.get("/api/nulle-part")
    assert (crashed.status_code, crashed.json()) == (500, {"detail": "inconnu"})
    assert (leaked.status_code, leaked.json()) == (409, {"detail": "inconnu"})
    assert (invalid.status_code, invalid.json()) == (422, {"detail": "donnees_invalides"})
    assert unknown.json()["detail"] in erreurs.CODES
    for response in (crashed, leaked, invalid, unknown):
        assert not TECHNICAL.search(response.text), response.text
    # Le détail part dans le journal, sans le texte de l'exception (il peut porter une donnée).
    logged = "".join(capfd.readouterr())
    assert "erreur_inattendue" in logged and "RuntimeError" in logged
    assert "JOBBOT_ANTHROPIC_API_KEY" not in logged


# --- L'Assistant en panne -------------------------------------------------------------------


def _status(
    cls: type[anthropic.APIStatusError], status: int, message: str, wait: str | None = None
) -> Exception:
    request = httpx2.Request("POST", "https://api.anthropic.com/v1/messages")
    headers = {"retry-after": wait} if wait else None
    response = httpx2.Response(status, request=request, headers=headers)
    return cls(message, response=response, body=None)


def _timeout() -> Exception:
    return anthropic.APITimeoutError(httpx2.Request("POST", "https://api.anthropic.com/v1"))


class Broken:
    """Un fournisseur d'IA qui échoue au premier appel."""

    def __init__(self, error: Exception) -> None:
        self.error = error

    async def stream(self, _params: dict[str, Any]) -> AsyncIterator[str]:
        raise self.error
        yield ""  # pragma: no cover


@pytest.mark.parametrize(
    ("error", "operator", "sent"),
    [
        (
            lambda: _status(anthropic.AuthenticationError, 401, "invalid x-api-key"),
            True,
            {"code": "assistant_hors_service"},
        ),
        (
            lambda: _status(anthropic.BadRequestError, 400, "Your credit balance is too low"),
            True,
            {"code": "assistant_hors_service"},
        ),
        (lambda: _timeout(), False, {"code": "assistant_indisponible"}),
        (
            lambda: _status(anthropic.InternalServerError, 500, "Internal server error"),
            False,
            {"code": "assistant_indisponible"},
        ),
        (
            lambda: _status(anthropic.RateLimitError, 429, "rate_limit_error", wait="12.5"),
            True,
            {"code": "assistant_indisponible", "attente": 13},
        ),
        (
            lambda: _status(anthropic.InternalServerError, 529, "overloaded_error", wait="600"),
            False,
            {"code": "assistant_indisponible", "attente": 60},
        ),
        (
            lambda: json.JSONDecodeError("Expecting value", "<html>", 0),
            False,
            {"code": "assistant_indisponible"},
        ),
    ],
    ids=[
        "cle-refusee",
        "credit-epuise",
        "delai-depasse",
        "erreur-500",
        "debit-limite-avec-duree",
        "surcharge-duree-plafonnee",
        "reponse-illisible",
    ],
)
async def test_assistant_failure_says_only_unavailable(
    settings: Settings,
    rt: Runtime,
    monkeypatch: pytest.MonkeyPatch,
    error: Any,
    operator: bool,
    sent: dict[str, Any],
) -> None:
    """Décision de Kevin du 21.12 : une panne qu'un essai ne règle pas (clé, crédit) n'a pas de
    « Réessayer » ; la durée d'attente du fournisseur part avec le code, 60 s au plus."""
    monkeypatch.setattr(type(rt.settings), "llm_configured", property(lambda _self: True))
    monkeypatch.setattr(assistant, "make_chat_client", lambda _settings: Broken(error()))
    app = create_app(settings, rt)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as api:
        response = await api.post("/api/assistant/messages", json={"text": "Bonjour"})
    assert response.status_code == 200
    assert f"event: error\ndata: {json.dumps(sent)}" in response.text
    shown = re.sub(r"^event: \w+$", "", response.text, flags=re.MULTILINE)
    assert not TECHNICAL.search(shown), shown
    # Une clé refusée prévient l'exploitant, et seulement lui ; une panne passagère, personne.
    found = await alerts(rt)
    assert len(found) == (1 if operator else 0)


# --- L'alerte à l'exploitant ----------------------------------------------------------------


async def test_operator_alert_first_error_then_daily_then_back(rt: Runtime) -> None:
    start = datetime(2026, 12, 20, 9, tzinfo=UTC)
    # Dès la première erreur, pas à heure fixe.
    exploitant.refused("cle_refusee")
    await exploitant.flush(rt, start)
    first = await alerts(rt)
    assert [(a.title, a.link) for a in first] == [
        ("L'IA est arrêtée : clé refusée", "/administration")
    ]
    # Tant que ça dure : au plus une par jour.
    for hours in (1, 12, 23):
        exploitant.refused("cle_refusee")
        await exploitant.flush(rt, start + timedelta(hours=hours))
    assert len(await alerts(rt)) == 1
    exploitant.refused("cle_refusee")
    await exploitant.flush(rt, start + timedelta(hours=25))
    assert len(await alerts(rt)) == 2
    # Une autre cause se dit tout de suite.
    exploitant.refused("credit_epuise")
    await exploitant.flush(rt, start + timedelta(hours=26))
    assert (await alerts(rt))[-1].title == "L'IA est arrêtée : crédit épuisé"
    # Réglé : un message « rétablie », une seule fois.
    exploitant.succeeded()
    await exploitant.flush(rt, start + timedelta(hours=27))
    exploitant.succeeded()
    await exploitant.flush(rt, start + timedelta(hours=28))
    found = await alerts(rt)
    assert [a.title for a in found][-1] == "L'IA est rétablie" and len(found) == 4
    async with rt.sessionmaker() as session:
        assert await platform.get(session, exploitant.STATE_KEY) is None


async def test_operator_alert_never_shows_the_key(rt: Runtime, settings: Settings) -> None:
    key = "sk-ant-api03-ABCDEFGHIJKLMNOP"
    monkey = settings.model_copy(update={"anthropic_api_key": key})
    rt_key = Runtime.create(monkey)
    try:
        causes: tuple[exploitant.Cause, ...] = ("cle_refusee", "credit_epuise", "quota")
        for cause in causes:
            exploitant.refused(cause)
            await exploitant.flush(rt_key, datetime.now(UTC) + timedelta(days=len(cause)))
    finally:
        await rt_key.dispose()
    for alert in await alerts(rt):
        shown = f"{alert.title} {alert.message}"
        assert "sk-" not in shown and key[-6:] not in shown
        assert not re.search(r"JOBBOT_|x-api-key", shown)
