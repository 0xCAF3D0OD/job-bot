"""Lettre de motivation : rédaction, versions, assemblage, Word (docs/08 §3, 0.5.0-b)."""

import io
import json
from collections.abc import AsyncIterator
from datetime import UTC, date, datetime
from typing import Any

import anthropic
import httpx2
import pytest
from docx import Document as read_docx
from httpx import ASGITransport, AsyncClient
from pypdf import PdfReader
from sqlalchemy import select, text, update

from jobbot.api.app import create_app
from jobbot.db.models import (
    Evaluation,
    LlmCall,
    Offer,
    OfferStatus,
    ProfileChunk,
    Setting,
)
from jobbot.letters.document import Identity, Recipient, assemble, format_date
from jobbot.llm.client import RawResult
from jobbot.llm.pricing import Usage
from jobbot.runtime import Runtime
from jobbot.scoring import service

from .conftest import admin_engine, make_settings

NOW = datetime(2026, 10, 5, 8, 0, tzinfo=UTC)
IDENTITY = {
    "name": "Jean Exemple",
    "street": "Rue du Test 1",
    "postcode": "1020",
    "city": "Renens",
    "phone": "+41 79 000 00 00",
    "email": "jean@example.org",
}


def letter_json(chunk_ids: list[int], **extra: Any) -> str:
    return json.dumps(
        {
            "language": "fr",
            "subject": "Objet : Candidature au poste d'ingénieur DevOps junior",
            "paragraphs": [
                {"text": "Je postule au poste d'ingénieur DevOps junior.", "chunk_ids": []},
                {"text": "J'administre un cluster K3s.", "chunk_ids": [*chunk_ids, 999999]},
                {"text": "  ", "chunk_ids": []},
            ],
            "employer": {
                "address": "Avenue de l'Exemple 5\n1003 Lausanne",
                "contact_name": "Mme Dupont",
                "contact_phone": None,
            },
            **extra,
        }
    )


class FakeClient:
    def __init__(self) -> None:
        # Une réponse, ou une suite de réponses servies dans l'ordre (rédaction, relecture…).
        self.response: RawResult | Exception | list[RawResult] | None = None
        self.params: list[dict[str, Any]] = []

    async def score(self, params: dict[str, Any]) -> RawResult:
        self.params.append(params)
        assert self.response is not None
        if isinstance(self.response, list):
            return self.response.pop(0)
        if isinstance(self.response, Exception):
            raise self.response
        return self.response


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
        await conn.execute(
            text("DELETE FROM settings WHERE key LIKE 'identity_%' OR key LIKE 'apply_%'")
        )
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


async def setup_offer(rt: Runtime) -> tuple[int, int]:
    async with rt.sessionmaker.begin() as session:
        chunk = ProfileChunk(kind="competence", title="Kubernetes", content="K3s, Helm")
        offer = Offer(
            fingerprint="o1",
            title="Ingénieur DevOps junior",
            company="Acme SA",
            location="Lausanne, VD",
            description="Nous cherchons un ingénieur DevOps. Contact : Mme Dupont.",
            first_seen_at=NOW,
            last_seen_at=NOW,
            status=OfferStatus.TO_REVIEW,
        )
        session.add_all([chunk, offer])
        await session.flush()
        session.add(
            Evaluation(
                offer_id=offer.id,
                filter_passed=True,
                filter_reasons=[],
                criteria_hash="x",
                score=72,
                strengths=[{"text": "Kubernetes pratiqué", "chunk_ids": [chunk.id]}],
                gaps=[{"text": "Pas de VMware", "chunk_ids": []}],
            )
        )
        return offer.id, chunk.id


def answer(chunk_id: int, **extra: Any) -> RawResult:
    return RawResult(
        letter_json([chunk_id], **extra), "claude-opus-5", Usage(3000, 0, 0, 1200), "end_turn"
    )


