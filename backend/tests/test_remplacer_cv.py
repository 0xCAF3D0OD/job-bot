"""« Remplacer ton CV ? » côté serveur (bug 8 ; accord de Kevin du 2.12.2026, docs/decisions/
2026-12-02-1210-remplacer-cv.md) : l'ancien document n'est effacé qu'après la lecture réussie du
nouveau ; en cas d'échec, rien ne change."""

# Les fixtures `api` et `fake` viennent de test_proposals.
# ruff: noqa: F811

import uuid
from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

import pytest
from httpx import AsyncClient
from sqlalchemy import select, text, update

from jobbot.db.models import Document, Draft, Notification, Offer, OfferStatus, ProfileChunk
from jobbot.llm.client import RawResult, Refused
from jobbot.llm.pricing import Usage
from jobbot.profile import reading
from jobbot.profile.reading import read_pending
from jobbot.runtime import Runtime

from .conftest import admin_engine
from .test_proposals import CV, FakeClient, api, fake, proposal_json, upload  # noqa: F401

NEW_CV = "Jean Exemple\nIngénieur cloud chez Beta (2025-2026) : Azure, Bicep.\nCompétences : Azure."
SENT = {"subject": "Candidature", "paragraphs": [{"text": "Stage chez Acme", "chunk_ids": [1]}]}


@pytest.fixture(autouse=True)
async def forget_notifications() -> AsyncIterator[None]:
    """Les autres tests comptent les notifications « cv_read » : celles d'ici sont effacées."""
    yield
    async with admin_engine().begin() as conn:
        await conn.execute(text("DELETE FROM notifications WHERE kind = 'cv_read'"))
        # La recherche et l'alerte du test des critères : les tests d'alertes comptent les leurs.
        await conn.execute(
            text("DELETE FROM alert_searches WHERE terms = 'Ingénieur DevOps remplacer-cv'")
        )


def stored_files(folder: Path) -> list[Path]:
    return sorted(folder.rglob("*.*"))


@pytest.fixture
def queued(monkeypatch: pytest.MonkeyPatch) -> list[str]:
    from jobbot.api.routes import profile as profile_routes

    calls: list[str] = []

    async def enqueue(_settings: object, name: str) -> bool:
        calls.append(name)
        return True

    monkeypatch.setattr(profile_routes, "enqueue", enqueue)
    monkeypatch.setattr(reading, "enqueue", enqueue)
    return calls


def runtime_of(api: AsyncClient) -> Runtime:
    rt: Runtime = api._transport.app.state.test_runtime  # type: ignore[attr-defined]
    return rt


async def replace(api: AsyncClient, old: int, name: str, data: bytes) -> Any:
    return await api.post(f"/api/documents?replaces={old}", files={"file": (name, data)})


async def setup_old_cv(api: AsyncClient) -> dict[str, int]:
    """L'ancien CV, deux blocs repris de lui (dont un modifié ensuite), un ajout manuel et une
    lettre déjà envoyée."""
    rt = runtime_of(api)
    old = await upload(api, "ancien.txt", CV.encode())
    async with rt.sessionmaker.begin() as session:
        untouched = ProfileChunk(
            document_id=old, kind="experience", title="Stage DevOps — Acme", content="AWS"
        )
        edited = ProfileChunk(
            document_id=old, kind="competence", title="Helm", content="Charts, écrit à la main"
        )
        manual = ProfileChunk(kind="preference", title="Télétravail", content="2 jours")
        offer = Offer(
            fingerprint=f"remplacer-cv-{uuid.uuid4().hex}",
            title="Ingénieur DevOps",
            company="Acme SA",
            location="Lausanne",
            first_seen_at=datetime.now(UTC),
            last_seen_at=datetime.now(UTC),
            status=OfferStatus.TO_REVIEW,
        )
        session.add_all([untouched, edited, manual, offer])
        await session.flush()
        session.add(Draft(offer_id=offer.id, kind="letter", version=1, language="fr", content=SENT))
        await session.flush()
        ids = {
            "old": old,
            "untouched": untouched.id,
            "edited": edited.id,
            "manual": manual.id,
            "offer": offer.id,
        }
    # Le bloc « Helm » a été modifié après coup par la personne.
    async with rt.sessionmaker.begin() as session:
        await session.execute(
            update(ProfileChunk)
            .where(ProfileChunk.id == ids["edited"])
            .values(created_at=datetime.now(UTC) - timedelta(days=3))
        )
    return ids


async def chunks(rt: Runtime) -> dict[int, ProfileChunk]:
    async with rt.sessionmaker() as session:
        return {c.id: c for c in await session.scalars(select(ProfileChunk))}


