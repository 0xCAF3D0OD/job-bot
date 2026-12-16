"""Extension du navigateur (docs/25) : jetons, candidature reconnue, réponses aux questions.

L'extension remplit le formulaire de l'employeur sans jamais l'envoyer. Elle se relie à la
plateforme par un jeton révocable ; seule son empreinte est gardée en base.
"""

import json
import re
import secrets
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from importlib import resources
from typing import Any
from urllib.parse import urlsplit

import anthropic
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot.auth.service import token_hash
from jobbot.db.models import Draft, DraftKind, ExtensionToken, Offer, OfferLink, OfferStatus
from jobbot.letters.service import current_draft
from jobbot.llm import style
from jobbot.llm.client import Refused
from jobbot.llm.letter_rules import sentences
from jobbot.log import get_logger
from jobbot.news.language import detect
from jobbot.runtime import Runtime
from jobbot.scoring import service as scoring_service
from jobbot.scoring.service import account_problem, active_profile, budget_state, record_call

PREFIX = "jbx_"
MODEL = "claude-haiku-4-5"
MAX_TOKENS = 600
ESTIMATE_USD = Decimal("0.01")
DESCRIPTION_LIMIT = 4_000
# v2 (16.12.2026) : section « Style », et plus de repère entre crochets : l'information absente
# est rendue dans `missing` (llm/style.py).
INSTRUCTIONS = (
    resources.files("jobbot.llm").joinpath("prompts/form-answer-v2.md").read_text("utf-8")
)
OUTPUT_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "text": {"type": "string"},
        "missing": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["text", "missing"],
    "additionalProperties": False,
}
# Un jeton de liaison doit être lu par l'extension dans ce délai (docs/76 §1).
LINK_TTL = timedelta(minutes=2)
# Offres proposées quand la page n'est pas reconnue : celles en cours de préparation.
CHOICES = 10

log = get_logger(__name__)


# --- Jetons -------------------------------------------------------------------------------


def usable() -> Any:
    """Ni révoqué, ni jeton de liaison resté sans lecture au-delà de son délai."""
    return ExtensionToken.revoked_at.is_(None) & or_(
        ExtensionToken.expires_at.is_(None), ExtensionToken.expires_at > func.now()
    )


async def create_token(
    session: AsyncSession, name: str, *, link: bool = False
) -> tuple[ExtensionToken, str]:
    token = PREFIX + secrets.token_urlsafe(32)
    row = ExtensionToken(
        name=name,
        token_hash=token_hash(token),
        expires_at=datetime.now(UTC) + LINK_TTL if link else None,
    )
    session.add(row)
    await session.flush()
    return row, token


async def authenticate(session: AsyncSession, token: str | None) -> ExtensionToken | None:
    if not token or not token.startswith(PREFIX):
        return None
    row = await session.scalar(
        select(ExtensionToken).where(ExtensionToken.token_hash == token_hash(token), usable())
    )
    if row is not None:
        row.last_used_at = datetime.now(UTC)
        # Lu à temps : le jeton de liaison devient un jeton ordinaire.
        row.expires_at = None
    return row


# --- Candidature reconnue -----------------------------------------------------------------


def _key(url: str | None) -> tuple[str, str] | None:
    """Hôte (sans www) et chemin (sans / final), pour comparer deux adresses."""
    if not url:
        return None
    try:
        parts = urlsplit(url.strip())
    except ValueError:
        return None
    if parts.scheme not in ("http", "https") or not parts.hostname:
        return None
    host = parts.hostname.lower().removeprefix("www.")
    return host, parts.path.rstrip("/").lower()


def same_page(page: str, known: str | None) -> bool:
    """La page du formulaire correspond-elle à l'annonce connue ? Même site, et l'un des
    chemins prolonge l'autre (…/jobs/123 et …/jobs/123/apply)."""
    a, b = _key(page), _key(known)
    if a is None or b is None or a[0] != b[0] or len(b[1]) <= 1 or len(a[1]) <= 1:
        return False
    return a[1] == b[1] or a[1].startswith(b[1] + "/") or b[1].startswith(a[1] + "/")


async def match(session: AsyncSession, url: str) -> tuple[Offer | None, list[Offer]]:
    """L'offre de cette page (si reconnue) et les offres en préparation, à choisir sinon."""
    found: Offer | None = None
    page = _key(url)
    if page is not None:
        candidates = await session.scalars(
            select(Offer).where(
                Offer.status.not_in((OfferStatus.IGNORED,)),
                (Offer.employer_url.ilike(f"%{page[0]}%"))
                | (Offer.apply_url.ilike(f"%{page[0]}%")),
            )
        )
        for offer in candidates:
            if same_page(url, offer.employer_url) or same_page(url, offer.apply_url):
                found = offer
                break
        if found is None:
            rows = await session.execute(
                select(Offer, OfferLink.url)
                .join(OfferLink, OfferLink.offer_id == Offer.id)
                .where(OfferLink.url.ilike(f"%{page[0]}%"))
            )
            found = next((o for o, link in rows if same_page(url, link)), None)
    # Offres en préparation, la dernière rédigée d'abord.
    last_draft = (
        select(Draft.offer_id, func.max(Draft.created_at).label("created_at"))
        .group_by(Draft.offer_id)
        .subquery()
    )
    choices = list(
        await session.scalars(
            select(Offer)
            .outerjoin(last_draft, last_draft.c.offer_id == Offer.id)
            .where(Offer.status == OfferStatus.PREPARING)
            .order_by(last_draft.c.created_at.desc().nulls_last(), Offer.id.desc())
            .limit(CHOICES)
        )
    )
    return found, choices


