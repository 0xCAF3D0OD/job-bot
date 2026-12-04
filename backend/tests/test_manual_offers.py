"""Ajouter une offre trouvée ailleurs (docs/111) : lien ou texte, fiche à relire, puis l'offre."""

import io
import json
from collections.abc import AsyncIterator
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import httpx
import pytest
from httpx import ASGITransport, AsyncClient
from reportlab.pdfgen import canvas
from sqlalchemy import select, text

from jobbot import accounts, manual_offers
from jobbot.api.app import create_app
from jobbot.api.routes import manual_offers as manual_offers_routes
from jobbot.auth import passwords
from jobbot.auth.service import Window
from jobbot.core.filter import Criteria
from jobbot.db.models import Document, LlmCall, Offer, OfferLink, User
from jobbot.enrich.service import expire_stale
from jobbot.filtering.service import save_criteria
from jobbot.llm.client import RawResult
from jobbot.llm.pricing import Usage
from jobbot.logos import service as logos
from jobbot.news import domain
from jobbot.runtime import Runtime
from jobbot.scoring import service as scoring
from jobbot.worker.tasks.score import SCORE_JOB

from .conftest import admin_engine, make_settings

TRUNCATE = "TRUNCATE offers, criteria, llm_calls CASCADE"

POSTING_PAGE = """<html><head>
<script type="application/ld+json">{"@context": "https://schema.org", "@graph": [
  {"@type": "WebPage", "name": "Carrières"},
  {"@type": ["JobPosting"], "title": "Développeuse Full Stack (80-100 %)",
   "hiringOrganization": {"@type": "Organization", "name": "Exemple SA"},
   "jobLocation": [{"@type": "Place", "address": {"addressLocality": "Lausanne"}}],
   "description": "&lt;p&gt;Tu développes nos applications.&lt;br&gt;Vue et Python.&lt;/p&gt;"}
]}</script></head><body>Annonce</body></html>"""

PLAIN_PAGE = (
    "<html><body><main>" + "Nous cherchons un menuisier qualifié. " * 10 + "</main></body></html>"
)


class FakeClient:
    def __init__(self) -> None:
        self.calls: list[dict[str, Any]] = []

    async def score(self, params: dict[str, Any]) -> RawResult:
        self.calls.append(params)
        body = {
            "offers": [
                {
                    "title": "Menuisier CFC",
                    "company": "Bois & Fils",
                    "location": "Sion",
                    "rate": "100 %",
                    "link": 1,
                }
            ]
        }
        return RawResult(
            json.dumps(body), "claude-haiku-4-5-20251001", Usage(2000, 0, 0, 100), "end_turn"
        )


@pytest.fixture
async def rt() -> AsyncIterator[Runtime]:
    runtime = Runtime.create(make_settings(anthropic_api_key="sk-test"))
    async with admin_engine().begin() as conn:
        await conn.execute(text(TRUNCATE))
    yield runtime
    async with admin_engine().begin() as conn:
        await conn.execute(text(TRUNCATE))
    await runtime.dispose()


@pytest.fixture(autouse=True)
def queued(monkeypatch: pytest.MonkeyPatch) -> list[str]:
    """Les tâches mises en file par l'ajout (la note part tout de suite, 2026-11-15)."""
    names: list[str] = []

    async def enqueue(_settings: Any, name: str) -> bool:
        names.append(name)
        return True

    monkeypatch.setattr(manual_offers_routes, "enqueue", enqueue)
    return names


@pytest.fixture
async def api(rt: Runtime) -> AsyncIterator[AsyncClient]:
    app = create_app(rt.settings, rt)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client


@pytest.fixture
def trade(monkeypatch: pytest.MonkeyPatch) -> None:
    async def keywords(_session: Any, _profile_id: int | None = None) -> list[str]:
        return ["Développeur web", "Vue"]

    monkeypatch.setattr(domain, "keywords", keywords)


@pytest.fixture
def ai(monkeypatch: pytest.MonkeyPatch) -> FakeClient:
    fake = FakeClient()
    monkeypatch.setattr(scoring, "make_client", lambda _settings: fake)
    return fake


