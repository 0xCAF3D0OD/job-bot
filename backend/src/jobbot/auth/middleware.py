"""Protection de l'API (docs/18 §1, docs/69 §1) : session obligatoire hors connexion, liens
d'accès et « Tes données », requêtes venues d'un autre site refusées.

Middleware ASGI : il lit le cookie, rattache le compte à la requête (`request.state.user`),
renvoie 401 sur une route réservée et prolonge le cookie quand la session l'est.
"""

import hmac
import json
import re
from http.cookies import SimpleCookie
from typing import Any

from sqlalchemy.exc import SQLAlchemyError
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from jobbot import accounts, demo
from jobbot.auth import service, tabs
from jobbot.db.base import read_only
from jobbot.extension import service as extension_service
from jobbot.log import get_logger
from jobbot.partners import getemall as partner_service

log = get_logger(__name__)

SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}
# Ouvert sans connexion, en lecture. Les Actualités ne le sont plus depuis 0.56.1 (docs/69 §1) :
# elles répondaient au nom de l'exploitant et laissaient deviner sa recherche d'emploi.
PUBLIC_READ = [
    # Les mentions de la page « Tes données » (docs/65 §6), lisibles avant toute invitation.
    re.compile(r"^/api/privacy$"),
    # L'état de la maintenance (docs/79), que l'interface sonde même sans session.
    re.compile(r"^/api/maintenance$"),
    # Abonnement d'agenda (docs/40) : la route vérifie elle-même son jeton secret.
    re.compile(r"^/api/agenda/feed/[A-Za-z0-9_-]+\.ics$"),
    # Documentation interactive (absente en production).
    re.compile(r"^/api/docs"),
    re.compile(r"^/api/openapi\.json$"),
]
PUBLIC_ANY = [
    re.compile(r"^/api/auth/"),
    # Le webhook de Payrexx (docs/125 §6) : sans session, la route vérifie sa signature.
    re.compile(r"^/api/billing/webhook$"),
    # L'échange du code de Get'emAll (docs/140) : la route vérifie le secret client.
    re.compile(r"^/api/partenaires/getemall/echange$"),
    # Le compteur « export_droits » (§72s) : envoyé sans cookie, il ne connaît aucun compte.
    re.compile(r"^/api/droits/export$"),
]
# Le retour d'Apple (docs/65, complément du 2026-11-05) : un formulaire envoyé par le site
# d'Apple, donc venu d'un autre site. La route le vérifie elle-même : le `state` doit être celui du
# parcours lancé depuis ce navigateur (cookie), sinon rien ne se passe.
FORM_POST_CALLBACK = re.compile(r"^/api/auth/oauth/apple/callback$")
CALENDAR_FEED = re.compile(r"^/api/agenda/feed/([A-Za-z0-9_-]+)\.ics$")
PROFILE_HEADER = b"x-jobbot-profile"
# Routes de l'extension du navigateur (docs/25) : jeton obligatoire, connexion ou non.
EXTENSION_PREFIX = "/api/extension/"
# Routes lues par le serveur de Get'emAll (docs/140) : jeton de liaison obligatoire.
PARTNER_PATH = re.compile(r"^/api/partenaires/getemall/(?:suivi|lien|candidatures/\d+/offre)$")


def is_public(method: str, path: str) -> bool:
    if any(p.match(path) for p in PUBLIC_ANY):
        return True
    return method in SAFE_METHODS and any(p.match(path) for p in PUBLIC_READ)


def _headers(scope: Scope) -> dict[str, str]:
    return {k.decode("latin-1"): v.decode("latin-1") for k, v in scope.get("headers", [])}


def cookie_token(headers: dict[str, str]) -> str | None:
    raw = headers.get("cookie")
    if not raw:
        return None
    jar: SimpleCookie = SimpleCookie()
    try:
        jar.load(raw)
    except Exception:
        return None
    morsel = jar.get(service.COOKIE)
    return morsel.value if morsel else None


def bearer_token(headers: dict[str, str]) -> str | None:
    value = headers.get("authorization", "")
    return value[7:].strip() or None if value.lower().startswith("bearer ") else None


def cross_site(method: str, headers: dict[str, str]) -> bool:
    """Modification envoyée par la page d'un autre site (protection CSRF)."""
    if method in SAFE_METHODS:
        return False
    fetch_site = headers.get("sec-fetch-site")
    if fetch_site is not None:
        return fetch_site not in ("same-origin", "none")
    origin = headers.get("origin")
    if not origin:
        return False  # client hors navigateur (curl, tests) : pas de risque CSRF
    host = headers.get("x-forwarded-host") or headers.get("host") or ""
    return re.sub(r"^https?://", "", origin).rstrip("/") != host


