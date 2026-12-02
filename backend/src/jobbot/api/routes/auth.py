"""Connexion (docs/18 §1) ; comptes invités par l'exploitant (docs/65 §2) ou demandés et
acceptés par lui (docs/102)."""

from datetime import datetime
from typing import Annotated, Literal

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import func

from jobbot import accounts, welcome
from jobbot.auth import address, forgot, links, passwords, service, signup, tabs
from jobbot.auth.middleware import cookie_token, session_cookie
from jobbot.db.models import User
from jobbot.log import get_logger
from jobbot.notify import service as notify
from jobbot.orp import service as orp_service
from jobbot.profiles.service import main_profile
from jobbot.runtime import Runtime

router = APIRouter(prefix="/api/auth", tags=["auth"])
log = get_logger(__name__)
throttle = service.Throttle()
# Les demandes de compte : 3 par heure depuis une même adresse (docs/102).
signup_limit = service.Window(limit=3, period_s=3600)
# « Mot de passe oublié » (décision du 1.12.2026) : 3 demandes par heure pour une même saisie
# (identifiant ou adresse), 10 par heure depuis une même adresse IP.
forgot_login_limit = service.Window(limit=3, period_s=3600)
forgot_ip_limit = service.Window(limit=10, period_s=3600)
# Empreinte de référence : un identifiant inconnu coûte le même temps qu'un mot de passe faux.
_DUMMY_HASH = passwords.hash_password("identifiant-inconnu")


def _runtime(request: Request) -> Runtime:
    runtime: Runtime = request.app.state.runtime
    return runtime


def _headers(request: Request) -> dict[str, str]:
    return {k.lower(): v for k, v in request.headers.items()}


async def _ensure_profile(runtime: Runtime, user_id: int) -> None:
    """Le profil principal du compte, créé à sa première connexion (docs/65), à son nom."""
    with accounts.use(user_id):
        async with runtime.sessionmaker.begin() as session:
            await main_profile(session)


def _current(request: Request) -> service.Authenticated | None:
    found: service.Authenticated | None = getattr(request.state, "user", None)
    return found


class Me(BaseModel):
    authenticated: bool
    username: str | None
    # Aucun compte créé : la page de connexion explique la commande à lancer.
    setup_needed: bool
    # false seulement pour un essai local (JOBBOT_AUTH_ENABLED=false).
    auth_enabled: bool
    # L'exploitant (le premier compte) : la rubrique Plateforme des Réglages (docs/65 §5).
    is_owner: bool = False
    # L'accueil après la première connexion (docs/66) : à faire, remis à plus tard, fait.
    welcome: Literal["pending", "postponed", "done"] = "done"
    # Suivi par un ORP (Kevin, 1.12, bug 21) : sinon, les blocs ORP d'Aujourd'hui et du Bilan
    # sont cachés et Tes droits montre son état vide.
    orp_followed: bool = True
    # L'identifiant opaque du compte (bug 7, décision du 2.12) : l'onglet le renvoie dans
    # l'en-tête X-JobA1-Compte de chaque écriture ; un autre compte connecté entre-temps → 409.
    account_tag: str | None = None
    # Démo publique (docs/72) : bande « Démo », écritures refusées.
    demo: bool = False
    # Adresse d'une démo en ligne, proposée par « La plateforme ».
    demo_url: str | None = None


class LoginIn(BaseModel):
    username: Annotated[str, Field(min_length=1, max_length=80)]
    password: Annotated[str, Field(min_length=1, max_length=200)]


@router.get("/me", operation_id="getMe")
async def me(request: Request) -> Me:
    runtime = _runtime(request)
    async with runtime.sessionmaker() as session:
        # Le compte créé d'office (docs/65) n'a pas de mot de passe : il reste à configurer.
        configured = await accounts.has_password(session)
        owner = await accounts.owner_id(session)
        found = _current(request)
        welcome_status = (
            welcome.status(await welcome.state(session)) if found is not None else "done"
        )
        followed = await orp_service.followed(session) if found is not None else True
        tag = await tabs.account_tag(session, found.user_id) if found is not None else None
    demo_url = runtime.settings.demo_url
    if runtime.settings.demo:
        return Me(
            authenticated=True,
            username=None,
            setup_needed=False,
            auth_enabled=False,
            demo=True,
            demo_url=demo_url,
        )
    if not runtime.settings.auth_enabled:
        return Me(
            authenticated=True,
            username=None,
            setup_needed=False,
            auth_enabled=False,
            is_owner=True,
            demo_url=demo_url,
        )
    found = _current(request)
    return Me(
        authenticated=found is not None,
        username=found.username if found else None,
        setup_needed=not configured,
        auth_enabled=True,
        is_owner=found is not None and found.user_id == owner,
        welcome=welcome_status,
        orp_followed=followed,
        account_tag=tag,
        demo_url=demo_url,
    )