def page(monkeypatch: pytest.MonkeyPatch, body: str) -> None:
    async def fetch(_url: str) -> str:
        return body

    monkeypatch.setattr(manual_offers.fetch, "fetch_page", fetch)


def test_job_posting_forms() -> None:
    graph = manual_offers.job_posting(POSTING_PAGE)
    assert graph is not None and graph["title"].startswith("Développeuse")
    listed = '<script type="application/ld+json">[{"@type": "JobPosting", "title": "A"}]</script>'
    assert manual_offers.job_posting(listed) == {"@type": "JobPosting", "title": "A"}
    assert manual_offers.job_posting("<script type='x'>{}</script><p>rien</p>") is None
    draft = manual_offers.draft_from_posting(graph, "https://exemple.ch/job/1")
    assert draft is not None
    assert (draft.company, draft.location, draft.read_by) == ("Exemple SA", "Lausanne", "page")
    assert draft.description == "Tu développes nos applications.\nVue et Python."


def test_about_trade() -> None:
    words = ["Développeur web"]
    assert manual_offers.about_trade(words, "Développeuse Full Stack")
    assert manual_offers.about_trade(["Entwickler"], "Entwicklerin Frontend")
    assert not manual_offers.about_trade(words, "Menuisier CFC", "Travail du bois")


async def test_private_and_protected_pages(monkeypatch: pytest.MonkeyPatch) -> None:
    for url in ("http://exemple.ch/annonce", "https://localhost/annonce", "https://127.0.0.1/a"):
        with pytest.raises(manual_offers.ReadProblem) as refused:
            await manual_offers.fetch_page(url)
        assert refused.value.message.startswith("Lien refusé") and not refused.value.paste

    async def blocked(_client: Any, url: str, *_args: Any) -> tuple[bytes, str]:
        request = httpx.Request("GET", url)
        raise httpx.HTTPStatusError("403", request=request, response=httpx.Response(403))

    monkeypatch.setattr(logos, "_get", blocked)
    with pytest.raises(manual_offers.ReadProblem) as protected:
        await manual_offers.fetch_page("https://ch.indeed.com/viewjob?jk=1")
    assert protected.value.paste and "colle le texte" in protected.value.message


async def test_read_link_with_posting_then_add(
    api: AsyncClient, rt: Runtime, monkeypatch: pytest.MonkeyPatch, trade: None, ai: FakeClient
) -> None:
    page(monkeypatch, POSTING_PAGE)
    read = (await api.post("/api/offers/manual/read", json={"url": "exemple.ch/job/1"})).json()
    draft = read["draft"]
    assert draft["read_by"] == "page" and draft["url"] == "https://exemple.ch/job/1"
    assert (draft["trade"], draft["matches_trade"], draft["existing_offer_id"]) == (
        "Développeur web",
        True,
        None,
    )
    assert ai.calls == []  # le balisage suffit : pas d'IA

    added = await api.post("/api/offers/manual", json={**draft, "location": "Lausanne"})
    assert added.status_code == 201
    body = added.json()
    assert body["existing"] is False and body["status"] in ("new", "to_review")
    async with rt.sessionmaker() as session:
        offer = await session.get(Offer, body["id"])
        assert offer is not None
        assert (offer.company, offer.location) == ("Exemple SA", "Lausanne")
        links = list(await session.scalars(select(OfferLink).where(OfferLink.offer_id == offer.id)))
        assert [(link.source, link.url) for link in links] == [
            ("manual", "https://exemple.ch/job/1")
        ]
        # Notée comme les autres.
        candidates = await scoring.candidates(session, "h", include_stale_profile=False)
        assert offer.id in {o.id for o in candidates}

    # Même lien : la fiche le signale, l'ajout ouvre celle qui existe.
    again = (await api.post("/api/offers/manual/read", json={"url": "exemple.ch/job/1"})).json()
    assert again["draft"]["existing_offer_id"] == body["id"]
    twice = (await api.post("/api/offers/manual", json=draft)).json()
    assert twice == {**twice, "id": body["id"], "existing": True}
    context = (await api.get("/api/offers/manual")).json()
    assert context == {"trade": "Développeur web", "added_today": 1, "daily_limit": 20}

    # Jamais expirée faute d'alerte.
    async with rt.sessionmaker.begin() as session:
        offer = await session.get(Offer, body["id"])
        assert offer is not None
        offer.last_seen_at = offer.last_seen_at.replace(year=offer.last_seen_at.year - 1)
    assert await expire_stale(rt, offer.first_seen_at) == 0


