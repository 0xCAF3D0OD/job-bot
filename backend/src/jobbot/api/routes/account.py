"""Tes données (docs/65 §6) : ce qui est gardé, l'export complet, la suppression du compte.

L'export rassemble tout ce qui appartient au compte : les lignes de chaque table rangée par
compte (la base ne rend que les siennes), ses documents déposés et les e-mails d'alerte reçus
pour lui. La suppression efface le compte, toutes ses lignes et son dossier de fichiers.
"""

import io
import json
import re
import zipfile
from datetime import UTC, datetime, timedelta
from typing import Annotated, Any
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException, Request, Response, status
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import delete, func, select, text

from jobbot import accounts, platform
from jobbot.api.deletions import record_deletion
from jobbot.api.deps import get_runtime
from jobbot.api.owner import require_owner
from jobbot.api.routes.auth import throttle
from jobbot.auth import passwords
from jobbot.auth.middleware import session_cookie
from jobbot.db.models import (
    Application,
    ChatConversation,
    Document,
    Draft,
    DraftKind,
    Notification,
    Offer,
    ProfileChunk,
    Search,
    User,
    UserSession,
)
from jobbot.log import get_logger
from jobbot.notify import service as notify
from jobbot.runtime import Runtime

router = APIRouter(prefix="/api", tags=["account"])
log = get_logger(__name__)

# Rien de ce qui sert à se connecter ou à joindre un service : empreintes de jetons.
LEFT_OUT = {"user_id", "token_hash"}
# Les mentions de la page « Protection des données » (décision de Kevin du 2.12.2026, 11 h 50) :
# le responsable du traitement (nLPD art. 19 al. 2 : nom et adresse de contact, obligatoire) et le
# contact affiché dans l'aide et les liens « Une question » (facultatif : sinon le responsable).
# L'ancienne clé « privacy_contact » n'est plus lue ; la migration 0102 l'a recopiée dans les deux.
RESPONSABLE_KEY = "responsable_traitement"
CONTACT_KEY = "contact_affiche"


class DataSummary(BaseModel):
    offers: int
    applications: int
    documents: int
    profile_blocks: int
    alert_emails: int
    conversations: int
    notifications: int
    # Audit du 14.12, n° 40 (Kevin, Q11) : les lettres et les CV adaptés préparés, une offre
    # comptée une fois quel que soit le nombre de versions ; « CV et lettres » du Compte les
    # ajoute aux CV déposés.
    letters: int = 0
    adapted_cvs: int = 0
    # Le compte de l'exploitant ne se supprime pas depuis la plateforme.
    can_delete: bool


class Privacy(BaseModel):
    """Les mentions de l'exploitant (responsable, contact, hébergeur), écrites par lui."""

    # Le paiement de Plus est ouvert (docs/125 §6) : la page parle de Payrexx.
    billing: bool = False

    # Nom et adresse de contact du responsable du traitement, affichés sur la page « Protection
    # des données » (nLPD art. 19 al. 2).
    responsable_traitement: str | None = None
    # Le contact choisi par l'exploitant pour les questions, s'il en a écrit un.
    contact_affiche: str | None = None
    # Ce que montrent l'aide et les liens « Une question » : le contact affiché, sinon le
    # responsable du traitement.
    contact: str | None
    # La boîte des invités est en place (docs/113) : les e-mails des sites n'arrivent plus
    # dans la boîte de l'exploitant.
    guest_mailbox: bool = False
    # Get'emAll est configuré (docs/140) : la page dit ce qui lui part, si on le relie (I-4).
    getemall: bool = False


class DeleteIn(BaseModel):
    """Le mot de passe qui confirme une action sur tout le compte : fermer, exporter."""

    password: Annotated[str, Field(min_length=1, max_length=200)]