@router.post(
    "/login",
    operation_id="login",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        401: {"description": "Identifiant ou mot de passe incorrect"},
        403: {"description": "Compte suspendu, ou en attente de validation"},
        409: {"description": "Aucun compte : lancer jobbot set-password"},
        429: {"description": "Trop d'essais : attendre"},
    },
)
async def login(request: Request, body: LoginIn, response: Response) -> None:
    runtime = _runtime(request)
    ip = request.client.host if request.client else "inconnue"
    username = body.username.strip()
    keys = (f"ip:{ip}", f"ip-user:{ip}:{username.casefold()}")
    wait = throttle.wait(*keys)
    if wait:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            f"trop d'essais : réessaie dans {wait} s",
            headers={"Retry-After": str(wait)},
        )
    async with runtime.sessionmaker.begin() as session:
        if not await accounts.has_password(session):
            raise HTTPException(
                status.HTTP_409_CONFLICT, "aucun compte : lance « jobbot set-password »"
            )
        # La base ne rend que le numéro du compte ; sa ligne est lue ensuite en son nom.
        account = await accounts.account_of_login(session, username)
    with accounts.use(account):
        async with runtime.sessionmaker.begin() as session:
            user = await session.get(User, account) if account is not None else None
            valid = passwords.verify_password(
                body.password, user.password_hash if user else _DUMMY_HASH
            )
            if user is not None and valid and user.suspended_at is not None:
                raise HTTPException(
                    status.HTTP_403_FORBIDDEN,
                    "compte suspendu : vois avec l'exploitant de la plateforme",
                )
            if user is not None and valid and user.approved_at is None:
                # Seulement avec le bon mot de passe : sinon, rien ne dit que l'identifiant existe.
                raise HTTPException(
                    status.HTTP_403_FORBIDDEN,
                    "ton compte attend encore la validation de l'exploitant",
                )
            if user is None or not valid:
                throttle.fail(*keys)
                # Jamais le mot de passe ni l'identifiant tapé dans les journaux (décision de
                # Kevin du 2.12.2026) : le numéro du compte s'il existe, sinon rien.
                log.warning("login_failed", account=user.id if user else None, ip=ip)
                raise HTTPException(
                    status.HTTP_401_UNAUTHORIZED, "identifiant ou mot de passe incorrect"
                )
            token = await service.create_session(
                session, user.id, request.headers.get("user-agent")
            )
            user.last_login_at = func.now()
            user_id = user.id
    await _ensure_profile(runtime, user_id)
    throttle.reset(*keys)
    log.info("login_succeeded", account=user_id, ip=ip)
    response.headers["set-cookie"] = session_cookie(token, _headers(request))


@router.post("/logout", operation_id="logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(request: Request, response: Response) -> None:
    async with _runtime(request).sessionmaker.begin() as session:
        await service.end_session(session, cookie_token(_headers(request)))
    response.headers["set-cookie"] = session_cookie("", _headers(request), clear=True)


@router.post(
    "/logout-all",
    operation_id="logoutAll",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={401: {"description": "Connexion requise"}},
)
async def logout_all(request: Request, response: Response) -> None:
    """« Se déconnecter partout » : ferme toutes les sessions du compte, celle-ci comprise."""
    found = _current(request)
    if found is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "connexion requise")
    async with _runtime(request).sessionmaker.begin() as session:
        await service.end_all_sessions(session, found.user_id)
    response.headers["set-cookie"] = session_cookie("", _headers(request), clear=True)


# --- Liens d'invitation et de réinitialisation (docs/65 §2) -------------------------------