async def test_read_page_or_text_with_ai(
    api: AsyncClient, rt: Runtime, monkeypatch: pytest.MonkeyPatch, trade: None, ai: FakeClient
) -> None:
    page(monkeypatch, PLAIN_PAGE)
    draft = (
        await api.post("/api/offers/manual/read", json={"url": "https://bois.ch/emploi"})
    ).json()["draft"]
    assert (draft["title"], draft["company"], draft["read_by"]) == (
        "Menuisier CFC",
        "Bois & Fils",
        "ia",
    )
    assert draft["location"] == "Sion 100 %"
    # Le métier n'y est pas : la fiche le dit.
    assert draft["matches_trade"] is False

    pasted = "Menuisier CFC chez Bois & Fils à Sion. Contact : jean@bois.ch, 079 123 45 67."
    text_read = (await api.post("/api/offers/manual/read", json={"text": pasted})).json()
    assert text_read["draft"]["url"] is None
    sent = ai.calls[-1]["messages"][0]["content"]
    assert "jean@bois.ch" not in json.dumps(sent)
    async with rt.sessionmaker() as session:
        purposes = list(await session.scalars(select(LlmCall.purpose)))
    assert purposes == ["manual_offer", "manual_offer"]

    empty = (await api.post("/api/offers/manual/read", json={"text": "  "})).json()
    assert empty["draft"] is None and empty["problem"]


async def test_page_without_offer_asks_for_text(
    api: AsyncClient, monkeypatch: pytest.MonkeyPatch, ai: FakeClient
) -> None:
    page(monkeypatch, "<html><body>Connexion requise</body></html>")
    out = (await api.post("/api/offers/manual/read", json={"url": "https://x.ch/a"})).json()
    assert out["draft"] is None and out["paste"] is True and ai.calls == []


async def test_filtered_out_offer_is_kept_with_reason(
    api: AsyncClient, rt: Runtime, queued: list[str]
) -> None:
    async with rt.sessionmaker.begin() as session:
        await save_criteria(session, Criteria(banned_words=("menuisier",)))
    added = (
        await api.post(
            "/api/offers/manual",
            json={"title": "Menuisier CFC", "company": "Bois & Fils", "location": "Sion"},
        )
    ).json()
    assert added["status"] == "filtered_out" and added["reasons"]
    # Écartée, elle est quand même notée, tout de suite (décision de Kevin du 2026-11-15).
    assert queued == [SCORE_JOB]
    again = await api.post(
        "/api/offers/manual",
        json={"title": "Menuisier CFC", "company": "Bois & Fils", "location": "Sion"},
    )
    assert again.json()["existing"] is True and queued == [SCORE_JOB]
    # Ajoutée par son texte : l'étiquette, et aucun lien vide à ouvrir.
    offer = (await api.get(f"/api/offers/{added['id']}")).json()
    assert offer["added_by_you"] is True and offer["links"] == []
    prefill = (await api.get(f"/api/offers/{added['id']}/application-prefill")).json()
    assert prefill["application_url"] is None


async def test_link_goes_to_orp_line(api: AsyncClient) -> None:
    added = (
        await api.post(
            "/api/offers/manual",
            json={"title": "Développeur web", "url": "https://exemple.ch/job/2"},
        )
    ).json()
    offer = (await api.get(f"/api/offers/{added['id']}")).json()
    assert offer["links"] == [{**offer["links"][0], "source": "manual"}]
    prefill = (await api.get(f"/api/offers/{added['id']}/application-prefill")).json()
    assert prefill["application_url"] == "https://exemple.ch/job/2"


async def test_daily_limit(api: AsyncClient) -> None:
    for i in range(manual_offers.DAILY_LIMIT):
        created = await api.post("/api/offers/manual", json={"title": f"Poste {i}"})
        assert created.status_code == 201
    refused = await api.post("/api/offers/manual", json={"title": "Un de trop"})
    assert refused.status_code == 429
    assert "20 offres" in refused.json()["detail"]


GUEST = "compte-completer"