async def test_write_letter(api: AsyncClient, rt: Runtime, fake: FakeClient) -> None:
    offer_id, chunk_id = await setup_offer(rt)
    await api.put("/api/identity", json=IDENTITY)
    fake.response = answer(chunk_id)

    response = await api.post(f"/api/offers/{offer_id}/letters", json={})
    assert response.status_code == 201
    letter = response.json()
    assert letter["version"] == 1 and letter["language"] == "fr"
    assert letter["subject"] == "Candidature au poste d'ingénieur DevOps junior"
    # Paragraphe vide retiré, bloc inconnu retiré.
    assert [p["chunk_ids"] for p in letter["paragraphs"]] == [[], [chunk_id]]
    doc = letter["document"]
    assert doc["sender"] == [
        "Jean Exemple",
        "Rue du Test 1",
        "1020 Renens",
        "+41 79 000 00 00",
        "jean@example.org",
    ]
    assert doc["recipient"] == [
        "Acme SA",
        "À l'attention de Mme Dupont",
        "Avenue de l'Exemple 5",
        "1003 Lausanne",
    ]
    assert doc["place_date"].startswith("Renens, le ")
    assert doc["salutation"] == "Madame, Monsieur,"
    assert doc["missing_identity"] == []

    # Les coordonnées ne partent jamais vers l'IA ; la note et la langue, si.
    sent = json.dumps(fake.params[0], ensure_ascii=False)
    for value in IDENTITY.values():
        assert value not in sent
    assert "Pas de VMware" in sent and "<langue>auto</langue>" in sent
    assert fake.params[0]["output_config"]["effort"] == "medium"

    assert await offer_status(rt, offer_id) == "preparing"
    # Aucune adresse connue : celle relevée par l'IA devient celle de l'offre (« letter »).
    offer = (await api.get(f"/api/offers/{offer_id}")).json()
    assert offer["company_address"] == "Avenue de l'Exemple 5\n1003 Lausanne"
    assert offer["company_address_source"] == "letter"
    async with rt.sessionmaker() as session:
        assert list(await session.scalars(select(LlmCall.purpose))) == ["letter"]


async def offer_status(rt: Runtime, offer_id: int) -> str:
    async with rt.sessionmaker() as session:
        offer = await session.get(Offer, offer_id)
        assert offer is not None
        return offer.status


async def test_form_answers_never_sent_to_the_model(
    api: AsyncClient, rt: Runtime, fake: FakeClient
) -> None:
    # Récapitulatif du 11 novembre, PR 44 : les réponses pour les formulaires de candidature
    # (LinkedIn, site, permis, disponibilité, préavis, salaire) ne vont jamais dans ce que lit l'IA.
    offer_id, chunk_id = await setup_offer(rt)
    answers = {
        "linkedin": "linkedin.com/in/sentinelle-linkedin",
        "website": "sentinelle-site.example",
        "permit": "Sentinelle permis",
        "availability": "Sentinelle disponibilité",
        "notice": "Sentinelle préavis",
        "salary": "987654",
        "salary_mode": "demander",
    }
    await api.put("/api/identity", json={**IDENTITY, **answers})
    fake.response = answer(chunk_id)
    assert (await api.post(f"/api/offers/{offer_id}/letters", json={})).status_code == 201
    assert fake.params
    sent = json.dumps(fake.params, ensure_ascii=False, default=str).lower()
    for marker in ("sentinelle", "987654", "demander"):
        assert marker not in sent


async def test_new_version_with_instruction(
    api: AsyncClient, rt: Runtime, fake: FakeClient
) -> None:
    offer_id, chunk_id = await setup_offer(rt)
    fake.response = answer(chunk_id)
    first = (await api.post(f"/api/offers/{offer_id}/letters", json={})).json()
    fake.response = answer(chunk_id, language="en")
    second = (
        await api.post(
            f"/api/offers/{offer_id}/letters",
            json={"instruction": "en anglais", "language": "en", "base_draft_id": first["id"]},
        )
    ).json()
    assert second["version"] == 2 and second["instruction"] == "en anglais"
    assert second["document"]["salutation"] == "Dear Sir or Madam,"
    user = fake.params[1]["messages"][0]["content"]
    assert "<version_precedente>" in user and "en anglais" in user and "<langue>en</langue>" in user
    # Sans coordonnées : l'en-tête signale ce qui manque.
    assert second["document"]["missing_identity"] == ["nom", "rue", "NPA", "localité"]
    versions = (await api.get(f"/api/offers/{offer_id}/letters")).json()
    assert [v["version"] for v in versions] == [2, 1]


