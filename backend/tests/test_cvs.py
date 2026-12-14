"""CV adapté : sélection des blocs, retouches, mise en page, Word (docs/08 §4, 0.5.0-c)."""

import io
import json
from collections.abc import AsyncIterator
from datetime import UTC, datetime
from typing import Any

import pytest
from docx import Document as read_docx
from httpx import ASGITransport, AsyncClient
from pypdf import PdfReader
from sqlalchemy import select, text, update

from jobbot.api.app import create_app
from jobbot.db.models import Draft, LlmCall, Offer, OfferStatus, ProfileChunk, Setting
from jobbot.letters.cv_document import highlight
from jobbot.llm.client import RawResult
from jobbot.llm.pricing import Usage
from jobbot.runtime import Runtime
from jobbot.scoring import service

from .conftest import admin_engine, make_settings
from .test_letters import IDENTITY, FakeClient

NOW = datetime(2026, 10, 5, 8, 0, tzinfo=UTC)


@pytest.fixture
def fake(monkeypatch: pytest.MonkeyPatch) -> FakeClient:
    client = FakeClient()
    monkeypatch.setattr(service, "make_client", lambda _settings: client)
    return client


@pytest.fixture
async def rt() -> AsyncIterator[Runtime]:
    runtime = Runtime.create(make_settings(anthropic_api_key="sk-test"))
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE offers, profile_chunks, llm_calls, applications CASCADE"))
        await conn.execute(text("DELETE FROM settings WHERE key LIKE 'identity_%'"))
    yield runtime
    async with runtime.sessionmaker.begin() as session:
        await session.execute(
            update(Setting).where(Setting.key == "llm_monthly_budget_chf").values(value=10)
        )
    await runtime.dispose()


@pytest.fixture
async def api(rt: Runtime) -> AsyncIterator[AsyncClient]:
    app = create_app(rt.settings, rt)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client


async def setup(rt: Runtime) -> tuple[int, dict[str, int]]:
    async with rt.sessionmaker.begin() as session:
        chunks = {
            "stage": ProfileChunk(
                kind="experience",
                title="Stage DevOps — Acme (2024-2025)",
                content="Terraform sur AWS.",
            ),
            "web": ProfileChunk(kind="experience", title="Stage web", content="Vue.js et PHP."),
            "k8s": ProfileChunk(
                kind="competence", title="Kubernetes", content="K3s, Helm, kubernetes."
            ),
            "langues": ProfileChunk(
                kind="competence", title="Langues", content="Français, anglais B2."
            ),
            "ecole": ProfileChunk(kind="formation", title="École 42", content="Projets système."),
            "pref": ProfileChunk(
                kind="preference", title="Postes recherchés", content="DevOps junior"
            ),
        }
        offer = Offer(
            fingerprint="o1",
            title="Ingénieur DevOps junior",
            company="Acme SA",
            first_seen_at=NOW,
            last_seen_at=NOW,
            status=OfferStatus.TO_REVIEW,
        )
        session.add_all([*chunks.values(), offer])
        await session.flush()
        return offer.id, {k: c.id for k, c in chunks.items()}


def answer(ids: list[int], **extra: Any) -> RawResult:
    body = {
        "language": "fr",
        "headline": "Ingénieur DevOps junior — Kubernetes, Terraform",
        "summary": "Stage DevOps sur AWS avec Terraform ; Kubernetes au quotidien.",
        "chunk_ids": ids,
        "keywords": ["Terraform", "Kubernetes", "Ansible"],
        **extra,
    }
    return RawResult(json.dumps(body), "claude-opus-5", Usage(3000, 0, 0, 400), "end_turn")


