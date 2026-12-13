"""Le tri du jour : la même liste de 3 offres au plus sur téléphone et ordinateur (9.12.2026)."""

from datetime import date

from fastapi import APIRouter, Request
from pydantic import BaseModel

from jobbot.api.deps import get_runtime
from jobbot.api.routes.collect import offers_out
from jobbot.api.routes.collect_schemas import OfferOut
from jobbot.triage import service

router = APIRouter(prefix="/api", tags=["triage"])


class TriageDay(BaseModel):
    """Les offres du jour, dans l'ordre du tri. Une offre déjà triée y reste avec son statut
    (« later » gardée, « ignored » écartée) : le tri reprend à la première encore à examiner."""

    day: date
    offers: list[OfferOut]


@router.get("/triage", operation_id="getTriageDay")
async def get_triage_day(request: Request) -> TriageDay:
    runtime = get_runtime(request)
    day = service.local_day()
    async with runtime.sessionmaker.begin() as session:
        offers = await service.day_offers(session, day)
    return TriageDay(day=day, offers=await offers_out(runtime, offers))
