"""Envoyer un e-mail à une personne (décision du 1.12.2026, « Mot de passe oublié »).

Par la boîte d'envoi du domaine (JOBBOT_SMTP_*). Sans elle, rien ne part et l'appelant
continue comme si de rien n'était : la personne voit le même écran. Le journal ne garde
jamais l'adresse, le sujet ni le contenu (docs/regles-securite-donnees.md, J-1).
"""

import asyncio
import smtplib
import ssl
from email.message import EmailMessage
from email.utils import formatdate, make_msgid

from jobbot.log import get_logger
from jobbot.settings import Settings

log = get_logger(__name__)
TIMEOUT_S = 20


def configured(settings: Settings) -> bool:
    return bool(settings.smtp_user and settings.smtp_password)


def build(settings: Settings, to: str, subject: str, text: str) -> EmailMessage:
    sender = settings.smtp_from or settings.smtp_user
    msg = EmailMessage()
    msg["From"] = f"jobA1 <{sender}>"
    msg["To"] = to
    msg["Subject"] = subject
    msg["Date"] = formatdate(localtime=False)
    msg["Message-ID"] = make_msgid(domain=sender.rpartition("@")[2] or None)
    msg["Auto-Submitted"] = "auto-generated"
    msg.set_content(text)
    return msg


def _deliver(settings: Settings, msg: EmailMessage) -> None:
    assert settings.smtp_password is not None
    context = ssl.create_default_context()
    if settings.smtp_port == 465:
        with smtplib.SMTP_SSL(
            settings.smtp_host, settings.smtp_port, timeout=TIMEOUT_S, context=context
        ) as smtp:
            smtp.login(settings.smtp_user, settings.smtp_password.get_secret_value())
            smtp.send_message(msg)
    else:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=TIMEOUT_S) as smtp:
            smtp.starttls(context=context)
            smtp.login(settings.smtp_user, settings.smtp_password.get_secret_value())
            smtp.send_message(msg)


async def send(settings: Settings, to: str, subject: str, text: str, *, kind: str) -> bool:
    """Envoie ; vrai si le serveur d'envoi l'a accepté. `kind` nomme l'e-mail dans le journal
    (« password_forgot »…), seule chose qui le décrit."""
    if not configured(settings):
        log.warning("mail_not_configured", kind=kind)
        return False
    try:
        await asyncio.to_thread(_deliver, settings, build(settings, to, subject, text))
    except (OSError, smtplib.SMTPException) as exc:
        # Le type d'erreur seulement : son texte peut citer l'adresse.
        log.warning("mail_failed", kind=kind, error=type(exc).__name__)
        return False
    log.info("mail_sent", kind=kind)
    return True