async def test_write_cv(api: AsyncClient, rt: Runtime, fake: FakeClient) -> None:
    offer_id, ids = await setup(rt)
    await api.put("/api/identity", json=IDENTITY)
    # L'IA met la compétence avant le stage, cite une préférence et un bloc inconnu, oublie
    # la formation et les langues.
    fake.response = answer([ids["k8s"], ids["stage"], ids["pref"], 999999])

    response = await api.post(f"/api/offers/{offer_id}/cvs", json={"language": "fr"})
    assert response.status_code == 201
    cv = response.json()
    assert cv["chunk_ids"] == [ids["k8s"], ids["stage"], ids["langues"], ids["ecole"]]
    # « Ansible » n'est dans aucun bloc choisi : retiré.
    assert cv["keywords"] == ["Terraform", "Kubernetes"]
    assert [(b["id"], b["selected"]) for b in cv["blocks"]][-1] == (ids["web"], False)
    assert all(b["id"] != ids["pref"] for b in cv["blocks"])
    # L'ordre du CV d'origine, sans la préférence : de quoi dire ce que la version a changé (§14).
    assert ids["pref"] not in cv["origin_ids"]
    assert sorted(cv["origin_ids"]) == cv["origin_ids"]
    assert set(cv["origin_ids"]) == {b["id"] for b in cv["blocks"]}

    doc = cv["document"]
    assert doc["name"] == "Jean Exemple"
    assert doc["contacts"] == ["Rue du Test 1, 1020 Renens", "+41 79 000 00 00", "jean@example.org"]
    # Ordre fixe des rubriques, ordre de l'IA dans chaque rubrique.
    assert [s["key"] for s in doc["sections"]] == [
        "experience",
        "competence",
        "formation",
        "langues",
    ]
    competence = doc["sections"][1]["items"][0]
    assert [s["text"] for s in competence["content"] if s["strong"]] == ["kubernetes"]
    assert doc["sections"][3]["items"][0]["title"] is None

    sent = json.dumps(fake.params[0], ensure_ascii=False)
    for value in IDENTITY.values():
        assert value not in sent
    async with rt.sessionmaker() as session:
        assert list(await session.scalars(select(LlmCall.purpose))) == ["cv"]
        offer = await session.get(Offer, offer_id)
        assert offer is not None and offer.status == "preparing"


async def test_edit_application_and_docx(api: AsyncClient, rt: Runtime, fake: FakeClient) -> None:
    offer_id, ids = await setup(rt)
    await api.put("/api/identity", json=IDENTITY)
    fake.response = answer([ids["stage"], ids["k8s"]])
    cv = (await api.post(f"/api/offers/{offer_id}/cvs", json={})).json()

    edited = await api.put(
        f"/api/cvs/{cv['id']}",
        json={
            "headline": "Ingénieur DevOps junior",
            "summary": "Résumé corrigé.",
            "chunk_ids": [ids["web"], ids["stage"], ids["pref"]],
        },
    )
    assert edited.status_code == 200
    body = edited.json()
    assert body["chunk_ids"] == [ids["web"], ids["stage"]] and body["edited_at"]
    assert body["keywords"] == ["Terraform", "Kubernetes"]
    rejected = await api.put(
        f"/api/cvs/{cv['id']}", json={"headline": "", "summary": "", "chunk_ids": [ids["pref"]]}
    )
    assert rejected.status_code == 422

    prefill = (await api.get(f"/api/offers/{offer_id}/application-prefill")).json()
    created = (await api.post("/api/applications", json=prefill)).json()
    assert created["cv_draft_id"] == cv["id"] and created["letter_draft_id"] is None

    response = await api.get(f"/api/cvs/{cv['id']}/docx")
    assert (
        response.status_code == 200 and "CV%20-%20Acme" in response.headers["content-disposition"]
    )
    paragraphs = [p.text for p in read_docx(io.BytesIO(response.content)).paragraphs]
    assert paragraphs[0] == "Jean Exemple" and "Résumé corrigé." in paragraphs
    assert paragraphs.index("Stage web") < paragraphs.index("Stage DevOps — Acme (2024-2025)")
    assert "EXPÉRIENCES" in paragraphs

    pdf = await api.get(f"/api/cvs/{cv['id']}/pdf")
    assert pdf.status_code == 200 and "CV%20-%20Acme%20SA.pdf" in pdf.headers["content-disposition"]
    text_ = " ".join(page.extract_text() for page in PdfReader(io.BytesIO(pdf.content)).pages)
    assert "Jean Exemple" in text_ and "Résumé corrigé." in text_ and "EXPÉRIENCES" in text_
    assert text_.index("Stage web") < text_.index("Stage DevOps")
    styled = await api.get(f"/api/cvs/{cv['id']}/pdf", params={"modele": "moderne"})
    assert styled.status_code == 200 and styled.content != pdf.content

    # « J'ai relu le CV » (maquette Preparer) : gardé, puis défait par une retouche.
    read = (await api.put(f"/api/cvs/{cv['id']}/read", json={"read": True})).json()
    assert read["read_at"] is not None
    listed = (await api.get(f"/api/offers/{cv['offer_id']}/cvs")).json()
    assert next(c for c in listed if c["id"] == cv["id"])["read_at"] is not None
    unread = (await api.put(f"/api/cvs/{cv['id']}/read", json={"read": False})).json()
    assert unread["read_at"] is None
    assert (await api.put("/api/cvs/999999/read", json={"read": True})).status_code == 404


