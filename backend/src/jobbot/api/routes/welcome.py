"""L'accueil après la première connexion (docs/66)."""

from typing import Annotated, Literal

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from jobbot import welcome
from jobbot.alerts import service as alerts_service
from jobbot.collect import public_search
from jobbot.runtime import Runtime

router = APIRouter(prefix="/api/welcome", tags=["welcome"])


def _runtime(request: Request) -> Runtime:
    runtime: Runtime = request.app.state.runtime
    return runtime


Goal = Literal["job", "orp", "news"]
# D'où vient chaque critère de l'étape 2 (Kevin, 16.11, #806) : la pastille « Depuis ton CV »
# ne s'affiche que pour « cv » ; une valeur modifiée et enregistrée passe à « user », une valeur
# par défaut reste « default ».
Source = Literal["cv", "user", "default"]
SourceKey = Literal["roles", "places", "rate"]


class WelcomeOut(BaseModel):
    status: Literal["pending", "postponed", "done"]
    step: int
    goal: Goal | None
    trade: str | None
    # Les postes visés lus dans le CV et gardés à l'accueil (docs/121 §A) : pour les alertes.
    roles: list[str] = Field(default_factory=list)
    sources: dict[SourceKey, Source] = Field(default_factory=dict)
    # L'étape la plus avancée atteinte dans la pile de l'alerte jobup (1 à 3), null sans pile
    # commencée ou une fois l'alerte validée (Kevin, 2.12.2026, docs/decisions/…-etape-pile-alerte).
    alert_step: int | None = None


class WelcomeIn(BaseModel):
    step: Annotated[int | None, Field(ge=1, le=20)] = None
    goal: Goal | None = None
    trade: Annotated[str | None, Field(max_length=80)] = None
    roles: list[Annotated[str, Field(min_length=1, max_length=80)]] | None = Field(
        default=None, max_length=3
    )
    # Le tableau entier à chaque fois : la fusion de la base est superficielle.
    sources: dict[SourceKey, Source] | None = None
    # « Plus tard » : Aujourd'hui, avec « Terminer mon accueil » ; reprise à la connexion.
    postponed: bool | None = None
    done: bool | None = None
    # La pile de l'alerte : une étape plus basse que celle gardée ne la fait pas baisser ;
    # `null` explicite l'efface (« J'ai validé l'alerte » réussi).
    alert_step: Annotated[int | None, Field(ge=1, le=3)] = None


def _out(value: dict[str, object]) -> WelcomeOut:
    goal = value.get("goal")
    trade = value.get("trade")
    step = value.get("step")
    roles = value.get("roles")
    sources = value.get("sources")
    alert_step = value.get("alert_step")
    return WelcomeOut(
        alert_step=alert_step if isinstance(alert_step, int) and 1 <= alert_step <= 3 else None,
        sources={
            k: v
            for k, v in (sources.items() if isinstance(sources, dict) else [])
            if k in ("roles", "places", "rate") and v in ("cv", "user", "default")
        },
        roles=[r for r in roles if isinstance(r, str)] if isinstance(roles, list) else [],
        status=welcome.status(value),
        step=step if isinstance(step, int) else 1,
        goal=goal if goal in ("job", "orp", "news") else None,
        trade=trade if isinstance(trade, str) else None,
    )


@router.get("", operation_id="getWelcome")
async def get_welcome(request: Request) -> WelcomeOut:
    async with _runtime(request).sessionmaker() as session:
        return _out(await welcome.state(session))


@router.put("", operation_id="saveWelcome")
async def save_welcome(request: Request, body: WelcomeIn) -> WelcomeOut:
    runtime = _runtime(request)
    async with runtime.sessionmaker.begin() as session:
        changes = body.model_dump(exclude_none=True)
        if "alert_step" in body.model_fields_set and body.alert_step is None:
            changes["alert_step"] = None
        value = await welcome.save(session, changes)
        # Les recherches proposées suivent les postes tant qu'aucune alerte n'existe (bug 9).
        if not runtime.settings.demo:
            await alerts_service.propose(session)
    if body.done and not runtime.settings.demo:
        # Les premières offres (docs/104, 0.80.0) : la recherche publique de jobup, une fois.
        await public_search.request(runtime, first_only=True)
    return _out(value)