async def test_edit_then_application_and_docx(
    api: AsyncClient, rt: Runtime, fake: FakeClient
) -> None:
    offer_id, chunk_id = await setup_offer(rt)
    await api.put("/api/identity", json=IDENTITY)
    fake.response = answer(chunk_id)
    first = (await api.post(f"/api/offers/{offer_id}/letters", json={})).json()
    await api.post(f"/api/offers/{offer_id}/letters", json={})

    # La version 1 modifiée devient celle qui compte.
    edited = await api.put(
        f"/api/letters/{first['id']}",
        json={
            "subject": "Candidature",
            "paragraphs": [
                {"text": "Texte corrigé.", "chunk_ids": []},
                {"text": "Une lettre d'avant — avec un tiret.", "chunk_ids": []},
            ],
        },
    )
    assert edited.status_code == 200 and edited.json()["edited_at"]
    # Le texte rendu n'a jamais de tiret cadratin, même enregistré avec.
    assert edited.json()["paragraphs"][1]["text"] == "Une lettre d'avant, avec un tiret."

    prefill = (await api.get(f"/api/offers/{offer_id}/application-prefill")).json()
    assert prefill["company_address"] == "Avenue de l'Exemple 5, 1003 Lausanne"
    assert prefill["contact_name"] == "Mme Dupont"
    created = (
        await api.post(
            "/api/applications",
            json={k: v for k, v in prefill.items()},
        )
    ).json()
    assert created["letter_draft_id"] == first["id"]

    response = await api.get(f"/api/letters/{first['id']}/docx")
    assert response.status_code == 200
    assert "Acme" in response.headers["content-disposition"]
    paragraphs = [p.text for p in read_docx(io.BytesIO(response.content)).paragraphs]
    # Jamais justifiée (WCAG 1.4.8).
    assert all(p.alignment != 3 for p in read_docx(io.BytesIO(response.content)).paragraphs)
    assert "Objet : Candidature" in paragraphs and "Texte corrigé." in paragraphs
    assert all("—" not in p for p in paragraphs)
    assert any("Jean Exemple" in p for p in paragraphs)

    pdf = await api.get(f"/api/letters/{first['id']}/pdf")
    assert pdf.status_code == 200 and pdf.headers["content-type"] == "application/pdf"
    assert "Lettre%20-%20Acme%20SA.pdf" in pdf.headers["content-disposition"]
    text_ = " ".join(page.extract_text() for page in PdfReader(io.BytesIO(pdf.content)).pages)
    assert "Objet : Candidature" in text_ and "Texte corrigé." in text_
    assert "Jean Exemple" in text_
    assert (await api.get("/api/letters/999999/pdf")).status_code == 404
    # Le modèle choisi (maquette Preparer) ; un modèle inconnu est refusé.
    styled = await api.get(f"/api/letters/{first['id']}/pdf", params={"modele": "classique"})
    assert styled.status_code == 200 and b"Times-Roman" in styled.content
    unknown = await api.get(f"/api/letters/{first['id']}/pdf", params={"modele": "x"})
    assert unknown.status_code == 422


async def test_errors(api: AsyncClient, rt: Runtime, fake: FakeClient) -> None:
    assert (await api.post("/api/offers/999999/letters", json={})).status_code == 404
    offer_id, chunk_id = await setup_offer(rt)

    fake.response = RawResult("pas du json", "claude-opus-5", Usage(10, 0, 0, 10), "end_turn")
    assert (await api.post(f"/api/offers/{offer_id}/letters", json={})).status_code == 502

    request = httpx2.Request("POST", "https://api.anthropic.com/v1/messages")
    fake.response = anthropic.BadRequestError(
        "Your credit balance is too low",
        response=httpx2.Response(400, request=request),
        body={"error": {"message": "Your credit balance is too low"}},
    )
    response = await api.post(f"/api/offers/{offer_id}/letters", json={})
    assert response.status_code == 409

    async with rt.sessionmaker.begin() as session:
        await session.execute(
            update(Setting).where(Setting.key == "llm_monthly_budget_chf").values(value=0)
        )
    fake.response = answer(chunk_id)
    response = await api.post(f"/api/offers/{offer_id}/letters", json={})
    assert response.status_code == 409 and "plafond" in response.json()["detail"]
    assert (
        await api.put("/api/letters/999999", json={"subject": "x", "paragraphs": [{"text": "y"}]})
    ).status_code == 404