def secure_cookie(headers: dict[str, str]) -> bool:
    """Cookie réservé au HTTPS, sauf sur la machine elle-même (localhost)."""
    host = (headers.get("x-forwarded-host") or headers.get("host") or "").split(":")[0]
    return host not in ("localhost", "127.0.0.1", "[::1]")


def session_cookie(token: str, headers: dict[str, str], *, clear: bool = False) -> str:
    max_age = 0 if clear else int(service.SESSION_LIFETIME.total_seconds())
    parts = [
        f"{service.COOKIE}={'' if clear else token}",
        "Path=/",
        f"Max-Age={max_age}",
        "HttpOnly",
        "SameSite=Lax",
    ]
    if secure_cookie(headers):
        parts.append("Secure")
    return "; ".join(parts)


async def _json(send: Send, status: int, detail: str, **extra: Any) -> None:
    body = json.dumps({"detail": detail, **extra}).encode()
    await send(
        {
            "type": "http.response.start",
            "status": status,
            "headers": [(b"content-type", b"application/json"), (b"cache-control", b"no-store")],
        }
    )
    await send({"type": "http.response.body", "body": body})


class AuthMiddleware:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        path: str = scope.get("path", "")
        if scope["type"] != "http" or not path.startswith("/api/"):
            await self.app(scope, receive, send)
            return
        method: str = scope.get("method", "GET")
        headers = _headers(scope)
        if scope["app"].state.runtime.settings.demo:
            await self._demo(scope, receive, send, method)
            return
        if path.startswith(EXTENSION_PREFIX):
            await self._extension(scope, receive, send, headers)
            return
        if PARTNER_PATH.match(path):
            await self._partner(scope, receive, send, headers)
            return
        if cross_site(method, headers) and not FORM_POST_CALLBACK.match(path):
            log.warning("cross_site_refused", path=path, origin=headers.get("origin"))
            await _json(send, 403, "requête refusée : elle ne vient pas de la plateforme")
            return
        runtime: Any = scope["app"].state.runtime
        state = scope.setdefault("state", {})
        state["user"] = None
        account: int | None
        if feed := CALENDAR_FEED.match(path):
            # Agenda (docs/40) : le compte est celui du jeton ; un jeton inconnu ne voit rien.
            async with runtime.sessionmaker.begin() as session:
                account = await accounts.account_of_token(
                    session, "calendar", service.token_hash(feed.group(1))
                )
            with accounts.use(account):
                await self.app(scope, receive, send)
            return
        if not runtime.settings.auth_enabled:
            try:
                async with runtime.sessionmaker.begin() as session:
                    account = await accounts.owner_id(session)
            except SQLAlchemyError:
                # Base injoignable : la route le dira (état, diagnostic), sans compte.
                account = None
            with accounts.use(account):
                await self.app(scope, receive, send)
            return
        token = cookie_token(headers)
        found = None
        if token:
            # La base ne rend que le numéro du compte ; la session est lue ensuite en son nom
            # (migration 0054).
            async with runtime.sessionmaker.begin() as session:
                session_account = await accounts.account_of_session(
                    session, service.token_hash(token)
                )
            if session_account is not None:
                with accounts.use(session_account):
                    async with runtime.sessionmaker.begin() as session:
                        found = await service.authenticate(session, token)
        # Sans connexion, aucun compte : les routes publiques n'en ont pas besoin, et une route
        # oubliée ne verrait rien (docs/69 §1).
        account = found.user_id if found else None
        state["user"] = found
        if found is None:
            # Sans connexion, le profil d'essai demandé est ignoré : profil principal.
            scope["headers"] = [(k, v) for k, v in scope["headers"] if k != PROFILE_HEADER]
            if not is_public(method, path):
                await _json(send, 401, "connexion requise")
                return
        if (
            found is not None
            and method not in SAFE_METHODS
            and not path.startswith("/api/auth/")
            and not await self._same_account(runtime, found.user_id, headers)
        ):
            await _json(send, 409, tabs.DETAIL)
            return
        cookie = (
            session_cookie(token, headers).encode() if found and found.renewed and token else None
        )

        async def send_with_cookie(message: Message) -> None:
            if message["type"] == "http.response.start":
                response_headers = message.setdefault("headers", [])
                if cookie:
                    response_headers.append((b"set-cookie", cookie))
                # Réponse lue avec une session : jamais gardée par le navigateur (incident du
                # 2026-11-09), pour qu'aucune donnée du compte ne survive à la déconnexion.
                # Une route qui choisit son propre cache (agenda, logos) le garde.
                if found and not any(k.lower() == b"cache-control" for k, _ in response_headers):
                    response_headers.append((b"cache-control", b"no-store"))
            await send(message)

        with accounts.use(account):
            await self.app(scope, receive, send_with_cookie)

    async def _same_account(self, runtime: Any, user_id: int, headers: dict[str, str]) -> bool:
        """L'onglet écrit-il bien pour le compte connecté ? (bug 7, décision du 2.12, point A)

        L'identifiant de l'en-tête doit être celui du compte du cookie. Sans identifiant,
        l'écriture passe jusqu'à la date de fin de l'exception, puis elle est refusée. Chaque
        écriture sans identifiant et chaque refus ajoutent 1 au total du jour, sans rien du
        compte. Les routes /api/auth/ (connexion, déconnexion) et celles de l'extension ne
        passent pas ici."""
        sent = headers.get(tabs.HEADER, "").strip()
        async with runtime.sessionmaker.begin() as session:
            if not sent:
                await tabs.count(session, tabs.MISSING)
                if not tabs.required():
                    return True
            elif (expected := await tabs.account_tag(session, user_id)) and hmac.compare_digest(
                sent, expected
            ):
                return True
            await tabs.count(session, tabs.REFUSED)
        log.info("tab_account_refused", missing=not sent)
        return False

    async def _demo(self, scope: Scope, receive: Receive, send: Send, method: str) -> None:
        """Démo publique (docs/72) : sans connexion, sur le compte fictif, en lecture seule.
        Toute écriture est refusée, avec un message que l'interface montre tel quel."""
        if method not in SAFE_METHODS:
            await _json(send, 403, demo.MESSAGE, demo=True)
            return
        runtime: Any = scope["app"].state.runtime
        async with runtime.sessionmaker.begin() as session:
            account = await demo.account(session)
        scope.setdefault("state", {})["user"] = None
        scope["headers"] = [(k, v) for k, v in scope["headers"] if k != PROFILE_HEADER]
        with accounts.use(account), read_only():
            await self.app(scope, receive, send)

    async def _extension(
        self, scope: Scope, receive: Receive, send: Send, headers: dict[str, str]
    ) -> None:
        """Extension : le jeton remplace le cookie. Un jeton n'est jamais joint d'office par
        le navigateur : pas de risque de requête forgée par un autre site."""
        runtime: Any = scope["app"].state.runtime
        token = bearer_token(headers)
        async with runtime.sessionmaker.begin() as session:
            account = (
                await accounts.account_of_token(session, "extension", service.token_hash(token))
                if token
                else None
            )
        with accounts.use(account):
            async with runtime.sessionmaker.begin() as session:
                found = await extension_service.authenticate(session, token)
            if found is None:
                await _json(send, 401, "jeton de l'extension absent ou révoqué")
                return
            state = scope.setdefault("state", {})
            state["user"] = None
            state["extension_token"] = found.id
            scope["headers"] = [(k, v) for k, v in scope["headers"] if k != PROFILE_HEADER]
            await self.app(scope, receive, send)

    async def _partner(
        self, scope: Scope, receive: Receive, send: Send, headers: dict[str, str]
    ) -> None:
        """Get'emAll (docs/140) : le jeton de liaison remplace le cookie, comme pour
        l'extension. Le compte n'est cherché qu'avec ce jeton, jamais avec une session. Sans
        configuration, aucun jeton n'existe : 401, comme toute route sans connexion."""
        runtime: Any = scope["app"].state.runtime
        token = bearer_token(headers)
        account = None
        if token and token.startswith(partner_service.TOKEN_PREFIX):
            async with runtime.sessionmaker.begin() as session:
                account = await accounts.account_of_token(
                    session, "partner", service.token_hash(token)
                )
        found = None
        if account is not None:
            with accounts.use(account):
                async with runtime.sessionmaker.begin() as session:
                    found = await partner_service.authenticate(session, token)
        if found is None:
            await _json(send, 401, "jeton de liaison absent ou révoqué")
            return
        state = scope.setdefault("state", {})
        state["user"] = None
        state["partner_link"] = found.id
        scope["headers"] = [(k, v) for k, v in scope["headers"] if k != PROFILE_HEADER]
        with accounts.use(account):
            await self.app(scope, receive, send)
