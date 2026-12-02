"""Mes alertes (docs/20 §1) : recherches proposées, liens par site, état d'après le journal."""

from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text, update

from jobbot.api.app import create_app
from jobbot.core.filter import Criteria, RemotePolicy
from jobbot.db.models import AlertSetup, Search
from jobbot.filtering.service import save_criteria
from jobbot.runtime import Runtime
from jobbot.settings import Settings

from .conftest import admin_engine

RESET = [
    "TRUNCATE alert_searches, searches CASCADE",
    "DELETE FROM settings WHERE key = 'alert_searches_proposed'",
    "UPDATE profiles SET preferences = '{}'::jsonb WHERE is_main",
]


@pytest.fixture
async def api(runtime: Runtime, settings: Settings) -> AsyncIterator[AsyncClient]:
    async with admin_engine().begin() as conn:
        for statement in RESET:
            await conn.execute(text(statement))
        await conn.execute(text("TRUNCATE criteria"))
        await conn.execute(
            text("UPDATE profiles SET preferences = CAST(:p AS jsonb) WHERE is_main").bindparams(
                p='{"domain_keywords": ["DevOps", "Kubernetes"]}'
            )
        )
    async with runtime.sessionmaker.begin() as session:
        await save_criteria(session, Criteria(locations=("Lausanne", "VD", "Genève")))
    app = create_app(settings, runtime)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client
    async with admin_engine().begin() as conn:
        for statement in RESET:
            await conn.execute(text(statement))
        await conn.execute(text("TRUNCATE criteria"))


async def add_alert(
    runtime: Runtime, source: str, label: str, days_ago: int = 1, parse_status: str = "parsed"
) -> None:
    async with runtime.sessionmaker.begin() as session:
        session.add(
            Search(
                source=source,
                message_id=f"<{source}-{label}-{days_ago}@test>",
                received_at=datetime.now(UTC) - timedelta(days=days_ago),
                subject=f"Nouvelles offres : {label}",
                alert_label=label,
                raw_key="emails/test.eml",
                parse_status=parse_status,
            )
        )


async def add_code(runtime: Runtime, source: str, days_ago: float = 0) -> None:
    """Un code de vérification du site (docs/112), effacé comme au bout de 30 minutes."""
    async with runtime.sessionmaker.begin() as session:
        session.add(
            Search(
                source=source,
                message_id=f"<code-{source}-{days_ago}@test>",
                received_at=datetime.now(UTC) - timedelta(days=days_ago),
                subject="Votre code de vérification",
                raw_key="emails/code.eml",
                parse_status="parsed",
                kind="code",
            )
        )


async def test_declared_alert_needs_a_site_email(api: AsyncClient, runtime: Runtime) -> None:
    """Kevin, 18.11 : une alerte déclarée créée reste à confirmer sans e-mail du site ; un
    e-mail ignoré, un e-mail d'un autre site ou un code trop ancien ne comptent pas."""
    page = (await api.get("/api/alert-searches")).json()
    search = page["searches"][0]

    def jobup(page: dict[str, Any]) -> str:
        found = next(s for s in page["searches"] if s["id"] == search["id"])
        return str(next(c for c in found["cells"] if c["site"] == "jobup")["status"])

    await api.put(f"/api/alert-searches/{search['id']}/sites/jobup")
    await add_code(runtime, "jobsch")
    await add_code(runtime, "jobup", days_ago=3)
    async with runtime.sessionmaker.begin() as session:
        session.add(
            Search(
                source="jobup",
                message_id="<ignored@test>",
                received_at=datetime.now(UTC),
                raw_key="emails/ignored.eml",
                parse_status="parsed",
                kind="ignored",
            )
        )
    assert jobup((await api.get("/api/alert-searches")).json()) == "pending"
    assert (await api.get("/api/today")).json()["alerts_waiting"] == 0
    # Un jour plus tard, toujours rien de jobup : rappel sur Aujourd'hui.
    async with runtime.sessionmaker.begin() as session:
        await session.execute(
            update(AlertSetup).values(created_at=datetime.now(UTC) - timedelta(hours=25))
        )
    assert (await api.get("/api/today")).json()["alerts_waiting"] == 1
    # Le code arrive un peu avant le clic : il compte.
    await add_code(runtime, "jobup", days_ago=1.1)
    assert jobup((await api.get("/api/alert-searches")).json()) == "created"