async def test_new_version_and_errors(api: AsyncClient, rt: Runtime, fake: FakeClient) -> None:
    offer_id, ids = await setup(rt)
    fake.response = answer([ids["stage"]])
    first = (await api.post(f"/api/offers/{offer_id}/cvs", json={})).json()
    fake.response = [
        answer([ids["k8s"]], language="en"),
        translation(
            {
                ids["stage"]: ("DevOps internship — Acme (2024-2025)", "Terraform on AWS."),
                ids["web"]: ("Web internship", "Vue.js and PHP."),
                ids["langues"]: ("Languages", "French, English B2."),
                ids["ecole"]: ("École 42", "Systems projects."),
            }
        ),
    ]
    second = (
        await api.post(
            f"/api/offers/{offer_id}/cvs",
            json={"instruction": "en anglais", "base_draft_id": first["id"]},
        )
    ).json()
    assert second["version"] == 2 and second["document"]["sections"][0]["heading"] == "Skills"
    assert "<version_precedente>" in fake.params[1]["messages"][0]["content"]
    assert second["document"]["missing_identity"] == ["nom", "rue", "NPA", "localité"]
    assert [c["version"] for c in (await api.get(f"/api/offers/{offer_id}/cvs")).json()] == [2, 1]
    # Le résumé d'avant l'adaptation (Kevin, 19.11) : vide pour la première version, celui de la
    # version de départ ensuite ; une retouche le garde.
    assert first["origin_summary"] == ""
    assert second["origin_summary"] == first["summary"] != ""
    edited = await api.put(
        f"/api/cvs/{second['id']}",
        json={"headline": "x", "summary": "autre", "chunk_ids": second["chunk_ids"]},
    )
    assert edited.json()["origin_summary"] == first["summary"]

    # « hello » (Kevin, 30.11) : refusée avant l'IA, aucune version, rien de décompté.
    calls = len(fake.params)
    for empty in ("hello", "Bonjour !", "merci", "?", "ok"):
        refused = await api.post(
            f"/api/offers/{offer_id}/cvs",
            json={"instruction": empty, "base_draft_id": second["id"]},
        )
        assert refused.status_code == 422
        assert refused.json()["detail"] == "Dis-moi ce que tu veux changer dans ton CV."
    assert len(fake.params) == calls
    assert [c["version"] for c in (await api.get(f"/api/offers/{offer_id}/cvs")).json()] == [2, 1]

    fake.response = answer([ids["pref"]])  # aucun bloc de CV
    assert (await api.post(f"/api/offers/{offer_id}/cvs", json={})).status_code == 502
    assert (await api.get("/api/cvs/999999/docx")).status_code == 404
    assert (await api.get("/api/offers/999999/cvs")).status_code == 404


async def _content(runtime: Runtime, draft_id: int) -> dict[str, Any]:
    async with runtime.sessionmaker() as session:
        draft = await session.scalar(select(Draft).where(Draft.id == draft_id))
        assert draft is not None
        return dict(draft.content)


async def _set_reasons(runtime: Runtime, draft_id: int, reasons: list[dict[str, Any]]) -> None:
    async with runtime.sessionmaker.begin() as session:
        draft = await session.get(Draft, draft_id)
        assert draft is not None
        draft.content = {**draft.content, "reasons": reasons}