async def test_letter_needs_profile(api: AsyncClient, rt: Runtime, fake: FakeClient) -> None:
    async with rt.sessionmaker.begin() as session:
        offer = Offer(fingerprint="o2", title="x", first_seen_at=NOW, last_seen_at=NOW)
        session.add(offer)
        await session.flush()
        offer_id = offer.id
    response = await api.post(f"/api/offers/{offer_id}/letters", json={})
    assert response.status_code == 409 and "bloc de profil" in response.json()["detail"]
    assert fake.params == []


def test_assemble_languages() -> None:
    assert format_date(date(2026, 10, 1), "fr") == "1er octobre 2026"
    assert format_date(date(2026, 3, 5), "de") == "5. März 2026"
    identity = Identity(name="Jean Exemple", city="Renens", postcode="1020", street="Rue 1")
    letter = assemble(
        identity, Recipient("Beta AG"), "de", "Bewerbung", ["Text."], date(2026, 10, 5)
    )
    assert letter.place_date == "Renens, 5. Oktober 2026"
    assert letter.closing == "Freundliche Grüsse" and letter.subject_line == "Bewerbung"
    # Sans adresse ni lieu : le service seul (décision de Kevin du 10.12.2026).
    assert letter.recipient == ["Beta AG", "Personalabteilung"]


async def test_get_offer(api: AsyncClient, rt: Runtime) -> None:
    offer_id, _ = await setup_offer(rt)
    offer = (await api.get(f"/api/offers/{offer_id}")).json()
    assert offer["id"] == offer_id and offer["title"] == "Ingénieur DevOps junior"
    assert (await api.get("/api/offers/999999")).status_code == 404


def test_letter_has_no_em_dash() -> None:
    """Jamais de tiret cadratin : la consigne le demande, le garde-fou le retire."""
    from jobbot.llm.letter import INSTRUCTIONS, parse_output
    from jobbot.llm.style import no_dash

    assert "tiret cadratin" in INSTRUCTIONS
    raw = json.dumps(
        {
            "language": "fr",
            "subject": "Candidature — ingénieur DevOps",
            "paragraphs": [
                {"text": "Votre plateforme — et son équipe — m'intéresse.", "chunk_ids": []},
                {"text": "Un taux de 80\u2013100 % me convient — merci.", "chunk_ids": []},
            ],
            "employer": {"address": None, "contact_name": None, "contact_phone": None},
        }
    )
    output = parse_output(raw, [])
    texts = [output.subject, *(p.text for p in output.paragraphs)]
    assert all("—" not in t for t in texts)
    assert output.paragraphs[0].text == "Votre plateforme, et son équipe, m'intéresse."
    assert output.paragraphs[1].text == "Un taux de 80\u2013100 % me convient, merci."
    assert no_dash("Fin — .") == "Fin."


async def test_instruction_changes_salutation(
    api: AsyncClient, rt: Runtime, fake: FakeClient
) -> None:
    """« Dear Hiring Committee » change la formule d'appel : l'IA la reçoit et la renvoie."""
    offer_id, chunk_id = await setup_offer(rt)
    fake.response = answer(chunk_id, language="en")
    first = (await api.post(f"/api/offers/{offer_id}/letters", json={"language": "en"})).json()
    # Une version d'avant les formules : celles de la langue.
    assert first["document"]["salutation"] == "Dear Sir or Madam,"
    fake.response = answer(
        chunk_id, language="en", salutation="Dear Hiring Committee,", closing="Yours sincerely,"
    )
    second = (
        await api.post(
            f"/api/offers/{offer_id}/letters",
            json={"instruction": "Dear Hiring Committee", "base_draft_id": first["id"]},
        )
    ).json()
    assert second["document"]["salutation"] == "Dear Hiring Committee,"
    assert second["document"]["closing"] == "Yours sincerely,"
    # La version précédente donne ses formules à l'IA, qui les reprend ou les change.
    fake.response = answer(
        chunk_id,
        language="en",
        salutation="Dear Hiring Committee,",
        closing="Yours sincerely,",
        paragraphs=[{"text": "Shorter.", "chunk_ids": []}],
    )
    await api.post(
        f"/api/offers/{offer_id}/letters",
        json={"instruction": "shorter", "base_draft_id": second["id"]},
    )
    assert "formule d'appel : Dear Hiring Committee," in fake.params[2]["messages"][0]["content"]
    schema = fake.params[0]["output_config"]["format"]["schema"]
    assert {"salutation", "closing", "refusal"} <= set(schema["required"])