class PrivacyIn(BaseModel):
    # Obligatoire : un texte fait d'espaces est refusé comme un texte vide.
    responsable_traitement: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)
    ]
    # Facultatif : vide, l'aide et les liens reprennent le responsable du traitement.
    contact_affiche: Annotated[str, StringConstraints(strip_whitespace=True, max_length=4000)] = ""


async def _count(session: Any, model: type) -> int:
    return int(await session.scalar(select(func.count()).select_from(model)) or 0)


async def _drafted(session: Any, kind: DraftKind) -> int:
    """Le nombre d'offres qui ont au moins une version de ce document (lettre ou CV adapté)."""
    query = select(func.count(func.distinct(Draft.offer_id))).where(Draft.kind == kind)
    return int(await session.scalar(query) or 0)


@router.get("/account/data", operation_id="getAccountData")
async def get_data(request: Request) -> DataSummary:
    runtime = get_runtime(request)
    async with runtime.sessionmaker() as session:
        owner = await accounts.is_owner(session)
        return DataSummary(
            offers=await _count(session, Offer),
            applications=await _count(session, Application),
            documents=await _count(session, Document),
            profile_blocks=await _count(session, ProfileChunk),
            alert_emails=await _count(session, Search),
            conversations=await _count(session, ChatConversation),
            notifications=await _count(session, Notification),
            letters=await _drafted(session, DraftKind.LETTER),
            adapted_cvs=await _drafted(session, DraftKind.CV),
            can_delete=not owner and runtime.settings.auth_enabled,
        )


async def account_tables(session: Any) -> list[str]:
    """Les tables rangées par compte : celles qui ont `user_id` et la séparation."""
    rows = await session.scalars(
        text(
            "select c.relname from pg_class c join pg_attribute a on a.attrelid = c.oid "
            "where c.relrowsecurity and a.attname = 'user_id' and c.relkind = 'r' "
            "and c.relnamespace = 'public'::regnamespace order by 1"
        )
    )
    return [str(r) for r in rows]


def _safe(name: str) -> str:
    return re.sub(r"[^\w.\- ]+", "_", name).strip() or "fichier"


README = """Export de ton compte jobA1 (docs/65 §6)

data/<table>.json   tes données, table par table (offres, candidatures, profil, réglages…)
data/trainings.json les formations suggérées pour tes profils
compte.json         ton compte : identifiant, dates, plafond de l'IA, code de ton adresse de
                    réception
sessions.json       les navigateurs où tu es connecté (date, appareil)
documents/          les documents que tu as déposés (CV, certificats)
emails/             les e-mails d'alerte reçus pour toi, tels quels

Rien d'autre n'est gardé sur toi. Ne sont pas repris : ton mot de passe (seule son empreinte est
gardée) et les empreintes des jetons (sessions, agenda, extension), qui ne servent qu'à les
reconnaître.
"""

# Ton compte, sans l'empreinte du mot de passe (docs/69 §1).
ACCOUNT_FIELDS = (
    "username",
    "created_at",
    "password_changed_at",
    "last_login_at",
    "suspended_at",
    "approved_at",
    "ai_budget_chf",
    "mail_code",
    "email_confirmed",
    "email_confirmed_at",
)


# Un export par session volée doit se voir et rester rare (docs/regles-securite-donnees.md §9).
EXPORT_KIND = "data_export"
EXPORT_LIMIT = 3
EXPORT_WINDOW = timedelta(hours=24)


def _json(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, indent=1, default=str)


