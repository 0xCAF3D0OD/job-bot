"""L'adresse e-mail confirmée (accord de Kevin du 1.12.2026, 12 h 35, docs/decisions/
2026-12-01-1210-ordre-chantiers-parcours.md).

L'adresse des Coordonnées vient souvent du CV : elle peut être fausse, ou celle d'un inconnu.
Elle ne sert à « Mot de passe oublié » qu'une fois confirmée par le lien reçu à cette adresse
(OWASP « Forgot Password Cheat Sheet »).

- Rien ne part tout seul : le lien « Confirme ton adresse » ne part que quand la personne touche
  « Envoyer le lien » dans Coordonnées, 3 fois par heure au plus. Un e-mail de jobA1 envoyé à
  un inconnu révélerait une recherche d'emploi (nLPD art. 5).
- Une notification « Confirme ton adresse e-mail » le rappelle, une fois par adresse.
- Le lien vaut 24 heures, sert une fois, et la base n'en garde que l'empreinte, avec celle de
  l'adresse : si l'adresse change entre-temps, il ne confirme rien.
- L'adresse change : la confirmation tombe. Si une adresse confirmée est remplacée, l'ancienne
  reçoit « Ton adresse jobA1 a été changée », sans lien d'action.
- Jamais d'adresse ni de jeton dans les journaux (docs/regles-securite-donnees.md, J-1).
"""

import hashlib
from datetime import UTC, datetime
from typing import Literal

from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot import accounts
from jobbot.auth import links
from jobbot.db.models import AccountLink, Setting, User
from jobbot.log import get_logger
from jobbot.mail import send as mail
from jobbot.notify import service as notify
from jobbot.runtime import Runtime

log = get_logger(__name__)

PROFILE_KEY = "identity_email"
# L'empreinte de la dernière adresse rappelée par la notification : un rappel par adresse.
REMINDED_KEY = "email_confirm_reminded"
NOTIFICATION_KIND = "email_unconfirmed"
COORDINATES = "/profil?onglet=coordonnees"

Status = Literal["none", "unconfirmed", "confirmed"]

# Les textes en français seulement pour l'instant (« Écarts connus » §14) ; la langue du
# compte pourra choisir plus tard.
CONFIRM_SUBJECT = "Confirme ton adresse e-mail"
CHANGED_SUBJECT = "Ton adresse jobA1 a été changée"


def normalize(address: str | None) -> str:
    return (address or "").strip().lower()


def address_hash(address: str) -> str:
    return hashlib.sha256(normalize(address).encode()).hexdigest()


async def profile_address(session: AsyncSession) -> str | None:
    """L'adresse des Coordonnées du compte en cours."""
    value = await session.scalar(select(Setting.value).where(Setting.key == PROFILE_KEY))
    return value.strip() if isinstance(value, str) and value.strip() else None


def status_of(address: str | None, user: User | None) -> Status:
    if not address:
        return "none"
    if (
        user is not None
        and user.email_confirmed
        and normalize(user.email_confirmed) == normalize(address)
    ):
        return "confirmed"
    return "unconfirmed"


async def status(session: AsyncSession) -> Status:
    """L'état de l'adresse du compte en cours, pour Coordonnées."""
    user = await session.get(User, accounts.current())
    return status_of(await profile_address(session), user)


def confirm_body(url: str) -> str:
    return (
        "Bonjour,\n\n"
        "Pour confirmer que cette adresse est bien la tienne sur jobA1, ouvre ce lien dans les "
        "24 heures :\n"
        f"{url}\n\n"
        "Une adresse confirmée te permet de recevoir un lien si tu oublies ton mot de passe.\n\n"
        "Si tu n'as rien demandé, ignore cet e-mail.\n\n"
        "jobA1\n"
    )


CHANGED_BODY = (
    "Bonjour,\n\n"
    "L'adresse e-mail de ton compte jobA1 vient d'être remplacée. Cette adresse ne recevra plus "
    "d'e-mail de jobA1.\n\n"
    "Si ce n'est pas toi, connecte-toi à jobA1 et change ton mot de passe, ou écris à "
    "l'exploitant de la plateforme.\n\n"
    "jobA1\n"
)


