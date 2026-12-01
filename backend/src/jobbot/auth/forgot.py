"""« Mot de passe oublié » (décision de Kevin du 1.12.2026, docs/decisions/
2026-12-01-1210-ordre-chantiers-parcours.md).

La personne donne son identifiant ou son adresse e-mail. Si un compte correspond et qu'il a une
adresse confirmée, un lien « forgot » de 30 minutes lui part par e-mail. Dans tous les cas la
réponse est la même, et le travail se fait après elle, pour que sa durée ne dise rien non plus
(docs/regles-securite-donnees.md, A-6). Jamais d'adresse ni de jeton dans les journaux (J-1).

Un lien ne part qu'à une adresse confirmée (`users.email_confirmed`, voir `auth/address.py`) :
jamais à l'e-mail lu dans le CV tant que la personne ne l'a pas confirmé (OWASP « Forgot
Password Cheat Sheet »). Si plusieurs comptes ont confirmé la même adresse, chacun reçoit son
propre lien, avec son identifiant.
"""

from dataclasses import dataclass

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot import accounts
from jobbot.auth import address as confirmation
from jobbot.auth import links
from jobbot.db.models import User
from jobbot.log import get_logger
from jobbot.mail import send as mail
from jobbot.runtime import Runtime

log = get_logger(__name__)
LOGIN_MAX = 200
# Les textes par langue : le français seulement pour l'instant (accord de Kevin du 1.12.2026,
# « Écarts connus » §14) ; la langue enregistrée sur le compte pourra choisir plus tard.
LANGUAGE = "fr"
SUBJECTS = {"fr": "Ton lien pour choisir un nouveau mot de passe"}
SUBJECT = SUBJECTS[LANGUAGE]


@dataclass(frozen=True)
class Recipient:
    user_id: int
    username: str
    address: str


def normalize(login: str) -> str:
    """La clé de la limite de demandes : la saisie sans espaces autour ni majuscules."""
    return login.strip().casefold()


async def recipients(session: AsyncSession, login: str) -> list[Recipient]:
    """Les comptes à qui envoyer un lien : celui de cet identifiant, et ceux qui ont confirmé
    cette adresse ; acceptés, non suspendus, avec une adresse confirmée. La session doit voir
    tous les comptes : celle de l'exploitant."""
    wanted = login.strip()
    found: dict[int, User] = {}
    account = await accounts.account_of_login(session, wanted)
    if account is not None and (user := await session.get(User, account)) is not None:
        found[user.id] = user
    if "@" in wanted:
        same = await session.scalars(
            select(User).where(func.lower(User.email_confirmed) == confirmation.normalize(wanted))
        )
        found.update({u.id: u for u in same})
    return [
        Recipient(u.id, u.username, u.email_confirmed)
        for u in sorted(found.values(), key=lambda u: u.id)
        if u.email_confirmed and u.approved_at is not None and u.suspended_at is None
    ]


def body(username: str, url: str, language: str = LANGUAGE) -> str:
    # Une seule langue pour l'instant : `language` est prêt pour la langue du compte.
    return (
        "Bonjour,\n\n"
        f"Quelqu'un a demandé un nouveau mot de passe pour ton compte jobA1 « {username} ».\n\n"
        "Pour en choisir un, ouvre ce lien dans les 30 minutes :\n"
        f"{url}\n\n"
        "Le lien ne sert qu'une fois. Une fois le mot de passe changé, tes autres appareils "
        "seront déconnectés.\n\n"
        "Si ce n'est pas toi, ignore cet e-mail : ton mot de passe ne change pas.\n\n"
        "jobA1\n"
    )


async def handle(runtime: Runtime, login: str) -> int:
    """Crée et envoie les liens ; le nombre d'e-mails acceptés par le serveur d'envoi."""
    settings = runtime.settings
    async with runtime.sessionmaker.begin() as session:
        owner = await accounts.owner_id(session)
    # Les liens se créent au nom de l'exploitant, comme ses réinitialisations (migration 0054).
    with accounts.use(owner):
        async with runtime.sessionmaker.begin() as session:
            targets = await recipients(session, login)
            created = [(t, await links.create(session, "forgot", t.user_id)) for t in targets]
    if not created:
        log.info("password_forgot_no_recipient")
        return 0
    sent = 0
    base = settings.public_url.rstrip("/")
    for target, link in created:
        log.info("password_forgot_link_created", account=target.user_id)
        # La page « Nouveau mot de passe » (planches MotDePasseNouveau et MotDePasseExpire).
        url = f"{base}/nouveau-mot-de-passe/{link.token}"
        if await mail.send(
            settings, target.address, SUBJECT, body(target.username, url), kind="password_forgot"
        ):
            sent += 1
    return sent