@router.post(
    "/account/export",
    operation_id="exportAccount",
    responses={
        200: {"content": {"application/zip": {}}, "description": "Archive ZIP"},
        403: {"description": "Mot de passe incorrect"},
        429: {"description": "Trop d'essais, ou trop d'exports en 24 heures"},
    },
)
async def export_account(request: Request, body: DeleteIn) -> Response:
    """L'archive de toutes les données du compte. Contre une session volée
    (docs/regles-securite-donnees.md, X-1 à X-3) : le mot de passe d'abord, essais ratés
    limités comme à la connexion ; 3 exports par 24 heures au plus ; chaque export est
    annoncé dans la cloche et sur le téléphone, sans rien de son contenu."""
    runtime = get_runtime(request)
    account = accounts.current()
    key = f"export:{account}"
    if wait := throttle.wait(key):
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            f"trop d'essais : réessaie dans {wait} s",
            headers={"Retry-After": str(wait)},
        )
    if runtime.settings.auth_enabled:
        async with runtime.sessionmaker() as session:
            user = await session.get(User, account)
        if user is None or not passwords.verify_password(body.password, user.password_hash):
            throttle.fail(key)
            log.warning("account_export_wrong_password")
            raise HTTPException(status.HTTP_403_FORBIDDEN, "mot de passe incorrect")
        throttle.reset(key)
    async with runtime.sessionmaker() as session:
        since = datetime.now(UTC) - EXPORT_WINDOW
        recent = list(
            await session.scalars(
                select(Notification.created_at)
                .where(Notification.kind == EXPORT_KIND, Notification.created_at > since)
                .order_by(Notification.created_at)
            )
        )
    if len(recent) >= EXPORT_LIMIT:
        wait = max(1, int((recent[0] + EXPORT_WINDOW - datetime.now(UTC)).total_seconds()))
        log.warning("account_export_limited", exports=len(recent))
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            f"{EXPORT_LIMIT} exports par 24 heures au plus : réessaie plus tard",
            headers={"Retry-After": str(wait)},
        )
    buffer = io.BytesIO()
    async with runtime.sessionmaker() as session:
        username = await session.scalar(select(User.username).where(User.id == accounts.current()))
        tables = await account_tables(session)
        with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("LISEZ-MOI.txt", README)
            for table in tables:
                rows = await session.scalar(
                    text(f"select coalesce(json_agg(t), '[]'::json) from {table} t")
                )
                cleaned = [
                    {k: v for k, v in row.items() if k not in LEFT_OUT} for row in rows or []
                ]
                archive.writestr(f"data/{table}.json", _json(cleaned))
            # Les formations suggérées pour tes profils (sans user_id : rangées par profil).
            trainings = await session.scalar(
                text(
                    "select coalesce(json_agg(t), '[]'::json) from trainings t "
                    "where t.profile_id is not null"
                )
            )
            archive.writestr("data/trainings.json", _json(trainings or []))
            user = await session.get(User, accounts.current())
            if user is not None:
                archive.writestr(
                    "compte.json", _json({field: getattr(user, field) for field in ACCOUNT_FIELDS})
                )
            sessions = await session.scalars(
                select(UserSession)
                .where(UserSession.user_id == accounts.current())
                .order_by(UserSession.created_at)
            )
            archive.writestr(
                "sessions.json",
                _json(
                    [
                        {
                            "created_at": s.created_at,
                            "last_seen_at": s.last_seen_at,
                            "expires_at": s.expires_at,
                            "user_agent": s.user_agent,
                        }
                        for s in sessions
                    ]
                ),
            )
            for document in await session.scalars(select(Document).order_by(Document.id)):
                if runtime.storage.exists(document.storage_key):
                    archive.writestr(
                        f"documents/{document.id}-{_safe(document.filename)}",
                        runtime.storage.get(document.storage_key),
                    )
            for search in await session.scalars(select(Search).order_by(Search.id)):
                if runtime.storage.exists(search.raw_key):
                    # Une recherche publique (docs/104) garde sa liste en JSON, pas un e-mail.
                    suffix = "json" if search.raw_key.endswith(".json") else "eml"
                    archive.writestr(
                        f"emails/{search.id}.{suffix}", runtime.storage.get(search.raw_key)
                    )
    day = datetime.now(UTC).strftime("%Y-%m-%d")
    name = f"jobA1-{_safe(username or 'compte')}-{day}.zip"
    log.info("account_exported", tables=len(tables))
    await _announce_export(runtime)
    return Response(
        buffer.getvalue(),
        media_type="application/zip",
        headers={
            "Content-Disposition": f'attachment; filename="{name}"',
            # Ni le navigateur ni un intermédiaire ne gardent une copie de l'archive.
            "Cache-Control": "no-store",
        },
    )