# --- Réponse de l'IA à une question libre -------------------------------------------------


class AnswerUnavailable(Exception):
    """IA non configurée, plafond atteint, offre introuvable ou réponse refusée."""


@dataclass(frozen=True)
class Answer:
    text: str
    # Les informations que la réponse n'a pas pu donner (« date de disponibilité ») : la
    # personne les complète elle-même.
    missing: list[str]


def _parsed(text: str) -> tuple[str, list[str]]:
    """Le texte et les informations absentes de la réponse JSON ; une réponse qui n'est pas du
    JSON est prise comme le texte seul."""
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        return text.strip().strip('"«» ').strip(), []
    if not isinstance(data, dict):
        return "", []
    missing = [str(m).strip() for m in data.get("missing") or [] if str(m).strip()]
    return str(data.get("text") or "").strip().strip('"«» ').strip(), missing


_BRACKET = re.compile(r"\[([^\]]+)\]")


def _without_brackets(text: str, missing: list[str]) -> tuple[str, list[str]]:
    """Toute phrase qui contient encore un repère « […] » est retirée ; son contenu rejoint les
    informations absentes."""
    kept: list[str] = []
    found = list(missing)
    for line in text.split("\n"):
        parts = []
        for sentence in sentences(line):
            marks = _BRACKET.findall(sentence)
            if marks:
                found += [m.strip() for m in marks if m.strip()]
            else:
                parts.append(sentence)
        kept.append(" ".join(parts))
    lines = "\n".join(kept).strip()
    return lines, list(dict.fromkeys(found))


async def answer(runtime: Runtime, offer_id: int, question: str) -> Answer:
    """Proposition de réponse : la question, l'offre, la lettre et les blocs de profil,
    jamais les coordonnées."""
    settings = runtime.settings
    if not settings.llm_configured:
        raise AnswerUnavailable("IA non configurée")
    async with runtime.sessionmaker() as session:
        offer = await session.get(Offer, offer_id)
        if offer is None:
            raise AnswerUnavailable("offre introuvable")
        letter = await current_draft(session, offer_id, DraftKind.LETTER)
        chunks = await active_profile(session)
        spend, budget, rate = await budget_state(session, datetime.now(UTC))
    if spend + ESTIMATE_USD * rate > budget:
        raise AnswerUnavailable("plafond mensuel de l'IA atteint")
    paragraphs = (
        [p.get("text", "") for p in (letter.content.get("paragraphs") or [])] if letter else []
    )
    profile = "\n\n".join(f"[{c.kind}] {c.title}\n{c.content}" for c in chunks)
    description = (offer.description or offer.snippet or "")[:DESCRIPTION_LIMIT]
    content = (
        f"<offre>\n{offer.title} · {offer.company or 'entreprise non indiquée'}\n"
        f"{description}\n</offre>\n"
        f"<lettre>\n{chr(10).join(paragraphs)}\n</lettre>\n"
        f"<profil>\n{profile}\n</profil>\n"
        f"<question>\n{question}\n</question>"
    )
    params = {
        "model": MODEL,
        "max_tokens": MAX_TOKENS,
        "system": [{"type": "text", "text": INSTRUCTIONS}],
        "messages": [{"role": "user", "content": content}],
        "output_config": {"format": {"type": "json_schema", "schema": OUTPUT_SCHEMA}},
    }
    client = scoring_service.make_client(settings)
    try:
        raw = await client.score(params)
    except Refused:
        raise AnswerUnavailable("réponse refusée par l'IA") from None
    except anthropic.APIStatusError as exc:
        if problem := account_problem(exc):
            raise AnswerUnavailable(problem) from None
        raise
    async with runtime.sessionmaker.begin() as session:
        await record_call(session, raw, offer_id=offer_id, rate=rate, purpose="form")
    text, missing = _parsed(raw.text)
    if not text and not missing:
        raise AnswerUnavailable("réponse vide, réessaie")

    async def correct(current: str, found: list[style.Finding]) -> str | None:
        """Un seul appel de correction des signes d'écriture IA, compté dans le plafond."""
        if spend + 2 * ESTIMATE_USD * rate > budget:
            return None
        message = style.correction_message(current, found)
        try:
            fixed = await client.score(
                {**params, "messages": [{"role": "user", "content": message}]}
            )
        except (Refused, anthropic.APIError):
            return None
        async with runtime.sessionmaker.begin() as session:
            await record_call(session, fixed, offer_id=offer_id, rate=rate, purpose="form")
        corrected, more = _parsed(fixed.text)
        missing.extend(more)
        return corrected

    text, signs = await style.guard(text, detect(question) or detect(text) or "", correct)
    if signs:
        log.info("form_answer_style", offer_id=offer_id, style_signes=signs)
    text, missing = _without_brackets(text, missing)
    if not text and not missing:
        raise AnswerUnavailable("réponse vide, réessaie")
    return Answer(text, missing)