async def test_proposed_once_with_links(api: AsyncClient) -> None:
    page = (await api.get("/api/alert-searches")).json()
    # Chaque mot-clé de « Mon domaine » avec chaque lieu (le canton « VD » est écarté).
    assert [(s["terms"], s["location"]) for s in page["searches"]] == [
        ("DevOps", "Lausanne"),
        ("DevOps", "Genève"),
        ("Kubernetes", "Lausanne"),
        ("Kubernetes", "Genève"),
    ]
    urls = {c["site"]: c["url"] for c in page["searches"][0]["cells"]}
    assert urls["jobup"] == "https://www.jobup.ch/fr/emplois/?term=DevOps&location=Lausanne"
    assert urls["jobsch"] == "https://www.jobs.ch/fr/offres-emplois/?term=DevOps&location=Lausanne"
    assert (
        urls["linkedin"]
        == "https://www.linkedin.com/jobs/search/?keywords=DevOps&location=Lausanne"
    )
    assert urls["indeed"] == "https://ch-fr.indeed.com/jobs?q=DevOps&l=Lausanne"
    assert {s["slug"] for s in page["sites"] if s["prefilled"]} >= {"jobup", "jobsch", "linkedin"}
    assert page["mailbox"] is None  # collecte non configurée dans les tests
    # Supprimées, elles ne reviennent pas.
    for search in page["searches"]:
        await api.delete(f"/api/alert-searches/{search['id']}")
    assert (await api.get("/api/alert-searches")).json()["searches"] == []


async def test_status_and_crud(api: AsyncClient, runtime: Runtime) -> None:
    page = (await api.get("/api/alert-searches")).json()
    devops = page["searches"][0]
    for search in page["searches"][1:]:
        await api.delete(f"/api/alert-searches/{search['id']}")

    def cell(page: dict[str, Any], site: str) -> dict[str, Any]:
        return next(c for c in page["searches"][0]["cells"] if c["site"] == site)

    assert cell(page, "jobup")["status"] == "todo"
    # « J'ai créé l'alerte » seul : à confirmer, tant que jobup n'a rien écrit (Kevin, 18.11).
    declared = (await api.put(f"/api/alert-searches/{devops['id']}/sites/jobup")).json()
    assert cell(declared, "jobup")["status"] == "pending"
    assert (await api.put(f"/api/alert-searches/{devops['id']}/sites/inconnu")).status_code == 404
    # Le code de jobup est arrivé : l'alerte est créée, en attente du premier envoi.
    await add_code(runtime, "jobup")
    created = (await api.get("/api/alert-searches")).json()
    assert cell(created, "jobup")["status"] == "created"

    # Rien reçu depuis 4 jours : rappel sur Aujourd'hui.
    async with runtime.sessionmaker.begin() as session:
        await session.execute(
            update(AlertSetup).values(created_at=datetime.now(UTC) - timedelta(days=4))
        )
    assert (await api.get("/api/today")).json()["alerts_waiting"] == 1

    # « Reçue, aucune offre lue » (Kevin, 2.12) : l'e-mail est arrivé, l'analyseur n'y a rien lu.
    await add_alert(runtime, "jobup", "Ingénieur DevOps Lausanne", days_ago=2, parse_status="empty")
    empty = (await api.get("/api/alert-searches")).json()
    assert cell(empty, "jobup")["offers_read"] is False
    assert (
        next(s for s in (await api.get("/api/sites")).json() if s["slug"] == "jobup")["empty"] == 1
    )
    await add_alert(runtime, "jobup", "Ingénieur DevOps Lausanne")
    await add_alert(runtime, "indeed", "Kubernetes")  # autre site, autres mots
    received = (await api.get("/api/alert-searches")).json()
    assert (
        cell(received, "jobup")["status"] == "received" and cell(received, "jobup")["received_at"]
    )
    assert cell(received, "jobup")["offers_read"] is True
    assert cell(received, "indeed")["offers_read"] is None
    assert cell(received, "indeed")["status"] == "todo"
    assert (await api.get("/api/today")).json()["alerts_waiting"] == 0

    added = await api.post(
        "/api/alert-searches", json={"terms": "  Platform   engineer ", "location": ""}
    )
    new = next(s for s in added.json()["searches"] if s["terms"] == "Platform engineer")
    assert new["location"] is None
    assert next(c for c in new["cells"] if c["site"] == "jobup")["url"].endswith(
        "?term=Platform+engineer"
    )
    paused = await api.patch(
        f"/api/alert-searches/{new['id']}", json={"active": False, "location": "Sion"}
    )
    after = next(s for s in paused.json()["searches"] if s["id"] == new["id"])
    assert after["active"] is False and after["location"] == "Sion"
    unmarked = (await api.delete(f"/api/alert-searches/{devops['id']}/sites/jobup")).json()
    assert cell(unmarked, "jobup")["status"] == "received"  # l'alerte reçue compte toujours


