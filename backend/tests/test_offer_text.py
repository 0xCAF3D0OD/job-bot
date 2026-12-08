"""Compléter une offre venue d'une alerte : lire son annonce, ou coller son texte (fiche)."""

import io
import json
from collections.abc import AsyncIterator, Awaitable, Callable
from typing import Any

import httpx
import pytest
from httpx import ASGITransport, AsyncClient
from reportlab.pdfgen import canvas
from sqlalchemy import select

from jobbot import manual_offers, plans
from jobbot.api.app import create_app
from jobbot.api.routes import manual_offers as manual_routes
from jobbot.api.routes import offer_text
from jobbot.db.models import LlmCall, Offer, OfferLink
from jobbot.llm.client import RawResult
from jobbot.llm.pricing import Usage
from jobbot.logos import service as logos
from jobbot.runtime import Runtime
from jobbot.scoring import service

from .test_scoring import FakeClient, add_offer, ai, evaluation, fake  # noqa: F401

# Le vrai chargement (conftest le coupe pour tous les tests), pour suivre une redirection.
REAL_GET = logos._get
LINK = "https://www.exemple-emplois.ch/jobs/view/42"
LONG = "Tu administres nos serveurs Linux et automatises les déploiements avec Ansible. " * 5
POSTING_PAGE = (
    '<html><head><script type="application/ld+json">'
    '{"@type": "JobPosting", "title": "Offre 1", "description": "' + LONG + '"}'
    "</script></head><body>Connexion</body></html>"
)


@pytest.fixture(autouse=True)
def fresh_limits() -> None:
    offer_text.per_offer.hits.clear()
    offer_text.per_account.hits.clear()
    offer_text.per_given_link.hits.clear()


@pytest.fixture
async def api(ai: Runtime) -> AsyncIterator[AsyncClient]:  # noqa: F811
    app = create_app(ai.settings, ai)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client


async def alert_offer(rt: Runtime, **extra: Any) -> int:
    """Une offre d'alerte, notée sur l'extrait seulement."""
    offer_id = await add_offer(rt, 1, **extra)
    async with rt.sessionmaker.begin() as session:
        session.add(OfferLink(offer_id=offer_id, source="linkedin", external_id="42", url=LINK))
    await service.score_offer(rt, offer_id)
    stored = await evaluation(rt, offer_id)
    assert stored is not None and stored.summary_partial is True
    return offer_id


def site(
    monkeypatch: pytest.MonkeyPatch, robots: str | None, page: str = POSTING_PAGE
) -> list[str]:
    fetched: list[str] = []

    async def fetch_robots(_url: str) -> str | None:
        return robots

    async def fetch_page(url: str, before: Callable[[str], Awaitable[None]] | None = None) -> str:
        if before is not None:
            await before(url)
        fetched.append(url)
        return page

    monkeypatch.setattr(manual_offers.fetch, "fetch_robots", fetch_robots)
    monkeypatch.setattr(manual_offers.fetch, "fetch_page", fetch_page)
    return fetched


async def description(rt: Runtime, offer_id: int) -> str | None:
    async with rt.sessionmaker() as session:
        return await session.scalar(select(Offer.description).where(Offer.id == offer_id))