@pytest.fixture
async def guest(rt: Runtime) -> AsyncIterator[int]:
    async def clean() -> None:
        async with admin_engine().begin() as conn:
            await conn.execute(text(TRUNCATE))
            await conn.execute(text("DELETE FROM users WHERE username = :u"), {"u": GUEST})

    await clean()
    async with rt.sessionmaker.begin() as session:
        user = User(username=GUEST, password_hash=passwords.hash_password("x" * 12))
        session.add(user)
        await session.flush()
        guest_id = user.id
    yield guest_id
    await clean()


async def _linkedin_offer(rt: Runtime, **extra: Any) -> int:
    """Une offre venue de LinkedIn : le titre et l'entreprise, sans lieu ni texte."""
    async with rt.sessionmaker.begin() as session:
        offer = Offer(
            fingerprint="linkedin-1",
            title="Développeuse Full Stack 80-100 %",
            company="Exemple SA",
            status="to_review",
            first_seen_at=datetime.now(UTC),
            last_seen_at=datetime.now(UTC),
            **extra,
        )
        session.add(offer)
        await session.flush()
        session.add(
            OfferLink(offer_id=offer.id, source="linkedin", url="https://linkedin.example/1")
        )
        return int(offer.id)


async def test_complete_existing_offer_with_link(
    api: AsyncClient, rt: Runtime, monkeypatch: pytest.MonkeyPatch, ai: FakeClient
) -> None:
    offer_id = await _linkedin_offer(rt, snippet="Extrait de LinkedIn", location="Renens")
    page(monkeypatch, POSTING_PAGE)
    # La page de l'employeur dit Lausanne : l'empreinte diffère, le même poste est reconnu.
    draft = (await api.post("/api/offers/manual/read", json={"url": "exemple.ch/job/1"})).json()[
        "draft"
    ]
    assert draft["existing_offer_id"] == offer_id
    assert draft["fillable"] == ["description", "url"]

    # Sans « Compléter » : rien ne change, on ouvre l'offre.
    plain = (await api.post("/api/offers/manual", json=draft)).json()
    assert (plain["id"], plain["existing"], plain["filled"]) == (offer_id, True, [])

    done = (await api.post("/api/offers/manual", json={**draft, "fill": True})).json()
    assert (done["id"], done["existing"]) == (offer_id, True)
    async with rt.sessionmaker() as session:
        offer = await session.get(Offer, offer_id)
        assert offer is not None
        # Seulement les champs vides : le lieu et l'extrait restent ceux de l'offre.
        assert (offer.company, offer.location) == ("Exemple SA", "Renens")
        assert offer.description is not None and "Vue et Python" in offer.description
        assert offer.snippet == "Extrait de LinkedIn"
        links = {
            (link.source, link.url)
            for link in await session.scalars(
                select(OfferLink).where(OfferLink.offer_id == offer_id)
            )
        }
        assert links == {
            ("linkedin", "https://linkedin.example/1"),
            ("manual", "https://exemple.ch/job/1"),
        }
        # Le texte arrivé, l'offre est renotée sur l'annonce complète.
        candidates = await scoring.candidates(session, "h", include_stale_profile=False)
        assert offer_id in {o.id for o in candidates}
    assert done["filled"] == ["description", "url"]
    # Une seconde fois : plus rien à remplir.
    again = (await api.post("/api/offers/manual/read", json={"url": "exemple.ch/job/1"})).json()
    assert again["draft"]["fillable"] == []
    assert ai.calls == []

    # « Annuler » (Kevin, 17.11) : les champs remplis redeviennent vides, rien d'autre ne bouge ;
    # une valeur qui a changé depuis reste.
    assert set(done["filled_values"]) == {"description", "url"}
    stale = await api.post(
        f"/api/offers/manual/{offer_id}/unfill", json={"description": "autre texte"}
    )
    assert stale.json() == {"reverted": []}
    undone = await api.post(f"/api/offers/manual/{offer_id}/unfill", json=done["filled_values"])
    assert undone.json() == {"reverted": ["description", "url"]}
    async with rt.sessionmaker() as session:
        offer = await session.get(Offer, offer_id)
        assert offer is not None
        assert (offer.company, offer.location, offer.description, offer.snippet) == (
            "Exemple SA",
            "Renens",
            None,
            "Extrait de LinkedIn",
        )
        sources = set(
            await session.scalars(select(OfferLink.source).where(OfferLink.offer_id == offer_id))
        )
        assert sources == {"linkedin"}