async def test_api_reasons_and_user_origin(
    api: AsyncClient,
    rt: Runtime,
    fake: FakeClient,
) -> None:
    offer_id, ids = await setup(rt)
    fake.response = answer([ids["k8s"], ids["stage"]])
    cv = (await api.post(f"/api/offers/{offer_id}/cvs", json={})).json()
    # cv-v1 en service : pas de raison.
    assert cv["reasons"] == []
    await _set_reasons(
        rt,
        cv["id"],
        [
            {
                "target": "summary",
                "text": "L'annonce demande « Terraform ».",
                "quotes": ["Terraform"],
            },
            {
                "target": ids["k8s"],
                "text": "L'annonce cite « Kubernetes ».",
                "quotes": ["Kubernetes"],
            },
        ],
    )
    listed = (await api.get(f"/api/offers/{offer_id}/cvs")).json()[0]
    assert listed["reasons"] == [
        {
            "target": "summary",
            "origin": "ai",
            "text": "L'annonce demande « Terraform ».",
            "quotes": ["Terraform"],
        },
        {
            "target": ids["k8s"],
            "origin": "ai",
            "text": "L'annonce cite « Kubernetes ».",
            "quotes": ["Kubernetes"],
        },
    ]

    # Une retouche du résumé : le profil devient « Demandé par toi », le bloc garde sa raison.
    edited = (
        await api.put(
            f"/api/cvs/{cv['id']}",
            json={
                "headline": cv["headline"],
                "summary": "Mon résumé.",
                "chunk_ids": cv["chunk_ids"],
            },
        )
    ).json()
    assert [(r["target"], r["origin"], r["text"]) for r in edited["reasons"]] == [
        (ids["k8s"], "ai", "L'annonce cite « Kubernetes »."),
        ("summary", "user", None),
    ]

    # « Demander une modification du CV » : ce que la consigne change est demandé par toi.
    fake.response = answer(
        [ids["stage"], ids["k8s"], ids["langues"], ids["ecole"]], summary="Mon résumé."
    )
    second = (
        await api.post(f"/api/offers/{offer_id}/cvs", json={"instruction": "stage d'abord"})
    ).json()
    assert {(r["target"], r["origin"]) for r in second["reasons"]} == {
        ("summary", "user"),
        (ids["stage"], "user"),
        (ids["k8s"], "user"),
    }
    assert all(r["text"] is None for r in second["reasons"])
    assert [(r["target"], r["kind"], r["applied"]) for r in second["user_requests"]] == [
        ("summary", "summary", True),
        (ids["stage"], "moved", True),
        (ids["k8s"], "moved", True),
    ]

    # Nouvelle version sans consigne : les demandes restent connues ; celles qu'elle ne reprend
    # pas sont « applied: false » (« N de tes demandes ne sont pas reprises », à réappliquer).
    fake.response = answer([ids["k8s"], ids["stage"]])
    third = (await api.post(f"/api/offers/{offer_id}/cvs", json={})).json()
    assert [(r["target"], r["applied"]) for r in third["user_requests"]] == [
        ("summary", False),
        (ids["stage"], False),
        (ids["k8s"], False),
    ]
    assert third["reasons"] == []
    stored = await _content(rt, third["id"])
    assert stored["user_requests"][0] == {
        "target": "summary",
        "kind": "summary",
        "text": "Mon résumé.",
    }
    assert stored["user_requests"][1] == {"target": ids["stage"], "kind": "moved", "after": None}


def test_is_empty_request() -> None:
    from jobbot.llm.cv import is_empty_request

    for empty in ("hello", "Hello!", "salut ça va ?", "merci", "ok", "?", "👍", "a", "test"):
        assert is_empty_request(empty), empty
    for real in ("plus court", "Passer en anglais", "mets le stage en premier", "Kubernetes"):
        assert not is_empty_request(real), real


def test_highlight() -> None:
    segments = highlight("Terraform, terraformé et AWS.", ["terraform", "AWS"])
    assert [(s.text, s.strong) for s in segments] == [
        ("Terraform", True),
        (", terraformé et ", False),
        ("AWS", True),
        (".", False),
    ]


def translation(blocks: dict[int, tuple[str, str]]) -> RawResult:
    body = {"blocks": [{"id": i, "title": t, "content": c} for i, (t, c) in blocks.items()]}
    return RawResult(json.dumps(body), "claude-opus-5", Usage(800, 0, 0, 300), "end_turn")


def _texts(document: dict[str, Any]) -> list[str]:
    texts = [document["headline"], document["summary"]]
    for section in document["sections"]:
        for item in section["items"]:
            if section["key"] != "formation" and item["title"]:
                texts.append(item["title"])
            texts.append("".join(s["text"] for s in item["content"]))
    return texts


