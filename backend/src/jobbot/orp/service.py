"""Données ORP partagées par la page ORP, la page Aujourd'hui et les rappels (docs/09)."""

from dataclasses import dataclass

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot.core.holidays import DEFAULT_CANTON, canton_of_postcode
from jobbot.core.orp import DEFAULT_DUE_DAY
from jobbot.db.models import Application, Setting


async def load_due_day(session: AsyncSession) -> int:
    """Jour de remise du mois suivant (Réglages, 5 par défaut)."""
    value = await session.scalar(select(Setting.value).where(Setting.key == "orp_due_day"))
    return int(value) if value else DEFAULT_DUE_DAY


async def load_canton(session: AsyncSession) -> str:
    """Le canton de l'ORP : celui du NPA du domicile (coordonnées), Vaud par défaut (§11)."""
    postcode = await session.scalar(select(Setting.value).where(Setting.key == "identity_postcode"))
    return canton_of_postcode(postcode) or DEFAULT_CANTON


async def load_target(session: AsyncSession) -> int | None:
    value = await session.scalar(select(Setting.value).where(Setting.key == "orp_monthly_target"))
    return int(value) if value else None


async def followed(session: AsyncSession) -> bool:
    """Suivi par un ORP (Kevin, 1.12, audit de l'onboarding, bug 21) : non seulement si l'accueil
    a reçu « Non » et qu'aucun objectif ORP n'est réglé. Un compte qui n'a pas répondu reste suivi :
    rien ne disparaît pour lui."""
    from jobbot import welcome

    if (await welcome.state(session)).get("goal") != "job":
        return True
    return await load_target(session) is not None


@dataclass(frozen=True)
class MonthCounts:
    count: int
    # Lignes sans adresse d'entreprise : « à compléter » avant la remise.
    incomplete: int
    # Pas encore déclarées dans Job-Room (docs/70 §6).
    to_declare: int = 0


async def month_counts(session: AsyncSession, month: str) -> MonthCounts:
    in_month = Application.orp_month == month
    count = await session.scalar(select(func.count()).select_from(Application).where(in_month))
    incomplete = await session.scalar(
        select(func.count())
        .select_from(Application)
        .where(
            in_month,
            or_(
                Application.company_address.is_(None),
                func.btrim(Application.company_address) == "",
            ),
        )
    )
    to_declare = await session.scalar(
        select(func.count())
        .select_from(Application)
        .where(in_month, Application.job_room_at.is_(None))
    )
    return MonthCounts(count or 0, incomplete or 0, to_declare or 0)