async def test_replacement_after_successful_reading(
    api: AsyncClient, fake: FakeClient, queued: list[str], tmp_path: Path
) -> None:
    rt = runtime_of(api)
    ids = await setup_old_cv(api)
    async with rt.sessionmaker() as session:
        old_doc = await session.get(Document, ids["old"])
        assert old_doc is not None
        old_file = tmp_path / old_doc.storage_key
    assert old_file.exists()

    response = await replace(api, ids["old"], "nouveau.txt", NEW_CV.encode())
    assert response.status_code == 201
    new = response.json()
    assert new["read_state"] == "reading" and new["replaces_id"] == ids["old"]
    assert queued == ["cv_read"]
    # Avant la lecture, l'ancien est entier : fichier, texte, blocs.
    assert old_file.exists()
    assert (await api.get(f"/api/documents/{ids['old']}/text")).json()["text"] == CV

    fake.response = RawResult(
        proposal_json(title="Ingénieur cloud — Beta", content="Azure, Bicep"),
        "claude-opus-5",
        Usage(1500, 0, 0, 800),
        "end_turn",
    )
    assert await read_pending(rt) == 1

    # L'ancien fichier et l'ancien texte ont disparu.
    assert not old_file.exists()
    assert (await api.get(f"/api/documents/{ids['old']}/text")).status_code == 404
    async with rt.sessionmaker() as session:
        assert await session.get(Document, ids["old"]) is None
        document = await session.get(Document, new["id"])
        assert document is not None
        assert document.replaces_id is None and document.read_state == "done"
        assert document.read_result is None
        [draft] = list(await session.scalars(select(Draft).where(Draft.offer_id == ids["offer"])))
    # Le bloc repris tel quel est remplacé ; le bloc modifié et l'ajout manuel restent.
    after = await chunks(rt)
    assert ids["untouched"] not in after
    assert after[ids["edited"]].content == "Charts, écrit à la main"
    assert after[ids["edited"]].document_id is None
    assert after[ids["manual"]].content == "2 jours"
    [added] = [c for c in after.values() if c.document_id == new["id"]]
    assert (added.kind, added.title) == ("experience", "Ingénieur cloud — Beta")
    # La lettre déjà envoyée garde sa copie, intacte.
    assert draft.content == SENT
    # La note des offres est refaite, la cloche le dit.
    assert queued == ["cv_read", "rescore"]
    async with rt.sessionmaker() as session:
        notes = list(await session.scalars(select(Notification.title)))
    assert "Ton CV est remplacé" in notes


async def test_reading_failure_keeps_the_old_cv(
    api: AsyncClient, fake: FakeClient, queued: list[str], tmp_path: Path
) -> None:
    rt = runtime_of(api)
    ids = await setup_old_cv(api)
    before = {i: (c.title, c.content, c.document_id) for i, c in (await chunks(rt)).items()}
    async with rt.sessionmaker() as session:
        old_doc = await session.get(Document, ids["old"])
        assert old_doc is not None
        old_file = tmp_path / old_doc.storage_key

    new = (await replace(api, ids["old"], "nouveau.txt", NEW_CV.encode())).json()
    async with rt.sessionmaker() as session:
        new_doc = await session.get(Document, new["id"])
        assert new_doc is not None
        new_file = tmp_path / new_doc.storage_key
    fake.response = Refused("refus")
    assert await read_pending(rt) == 0

    # L'ancien CV est intact ; le nouveau est retiré, fichier compris.
    assert old_file.exists() and not new_file.exists()
    assert (await api.get(f"/api/documents/{ids['old']}/text")).json()["text"] == CV
    assert [d["id"] for d in (await api.get("/api/documents")).json()] == [ids["old"]]
    after = {i: (c.title, c.content, c.document_id) for i, c in (await chunks(rt)).items()}
    assert after == before
    assert queued == ["cv_read"]
    async with rt.sessionmaker() as session:
        notes = list(await session.scalars(select(Notification.message)))
    assert "Ton nouveau CV n'a pas pu être lu : ton CV actuel est gardé" in notes


async def test_unreadable_new_cv_changes_nothing(
    api: AsyncClient, queued: list[str], tmp_path: Path
) -> None:
    rt = runtime_of(api)
    ids = await setup_old_cv(api)
    stored = stored_files(tmp_path)
    refused = await replace(api, ids["old"], "vide.txt", b"   ")
    assert refused.status_code == 422
    assert "ton CV actuel est gardé" in refused.json()["detail"]
    assert stored_files(tmp_path) == stored
    assert [d["id"] for d in (await api.get("/api/documents")).json()] == [ids["old"]]
    assert queued == []
    # Un ancien CV d'un autre compte, ou disparu : introuvable.
    missing = await replace(api, 999999, "nouveau.txt", NEW_CV.encode())
    assert missing.status_code == 404
    # Les trois blocs de l'ancien CV, plus le bloc « Kubernetes » du fixture.
    assert len(await chunks(rt)) == 4


async def test_replacement_never_touches_search_criteria_or_alerts(
    api: AsyncClient, fake: FakeClient, queued: list[str]
) -> None:
    """Décision de Kevin du 2.12 : les postes recherchés et les lieux ne changent jamais au
    remplacement du CV ; les alertes non plus, et l'encart « Tes critères ont changé » ne
    s'affiche pas."""
    rt = runtime_of(api)
    ids = await setup_old_cv(api)
    welcome = await api.put("/api/welcome", json={"roles": ["Ingénieur DevOps", "SRE"]})
    assert welcome.status_code < 300, welcome.text
    page = (
        await api.post("/api/alert-searches", json={"terms": "Ingénieur DevOps remplacer-cv"})
    ).json()
    first = next(s for s in page["searches"] if s["terms"] == "Ingénieur DevOps remplacer-cv")
    created = await api.put(f"/api/alert-searches/{first['id']}/sites/{page['sites'][0]['slug']}")
    assert created.status_code < 300, created.text
    criteria = (await api.get("/api/criteria")).json()
    before = (await api.get("/api/alert-searches")).json()
    assert before["criteria_changed"] is False

    new = (await replace(api, ids["old"], "nouveau.txt", NEW_CV.encode())).json()
    assert await read_pending(rt) == 1
    async with rt.sessionmaker() as session:
        assert await session.get(Document, ids["old"]) is None
        assert await session.get(Document, new["id"]) is not None

    assert (await api.get("/api/criteria")).json() == criteria
    after = (await api.get("/api/alert-searches")).json()
    assert after["criteria_changed"] is False
    assert after["searches"] == before["searches"]
