"""L'accueil après la première connexion (docs/66) : où en est le compte.

L'avancement est un réglage du compte (`welcome`) : l'écran atteint, l'objectif choisi au
premier écran, le métier. Sans ce réglage, le compte est nouveau : l'accueil l'attend.
L'exploitant ne le voit jamais.

L'heure où chaque écran est atteint pour la première fois est gardée dans `step_times`
(« 1 », « 2 »…, et « done » à la fin), sans aucun contenu : la durée de chaque étape, pour
vérifier la promesse des 3 minutes (Kevin, 29.12.2026, question 11). Une heure gardée ne change
plus.
"""

from datetime import UTC, datetime
from typing import Any, Literal

from sqlalchemy import Integer, case, func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot import accounts
from jobbot.db.models import Setting
from jobbot.profiles.service import main_profile

KEY = "welcome"
STEP_TIMES = "step_times"
Status = Literal["pending", "postponed", "done"]


async def state(session: AsyncSession) -> dict[str, Any]:
    if await accounts.is_owner(session):
        return {"done": True}
    value = await session.scalar(select(Setting.value).where(Setting.key == KEY))
    return value if isinstance(value, dict) else {}


def status(value: dict[str, Any]) -> Status:
    if value.get("done"):
        return "done"
    return "postponed" if value.get("postponed") else "pending"


async def save(session: AsyncSession, changes: dict[str, Any]) -> dict[str, Any]:
    # Le métier mis par l'accueil avant ce changement : il cède la place au nouveau (docs/69 §1).
    before = await session.scalar(select(Setting.value).where(Setting.key == KEY))
    previous = before.get("trade") if isinstance(before, dict) else None
    # La pile de l'alerte ne recule jamais (Kevin, 2.12.2026) : l'étape la plus avancée reste.
    # Le maximum est calculé par la base, comme la fusion, pour deux enregistrements rapprochés.
    step = changes.get("alert_step")
    if isinstance(step, int):
        changes = {k: v for k, v in changes.items() if k != "alert_step"}
    # Fusion faite par la base (jsonb ||) : deux enregistrements rapprochés de l'accueil ne
    # s'écrasent pas l'un l'autre.
    statement = insert(Setting).values(key=KEY, value=changes)
    value = await session.scalar(
        statement.on_conflict_do_update(
            index_elements=["user_id", "key"],
            set_={"value": Setting.value.op("||")(statement.excluded.value)},
        ).returning(Setting.value)
    )
    if isinstance(step, int):
        value = await _raise_alert_step(session, step)
    reached = changes.get("step")
    if isinstance(reached, int):
        value = await _stamp(session, str(reached))
    if changes.get("done") is True:
        value = await _stamp(session, "done")
    trade = changes.get("trade")
    if isinstance(trade, str) and trade.strip():
        # Le métier devient le premier mot de « Mon domaine » : Formations le suit, et
        # la page Alertes propose la recherche qui va avec. Le métier choisi avant à l'accueil
        # s'en va ; les mots ajoutés ailleurs restent. Le profil est verrouillé pendant la
        # modification, pour ne pas écraser un changement de « Mon domaine » simultané.
        profile = await main_profile(session)
        await session.refresh(profile, with_for_update=True)
        preferences = dict(profile.preferences or {})
        words = [w for w in preferences.get("domain_keywords") or [] if isinstance(w, str)]
        name = trade.strip()
        gone = {name.lower()}
        if isinstance(previous, str) and previous.strip():
            gone.add(previous.strip().lower())
        preferences["domain_keywords"] = [name] + [w for w in words if w.lower() not in gone]
        profile.preferences = preferences
    return value if isinstance(value, dict) else {}


async def _raise_alert_step(session: AsyncSession, step: int) -> dict[str, Any]:
    """L'étape de la pile gardée = le plus grand de l'ancienne et de la nouvelle (1 à 3)."""
    current = Setting.value["alert_step"]
    kept = func.greatest(
        func.coalesce(
            case(
                (func.jsonb_typeof(current) == "number", current.astext.cast(Integer)), else_=None
            ),
            0,
        ),
        step,
    )
    statement = insert(Setting).values(key=KEY, value={"alert_step": step})
    value = await session.scalar(
        statement.on_conflict_do_update(
            index_elements=["user_id", "key"],
            set_={"value": Setting.value.op("||")(func.jsonb_build_object("alert_step", kept))},
        ).returning(Setting.value)
    )
    return value if isinstance(value, dict) else {}


async def _stamp(session: AsyncSession, name: str) -> dict[str, Any]:
    """L'heure où l'écran `name` est atteint, la première fois seulement : l'heure déjà gardée
    l'emporte (jsonb ||, la droite gagne)."""
    stamp = func.jsonb_build_object(name, datetime.now(UTC).isoformat(timespec="seconds"))
    kept = Setting.value[STEP_TIMES]
    times = stamp.op("||")(
        case((func.jsonb_typeof(kept) == "object", kept), else_=func.jsonb_build_object())
    )
    value = await session.scalar(
        update(Setting)
        .where(Setting.key == KEY)
        .values(value=Setting.value.op("||")(func.jsonb_build_object(STEP_TIMES, times)))
        .returning(Setting.value)
    )
    return value if isinstance(value, dict) else {}