async def test_instruction_refused_or_without_effect(
    api: AsyncClient, rt: Runtime, fake: FakeClient
) -> None:
    """Hors de portée ou sans effet : une ligne, et aucune version créée."""
    offer_id, chunk_id = await setup_offer(rt)
    fake.response = answer(chunk_id)
    first = (await api.post(f"/api/offers/{offer_id}/letters", json={})).json()

    refusal = "Je ne peux pas modifier tes coordonnées ici : va dans Profil."
    fake.response = answer(chunk_id, refusal=refusal)
    refused = await api.post(
        f"/api/offers/{offer_id}/letters",
        json={"instruction": "change mon numéro de téléphone", "base_draft_id": first["id"]},
    )
    assert refused.status_code == 422 and refused.json()["detail"] == refusal

    fake.response = answer(chunk_id)
    same = await api.post(
        f"/api/offers/{offer_id}/letters",
        json={"instruction": "garde tout", "base_draft_id": first["id"]},
    )
    assert same.status_code == 422
    assert same.json()["detail"].startswith("Cette consigne ne change rien")
    versions = (await api.get(f"/api/offers/{offer_id}/letters")).json()
    assert [v["version"] for v in versions] == [1]


def review(
    failing: dict[str, str] | None = None, claims: list[dict[str, Any]] | None = None
) -> RawResult:
    """Une relecture de l'IA : tout réussi, sauf les critères donnés (clé → raison) ; `claims` :
    les phrases plus fortes que leur source (paragraphe, phrase, réécriture)."""
    failing = failing or {}
    keys = ["accroche", "pertinence", "precision", "conclusion", "invention", "consigne"]
    criteria = [{"key": k, "ok": k not in failing, "reason": failing.get(k, "Bien.")} for k in keys]
    found = [{"block": None, "quote": "", "rewrite": "", **c} for c in claims or []]
    text = json.dumps({"criteria": criteria, "claims": found})
    return RawResult(text, "claude-opus-5", Usage(2000, 0, 0, 300), "end_turn")


async def test_review_all_ok_without_coordinates(
    api: AsyncClient, rt: Runtime, fake: FakeClient
) -> None:
    """Relue du premier coup : 7/7, pas de correction ; le relecteur ne voit pas les coordonnées."""
    offer_id, chunk_id = await setup_offer(rt)
    await api.put("/api/identity", json=IDENTITY)
    fake.response = [answer(chunk_id), review()]
    letter = (await api.post(f"/api/offers/{offer_id}/letters", json={})).json()
    assert letter["review"] is None
    reviewed = (await api.post(f"/api/letters/{letter['id']}/review")).json()
    criteria = reviewed["review"]["criteria"]
    assert [c["label"] for c in criteria] == [
        "Accroche",
        "Pertinence",
        "Précision",
        "Longueur",
        "Conclusion",
        "Aucune invention",
        "Règles",
    ]
    assert all(c["ok"] for c in criteria) and reviewed["review"]["corrected"] is False
    assert len(fake.params) == 2
    sent = json.dumps(fake.params[1], ensure_ascii=False)
    assert "<lettre>" in sent and "Je postule au poste d'ingénieur DevOps junior." in sent
    for value in IDENTITY.values():
        assert value not in sent