async def _announce_export(runtime: Runtime) -> None:
    """La cloche et le téléphone : l'heure de l'export et quoi faire si ce n'était pas toi.
    Rien des données elles-mêmes (le téléphone passe par ntfy, un service tiers)."""
    at = datetime.now(ZoneInfo("Europe/Zurich"))
    await notify.deliver(
        runtime,
        notify.Message(
            title="Tes données ont été exportées",
            message=(
                f"Le {at:%d.%m.%Y} à {at:%H:%M}. Si ce n'est pas toi : Réglages, "
                "« Se déconnecter partout », puis change ton mot de passe."
            ),
            priority=4,
        ),
        kind=EXPORT_KIND,
        link="/reglages?rubrique=donnees",
    )


@router.post(
    "/account/delete",
    operation_id="deleteOwnAccount",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        403: {"description": "Mot de passe incorrect"},
        409: {"description": "Compte de l'exploitant"},
        429: {"description": "Trop d'essais"},
        503: {"description": "Suppression non notée : rien n'est effacé"},
    },
)
async def delete_own_account(request: Request, body: DeleteIn, response: Response) -> None:
    """Le compte et toutes ses données, fichiers compris, après le mot de passe. Les essais
    ratés sont limités comme à la connexion (docs/69 §1)."""
    runtime = get_runtime(request)
    account = accounts.current()
    key = f"delete:{account}"
    if wait := throttle.wait(key):
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            f"trop d'essais : réessaie dans {wait} s",
            headers={"Retry-After": str(wait)},
        )
    async with runtime.sessionmaker() as session:
        if not runtime.settings.auth_enabled or await accounts.is_owner(session):
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "le compte de l'exploitant ne se supprime pas depuis la plateforme",
            )
        user = await session.get(User, account)
        if user is None or not passwords.verify_password(body.password, user.password_hash):
            throttle.fail(key)
            raise HTTPException(status.HTTP_403_FORBIDDEN, "mot de passe incorrect")
    throttle.reset(key)
    assert account is not None  # le compte vient d'être relu
    record_deletion(runtime, account)
    async with runtime.sessionmaker.begin() as session:
        await session.execute(delete(User).where(User.id == account))
    runtime.storage.delete_folder(f"accounts/{account}")
    log.info("own_account_deleted", account=account)
    headers = {k.lower(): v for k, v in request.headers.items()}
    response.headers["set-cookie"] = session_cookie("", headers, clear=True)


@router.get("/privacy", operation_id="getPrivacy")
async def get_privacy(request: Request) -> Privacy:
    """Public : la page « Tes données » se lit avant même d'accepter une invitation."""
    async with get_runtime(request).sessionmaker() as session:
        responsable = await platform.get(session, RESPONSABLE_KEY)
        contact = await platform.get(session, CONTACT_KEY)
    responsable = str(responsable) if responsable else None
    contact = str(contact) if contact else None
    return Privacy(
        responsable_traitement=responsable,
        contact_affiche=contact,
        contact=contact or responsable,
        guest_mailbox=get_runtime(request).settings.guest_imap_configured,
        billing=get_runtime(request).settings.billing_ready,
        getemall=get_runtime(request).settings.getemall_ready,
    )


@router.put(
    "/privacy",
    operation_id="savePrivacy",
    responses={403: {"description": "Exploitant seul"}},
)
async def save_privacy(request: Request, body: PrivacyIn) -> Privacy:
    runtime = get_runtime(request)
    await require_owner(runtime)
    async with runtime.sessionmaker.begin() as session:
        await platform.put(session, RESPONSABLE_KEY, body.responsable_traitement)
        await platform.put(session, CONTACT_KEY, body.contact_affiche)
    return await get_privacy(request)