async def send_confirmation(runtime: Runtime, user_id: int) -> bool:
    """« Envoyer le lien » : crée le lien de 24 heures et l'envoie à l'adresse des Coordonnées.
    Faux s'il n'y a rien à confirmer ou si l'envoi n'a pas pu se faire (SMTP absent : la
    personne voit la même chose, le journal le dit)."""
    with accounts.use(user_id):
        async with runtime.sessionmaker() as session:
            address = await profile_address(session)
            user = await session.get(User, user_id)
    if address is None or status_of(address, user) == "confirmed":
        return False
    async with runtime.sessionmaker.begin() as session:
        owner = await accounts.owner_id(session)
    # Les liens se créent au nom de l'exploitant, comme ses réinitialisations (migration 0054).
    with accounts.use(owner):
        async with runtime.sessionmaker.begin() as session:
            created = await links.create(session, "confirm", user_id, address_hash(address))
    log.info("email_confirm_link_created", account=user_id)
    url = f"{runtime.settings.public_url.rstrip('/')}/adresse/{created.token}"
    return await mail.send(
        runtime.settings, address, CONFIRM_SUBJECT, confirm_body(url), kind="email_confirm"
    )


async def confirm(runtime: Runtime, token: str) -> None:
    """Le lien de l'e-mail : l'adresse est confirmée. LinkError si le lien est inconnu, déjà
    utilisé, expiré, ou si l'adresse a changé depuis (gone)."""
    async with runtime.sessionmaker.begin() as session:
        owner = await accounts.owner_id(session)
    with accounts.use(owner):
        async with runtime.sessionmaker.begin() as session:
            link, user = await links.find(session, token, lock=True, kinds=("confirm",))
            assert user is not None
            with accounts.use(user.id):
                async with runtime.sessionmaker() as own:
                    address = await profile_address(own)
            if address is None or address_hash(address) != link.address_hash:
                raise links.LinkError("l'adresse a changé : demande un nouveau lien", "gone")
            now = datetime.now(UTC)
            user.email_confirmed = address
            user.email_confirmed_at = now
            link.used_at = now
            user_id = user.id
    log.info("email_confirmed", account=user_id)


async def address_saved(runtime: Runtime, user_id: int) -> None:
    """Après un enregistrement de l'adresse dans Coordonnées. Une adresse qui n'est plus la
    confirmée perd sa confirmation ; l'ancienne adresse confirmée est prévenue."""
    with accounts.use(user_id):
        async with runtime.sessionmaker.begin() as session:
            address = await profile_address(session)
            user = await session.get(User, user_id)
            assert user is not None
            previous = user.email_confirmed
            if previous and normalize(previous) != normalize(address):
                user.email_confirmed = None
                user.email_confirmed_at = None
            else:
                previous = None
    if previous:
        async with runtime.sessionmaker.begin() as session:
            owner = await accounts.owner_id(session)
        with accounts.use(owner):
            async with runtime.sessionmaker.begin() as session:
                await session.execute(
                    delete(AccountLink).where(
                        AccountLink.kind == "confirm",
                        AccountLink.user_id == user_id,
                        AccountLink.used_at.is_(None),
                    )
                )
        log.info("email_confirmation_removed", account=user_id)
        await mail.send(
            runtime.settings, previous, CHANGED_SUBJECT, CHANGED_BODY, kind="email_changed"
        )
    await remind(runtime, user_id)


async def remind(runtime: Runtime, user_id: int) -> bool:
    """La notification « Confirme ton adresse e-mail », une fois par adresse non confirmée ;
    elle ouvre Coordonnées. Vrai si elle part."""
    with accounts.use(user_id):
        async with runtime.sessionmaker.begin() as session:
            address = await profile_address(session)
            user = await session.get(User, user_id)
            if address is None or status_of(address, user) != "unconfirmed":
                return False
            fingerprint = address_hash(address)
            reminded = await session.scalar(
                select(Setting.value).where(Setting.key == REMINDED_KEY)
            )
            if reminded == fingerprint:
                return False
            await session.execute(
                insert(Setting)
                .values(key=REMINDED_KEY, value=fingerprint)
                .on_conflict_do_update(
                    index_elements=["user_id", "key"], set_={"value": fingerprint}
                )
            )
        await notify.deliver(
            runtime,
            notify.Message(
                title="Confirme ton adresse e-mail",
                message="Pour recevoir un lien si tu oublies ton mot de passe.",
                tags=["envelope"],
                click=f"{runtime.settings.public_url.rstrip('/')}{COORDINATES}",
            ),
            kind=NOTIFICATION_KIND,
            link=COORDINATES,
        )
    return True