async def test_read_now_fills_the_text_and_rescores(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    offer_id = await alert_offer(ai)
    fetched = site(monkeypatch, "User-agent: *\nDisallow: /admin/\n")

    response = await api.post(f"/api/offers/{offer_id}/read")

    assert response.status_code == 200
    body = response.json()
    assert (body["saved"], body["source"], body["score"], body["problem"]) == (
        True,
        "page",
        78,
        None,
    )
    assert fetched == [LINK]
    assert (await description(ai, offer_id) or "").startswith("Tu administres nos serveurs")
    stored = await evaluation(ai, offer_id)
    assert stored is not None and stored.summary_partial is False
    # La seconde note a lu le texte complet, plus l'extrait.
    assert len(fake.calls) == 2
    assert "texte complet de l'annonce" in str(fake.calls[1]["messages"])


async def test_robots_forbidden_page_is_never_read(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    offer_id = await alert_offer(ai)
    fetched = site(monkeypatch, "User-agent: *\nDisallow: /jobs/\n")

    body = (await api.post(f"/api/offers/{offer_id}/read")).json()

    assert body["saved"] is False and body["paste"] is True
    assert "interdit" in body["problem"] and "colle le texte" in body["problem"]
    assert fetched == []
    assert await description(ai, offer_id) is None
    assert len(fake.calls) == 1


async def test_page_without_announcement_proposes_to_paste(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Une page qui demande de se connecter n'a pas d'annonce lisible : on ne force rien."""
    offer_id = await alert_offer(ai)
    site(
        monkeypatch, None, "<html><body><main>Connecte-toi pour voir l'offre.</main></body></html>"
    )

    body = (await api.post(f"/api/offers/{offer_id}/read")).json()

    assert body["saved"] is False and body["paste"] is True
    assert await description(ai, offer_id) is None


async def test_robots_txt_rules(monkeypatch: pytest.MonkeyPatch) -> None:
    async def missing(_client: Any, url: str, _limit: int) -> tuple[bytes, str]:
        request = httpx.Request("GET", url)
        raise httpx.HTTPStatusError("404", request=request, response=httpx.Response(404))

    monkeypatch.setattr(logos, "_get", missing)
    assert await manual_offers.robots_allowed(LINK) is True

    async def down(_client: Any, url: str, _limit: int) -> tuple[bytes, str]:
        request = httpx.Request("GET", url)
        raise httpx.HTTPStatusError("503", request=request, response=httpx.Response(503))

    monkeypatch.setattr(logos, "_get", down)
    with pytest.raises(manual_offers.ReadProblem) as closed:
        await manual_offers.robots_allowed(LINK)
    assert closed.value.paste

    async def only_jobA1(_client: Any, url: str, _limit: int) -> tuple[bytes, str]:
        return b"User-agent: jobA1\nDisallow: /\n\nUser-agent: *\nAllow: /\n", url

    monkeypatch.setattr(logos, "_get", only_jobA1)
    assert await manual_offers.robots_allowed(LINK) is False


async def test_pasted_text_too_short_is_refused(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
) -> None:
    offer_id = await alert_offer(ai)

    response = await api.put(
        f"/api/offers/{offer_id}/description", json={"text": "Linux, Ansible.   " * 10}
    )

    assert response.status_code == 422
    assert await description(ai, offer_id) is None


async def test_pasted_text_is_cleaned_and_rescored(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
) -> None:
    offer_id = await alert_offer(ai)

    response = await api.put(
        f"/api/offers/{offer_id}/description", json={"text": "  " + LONG.replace(". ", ".\n\n")}
    )

    assert response.status_code == 200
    assert response.json()["source"] == "collé" and response.json()["score"] == 78
    saved = await description(ai, offer_id) or ""
    assert saved == " ".join(LONG.split())
    stored = await evaluation(ai, offer_id)
    assert stored is not None and stored.summary_partial is False


async def test_unknown_offer_and_spontaneous_application(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
) -> None:
    assert (await api.post("/api/offers/999999/read")).status_code == 404
    gone = await api.put("/api/offers/999999/description", json={"text": LONG})
    assert gone.status_code == 404
    spontaneous = await add_offer(ai, 2, spontaneous=True)
    assert (await api.post(f"/api/offers/{spontaneous}/read")).status_code == 409


async def test_redirect_to_a_host_whose_robots_forbids_is_never_loaded(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """A (robots OK) redirige vers B, dont le robots.txt interdit jobA1 : B n'est jamais chargé."""
    requested: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        requested.append(str(request.url))
        if request.url.host == "a.exemple-emplois.ch":
            return httpx.Response(302, headers={"location": "https://b.exemple-jobs.ch/annonce/42"})
        return httpx.Response(200, text=POSTING_PAGE)

    robots = {
        "a.exemple-emplois.ch": "User-agent: *\nAllow: /\n",
        "b.exemple-jobs.ch": "User-agent: jobA1\nDisallow: /\n",
    }

    async def fetch_robots(url: str) -> str | None:
        return robots[httpx.URL(url).host]

    async def public(_url: str) -> None:
        return None

    monkeypatch.setattr(manual_offers.fetch, "TRANSPORT", httpx.MockTransport(handler))
    monkeypatch.setattr(manual_offers.fetch, "fetch_robots", fetch_robots)
    monkeypatch.setattr(logos, "_check_host", public)
    monkeypatch.setattr(logos, "_get", REAL_GET)

    with pytest.raises(manual_offers.ReadProblem) as refused:
        await manual_offers.read_link("https://a.exemple-emplois.ch/jobs/42")

    assert refused.value.paste and "interdit" in refused.value.message
    assert requested == ["https://a.exemple-emplois.ch/jobs/42"]

    # Même chaîne, B ouvert : la page est lue au bout de la redirection.
    robots["b.exemple-jobs.ch"] = "User-agent: *\nAllow: /\n"
    text = await manual_offers.read_link("https://a.exemple-emplois.ch/jobs/42")
    assert text.startswith("Tu administres nos serveurs")


async def test_read_now_is_limited_per_offer_and_per_account(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    offer_id = await alert_offer(ai)
    fetched = site(monkeypatch, "User-agent: *\nDisallow: /\n")

    first = await api.post(f"/api/offers/{offer_id}/read")
    assert first.status_code == 200 and first.json()["saved"] is False
    again = await api.post(f"/api/offers/{offer_id}/read")
    assert again.status_code == 429
    assert again.json()["detail"] == "Réessaie dans 5 minutes."
    assert fetched == []

    # 20 lectures par heure pour le compte, toutes offres confondues.
    offer_text.per_offer.hits.clear()
    offer_text.per_account.hits.clear()
    others = [await add_offer(ai, 10 + n) for n in range(20)]
    for other in others:
        assert (await api.post(f"/api/offers/{other}/read")).status_code == 200
    over = await api.post(f"/api/offers/{offer_id}/read")
    assert over.status_code == 429 and over.json()["detail"].startswith("Réessaie dans ")
    # Une offre inconnue reste un 404, même à la limite.
    assert (await api.post("/api/offers/999999/read")).status_code == 404


# --- Lecture automatique de l'annonce complète (prompt du 10 novembre, PR 13) ---------------


async def reading_state(api: AsyncClient, offer_id: int) -> str | None:
    response = await api.get(f"/api/offers/{offer_id}")
    assert response.status_code == 200
    state: str | None = response.json()["text_reading"]
    return state


async def read_columns(rt: Runtime, offer_id: int) -> tuple[str | None, str | None, int]:
    async with rt.sessionmaker() as session:
        offer = await session.get(Offer, offer_id)
        assert offer is not None
        return offer.text_read, offer.text_read_reason, offer.text_read_attempts


async def test_background_reading_fills_the_text_without_rescoring(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """La tâche de fond lit l'annonce ; la notation en lot qui suit la collecte refait la note."""
    offer_id = await alert_offer(ai)
    fetched = site(monkeypatch, None)
    assert await reading_state(api, offer_id) == "reading"

    result = await manual_offers.read_pending_texts(ai)

    assert (result.tried, result.done, result.refused) == (1, 1, 0)
    assert fetched == [LINK]
    assert (await description(ai, offer_id) or "").startswith("Tu administres nos serveurs")
    assert await read_columns(ai, offer_id) == ("done", None, 0)
    assert await reading_state(api, offer_id) == "done"
    # Pas de note tout de suite (une seule, celle de l'extrait) ; plus rien à lire ensuite.
    assert len(fake.calls) == 1
    assert (await manual_offers.read_pending_texts(ai)).tried == 0


async def test_blocked_site_is_refused_at_once_and_logged_by_domain(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    offer_id = await alert_offer(ai)
    site(monkeypatch, "User-agent: *\nDisallow: /jobs/\n")
    logged: list[dict[str, object]] = []
    monkeypatch.setattr(
        manual_offers.log, "info", lambda event, **kw: logged.append({"event": event, **kw})
    )

    result = await manual_offers.read_pending_texts(ai)

    assert (result.done, result.refused) == (0, 1)
    assert await read_columns(ai, offer_id) == ("refused", "robots", 1)
    assert await reading_state(api, offer_id) == "refused"
    failed = [e for e in logged if e["event"] == "offer_text_read_failed"]
    assert failed == [
        {
            "event": "offer_text_read_failed",
            "offer": offer_id,
            "domain": "exemple-emplois.ch",
            "reason": "robots",
            "transient": False,
        }
    ]
    # Un refus est définitif : pas de nouvel essai.
    assert (await manual_offers.read_pending_texts(ai)).tried == 0


async def test_slow_site_gets_one_more_try_then_is_refused(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    offer_id = await alert_offer(ai)

    async def slow(_url: str) -> str:
        raise manual_offers.ReadProblem("lent", paste=True, reason="timeout", transient=True)

    monkeypatch.setattr(manual_offers.fetch, "read_link", slow)

    await manual_offers.read_pending_texts(ai)
    assert await read_columns(ai, offer_id) == (None, "timeout", 1)
    assert await reading_state(api, offer_id) == "reading"
    # Le nouvel essai attend 10 minutes : pas dans la même exécution.
    assert (await manual_offers.read_pending_texts(ai)).tried == 0
    async with ai.sessionmaker.begin() as session:
        offer = await session.get(Offer, offer_id)
        assert offer is not None and offer.text_read_at is not None
        offer.text_read_at = offer.text_read_at - manual_offers.READ_RETRY_AFTER
    await manual_offers.read_pending_texts(ai)
    assert await read_columns(ai, offer_id) == ("refused", "timeout", 2)
    assert await reading_state(api, offer_id) == "refused"


async def test_read_from_the_card_says_when_jobA1_will_retry(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    offer_id = await alert_offer(ai)

    async def unreachable(_url: str) -> str:
        raise manual_offers.ReadProblem(
            "injoignable", paste=True, reason="unreachable", transient=True
        )

    monkeypatch.setattr(manual_offers.fetch, "read_link", unreachable)

    body = (await api.post(f"/api/offers/{offer_id}/read")).json()

    # Premier essai raté : pas encore de « Coller le texte », jobA1 réessaiera.
    assert (body["saved"], body["paste"], body["retry"]) == (False, False, True)
    assert await reading_state(api, offer_id) == "reading"


async def test_pasted_text_marks_the_offer_done(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
) -> None:
    offer_id = await alert_offer(ai)
    response = await api.put(f"/api/offers/{offer_id}/description", json={"text": LONG})
    assert response.status_code == 200
    assert await reading_state(api, offer_id) == "done"


# --- « Donner l'annonce » : le lien chez l'employeur, donné par la personne (PR 25) -------------

EMPLOYER = "https://www.employeur-exemple.ch/emplois/ingenieur-systemes"


async def test_given_link_is_read_and_the_offer_rescored(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    offer_id = await alert_offer(ai)
    fetched = site(monkeypatch, None)

    response = await api.post(f"/api/offers/{offer_id}/read-link", json={"url": EMPLOYER})

    assert response.status_code == 200
    body = response.json()
    assert (body["saved"], body["source"], body["score"]) == (True, "page", 78)
    # La page donnée est lue, pas le lien de l'alerte.
    assert fetched == [EMPLOYER]
    assert (await description(ai, offer_id) or "").startswith("Tu administres nos serveurs")
    assert await read_columns(ai, offer_id) == ("done", None, 0)


async def test_given_link_without_announcement_says_so_and_changes_nothing(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    offer_id = await alert_offer(ai)
    site(monkeypatch, None, "<html><body><main>Nos valeurs.</main></body></html>")

    body = (await api.post(f"/api/offers/{offer_id}/read-link", json={"url": EMPLOYER})).json()

    assert body["saved"] is False and body["paste"] is True
    assert body["problem"] == "Cette page ne contient pas d'annonce lisible."
    assert await description(ai, offer_id) is None
    assert len(fake.calls) == 1


async def test_given_link_must_be_https_and_public(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    offer_id = await alert_offer(ai)
    refused_links = (
        "http://www.employeur-exemple.ch/emplois/1",
        "ftp://exemple.ch/x",
        "javascript:alert(1)",
    )
    for bad in refused_links:
        refused = await api.post(f"/api/offers/{offer_id}/read-link", json={"url": bad})
        assert refused.status_code == 422, bad

    # Une adresse interne est refusée par le chargement lui-même (E-6), sans rien enregistrer.
    async def no_robots(_url: str) -> str | None:
        return None

    monkeypatch.setattr(manual_offers.fetch, "fetch_robots", no_robots)
    monkeypatch.setattr(logos, "_get", REAL_GET)
    body = (
        await api.post(f"/api/offers/{offer_id}/read-link", json={"url": "https://127.0.0.1/admin"})
    ).json()
    assert body["saved"] is False
    assert await description(ai, offer_id) is None


async def test_given_link_unknown_offer_spontaneous_and_limit(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # Offre inconnue, ou d'un autre compte (invisible par la RLS) : 404 dans les deux cas (C-4).
    assert (
        await api.post("/api/offers/999999/read-link", json={"url": EMPLOYER})
    ).status_code == 404
    spontaneous = await add_offer(ai, 2, spontaneous=True)
    conflict = await api.post(f"/api/offers/{spontaneous}/read-link", json={"url": EMPLOYER})
    assert conflict.status_code == 409

    offer_id = await alert_offer(ai)
    site(monkeypatch, None, "<html><body><main>Rien.</main></body></html>")
    for _ in range(5):
        assert (
            await api.post(f"/api/offers/{offer_id}/read-link", json={"url": EMPLOYER})
        ).status_code == 200
    late = await api.post(f"/api/offers/{offer_id}/read-link", json={"url": EMPLOYER})
    assert late.status_code == 429 and "Réessaie dans" in late.json()["detail"]


def _pdf(*lines: str) -> bytes:
    buffer = io.BytesIO()
    sheet = canvas.Canvas(buffer)
    for index, line in enumerate(lines):
        sheet.drawString(72, 760 - 20 * index, line)
    sheet.save()
    return buffer.getvalue()


# --- « Refaire la note » avec un fichier (Kevin, 17.11, Q1) ------------------------------------

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
CAPTURE = "Administrateur Linux\nExemple SA, Lausanne\n" + LONG


class CaptureClient:
    """L'IA qui recopie la capture : ce qu'elle reçoit, et le texte qu'elle renvoie."""

    def __init__(self, found: bool = True, text: str = CAPTURE) -> None:
        self.calls: list[dict[str, Any]] = []
        self.body = {"found": found, "text": text}

    async def score(self, params: dict[str, Any]) -> RawResult:
        self.calls.append(params)
        return RawResult(
            json.dumps(self.body), "claude-haiku-4-5-20251001", Usage(1500, 0, 0, 300), "end_turn"
        )


def capture_ai(monkeypatch: pytest.MonkeyPatch, client: CaptureClient) -> CaptureClient:
    offer_text.file_per_account.hits.clear()
    monkeypatch.setattr(service, "make_client", lambda _settings: client)
    return client


async def test_offer_pdf_is_read_without_ai(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    offer_id = await alert_offer(ai)
    client = capture_ai(monkeypatch, CaptureClient())
    data = _pdf("Administrateur Linux a 100 %", "Exemple SA, Lausanne", "Tu geres nos serveurs.")

    sent = await api.post(f"/api/offers/{offer_id}/file", files={"file": ("a.pdf", data, "x")})

    assert sent.json() == {
        "text": "Administrateur Linux a 100 %\nExemple SA, Lausanne\nTu geres nos serveurs.",
        "problem": None,
        "limit": None,
    }
    # Sans IA, et rien d'enregistré : la personne relit le texte, puis « Refaire la note ».
    assert client.calls == []
    assert await description(ai, offer_id) is None


async def test_offer_capture_is_copied_by_ai_and_not_kept(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    offer_id = await alert_offer(ai)

    async def identity(_session: Any) -> Any:
        return type("Identity", (), {"name": "Alex Fictif"})()

    monkeypatch.setattr(manual_offers.read_ai, "load_identity", identity)
    client = capture_ai(monkeypatch, CaptureClient(text=CAPTURE + "\nConnecté : Alex Fictif"))

    sent = await api.post(f"/api/offers/{offer_id}/file", files={"file": ("c.png", PNG, "x")})

    body = sent.json()
    assert body["problem"] is None and body["text"].startswith("Administrateur Linux\nExemple SA")
    # Le nom de la personne est retiré du texte recopié, comme d'un texte collé (I-1).
    assert "Fictif" not in body["text"]
    # L'image part à l'IA comme donnée, avec son type lu sur le contenu (E-5, I-2).
    picture = client.calls[0]["messages"][0]["content"][0]
    assert picture["type"] == "image" and picture["source"]["media_type"] == "image/png"
    # L'appel est compté (I-5) ; rien n'est enregistré sur l'offre avant « Refaire la note ».
    async with ai.sessionmaker() as session:
        purposes = list(await session.scalars(select(LlmCall.purpose)))
    assert "offer_capture" in purposes
    assert await description(ai, offer_id) is None


async def test_offer_file_refusals(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    offer_id = await alert_offer(ai)
    client = capture_ai(monkeypatch, CaptureClient(found=False, text=""))

    async def problem(data: bytes) -> str | None:
        sent = await api.post(f"/api/offers/{offer_id}/file", files={"file": ("f", data, "x")})
        found: str | None = sent.json()["problem"]
        return found

    # Le type se lit sur le contenu : un Word, un GIF ou une page HTML sont refusés, sans IA.
    assert await problem(b"PK\x03\x04 word") == "not-supported"
    assert await problem(b"<html>") == "not-supported"
    assert client.calls == []
    # Une image sans annonce.
    assert await problem(PNG) == "no-text"
    # Une offre d'un autre compte ou inconnue : 404 (C-5).
    unknown = await api.post("/api/offers/999999/file", files={"file": ("c.png", PNG, "x")})
    assert unknown.status_code == 404
    # Plus de 5 Mo.
    monkeypatch.setattr(manual_offers.extract, "MAX_PDF_BYTES", 10)
    assert await problem(PNG) == "too-big"


async def test_offer_capture_counts_in_the_plan(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    offer_id = await alert_offer(ai)
    client = capture_ai(monkeypatch, CaptureClient())

    async def scored(_session: Any, _now: Any = None) -> set[int]:
        return set()

    async def exhausted(session: Any, key: str) -> None:
        raise plans.LimitReached(key, 30)

    # L'offre n'est pas encore comptée ce mois et la formule est épuisée : pas d'appel à l'IA.
    monkeypatch.setattr(plans, "scored_this_month", scored)
    monkeypatch.setattr(plans, "check", exhausted)
    sent = await api.post(f"/api/offers/{offer_id}/file", files={"file": ("c.png", PNG, "x")})
    assert sent.json()["limit"].startswith("Les 30 offres notées du mois")
    assert client.calls == []


# --- « Capture ou PDF » dans « Ajouter une offre » (§72 du 18.11, planche AjouterOffreTel) -------


def manual_ai(monkeypatch: pytest.MonkeyPatch, client: CaptureClient) -> CaptureClient:
    manual_routes.pdf_per_account.hits.clear()
    monkeypatch.setattr(service, "make_client", lambda _settings: client)
    return client


async def test_manual_file_pdf_without_ai_and_capture_by_ai(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    client = manual_ai(monkeypatch, CaptureClient())
    data = _pdf("Administrateur Linux a 100 %", "Exemple SA, Lausanne")

    pdf = await api.post("/api/offers/manual/file", files={"file": ("a.pdf", data, "x")})
    assert pdf.json() == {
        "text": "Administrateur Linux a 100 %\nExemple SA, Lausanne",
        "problem": None,
        "limit": None,
    }
    # Le PDF se lit sans IA.
    assert client.calls == []

    capture = await api.post("/api/offers/manual/file", files={"file": ("c.png", PNG, "x")})
    body = capture.json()
    assert body["problem"] is None and body["text"].startswith("Administrateur Linux\nExemple SA")
    picture = client.calls[0]["messages"][0]["content"][0]
    assert picture["type"] == "image" and picture["source"]["media_type"] == "image/png"
    # L'appel est compté (I-5), sans offre : rien n'est créé avant « Ajouter l'offre ».
    async with ai.sessionmaker() as session:
        calls = list(await session.execute(select(LlmCall.purpose, LlmCall.offer_id)))
    assert ("offer_capture", None) in [tuple(row) for row in calls]


async def test_manual_file_refusals_and_plan(
    api: AsyncClient,
    ai: Runtime,  # noqa: F811
    fake: FakeClient,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    client = manual_ai(monkeypatch, CaptureClient(found=False, text=""))

    async def send(data: bytes) -> dict[str, Any]:
        sent = await api.post("/api/offers/manual/file", files={"file": ("f", data, "x")})
        found: dict[str, Any] = sent.json()
        return found

    # Le type se lit sur le contenu : ni Word ni HTML, sans IA.
    assert (await send(b"PK\x03\x04 word"))["problem"] == "not-supported"
    assert (await send(b"<html>"))["problem"] == "not-supported"
    assert client.calls == []
    assert (await send(PNG))["problem"] == "no-text"

    # Formule épuisée : la capture est refusée avant tout appel à l'IA ; le PDF reste lisible.
    calls = len(client.calls)

    async def exhausted(session: Any, key: str) -> None:
        raise plans.LimitReached(key, 30)

    monkeypatch.setattr(plans, "check", exhausted)
    assert (await send(PNG))["limit"].startswith("Les 30 offres notées du mois")
    assert len(client.calls) == calls
    pdf = _pdf("Administrateur Linux a 100 %", "Exemple SA, Lausanne")
    assert (await send(pdf))["text"] == "Administrateur Linux a 100 %\nExemple SA, Lausanne"

    monkeypatch.setattr(manual_offers.extract, "MAX_PDF_BYTES", 10)
    assert (await send(PNG))["problem"] == "too-big"