async def test_existing_offer_or_create_anyway(
    api: AsyncClient, rt: Runtime, monkeypatch: pytest.MonkeyPatch, ai: FakeClient
) -> None:
    """Décision de Kevin du 16.11 : une candidature spontanée au même poste est reconnue ;
    « Créer quand même » (separate) fait une offre à part."""
    async with rt.sessionmaker.begin() as session:
        spontaneous = Offer(
            fingerprint="spontaneous:fictif01",
            title="Développeuse Full Stack",
            company="Exemple Sàrl",
            status="preparing",
            spontaneous=True,
            first_seen_at=datetime.now(UTC),
            last_seen_at=datetime.now(UTC),
        )
        session.add(spontaneous)
        await session.flush()
        spontaneous_id = int(spontaneous.id)
    page(monkeypatch, POSTING_PAGE)
    draft = (await api.post("/api/offers/manual/read", json={"url": "exemple.ch/job/1"})).json()[
        "draft"
    ]
    assert draft["existing_offer_id"] == spontaneous_id
    assert draft["existing_kind"] == "post"
    assert draft["existing_title"] == "Développeuse Full Stack"
    assert draft["existing_company"] == "Exemple Sàrl"
    assert draft["existing_added"] == datetime.now(UTC).date().isoformat()

    separate = (await api.post("/api/offers/manual", json={**draft, "separate": True})).json()
    assert separate["existing"] is False and separate["id"] != spontaneous_id
    async with rt.sessionmaker() as session:
        assert len(list(await session.scalars(select(Offer)))) == 2
    assert ai.calls == []

    # Même lien (doublon sûr) : pas d'offre à part, même demandée ; l'offre déjà là s'ouvre.
    again = (
        await api.post("/api/offers/manual/read", json={"url": "https://www.exemple.ch/job/1/"})
    ).json()["draft"]
    assert again["existing_kind"] == "link" and again["existing_offer_id"] == separate["id"]
    opened = (await api.post("/api/offers/manual", json={**again, "separate": True})).json()
    assert opened == {**opened, "existing": True, "id": separate["id"]}
    async with rt.sessionmaker() as session:
        assert len(list(await session.scalars(select(Offer)))) == 2


async def test_complete_never_reaches_another_account(
    api: AsyncClient, rt: Runtime, monkeypatch: pytest.MonkeyPatch, guest: int
) -> None:
    owner = accounts.current()
    accounts.set_current(guest)
    try:
        theirs = await _linkedin_offer(rt)
    finally:
        accounts.set_current(owner)
    page(monkeypatch, POSTING_PAGE)
    draft = (await api.post("/api/offers/manual/read", json={"url": "exemple.ch/job/1"})).json()[
        "draft"
    ]
    assert draft["existing_offer_id"] is None and draft["fillable"] == []
    mine = (await api.post("/api/offers/manual", json={**draft, "fill": True})).json()
    assert mine["id"] != theirs and mine["existing"] is False
    accounts.set_current(guest)
    try:
        async with rt.sessionmaker() as session:
            offer = await session.get(Offer, theirs)
            assert offer is not None and offer.description is None and offer.location is None
    finally:
        accounts.set_current(owner)


# --- Paquet du 11 novembre, PR 38 : extraction du contenu principal, contrat, PDF de l'annonce ---


def test_main_text_drops_cookies_and_form() -> None:
    saved = Path(__file__).parent / "fixtures" / "pages" / "annonce_avec_cookies.html"
    found = manual_offers.main_text(saved.read_text(encoding="utf-8"))
    assert found.startswith("Ingénieur DevOps Exemple SA cherche")
    assert "Kubernetes et Terraform" in found and "durée indéterminée" in found
    lowered = found.lower()
    for noise in ("cookies", "requis", "offres similaires", "tous les emplois", "mentions"):
        assert noise not in lowered
    # Une page qui a son <main> : lui seul, même sous un conteneur au nom de bandeau.
    wrapped = (
        "<body><div class='cookie-layout'><main>"
        + "Le poste de menuisier. " * 12
        + "</main></div><div id='cookie-bar'>Cookies</div></body>"
    )
    assert manual_offers.main_text(wrapped) == ("Le poste de menuisier. " * 12).strip()