async def _refuse_pwned(runtime: Runtime, password: str) -> None:
    """422 si le mot de passe figure dans les fuites connues (Have I Been Pwned). Service
    injoignable : accepté, une ligne de journal sans empreinte (`passwords.is_pwned`)."""
    if runtime.settings.pwned_check and await passwords.is_pwned(password):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, passwords.PWNED_REFUSAL)


class LinkOut(BaseModel):
    # « forgot » : un lien de « Mot de passe oublié », pour la page « Nouveau mot de passe ».
    kind: Literal["invite", "reset", "forgot"]
    # Réinitialisation : le compte concerné ; invitation : rien, l'identifiant est à choisir.
    username: str | None
    expires_at: datetime


class LinkUse(BaseModel):
    username: Annotated[str | None, Field(max_length=links.USERNAME_MAX)] = None
    password: Annotated[str, Field(min_length=1, max_length=200)]


_LINK_STATUS = {
    "unknown": status.HTTP_404_NOT_FOUND,
    "gone": status.HTTP_410_GONE,
    "invalid": status.HTTP_422_UNPROCESSABLE_CONTENT,
}


def _link_error(exc: links.LinkError) -> HTTPException:
    return HTTPException(_LINK_STATUS[exc.reason], str(exc))


async def _owner(runtime: Runtime) -> int:
    async with runtime.sessionmaker.begin() as session:
        return await accounts.owner_id(session)


@router.get(
    "/links/{token}",
    operation_id="getAccountLink",
    responses={404: {"description": "Lien inconnu"}, 410: {"description": "Utilisé ou expiré"}},
)
async def get_link(request: Request, token: str) -> LinkOut:
    runtime = _runtime(request)
    # Le lien a été créé par l'exploitant : il se lit et sert en son nom (migration 0054).
    with accounts.use(await _owner(runtime)):
        async with runtime.sessionmaker() as session:
            try:
                link, user = await links.find(session, token)
            except links.LinkError as exc:
                raise _link_error(exc) from None
    return LinkOut(
        kind=link.kind if link.kind in ("invite", "forgot") else "reset",
        username=user.username if user else None,
        expires_at=link.expires_at,
    )


@router.post(
    "/links/{token}",
    operation_id="useAccountLink",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        404: {"description": "Lien inconnu"},
        410: {"description": "Utilisé ou expiré"},
        422: {"description": "Identifiant ou mot de passe refusé"},
    },
)
async def use_link(request: Request, token: str, body: LinkUse, response: Response) -> None:
    """Crée le compte ou change le mot de passe, puis ouvre la session."""
    runtime = _runtime(request)
    owner = await _owner(runtime)
    with accounts.use(owner):
        async with runtime.sessionmaker() as session:
            try:
                link, _ = await links.find(session, token)
            except links.LinkError as exc:
                raise _link_error(exc) from None
            kind = link.kind
    # Pas un mot de passe connu des fuites, quel que soit le lien (décisions du 1.12.2026).
    # Vérifié avant la transaction, pour ne pas garder le lien verrouillé pendant l'appel.
    check = passwords.check_new if kind == "forgot" else passwords.check_strength
    if check(body.password) is None:
        await _refuse_pwned(runtime, body.password)
    with accounts.use(owner):
        async with runtime.sessionmaker.begin() as session:
            try:
                user = await links.use(session, token, body.username, body.password)
            except links.LinkError as exc:
                raise _link_error(exc) from None
            cookie = await service.create_session(
                session, user.id, request.headers.get("user-agent")
            )
            user.last_login_at = func.now()
            username, user_id = user.username, user.id
    await _ensure_profile(runtime, user_id)
    # Le changement de mot de passe est journalisé (J-2), sans le mot de passe ni le jeton.
    log.info("account_link_used", username=username, kind=kind)
    response.headers["set-cookie"] = session_cookie(cookie, _headers(request))


# --- Mot de passe oublié (décision du 1.12.2026) ------------------------------------------


class ForgotIn(BaseModel):
    # « Identifiant ou e-mail ».
    login: Annotated[str, Field(min_length=1, max_length=forgot.LOGIN_MAX)]