async def test_review_corrects_once(api: AsyncClient, rt: Runtime, fake: FakeClient) -> None:
    """Un critère à revoir : une seule correction, puis une seule relecture."""
    offer_id, chunk_id = await setup_offer(rt)
    fake.response = [
        answer(chunk_id),
        review({"precision": "Des adjectifs vides, peu de faits."}),
        answer(
            chunk_id,
            paragraphs=[{"text": "J'administre des nœuds K3s avec Helm.", "chunk_ids": [chunk_id]}],
        ),
        review({"conclusion": "Pas de demande d'entretien."}),
    ]
    letter = (await api.post(f"/api/offers/{offer_id}/letters", json={})).json()
    reviewed = (await api.post(f"/api/letters/{letter['id']}/review")).json()
    assert len(fake.params) == 4
    correction = fake.params[2]["messages"][0]["content"]
    assert "Précision : Des adjectifs vides" in correction
    # La correction a perdu la phrase 1 : le code la remet (titre exact de l'annonce).
    assert reviewed["paragraphs"][0]["text"] == (
        "Je postule au poste d'Ingénieur DevOps junior. J'administre des nœuds K3s avec Helm."
    )
    states = {c["key"]: c["ok"] for c in reviewed["review"]["criteria"]}
    # La seconde relecture fait foi, même avec un critère encore à revoir : pas de boucle.
    assert states["precision"] is True and states["conclusion"] is False
    assert reviewed["review"]["corrected"] is True
    versions = (await api.get(f"/api/offers/{offer_id}/letters")).json()
    assert [v["version"] for v in versions] == [1]


async def test_review_removes_invention(api: AsyncClient, rt: Runtime, fake: FakeClient) -> None:
    """« Aucune invention » est bloquant : une phrase qui invente encore est retirée."""
    offer_id, chunk_id = await setup_offer(rt)
    invented = {"invention": "« 10 ans chez Google » n'est dans aucun bloc."}
    claim = {"paragraph": 2, "sentence": "J'administre un cluster K3s."}
    fake.response = [
        answer(chunk_id),
        review(invented, claims=[claim]),
        answer(chunk_id),
        review(invented, claims=[claim]),
    ]
    letter = (await api.post(f"/api/offers/{offer_id}/letters", json={})).json()
    reviewed = (await api.post(f"/api/letters/{letter['id']}/review")).json()
    assert len(fake.params) == 4
    texts = [p["text"] for p in reviewed["paragraphs"]]
    assert "J'administre un cluster K3s." not in texts and texts
    invention = next(c for c in reviewed["review"]["criteria"] if c["key"] == "invention")
    assert invention["ok"] is True and "retirée" in invention["reason"]


async def test_review_enforces_the_writing_rules(
    api: AsyncClient, rt: Runtime, fake: FakeClient
) -> None:
    """Règles de rédaction (10.12.2026, Auterion 11.12) : l'aveu de manque est retiré dès la
    rédaction, sans attendre la relecture (que l'écran peut sauter sur erreur)."""
    offer_id, chunk_id = await setup_offer(rt)
    admission = "Je n'ai pas encore d'expérience avec VMware."
    paragraphs = [
        {"text": "Je postule au poste d'ingénieur DevOps junior.", "chunk_ids": []},
        {"text": f"J'administre un cluster K3s. {admission}", "chunk_ids": [chunk_id]},
    ]
    fake.response = [answer(chunk_id, paragraphs=paragraphs), review()]
    letter = (await api.post(f"/api/offers/{offer_id}/letters", json={})).json()
    expected = [
        "Je postule au poste d'ingénieur DevOps junior.",
        "J'administre un cluster K3s.",
    ]
    assert [p["text"] for p in letter["paragraphs"]] == expected
    reviewed = (await api.post(f"/api/letters/{letter['id']}/review")).json()
    assert len(fake.params) == 2
    assert [p["text"] for p in reviewed["paragraphs"]] == expected
    rules = next(c for c in reviewed["review"]["criteria"] if c["key"] == "regles")
    assert rules["ok"] is True, rules


async def test_a_reworded_metric_is_dropped_at_writing(
    api: AsyncClient, rt: Runtime, fake: FakeClient
) -> None:
    """Règle 5 (Auterion, 11.12) : « 1-3 min » réécrit en « 1-5 minutes » ne passe pas, même
    sans relecture ; le nom du projet reprend ses accents."""
    offer_id, _ = await setup_offer(rt)
    async with rt.sessionmaker.begin() as session:
        chunk = ProfileChunk(
            kind="experience",
            title="Allô Remplaçant",
            content="Scripts qui ont réduit l'analyse d'un projet de 1-3 min à 2-5 secondes.",
        )
        session.add(chunk)
        await session.flush()
        chunk_id = chunk.id
    wrong = "The analysis of a project went from 1-5 minutes to around 5 seconds."
    paragraphs = [
        {"text": "Je postule au poste d'ingénieur DevOps junior.", "chunk_ids": []},
        {"text": f"I built Allo Remplacant. {wrong}", "chunk_ids": [chunk_id]},
    ]
    fake.response = [answer(chunk_id, paragraphs=paragraphs)]
    letter = (await api.post(f"/api/offers/{offer_id}/letters", json={})).json()
    assert [p["text"] for p in letter["paragraphs"]][1] == "I built Allô Remplaçant."