def test_contract_from_posting() -> None:
    read = manual_offers.contract_from_posting
    assert read({"employmentType": "FULL_TIME"}) == "Temps plein"
    assert read({"employmentType": ["PERMANENT", "PART_TIME"]}) == (
        "Durée indéterminée, Temps partiel"
    )
    assert read({"employmentType": "cdi"}) == "Durée indéterminée"
    assert read({"employmentType": "Contrat fixe"}) == "Contrat fixe"
    assert read({"employmentType": "OTHER"}) is None and read({}) is None


def _pdf(*lines: str) -> bytes:
    buffer = io.BytesIO()
    sheet = canvas.Canvas(buffer)
    for index, line in enumerate(lines):
        sheet.drawString(72, 760 - 20 * index, line)
    sheet.save()
    return buffer.getvalue()


async def test_pdf_is_read_without_ai_and_not_kept(
    api: AsyncClient, rt: Runtime, ai: FakeClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    manual_offers_routes.pdf_per_account.hits.clear()
    data = _pdf("Menuisier CFC a 100 %", "Bois & Fils SA, Sion", "Tu poses des cuisines.")
    sent = await api.post(
        "/api/offers/manual/pdf", files={"file": ("annonce.pdf", data, "application/pdf")}
    )
    assert sent.status_code == 200
    body = sent.json()
    assert body["problem"] is None
    assert body["text"] == "Menuisier CFC a 100 %\nBois & Fils SA, Sion\nTu poses des cuisines."
    # Sans IA, et rien de créé ni de rangé : le texte revient seulement à la personne.
    assert ai.calls == []
    async with rt.sessionmaker() as session:
        assert list(await session.scalars(select(Offer))) == []
        assert list(await session.scalars(select(Document))) == []
    assert (await api.get("/api/offers/manual")).json()["added_today"] == 0

    # Un PDF sans texte (un scan) : l'écran dit la phrase décidée par Kevin.
    empty = await api.post(
        "/api/offers/manual/pdf", files={"file": ("scan.pdf", _pdf(), "application/pdf")}
    )
    assert empty.json() == {"text": None, "problem": "no-text"}
    # Le type se lit sur le contenu, pas sur le nom (E-5) ; la taille est limitée.
    fake = await api.post(
        "/api/offers/manual/pdf", files={"file": ("annonce.pdf", b"<html>", "application/pdf")}
    )
    assert fake.json()["problem"] == manual_offers.PDF_NOT_ONE
    monkeypatch.setattr(manual_offers.extract, "MAX_PDF_BYTES", 100)
    big = await api.post(
        "/api/offers/manual/pdf", files={"file": ("annonce.pdf", data, "application/pdf")}
    )
    assert big.json()["problem"] == manual_offers.PDF_TOO_BIG


async def test_pdf_limit_per_account(api: AsyncClient, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(manual_offers_routes, "pdf_per_account", Window(limit=1, period_s=3600))
    files = {"file": ("annonce.pdf", _pdf("Une annonce assez longue pour etre lue."), "x")}
    assert (await api.post("/api/offers/manual/pdf", files=files)).status_code == 200
    refused = await api.post("/api/offers/manual/pdf", files=files)
    assert refused.status_code == 429 and refused.json()["detail"].startswith("Réessaie dans")


async def test_contract_goes_to_the_offer(
    api: AsyncClient, rt: Runtime, monkeypatch: pytest.MonkeyPatch
) -> None:
    posting = POSTING_PAGE.replace('"title":', '"employmentType": "PERMANENT", "title":')
    page(monkeypatch, posting)
    draft = (await api.post("/api/offers/manual/read", json={"url": "exemple.ch/job/2"})).json()[
        "draft"
    ]
    assert draft["contract"] == "Durée indéterminée"
    added = (await api.post("/api/offers/manual", json=draft)).json()
    async with rt.sessionmaker() as session:
        offer = await session.get(Offer, added["id"])
        assert offer is not None and offer.employment_type == "Durée indéterminée"