@router.post(
    "/password/forgot", operation_id="forgotPassword", status_code=status.HTTP_204_NO_CONTENT
)
async def forgot_password(request: Request, body: ForgotIn, tasks: BackgroundTasks) -> None:
    """Toujours la même réponse, que le compte existe ou non, qu'il ait une adresse confirmée
    ou non, et même au-delà de la limite de demandes (rien ne part alors). Le lien se crée et
    part après la réponse, pour que sa durée ne trahisse rien."""
    runtime = _runtime(request)
    settings = runtime.settings
    if settings.demo or not settings.auth_enabled:
        return
    ip = request.client.host if request.client else "inconnue"
    if forgot_ip_limit.take(f"ip:{ip}") or forgot_login_limit.take(forgot.normalize(body.login)):
        log.info("password_forgot_limited", ip=ip)
        return
    tasks.add_task(forgot.handle, runtime, body.login)


@router.post(
    "/email/confirm/{token}",
    operation_id="confirmEmail",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        404: {"description": "Lien inconnu"},
        410: {"description": "Utilisé, expiré, ou l'adresse a changé"},
    },
)
async def confirm_email(request: Request, token: str) -> None:
    """Le lien « Confirme ton adresse » (décision du 1.12.2026) : sans session, il peut s'ouvrir
    dans un autre navigateur. Il ne sert qu'à confirmer l'adresse, jamais à choisir un mot de
    passe ni à ouvrir une session."""
    try:
        await address.confirm(_runtime(request), token)
    except links.LinkError as exc:
        raise _link_error(exc) from None


# --- Demandes de compte (docs/102) ---------------------------------------------------------


class SignupStatus(BaseModel):
    # Fermées : démo, interrupteur éteint par l'exploitant ou 20 demandes en attente.
    open: bool


class SignupIn(BaseModel):
    username: Annotated[str, Field(min_length=1, max_length=links.USERNAME_MAX)]
    password: Annotated[str, Field(min_length=1, max_length=200)]
    # « Un mot pour l'exploitant », facultatif.
    note: Annotated[str | None, Field(max_length=signup.NOTE_MAX)] = None
    # « J'ai lu ce que deviennent mes données ».
    consent: bool = False
    # Champ piège, invisible pour une personne : rempli, la demande est ignorée en silence.
    website: Annotated[str | None, Field(max_length=200)] = None


@router.get("/signup", operation_id="getSignup")
async def get_signup(request: Request) -> SignupStatus:
    return SignupStatus(open=await signup.is_open(_runtime(request)))


@router.post(
    "/signup",
    operation_id="requestSignup",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        403: {"description": "Demandes fermées"},
        422: {"description": "Identifiant, mot de passe ou case refusés"},
        429: {"description": "Trop de demandes depuis cette adresse"},
    },
)
async def request_signup(request: Request, body: SignupIn) -> None:
    """Crée le compte en attente ; l'exploitant reçoit une alerte. Rien n'est envoyé à la
    personne : elle revient se connecter une fois acceptée."""
    runtime = _runtime(request)
    ip = request.client.host if request.client else "inconnue"
    wait = signup_limit.take(f"ip:{ip}")
    if wait:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            f"trop de demandes depuis cette adresse : réessaie dans {wait // 60 + 1} min",
            headers={"Retry-After": str(wait)},
        )
    if not await signup.is_open(runtime):
        raise HTTPException(status.HTTP_403_FORBIDDEN, signup.CLOSED)
    if body.website and body.website.strip():
        log.info("signup_ignored", ip=ip)
        return
    if not body.consent:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "coche la case : tu as lu ce que deviennent tes données",
        )
    if passwords.check_strength(body.password) is None:
        await _refuse_pwned(runtime, body.password)
    owner = await _owner(runtime)
    with accounts.use(owner):
        async with runtime.sessionmaker.begin() as session:
            try:
                user = await signup.request(session, body.username, body.password, body.note)
            except links.LinkError as exc:
                raise _link_error(exc) from None
            username, requested = user.username, user.id
        # Jamais le mot de passe, l'identifiant ni le mot laissé dans les journaux : le numéro
        # du compte demandé (décision de Kevin du 2.12.2026).
        log.info("signup_requested", account=requested, ip=ip)
        await notify.deliver(
            runtime,
            notify.Message(
                title=f"Nouvelle demande de compte : {username}",
                message="À accepter ou refuser dans les Réglages, rubrique Plateforme.",
                tags=["bust_in_silhouette"],
                click=f"{runtime.settings.public_url.rstrip('/')}/reglages?rubrique=plateforme",
            ),
            kind="signup_request",
            link="/reglages?rubrique=plateforme",
        )
