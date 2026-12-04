"""Lire une annonce avec l'IA : le texte d'une page ou collé, une capture d'écran ou un fichier."""

import asyncio
import re
from datetime import UTC, datetime
from decimal import Decimal

import anthropic

from jobbot import plans
from jobbot.letters.service import load_identity
from jobbot.llm import alert as alert_llm
from jobbot.llm import capture as capture_llm
from jobbot.llm.client import Refused as LlmRefused
from jobbot.llm.proposals import scrub
from jobbot.llm.scoring import InvalidScore
from jobbot.manual_offers import extract
from jobbot.manual_offers.common import MAX_TEXT, NO_LINK, Draft, ReadProblem, _load
from jobbot.manual_offers.extract import (
    PDF_NO_TEXT,
    PDF_TOO_BIG,
    PDF_UNREADABLE,
    clean_capture,
    pdf_text,
)
from jobbot.runtime import Runtime
from jobbot.scoring import service as scoring_service
from jobbot.scoring.service import account_problem, budget_state, record_call

READ_ESTIMATE_USD = Decimal("0.02")


async def read_with_ai(runtime: Runtime, text: str, url: str | None) -> Draft:
    """Le texte de l'annonce lu par l'IA (lecteur des alertes), le nom de la personne retiré."""
    settings = runtime.settings
    if not settings.llm_configured:
        raise ReadProblem("L'IA n'est pas configurée : remplis la fiche à la main.")
    now = datetime.now(UTC)
    async with runtime.sessionmaker() as session:
        spend, budget, rate = await budget_state(session, now)
        identity = await load_identity(session)
    if spend + READ_ESTIMATE_USD * rate > budget:
        raise ReadProblem("Plafond de l'IA atteint ce mois : remplis la fiche à la main.")
    clean = " ".join(text.split())
    for name in (identity.name or "").split():
        if len(name) > 2:
            clean = re.sub(re.escape(name), "[nom retiré]", clean, flags=re.IGNORECASE)
    prepared = alert_llm.AlertInput(text=scrub(clean)[:MAX_TEXT], links=[url or NO_LINK])
    client = scoring_service.make_client(settings)
    try:
        raw = await client.score(alert_llm.request_params(prepared, "Annonce ajoutée"))
    except LlmRefused as exc:
        raise ReadProblem("L'IA n'a pas voulu lire ce texte : remplis la fiche à la main.") from exc
    except anthropic.APIStatusError as exc:
        problem = account_problem(exc) or f"API ({exc.status_code})"
        raise ReadProblem(f"L'IA ne répond pas ({problem}) : réessaie dans un moment.") from exc
    except anthropic.APIConnectionError as exc:
        raise ReadProblem("L'IA est injoignable : réessaie dans un moment.") from exc
    async with runtime.sessionmaker.begin() as session:
        await record_call(session, raw, offer_id=None, rate=rate, purpose="manual_offer")
    try:
        alert = alert_llm.parse_output(raw.text, prepared, None)
    except InvalidScore as exc:
        raise ReadProblem("L'annonce n'a pas pu être lue : remplis la fiche à la main.") from exc
    if not alert.offers:
        raise ReadProblem("Je ne trouve pas d'annonce dans ce texte : remplis la fiche à la main.")
    first = alert.offers[0]
    return Draft(
        title=first.title,
        company=first.company,
        location=first.location,
        description=clean[:MAX_TEXT],
        url=url,
        read_by="ia",
    )


# --- Le fichier de l'annonce sur la fiche (Kevin, 17.11, Q1) -----------------------------------
# « Refaire la note » accepte un fichier : un PDF (lu sans IA, ci-dessus) ou une capture PNG ou JPG
# (recopiée par l'IA, llm/capture.py). Un fichier à la fois, 5 Mo au plus ; il n'est ni rangé ni
# journalisé (E-5, J-1). Le texte revient dans le champ ; la personne le relit, puis « Refaire la
# note » enregistre et renote, ce qui compte l'offre dans la formule comme un texte collé.

FILE_NOT_ONE = "not-supported"


FILE_AI_OFF = "ai-off"