async def test_remote_search_link_follows_policy(api: AsyncClient, runtime: Runtime) -> None:
    """Lien « en télétravail » (docs/26 §5) : LinkedIn seulement, et seulement si tu acceptes
    le télétravail complet."""

    def remote_urls(page: dict[str, Any]) -> dict[str, str | None]:
        return {c["site"]: c["remote_url"] for c in page["searches"][0]["cells"]}

    page = (await api.get("/api/alert-searches")).json()
    assert set(remote_urls(page).values()) == {None}
    async with runtime.sessionmaker.begin() as session:
        await save_criteria(
            session,
            Criteria(locations=("Lausanne",), remote_policy=RemotePolicy.FROM_SWITZERLAND),
        )
    urls = remote_urls((await api.get("/api/alert-searches")).json())
    assert urls["jobup"] is None
    linkedin = urls["linkedin"]
    assert linkedin is not None and "f_WT=2" in linkedin and "location=Switzerland" in linkedin


async def test_follow_search_with_profile_places_and_real_todo(
    api: AsyncClient, runtime: Runtime
) -> None:
    """« Suivre cette recherche » (recherche globale) : les mots, les lieux du profil (sans code
    de canton), et les sites où l'alerte reste à créer, d'après les cellules réelles."""
    await add_alert(runtime, "jobup", "Kubernetes")
    followed = await api.post("/api/alert-searches/follow", json={"terms": " Kubernetes "})
    assert followed.status_code == 201, followed.text
    data = followed.json()
    assert data["terms"] == "Kubernetes"
    assert data["locations"] == ["Lausanne", "Genève"]
    assert len(data["ids"]) == 2 and data["created"] == data["ids"]
    # jobup a déjà reçu une alerte « Kubernetes » : pas à créer ; les autres sites, si.
    sites = {s["slug"]: s["name"] for s in (await api.get("/api/alert-searches")).json()["sites"]}
    assert sites["jobup"] not in data["todo"]
    assert data["todo"] and set(data["todo"]) <= set(data["sites"])
    # Une seconde fois : rien n'est doublé.
    again = (await api.post("/api/alert-searches/follow", json={"terms": "kubernetes"})).json()
    assert again["created"] == [] and again["ids"] == data["ids"]


async def test_alert_created_starts_the_fast_collect(
    api: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """« J'ai créé l'alerte » lance le relevé rapide (docs/144), une fois par alerte nouvelle."""
    expected: list[bool] = []

    async def fake_expect(runtime: Runtime) -> bool:
        expected.append(True)
        return True

    monkeypatch.setattr("jobbot.api.routes.alerts.site_codes.expect", fake_expect)
    devops = (await api.get("/api/alert-searches")).json()["searches"][0]
    await api.put(f"/api/alert-searches/{devops['id']}/sites/jobup")
    assert expected == [True]
    # Déjà marquée : pas de second relevé.
    await api.put(f"/api/alert-searches/{devops['id']}/sites/jobup")
    assert expected == [True]


def test_google_jobs_url() -> None:
    """La recherche du métier sur Google Emplois (docs/144) : l'onglet Emplois (udm=8)."""
    from jobbot.alerts.service import google_jobs_url

    assert (
        google_jobs_url("chargée de communication", "Lausanne")
        == "https://www.google.com/search?q=charg%C3%A9e+de+communication+emploi+Lausanne&udm=8"
    )
    assert google_jobs_url("DevOps", None) == "https://www.google.com/search?q=DevOps+emploi&udm=8"


async def test_removed_search_is_kept_hidden_and_comes_back(api: AsyncClient) -> None:
    """Retirée, la recherche quitte la page mais sa ligne reste, en pause, pour ignorer les
    e-mails du site (Kevin, 17.11) ; la même recherche ajoutée de nouveau reprend cette ligne."""
    page = (await api.get("/api/alert-searches")).json()
    devops = page["searches"][0]
    after = (await api.delete(f"/api/alert-searches/{devops['id']}")).json()
    assert devops["id"] not in [s["id"] for s in after["searches"]]
    async with admin_engine().begin() as conn:
        row = (
            await conn.execute(
                text("SELECT active, removed_at FROM alert_searches WHERE id = :id"),
                {"id": devops["id"]},
            )
        ).one()
    assert row.active is False and row.removed_at is not None
    assert (await api.delete(f"/api/alert-searches/{devops['id']}")).status_code == 404
    assert (
        await api.patch(f"/api/alert-searches/{devops['id']}", json={"active": True})
    ).status_code == 404

    back = (
        await api.post("/api/alert-searches", json={"terms": "devops", "location": "lausanne"})
    ).json()
    again = next(s for s in back["searches"] if s["id"] == devops["id"])
    assert again["active"] is True
    assert len(back["searches"]) == len(page["searches"])
