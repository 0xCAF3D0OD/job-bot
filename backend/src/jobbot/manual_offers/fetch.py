"""Télécharger une page d'annonce : limites de taille et de temps, robots.txt respecté."""

from collections.abc import Awaitable, Callable
from urllib.parse import urlsplit
from urllib.robotparser import RobotFileParser

import httpx

from jobbot.logos import service as logos
from jobbot.manual_offers.common import MAX_TEXT, ReadProblem
from jobbot.manual_offers.extract import job_posting, main_text
from jobbot.sources import jobposting

MAX_PAGE_BYTES = 2_000_000


TIMEOUT_SECONDS = 10


# --- Lire une page, ou un texte par l'IA ------------------------------------------------


# Remplaçable en test (pas de réseau).
TRANSPORT: httpx.AsyncBaseTransport | None = None


async def fetch_page(url: str, before: Callable[[str], Awaitable[None]] | None = None) -> str:
    """La page publique de l'annonce, une fois : https, jamais une adresse privée, 2 Mo et
    10 secondes au plus (les règles des logos, docs/exploitation). `before` : appelé avant
    chaque requête, redirections comprises."""
    async with httpx.AsyncClient(
        timeout=TIMEOUT_SECONDS,
        follow_redirects=False,
        headers={"User-Agent": logos.USER_AGENT},
        transport=TRANSPORT,
    ) as client:
        try:
            data, _final = await logos._get(client, url, MAX_PAGE_BYTES, before)
        except logos.Refused as exc:
            raise ReadProblem(f"Lien refusé : {exc}.", reason="link-refused") from exc
        except httpx.HTTPStatusError as exc:
            if exc.response.status_code in (401, 403, 429):
                raise ReadProblem(
                    "Ce site ne se laisse pas lire par un robot : colle le texte de l'annonce.",
                    paste=True,
                    reason="blocked",
                ) from exc
            code = exc.response.status_code
            # 404 ou 410 : l'annonce est retirée ; 5xx : le site a un souci, un autre essai.
            gone = code in (404, 410)
            raise ReadProblem(
                f"La page ne répond pas ({code}) : colle le texte de l'annonce.",
                paste=True,
                reason="gone" if gone else f"http-{code}",
                transient=code >= 500,
            ) from exc
        except httpx.TimeoutException as exc:
            raise ReadProblem(
                "La page ne répond pas : colle le texte de l'annonce.",
                paste=True,
                reason="timeout",
                transient=True,
            ) from exc
        except httpx.HTTPError as exc:
            raise ReadProblem(
                "La page ne répond pas : colle le texte de l'annonce.",
                paste=True,
                reason="unreachable",
                transient=True,
            ) from exc
    return data.decode("utf-8", errors="replace")


# --- Compléter une offre déjà reçue -----------------------------------------------------
# Une offre venue d'une alerte n'a parfois que l'extrait : sa note est provisoire. Sur sa fiche,
# on lit l'annonce par son lien (balisage JobPosting, puis texte principal), en respectant le
# robots.txt du site, ou on colle son texte. Rien ne contourne une connexion ou un captcha.

# Texte collé : en dessous, ce n'est pas une annonce complète.
MIN_PASTED = 200


ROBOTS_AGENT = "jobA1"


async def fetch_robots(url: str) -> str | None:
    """Le robots.txt du site de `url` ; None s'il n'y en a pas (réponse 4xx). Un site qui ne
    répond pas (5xx, réseau) est traité comme fermé : ReadProblem."""
    parts = urlsplit(url)
    robots = f"https://{parts.hostname}/robots.txt"
    async with httpx.AsyncClient(
        timeout=TIMEOUT_SECONDS, follow_redirects=False, headers={"User-Agent": logos.USER_AGENT}
    ) as client:
        try:
            data, _final = await logos._get(client, robots, MAX_PAGE_BYTES)
        except logos.Refused as exc:
            raise ReadProblem(f"Lien refusé : {exc}.", reason="link-refused") from exc
        except httpx.HTTPStatusError as exc:
            if 400 <= exc.response.status_code < 500:
                return None
            raise ReadProblem(
                "Le site ne répond pas : colle le texte de l'annonce.",
                paste=True,
                reason="unreachable",
                transient=True,
            ) from exc
        except httpx.HTTPError as exc:
            raise ReadProblem(
                "Le site ne répond pas : colle le texte de l'annonce.",
                paste=True,
                reason="unreachable",
                transient=True,
            ) from exc
    return data.decode("utf-8", errors="replace")


async def robots_allowed(url: str, cache: dict[str, str | None] | None = None) -> bool:
    """Le robots.txt du site permet-il à jobA1 de lire cette page ? (RFC 9309) `cache` :
    les robots.txt déjà lus pendant cette lecture, par hôte."""
    host = urlsplit(url).hostname or ""
    if cache is not None and host in cache:
        content = cache[host]
    else:
        content = await fetch_robots(url)
        if cache is not None:
            cache[host] = content
    if content is None:
        return True
    parser = RobotFileParser()
    parser.parse(content.splitlines())
    return parser.can_fetch(ROBOTS_AGENT, url)


ROBOTS_REFUSED = "Ce site interdit la lecture par un robot : colle le texte de l'annonce."


async def read_link(url: str) -> str:
    """Le texte de l'annonce lu à `url` : la description du JobPosting, sinon le texte
    principal. Sans IA : l'offre a déjà son titre, son entreprise et son lieu. Le robots.txt
    est lu pour chaque hôte rencontré, redirections comprises, avant d'y charger une page."""
    robots: dict[str, str | None] = {}

    async def robots_first(hop: str) -> None:
        # Chaque adresse est vérifiée : une redirection peut mener à un autre hôte, ou à un
        # chemin que le robots.txt du même hôte interdit.
        if not await robots_allowed(hop, robots):
            raise ReadProblem(ROBOTS_REFUSED, paste=True, reason="robots")

    page = await fetch_page(url, robots_first)
    posting = job_posting(page)
    found = jobposting.text(posting.get("description")) if posting else None
    if not found or len(found) < MIN_PASTED:
        found = main_text(page)
    if len(found) < MIN_PASTED:
        raise ReadProblem(
            "Cette page ne montre pas d'annonce lisible (connexion demandée ?) : "
            "colle le texte de l'annonce.",
            paste=True,
            reason="no-text",
        )
    return found[:MAX_TEXT]