FILE_AI_DOWN = "ai-down"


FILE_BUDGET = "budget"


CAPTURE_ESTIMATE_USD = Decimal("0.01")


async def capture_text(
    runtime: Runtime, offer_id: int | None, data: bytes, media_type: capture_llm.ImageType
) -> str:
    """Le texte d'une capture d'annonce, recopié par l'IA, nettoyé comme un texte collé.
    `offer_id` : l'offre de la fiche (« Refaire la note ») ; None : une offre pas encore
    ajoutée (« Ajouter une offre », §72 du 18.11)."""
    settings = runtime.settings
    if not settings.llm_configured:
        raise ReadProblem(FILE_AI_OFF, paste=True, reason=FILE_AI_OFF)
    async with runtime.sessionmaker() as session:
        if offer_id is not None:
            await _load(session, offer_id)
        # La formule : la note (refaite, ou celle de l'offre ajoutée) comptera l'offre ; plus de
        # notes ce mois, pas d'appel.
        if offer_id is None or offer_id not in await plans.scored_this_month(session):
            await plans.check(session, plans.SCORE)
        spend, budget, rate = await budget_state(session, datetime.now(UTC))
    if spend + CAPTURE_ESTIMATE_USD * rate > budget:
        raise ReadProblem(FILE_BUDGET, paste=True, reason=FILE_BUDGET)
    client = scoring_service.make_client(settings)
    try:
        raw = await client.score(capture_llm.request_params(data, media_type))
    except LlmRefused as exc:
        raise ReadProblem(PDF_UNREADABLE, paste=True, reason=PDF_UNREADABLE) from exc
    except (anthropic.APIStatusError, anthropic.APIConnectionError) as exc:
        raise ReadProblem(FILE_AI_DOWN, paste=True, reason=FILE_AI_DOWN, transient=True) from exc
    async with runtime.sessionmaker.begin() as session:
        await record_call(session, raw, offer_id=offer_id, rate=rate, purpose="offer_capture")
    try:
        found = capture_llm.parse_output(raw.text)
    except InvalidScore as exc:
        raise ReadProblem(PDF_UNREADABLE, paste=True, reason=PDF_UNREADABLE) from exc
    if not found.found or len(found.text.strip()) < 20:
        raise ReadProblem(PDF_NO_TEXT, paste=True, reason=PDF_NO_TEXT)
    async with runtime.sessionmaker() as session:
        identity = await load_identity(session)
    return clean_capture(found.text, identity.name)[:MAX_TEXT]


async def manual_file_text(runtime: Runtime, data: bytes) -> str:
    """Le texte d'un fichier d'annonce donné dans « Ajouter une offre » (§72 du 18.11) : PDF
    sans IA, PNG ou JPG par l'IA, comme sur la fiche. Rien n'est créé ici."""
    if len(data) > extract.MAX_PDF_BYTES:
        raise ReadProblem(PDF_TOO_BIG, paste=True, reason=PDF_TOO_BIG)
    if data.startswith(b"%PDF-"):
        return await asyncio.to_thread(pdf_text, data)
    media_type = capture_llm.image_type(data)
    if media_type is None:
        raise ReadProblem(FILE_NOT_ONE, paste=True, reason=FILE_NOT_ONE)
    return await capture_text(runtime, None, data, media_type)


async def file_text(runtime: Runtime, offer_id: int, data: bytes) -> str:
    """Le texte d'un fichier d'annonce donné sur la fiche : PDF sans IA, PNG ou JPG par l'IA."""
    if len(data) > extract.MAX_PDF_BYTES:
        raise ReadProblem(PDF_TOO_BIG, paste=True, reason=PDF_TOO_BIG)
    if data.startswith(b"%PDF-"):
        async with runtime.sessionmaker() as session:
            await _load(session, offer_id)
        return await asyncio.to_thread(pdf_text, data)
    media_type = capture_llm.image_type(data)
    if media_type is None:
        raise ReadProblem(FILE_NOT_ONE, paste=True, reason=FILE_NOT_ONE)
    return await capture_text(runtime, offer_id, data, media_type)
