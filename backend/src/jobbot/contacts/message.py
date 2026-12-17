"""Premier message à un contact (docs/31 §3), rédigé par l'IA.

L'IA reçoit le poste, l'entreprise, le rôle du destinataire et les blocs de profil ; jamais
de nom (ni le sien, ni le tien). Le message commence par « Bonjour, » et ne signe pas : la
plateforme ajoute le prénom du profil à la fin, sans le donner à l'IA (X-5) ; sans prénom, pas
de signature. Plus aucun repère entre crochets (Kevin, 16.12.2026).
"""

from dataclasses import dataclass
from datetime import UTC, datetime
from decimal import Decimal
from importlib import resources

import anthropic

from jobbot.db.models import Application, Offer
from jobbot.letters.service import load_identity
from jobbot.llm import style
from jobbot.llm.client import Refused
from jobbot.log import get_logger
from jobbot.news.language import detect
from jobbot.runtime import Runtime
from jobbot.scoring import service as scoring_service
from jobbot.scoring.service import account_problem, active_profile, budget_state, record_call

MODEL = "claude-haiku-4-5"
MAX_TOKENS = 400
ESTIMATE_USD = Decimal("0.002")
DESCRIPTION_LIMIT = 3_000
# Limite d'une invitation LinkedIn avec note.
INVITE_LIMIT = 300
# v2 (16.12.2026) : section « Style », sans signe d'écriture IA (llm/style.py).
INSTRUCTIONS = resources.files("jobbot.llm").joinpath("prompts/contact-v2.md").read_text("utf-8")
ROLES = {
    "recruiter": "personne du recrutement (RH, talent acquisition)",
    "manager": "futur responsable du poste",
    "team": "membre de l'équipe du poste",
    "alumni": "ancien de la même école que l'expéditeur",
    "other": "personne de l'entreprise",
}
CHANNELS = {
    "linkedin_invite": "invitation LinkedIn (300 caractères au plus)",
    "linkedin_message": "message LinkedIn (120 mots au plus)",
    "email": "e-mail (120 mots au plus)",
}

log = get_logger(__name__)


class MessageUnavailable(Exception):
    """IA non configurée, plafond atteint, poste introuvable ou réponse refusée."""


@dataclass(frozen=True)
class Draft:
    text: str
    limit: int | None


async def draft(
    runtime: Runtime,
    *,
    offer_id: int | None,
    application_id: int | None,
    role: str,
    channel: str,
) -> Draft:
    settings = runtime.settings
    if not settings.llm_configured:
        raise MessageUnavailable("IA non configurée")
    async with runtime.sessionmaker() as session:
        application = await session.get(Application, application_id) if application_id else None
        offer_id = offer_id or (application.offer_id if application else None)
        offer = await session.get(Offer, offer_id) if offer_id else None
        if offer is None and application is None:
            raise MessageUnavailable("poste introuvable")
        chunks = await active_profile(session)
        identity = await load_identity(session)
        spend, budget, rate = await budget_state(session, datetime.now(UTC))
    if spend + ESTIMATE_USD * rate > budget:
        raise MessageUnavailable("plafond mensuel de l'IA atteint")
    if offer is not None:
        title, company = offer.title, offer.company
        description = (offer.description or offer.snippet or "")[:DESCRIPTION_LIMIT]
    else:
        assert application is not None
        title, company, description = application.job_title, application.company, ""
    profile = "\n\n".join(f"[{c.kind}] {c.title}\n{c.content}" for c in chunks)
    content = (
        f"<offre>\n{title} · {company or 'entreprise non indiquée'}\n{description}\n</offre>\n"
        f"<profil>\n{profile}\n</profil>\n"
        f"<destinataire>{ROLES.get(role, ROLES['other'])}</destinataire>\n"
        f"<canal>{CHANNELS.get(channel, CHANNELS['linkedin_message'])}</canal>"
    )
    params = {
        "model": MODEL,
        "max_tokens": MAX_TOKENS,
        "system": [{"type": "text", "text": INSTRUCTIONS}],
        "messages": [{"role": "user", "content": content}],
    }
    client = scoring_service.make_client(settings)
    try:
        raw = await client.score(params)
    except Refused:
        raise MessageUnavailable("message refusé par l'IA") from None
    except (anthropic.RateLimitError, anthropic.APIConnectionError):
        raise MessageUnavailable("IA momentanément indisponible, réessaie") from None
    except anthropic.APIStatusError as exc:
        raise MessageUnavailable(
            account_problem(exc) or "IA momentanément indisponible, réessaie"
        ) from None
    async with runtime.sessionmaker.begin() as session:
        # Seulement une offre de ce compte, lue plus haut (docs/78 §2).
        await record_call(
            session, raw, offer_id=offer.id if offer else None, rate=rate, purpose="contact"
        )
    text = raw.text.strip().strip('"«» ').strip()
    if not text:
        raise MessageUnavailable("réponse vide, réessaie")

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
            await record_call(
                session, fixed, offer_id=offer.id if offer else None, rate=rate, purpose="contact"
            )
        return fixed.text

    text, signs = await style.guard(text, detect(text) or "", correct)
    if signs:
        log.info("contact_style", style_signes=signs)
    return Draft(_sign(text, identity.name), INVITE_LIMIT if channel == "linkedin_invite" else None)


def _sign(text: str, name: str | None) -> str:
    """Le prénom du profil (le premier mot du nom) à la fin ; sans nom, pas de signature."""
    first = (name or "").split()
    return f"{text.rstrip()}\n\n{first[0]}" if first else text.rstrip()