async def test_cv_entirely_in_its_language(api: AsyncClient, rt: Runtime, fake: FakeClient) -> None:
    """Kevin, 30.11 : un CV en anglais est en anglais partout ; ce test échoue s'il reste une
    phrase française. Noms propres, entreprises et diplômes officiels restent tels quels."""
    from jobbot.llm.cv_translate import PROMPT_VERSION, foreign_sentences

    offer_id, ids = await setup(rt)
    chosen = [ids["stage"], ids["web"], ids["k8s"], ids["langues"], ids["ecole"]]
    english = {
        ids["stage"]: ("DevOps internship — Acme (2024-2025)", "Terraform on AWS."),
        ids["web"]: ("Web internship", "Vue.js and PHP."),
        ids["langues"]: ("Languages", "French (native), English B2."),
        ids["ecole"]: ("École 42", "Systems projects."),
    }
    fake.response = [
        answer(
            chosen,
            language="en",
            headline="Junior DevOps engineer — Kubernetes, Terraform",
            summary="DevOps internship on AWS with Terraform; Kubernetes in daily use.",
        ),
        translation(english),
    ]
    cv = (await api.post(f"/api/offers/{offer_id}/cvs", json={"language": "en"})).json()
    assert foreign_sentences(_texts(cv["document"]), "en") == []
    assert (
        cv["document"]["sections"][0]["items"][0]["title"] == "DevOps internship — Acme (2024-2025)"
    )
    # Seuls les blocs dans une autre langue partent, sans les coordonnées (I-1).
    sent = fake.params[1]
    assert PROMPT_VERSION in sent["system"][0]["text"] or "<langue>en</langue>" in str(sent)
    assert "Kubernetes</titre>" not in str(sent["messages"]) and "Camille" not in str(sent)
    async with rt.sessionmaker() as session:
        calls = (await session.scalars(select(LlmCall))).all()
    assert len(calls) == 2  # la traduction est comptée (I-5)

    # Une nouvelle version reprend les traductions des blocs inchangés : un seul appel.
    fake.response = answer(chosen, language="en", headline="DevOps engineer", summary="Short.")
    calls_before = len(fake.params)
    second = (
        await api.post(
            f"/api/offers/{offer_id}/cvs",
            json={"language": "en", "instruction": "plus court", "base_draft_id": cv["id"]},
        )
    ).json()
    assert len(fake.params) == calls_before + 1
    assert foreign_sentences(_texts(second["document"]), "en") == []

    # Un bloc modifié depuis n'a plus de traduction valable : l'aperçu reprend son texte.
    async with rt.sessionmaker.begin() as session:
        chunk = await session.get(ProfileChunk, ids["web"])
        assert chunk is not None
        chunk.content = "Vue.js et PHP pour des clients."
    shown = (await api.get(f"/api/offers/{offer_id}/cvs")).json()[0]
    assert foreign_sentences(_texts(shown["document"]), "en") == ["Vue.js et PHP pour des clients."]


async def test_cv_translation_left_out_is_caught(
    api: AsyncClient, rt: Runtime, fake: FakeClient
) -> None:
    """Le contrôle lui-même : un bloc que l'IA n'a pas traduit reste repéré."""
    from jobbot.llm.cv_translate import foreign_sentences

    offer_id, ids = await setup(rt)
    fake.response = [
        answer([ids["stage"], ids["langues"]], language="en", headline="DevOps", summary="AWS."),
        translation({ids["stage"]: ("DevOps internship — Acme", "Terraform on AWS.")}),
    ]
    cv = (await api.post(f"/api/offers/{offer_id}/cvs", json={"language": "en"})).json()
    # La formation (ajoutée d'office) et les langues n'ont pas été traduites.
    assert foreign_sentences(_texts(cv["document"]), "en") == [
        "Projets système.",
        "Français, anglais B2.",
    ]


def test_foreign_sentences() -> None:
    from jobbot.llm.cv_translate import foreign_sentences, language_of

    assert language_of("Mise en place d'une plateforme pour 40 services") == "fr"
    assert language_of("Built a platform for the team and the clients") == "en"
    assert language_of("Lösungen für Kunden mit der Firma") == "de"
    assert language_of("Kubernetes, Helm, Argo CD") is None
    found = foreign_sentences(
        [
            "Terraform, Ansible ; réseaux, identités et coûts du cloud.",
            "Français (langue maternelle), anglais (C1).",
            "Since novembre 2026",
            "DevOps Engineer, Témoin Informatique SA (2014-2017)",  # entreprise : gardée
            "Native French, English (C1), German (B1).",
        ],
        "en",
    )
    assert found == [
        "Terraform, Ansible ; réseaux, identités et coûts du cloud.",
        "Français (langue maternelle), anglais (C1).",
        "Since novembre 2026",
    ]
    assert foreign_sentences(["Seit April 2024 bei der Firma."], "de") == []


def test_a_translation_that_changes_a_metric_is_not_kept() -> None:
    """CV Auterion (11.12) : une traduction ne change jamais un chiffre ; sinon le bloc reste dans
    sa langue d'origine, jamais faux."""
    import json

    from jobbot.llm.cv_translate import parse_output
    from jobbot.llm.scoring import ProfileChunkData

    chunk = ProfileChunkData(
        1, "experience", "Nagra", "Scripts : analyse d'un projet de 1-3 min à 2-5 secondes."
    )

    def answer(content: str) -> str:
        return json.dumps({"blocks": [{"id": 1, "title": "Nagra", "content": content}]})

    good = parse_output(answer("Scripts: project analysis from 1-3 min to 2-5 seconds."), [chunk])
    assert "1" in good
    wrong = "Scripts: project analysis from 1-5 minutes to about 5 seconds."
    assert parse_output(answer(wrong), [chunk]) == {}
