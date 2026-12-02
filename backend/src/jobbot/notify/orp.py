"""Rappels ntfy des preuves ORP (docs/09-export-orp.md §5).

- les 5 derniers jours du mois (dès le 27 d'un mois de 31 jours), sous l'objectif ;
- le 1er du mois suivant, puis la veille de la date limite si le mois n'est pas remis.

Chaque rappel n'est envoyé qu'une fois par mois (orp_months.reminders_sent) : dans la cloche,
et sur le téléphone si ntfy est configuré.
"""

from datetime import UTC, date, datetime, timedelta
from typing import Any

from sqlalchemy.dialects.postgresql import insert

from jobbot.core.orp import LOCAL_TZ, due_date, shift_month
from jobbot.core.plural import plural
from jobbot.db.models import OrpMonth
from jobbot.log import get_logger
from jobbot.notify import service as notify
from jobbot.orp.service import load_canton, load_due_day, load_target, month_counts
from jobbot.runtime import Runtime

log = get_logger(__name__)

# Le rappel « sous l'objectif » part quand il reste ces jours dans le mois, aujourd'hui compris
# (Réglages : « Rappel 5 jours avant la fin du mois », ReglagesOrdinateur, MODIFICATIONS_9 §2.10).
UNDER_TARGET_DAYS_LEFT = 5
MONTHS = [
    "janvier", "février", "mars", "avril", "mai", "juin",
    "juillet", "août", "septembre", "octobre", "novembre", "décembre",
]  # fmt: skip
# Comme Intl.DateTimeFormat("fr-CH", { month: "short" }) dans l'interface.
SHORT_MONTHS = [
    "janv.", "févr.", "mars", "avr.", "mai", "juin",
    "juil.", "août", "sept.", "oct.", "nov.", "déc.",
]  # fmt: skip


def month_name(month: str) -> str:
    return MONTHS[int(month[5:7]) - 1]


def _of(name: str) -> str:
    """« de septembre », « d'octobre » (élision devant une voyelle)."""
    return f"d'{name}" if name[0] in "aeiouy" else f"de {name}"


def _short(day: date) -> str:
    """« 7 déc. », « 1er mai » : le mois abrégé comme les dates de l'interface."""
    return f"{'1er' if day.day == 1 else day.day} {SHORT_MONTHS[day.month - 1]}"


def _last_day(month: str) -> date:
    year, number = (int(x) for x in shift_month(month, 1).split("-"))
    return date(year, number, 1) - timedelta(days=1)


async def _mark(runtime: Runtime, month: str, sent: dict[str, Any], key: str, day: date) -> None:
    value = {**sent, key: day.isoformat()}
    async with runtime.sessionmaker.begin() as session:
        await session.execute(
            insert(OrpMonth)
            .values(month=month, reminders_sent=value)
            .on_conflict_do_update(
                index_elements=["user_id", "month"], set_={"reminders_sent": value}
            )
        )


async def notify_orp(runtime: Runtime, today: date | None = None) -> int:
    """Envoie les rappels ORP dus aujourd'hui ; renvoie le nombre de notifications."""
    settings = runtime.settings
    today = today or datetime.now(UTC).astimezone(LOCAL_TZ).date()
    current = f"{today:%Y-%m}"
    previous = shift_month(current, -1)
    base = settings.public_url.rstrip("/")
    sent_count = 0

    async with runtime.sessionmaker() as session:
        due_day = await load_due_day(session)
        canton = await load_canton(session)
        target = await load_target(session)
        now_counts = await month_counts(session, current)
        prev_counts = await month_counts(session, previous)
        current_record = await session.get(OrpMonth, current)
        previous_record = await session.get(OrpMonth, previous)

    # 1. Sous l'objectif, les 5 derniers jours du mois.
    days_left = (_last_day(current) - today).days + 1
    current_sent = dict(current_record.reminders_sent or {}) if current_record else {}
    if (
        target
        and days_left <= UNDER_TARGET_DAYS_LEFT
        and now_counts.count < target
        and "under_target" not in current_sent
        and not (current_record and current_record.submitted_at)
    ):
        await notify.deliver(
            runtime,
            notify.Message(
                title=f"{now_counts.count} / {target} candidatures en {month_name(current)}",
                message=f"Il reste {plural(days_left, 'jour', 'jours')} pour atteindre l'objectif.",
                tags=["dart"],
                click=f"{base}/candidatures/offres",
            ),
            kind="orp_target",
            link="/candidatures/offres",
        )
        await _mark(runtime, current, current_sent, "under_target", today)
        sent_count += 1

    # 2. Remise du mois précédent : dès le 1er, puis la veille de la date limite.
    deadline = due_date(previous, due_day, canton)
    previous_sent = dict(previous_record.reminders_sent or {}) if previous_record else {}
    submitted = bool(previous_record and previous_record.submitted_at)
    if not submitted and today < deadline:
        key = "eve" if today == deadline - timedelta(days=1) else "due"
        # Un jour de repos : seulement si la date limite tombe au plus tard le prochain jour
        # normal ; sinon le rappel attend ce jour-là (notify.deadline_reminder_due).
        async with runtime.sessionmaker() as session:
            now_due = await notify.deadline_reminder_due(session, deadline, today)
        if now_due and key not in previous_sent and (key == "eve" or "eve" not in previous_sent):
            # Deux lignes dans la cloche (Kevin, 01.12.2026, partie D) : « Justificatifs de
            # novembre », « Avant le 7 déc. · 5 lignes à compléter ». Un chiffre, pas de consigne.
            # La veille : « Demain, 7 déc. » ; le jour même : « Aujourd'hui » (Kevin, 01.12, 17 h).
            if today == deadline:
                details = ["Aujourd'hui"]
            elif key == "eve":
                details = [f"Demain, {_short(deadline)}"]
            else:
                details = [f"Avant le {_short(deadline)}"]
            if prev_counts.incomplete:
                incomplete = prev_counts.incomplete
                details.append(plural(incomplete, "ligne à compléter", "lignes à compléter"))
            else:
                details.append(plural(prev_counts.count, "candidature", "candidatures"))
            # Seulement si tu déclares dans Job-Room depuis jobA1 (au moins une déjà marquée) :
            # sinon (PDF remis à l'ORP), le compte serait toujours plein (docs/70 §6).
            if 0 < prev_counts.to_declare < prev_counts.count:
                details.append(f"{prev_counts.to_declare} à déclarer dans Job-Room")
            of = _of(month_name(previous))
            title = f"Justificatifs {of}"
            await notify.deliver(
                runtime,
                notify.Message(
                    title=title,
                    message=" · ".join(details),
                    priority=4 if key == "eve" else 3,
                    tags=["calendar"],
                    click=f"{base}/candidatures/suivi?mois={previous}",
                ),
                kind="orp_due",
                link=f"/candidatures/suivi?mois={previous}",
            )
            await _mark(runtime, previous, previous_sent, key, today)
            sent_count += 1

    if sent_count:
        log.info("orp_reminders_sent", count=sent_count)
    return sent_count
