"""Les recherches préparées par métier (docs/121 §B, docs/122) et la première alerte d'un site."""

import json
from collections.abc import AsyncIterator
from pathlib import Path
from typing import Any

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select, text

from jobbot import accounts
from jobbot.alerts import trades
from jobbot.api.app import create_app
from jobbot.auth import passwords
from jobbot.collect import service
from jobbot.db.models import Notification, User
from jobbot.llm.client import RawResult
from jobbot.llm.pricing import Usage
from jobbot.runtime import Runtime
from jobbot.scoring import service as scoring_service

from . import test_collect
from .conftest import admin_engine, make_settings
from .test_collect import FakeMailbox

collect_runtime = test_collect.collect_runtime
imap_settings = test_collect.imap_settings
mailbox = test_collect.mailbox

PASSWORD = "un-mot-de-passe-solide"
FIXTURES = Path(__file__).parent / "fixtures" / "emails"


@pytest.mark.parametrize(
    ("typed", "name"),
    [
        ("Communicante", "Chargé·e de communication"),
        ("Employée de commerce", "Employé·e de commerce"),
        ("aide-soignante", "Aide-soignant·e"),
        ("Menuisier poseur", "Menuisier·ère"),
        ("DevOps", "Ingénieur·e DevOps"),
        ("Astronaute", None),
        ("ab", None),
    ],
)
def test_match(typed: str, name: str | None) -> None:
    found = trades.match(typed)
    assert (found.name if found else None) == name


def test_the_list_is_the_one_validated() -> None:
    """docs/122 : 63 métiers, 1 à 3 recherches chacun."""
    assert len(trades.TRADES) == 63
    assert all(1 <= len(t.searches) <= 3 for t in trades.TRADES)


def test_parse_ai_searches() -> None:
    text_ = 'Voici : {"searches": ["astronaute", " ingénieur spatial ", "astronaute", "x"]}'
    assert trades.parse_searches(text_) == ["astronaute", "ingénieur spatial", "x"]
    assert trades.parse_searches("pas de json") == []


class FakeClient:
    def __init__(self, answer: str) -> None:
        self.answer = answer
        self.params: list[dict[str, Any]] = []

    async def score(self, params: dict[str, Any]) -> RawResult:
        self.params.append(params)
        return RawResult(self.answer, "claude-haiku-4-5", Usage(100, 0, 0, 30), "end_turn")


@pytest.fixture
async def guest() -> AsyncIterator[Runtime]:
    runtime = Runtime.create(make_settings(auth_enabled=True, anthropic_api_key="sk-test"))
    async with runtime.sessionmaker.begin() as session:
        session.add(User(username="lea-metier", password_hash=passwords.hash_password(PASSWORD)))
    yield runtime
    async with admin_engine().begin() as conn:
        await conn.execute(text("DELETE FROM users WHERE username = 'lea-metier'"))
    await runtime.dispose()


async def _terms(runtime: Runtime, trade: str, roles: list[str]) -> list[str]:
    app = create_app(runtime.settings, runtime)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://localhost") as api:
        await api.post("/api/auth/login", json={"username": "lea-metier", "password": PASSWORD})
        await api.put("/api/welcome", json={"trade": trade, "roles": roles})
        page = (await api.get("/api/alert-searches")).json()
    return [s["terms"] for s in page["searches"]]


async def test_searches_are_the_roles_as_written(guest: Runtime) -> None:
    """Les postes choisis, tels qu'écrits, le premier d'abord (Kevin, 1.12, bug 24) : les
    recherches de référence du métier ne sont ni montrées ni copiées."""
    terms = await _terms(guest, "Communicante", ["Responsable communication", "Communication"])
    assert terms == ["Responsable communication", "Communication"]
    # Sans poste, le métier tel qu'écrit.
    assert await _terms(guest, "Communicante", []) == ["Communicante"]


async def test_searches_follow_the_roles_until_an_alert_exists(guest: Runtime) -> None:
    """Bug 9 : recalculées à chaque changement tant qu'aucune alerte n'existe ; une recherche
    ajoutée par la personne reste ; après « J'ai créé l'alerte », plus rien ne change."""
    app = create_app(guest.settings, guest)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://localhost") as api:
        await api.post("/api/auth/login", json={"username": "lea-metier", "password": PASSWORD})
        await api.put("/api/welcome", json={"trade": "Vendeuse", "roles": ["Employée de commerce"]})
        page = (await api.get("/api/alert-searches")).json()
        assert [s["terms"] for s in page["searches"]] == ["Employée de commerce"]
        mine = await api.post("/api/alert-searches", json={"terms": "caissière"})
        assert mine.status_code < 300
        await api.put("/api/welcome", json={"roles": ["Magasinier cariste", "Chauffeur-livreur"]})
        page = (await api.get("/api/alert-searches")).json()
        assert [s["terms"] for s in page["searches"]] == [
            "caissière",
            "Magasinier cariste",
            "Chauffeur-livreur",
        ]
        first = next(s for s in page["searches"] if s["terms"] == "Magasinier cariste")
        site = page["sites"][0]["slug"]
        done = await api.put(f"/api/alert-searches/{first['id']}/sites/{site}")
        assert done.status_code < 300, done.text
        await api.put("/api/welcome", json={"roles": ["Comptable"]})
        page = (await api.get("/api/alert-searches")).json()
        assert "Comptable" not in [s["terms"] for s in page["searches"]]
        assert "Magasinier cariste" in [s["terms"] for s in page["searches"]]