KEVIN_SENTENCE = (
    "alloremplacant.ch is a platform I built end to end and which runs in production for "
    "compulsory schooling in the canton of Vaud."
)


async def setup_allo(rt: Runtime) -> tuple[int, int]:
    """Un profil qui ne dit que « alloremplacant.ch, plateforme de remplacements »."""
    offer_id, _ = await setup_offer(rt)
    async with rt.sessionmaker.begin() as session:
        chunk = ProfileChunk(
            kind="experience",
            title="Allô Remplaçant",
            content="alloremplacant.ch, plateforme de remplacements",
        )
        session.add(chunk)
        await session.flush()
        return offer_id, chunk.id


def allo_letter(chunk_id: int, extra: str = "") -> list[dict[str, Any]]:
    return [
        {"text": "Je postule au poste d'ingénieur DevOps junior.", "chunk_ids": []},
        {"text": f"{KEVIN_SENTENCE} {extra}".strip(), "chunk_ids": [chunk_id]},
    ]


async def test_review_catches_the_exaggeration_the_ai_missed(
    api: AsyncClient, rt: Runtime, fake: FakeClient
) -> None:
    """La phrase de la lettre de Kevin (30.10.2026), que la relecture laissait passer : le contrôle
    sans l'IA la signale au relecteur, met « Aucune invention » à revoir, et la retire à la fin si
    la correction ne l'a pas ramenée au niveau du profil."""
    offer_id, allo = await setup_allo(rt)
    paragraphs = allo_letter(allo, "The platform uses Vue and FastAPI.")
    fake.response = [
        answer(allo, paragraphs=paragraphs),
        review(),  # l'IA ne voit rien
        answer(allo, paragraphs=paragraphs),  # la correction ne change rien
        review(),
    ]
    letter = (await api.post(f"/api/offers/{offer_id}/letters", json={})).json()
    reviewed = (await api.post(f"/api/letters/{letter['id']}/review")).json()
    sent = json.dumps(fake.params[1], ensure_ascii=False)
    assert "<signalements>" in sent and "production" in sent
    correction = fake.params[2]["messages"][0]["content"]
    assert "Aucune invention : Plus fort que ton profil" in correction
    texts = " ".join(p["text"] for p in reviewed["paragraphs"])
    assert "in production" not in texts and "The platform uses Vue and FastAPI." in texts
    invention = next(c for c in reviewed["review"]["criteria"] if c["key"] == "invention")
    assert invention["ok"] is True and "plus forte que ton profil" in invention["reason"]


async def test_review_rewrites_a_claim_at_the_level_of_its_source(
    api: AsyncClient, rt: Runtime, fake: FakeClient
) -> None:
    """Le relecteur cite le bloc et réécrit la phrase à son niveau : elle remplace l'ancienne."""
    offer_id, allo = await setup_allo(rt)
    rewrite = "I built alloremplacant.ch, a platform for substitute teachers."
    claim = {"paragraph": 2, "sentence": KEVIN_SENTENCE, "block": allo, "rewrite": rewrite}
    fake.response = [
        answer(allo, paragraphs=allo_letter(allo)),
        review({"invention": "« en production » n'est pas dans le bloc."}, claims=[claim]),
        answer(allo, paragraphs=[allo_letter(allo)[0], {"text": rewrite, "chunk_ids": [allo]}]),
        review(),
    ]
    letter = (await api.post(f"/api/offers/{offer_id}/letters", json={})).json()
    reviewed = (await api.post(f"/api/letters/{letter['id']}/review")).json()
    assert reviewed["paragraphs"][1]["text"] == rewrite
    assert all(c["ok"] for c in reviewed["review"]["criteria"])