async def test_update_after_criteria_change(guest: Runtime) -> None:
    """Bug 9 (accord de Kevin du 2.12) : une fois une alerte créée, un changement de postes
    montre l'encart ; « Mettre à jour » applique la règle d'avant la première alerte. Une
    alerte déjà créée n'est jamais effacée, une proposition jamais créée est retirée, un ajout
    ou une modification de la personne reste ; l'encart disparaît puis revient au changement
    suivant."""

    def terms(page: dict[str, Any]) -> list[str]:
        return [s["terms"] for s in page["searches"]]

    app = create_app(guest.settings, guest)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://localhost") as api:
        await api.post("/api/auth/login", json={"username": "lea-metier", "password": PASSWORD})
        roles = ["Magasinier cariste", "Chauffeur-livreur", "Préparateur de commandes"]
        await api.put("/api/welcome", json={"trade": "Logisticien", "roles": roles})
        page = (await api.get("/api/alert-searches")).json()
        assert terms(page) == roles and page["criteria_changed"] is False
        assert (await api.post("/api/alert-searches", json={"terms": "cariste"})).status_code < 300
        by_terms = {s["terms"]: s["id"] for s in page["searches"]}
        edited = await api.patch(
            f"/api/alert-searches/{by_terms['Chauffeur-livreur']}",
            json={"terms": "Chauffeur poids lourd"},
        )
        assert edited.status_code < 300, edited.text
        site = page["sites"][0]["slug"]
        created = await api.put(
            f"/api/alert-searches/{by_terms['Magasinier cariste']}/sites/{site}"
        )
        assert created.status_code < 300, created.text

        await api.put("/api/welcome", json={"roles": ["Comptable"]})
        page = (await api.get("/api/alert-searches")).json()
        assert page["criteria_changed"] is True
        assert "Comptable" not in terms(page)

        page = (await api.post("/api/alert-searches/update-searches")).json()
        assert page["criteria_changed"] is False
        assert sorted(terms(page)) == sorted(
            ["Magasinier cariste", "Chauffeur poids lourd", "cariste", "Comptable"]
        )
        # Rien ne bouge tant que les critères ne changent pas.
        assert (await api.get("/api/alert-searches")).json()["criteria_changed"] is False
        await api.put("/api/welcome", json={"roles": ["Comptable", "Aide-comptable"]})
        page = (await api.get("/api/alert-searches")).json()
        assert page["criteria_changed"] is True
        assert "Aide-comptable" not in terms(page)


async def test_unknown_trade_asks_the_ai_once(
    guest: Runtime, monkeypatch: pytest.MonkeyPatch
) -> None:
    fake = FakeClient(json.dumps({"searches": ["astronaute", "ingénieur spatial"]}))
    monkeypatch.setattr(scoring_service, "make_client", lambda _settings: fake)
    # Les recherches de l'IA restent internes : la recherche montrée est le métier tel qu'écrit.
    assert await _terms(guest, "Astronaute", []) == ["Astronaute"]
    # Seul le nom du métier part à l'IA.
    assert fake.params[0]["messages"][0]["content"] == "<metier>Astronaute</metier>"
    await _terms(guest, "Astronaute", [])
    assert len(fake.params) == 1


async def test_first_alert_of_a_site_is_announced(
    collect_runtime: Runtime, mailbox: FakeMailbox
) -> None:
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE notifications"))
    mailbox.add((FIXTURES / "jobup-1.eml").read_bytes(), "<jobup-1>")
    with accounts.use(None):
        await service.collect(collect_runtime)
    mailbox.add((FIXTURES / "jobup-2.eml").read_bytes(), "<jobup-2>")
    with accounts.use(None):
        await service.collect(collect_runtime)
    async with collect_runtime.sessionmaker() as session:
        notes = list(
            await session.scalars(select(Notification).where(Notification.kind == "first_alert"))
        )
    assert [n.message for n in notes] == ["jobup t'a envoyé ses premières offres : 5."]