async def test_false_claim_removed_then_forbidden(
    api: AsyncClient, rt: Runtime, fake: FakeClient
) -> None:
    """« Pas vrai » : la phrase est retirée de la version, et la rédaction suivante la reçoit
    comme interdite ; « Annuler » la rend de nouveau permise."""
    offer_id, allo = await setup_allo(rt)
    fake.response = [answer(allo, paragraphs=allo_letter(allo, "The platform uses Vue."))]
    letter = (await api.post(f"/api/offers/{offer_id}/letters", json={})).json()
    marked = await api.post(
        f"/api/letters/{letter['id']}/false-claim", json={"sentence": f"  {KEVIN_SENTENCE} "}
    )
    assert marked.status_code == 200
    body = marked.json()
    assert body["letter"]["id"] == letter["id"]
    assert [p["text"] for p in body["letter"]["paragraphs"]] == [
        "Je postule au poste d'ingénieur DevOps junior.",
        "The platform uses Vue.",
    ]
    claims = (await api.get("/api/forbidden-claims")).json()
    assert [c["text"] for c in claims] == [KEVIN_SENTENCE]
    fake.response = [answer(allo)]
    await api.post(f"/api/offers/{offer_id}/letters", json={})
    sent = fake.params[-1]["messages"][0]["content"]
    assert "<interdits>" in sent and KEVIN_SENTENCE in sent
    assert (await api.delete(f"/api/forbidden-claims/{body['claim_id']}")).status_code == 204
    assert (await api.get("/api/forbidden-claims")).json() == []
    missing = await api.post(
        f"/api/letters/{letter['id']}/false-claim", json={"sentence": "Une phrase absente."}
    )
    assert missing.status_code == 422
    # Une phrase qui est tout le paragraphe : le paragraphe disparaît, aucun vide n'est gardé
    # (ni dans la version, ni donc dans le PDF et le Word).
    whole = await api.post(
        f"/api/letters/{letter['id']}/false-claim", json={"sentence": "The platform uses Vue."}
    )
    assert [p["text"] for p in whole.json()["letter"]["paragraphs"]] == [
        "Je postule au poste d'ingénieur DevOps junior."
    ]


async def test_false_claim_rewritten_in_a_new_version(
    api: AsyncClient, rt: Runtime, fake: FakeClient
) -> None:
    """« La réécrire d'après mon profil » : une nouvelle version, partie de celle-ci."""
    offer_id, allo = await setup_allo(rt)
    fake.response = [answer(allo, paragraphs=allo_letter(allo))]
    letter = (await api.post(f"/api/offers/{offer_id}/letters", json={})).json()
    rewrite = "I built alloremplacant.ch, a platform for substitute teachers."
    fake.response = [
        answer(allo, paragraphs=[allo_letter(allo)[0], {"text": rewrite, "chunk_ids": [allo]}])
    ]
    marked = await api.post(
        f"/api/letters/{letter['id']}/false-claim",
        json={"sentence": KEVIN_SENTENCE, "mode": "rewrite"},
    )
    assert marked.status_code == 200
    new = marked.json()["letter"]
    assert new["version"] == 2 and new["paragraphs"][1]["text"] == rewrite
    assert new["instruction"].startswith("Pas vrai : « alloremplacant.ch")
    sent = fake.params[-1]["messages"][0]["content"]
    assert "Cette phrase est fausse" in sent and "<interdits>" in sent


async def test_mark_letter_read(api: AsyncClient, rt: Runtime, fake: FakeClient) -> None:
    """« J'ai relu la lettre » (docs/139 étape 7b) : sur la version, et une nouvelle part
    décochée."""
    offer_id, chunk_id = await setup_offer(rt)
    fake.response = answer(chunk_id)
    first = (await api.post(f"/api/offers/{offer_id}/letters", json={})).json()
    assert first["read_at"] is None
    read = (await api.put(f"/api/letters/{first['id']}/read", json={"read": True})).json()
    assert read["read_at"] and read["id"] == first["id"]
    listed = (await api.get(f"/api/offers/{offer_id}/letters")).json()
    assert listed[0]["read_at"] == read["read_at"]
    fake.response = answer(chunk_id, language="en")
    second = (await api.post(f"/api/offers/{offer_id}/letters", json={"language": "en"})).json()
    assert second["read_at"] is None
    unread = (await api.put(f"/api/letters/{first['id']}/read", json={"read": False})).json()
    assert unread["read_at"] is None
    assert (await api.put("/api/letters/999999/read", json={"read": True})).status_code == 404
