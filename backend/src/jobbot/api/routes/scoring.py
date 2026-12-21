"""État de la note IA et renotation sur demande (docs/06 §4 et §5)."""

from datetime import UTC, date, datetime
from decimal import Decimal
from typing import Literal

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot import accounts, platform
from jobbot.api.deps import get_runtime
from jobbot.db.models import Evaluation, JobRun, JobRunStatus, LlmBatch, Offer, Setting
from jobbot.llm.scoring import COMPATIBLE_VERSIONS, profile_hash
from jobbot.notify import exploitant
from jobbot.scoring import remote
from jobbot.scoring.service import TO_SCORE, active_profile, budget_details
from jobbot.worker.queue import enqueue
from jobbot.worker.tasks.score import REMOTE_JOB, RESCORE_JOB, SCORE_JOB

router = APIRouter(prefix="/api", tags=["scoring"])


class ScoringStatus(BaseModel):
    configured: bool
    model: str
    month_spend_chf: Decimal
    # Le plafond du compte (docs/65 §4) ; atteint aussi quand la plateforme a atteint le sien.
    budget_chf: Decimal
    budget_reached: bool
    platform_budget_reached: bool = False
    active_chunks: int
    scored: int
    unscored: int
    # Notées avec un autre profil que l'actuel : « Renoter » les met à jour.
    stale: int
    failed: int
    pending_batches: int
    # Erreur de la dernière exécution de la notation, si elle a échoué (crédit épuisé…).
    last_error: str | None
    # Depuis quand l'IA est en panne : le fournisseur refuse les appels (notify/exploitant.py) ou la
    # dernière notation a échoué. Vide dès qu'un appel réussit (Kevin, 21.12, N6).
    down_since: datetime | None = None


class RescoreResponse(BaseModel):
    result: Literal["queued", "already_queued"]


@router.get("/scoring", operation_id="getScoringStatus")
async def get_scoring_status(request: Request) -> ScoringStatus:
    runtime = get_runtime(request)
    async with runtime.sessionmaker() as session:
        profile = await active_profile(session)
        current = profile_hash(profile)
        budget = await budget_details(session, datetime.now(UTC))
        base = (
            select(func.count())
            .select_from(Offer)
            .outerjoin(Evaluation, Evaluation.offer_id == Offer.id)
            .where(Offer.status.in_(TO_SCORE), Offer.expired_at.is_(None))
        )
        scored = await session.scalar(base.where(Evaluation.scored_at.is_not(None))) or 0
        unscored = (
            await session.scalar(
                base.where(
                    or_(
                        Evaluation.id.is_(None),
                        and_(Evaluation.scored_at.is_(None), Evaluation.score_error.is_(None)),
                        Evaluation.prompt_version.not_in(COMPATIBLE_VERSIONS),
                    )
                )
            )
            or 0
        )
        stale = (
            await session.scalar(
                base.where(Evaluation.scored_at.is_not(None), Evaluation.profile_hash != current)
            )
            or 0
        )
        failed = (
            await session.scalar(
                base.where(Evaluation.scored_at.is_(None), Evaluation.score_error.is_not(None))
            )
            or 0
        )
        latest = await session.scalar(
            select(JobRun)
            .where(JobRun.job.in_((SCORE_JOB, RESCORE_JOB)), JobRun.status != JobRunStatus.RUNNING)
            .order_by(JobRun.finished_at.desc())
            .limit(1)
        )
        # Le passage est commun à tous les comptes, son message peut venir d'un autre : chacun
        # voit son propre échec, l'exploitant seul le détail (docs/78 §3.4).
        last_error = None
        if latest is not None and latest.status == JobRunStatus.FAILURE:
            if await accounts.is_owner(session):
                last_error = latest.error
            elif accounts.current() in (latest.failed_accounts or []):
                last_error = "la dernière notation a échoué : voir avec l'exploitant"
        pending = (
            await session.scalar(
                select(func.count()).select_from(LlmBatch).where(LlmBatch.status == "in_progress")
            )
            or 0
        )
        down_since = await _down_since(session, latest if last_error is not None else None)
    return ScoringStatus(
        configured=runtime.settings.llm_configured,
        model=runtime.settings.llm_model,
        month_spend_chf=budget.spend.quantize(Decimal("0.01")),
        budget_chf=budget.cap,
        budget_reached=budget.spend >= budget.effective,
        platform_budget_reached=budget.platform_reached,
        active_chunks=len(profile),
        scored=scored,
        unscored=unscored,
        stale=stale,
        failed=failed,
        pending_batches=pending,
        last_error=last_error,
        down_since=down_since,
    )


async def _down_since(session: AsyncSession, failed: JobRun | None) -> datetime | None:
    """Le début de la panne : pour l'exploitant, celui que son alerte a noté (une panne de compte
    de l'IA ne prévient que lui, CLAUDE.md §8) ; sinon la première notation en échec depuis la
    dernière réussie, quand elle concerne ce compte."""
    if await accounts.is_owner(session):
        state = await platform.get(session, exploitant.STATE_KEY)
        if state and state.get("since"):
            return datetime.fromisoformat(state["since"])
    if failed is None:
        return None
    last_ok = await session.scalar(
        select(func.max(JobRun.finished_at)).where(
            JobRun.job.in_((SCORE_JOB, RESCORE_JOB)), JobRun.status == JobRunStatus.SUCCESS
        )
    )
    first = select(func.min(JobRun.finished_at)).where(
        JobRun.job.in_((SCORE_JOB, RESCORE_JOB)), JobRun.status == JobRunStatus.FAILURE
    )
    if last_ok is not None:
        first = first.where(JobRun.finished_at > last_ok)
    return await session.scalar(first) or failed.finished_at


class RemoteStatus(BaseModel):
    """Offres à examiner déjà notées dont le télétravail n'est pas relevé (docs/26 §2)."""

    pending: int
    estimate_usd: Decimal
    # Le coût en CHF au taux des Réglages, comme la notification Budget de l'IA, avec le taux et le
    # jour où il a été fixé (vide : le taux par défaut) (Kevin, 21.12, contrôle du 20.12, N22).
    estimate_chf: Decimal
    usd_chf_rate: Decimal
    rate_on: date | None


@router.get("/scoring/remote", operation_id="getRemoteStatus")
async def get_remote_status(request: Request) -> RemoteStatus:
    async with get_runtime(request).sessionmaker() as session:
        pending = await remote.pending_count(session)
        budget = await budget_details(session, datetime.now(UTC))
        set_at = await session.scalar(
            select(Setting.updated_at).where(Setting.key == "usd_chf_rate")
        )
    usd = Decimal("0.001") * pending
    return RemoteStatus(
        pending=pending,
        estimate_usd=usd.quantize(Decimal("0.01")),
        estimate_chf=(usd * budget.rate).quantize(Decimal("0.01")),
        usd_chf_rate=budget.rate,
        rate_on=set_at.date() if set_at else None,
    )


@router.post(
    "/scoring/remote",
    operation_id="startRemoteRead",
    status_code=status.HTTP_202_ACCEPTED,
    responses={409: {"description": "IA non configurée"}},
)
async def start_remote_read(request: Request) -> RescoreResponse:
    runtime = get_runtime(request)
    if not runtime.settings.llm_configured:
        raise HTTPException(status.HTTP_409_CONFLICT, "ia_indisponible")
    queued = await enqueue(runtime.settings, REMOTE_JOB)
    return RescoreResponse(result="queued" if queued else "already_queued")


@router.post(
    "/rescore",
    operation_id="startRescore",
    status_code=status.HTTP_202_ACCEPTED,
    responses={409: {"description": "IA non configurée"}},
)
async def start_rescore(request: Request) -> RescoreResponse:
    runtime = get_runtime(request)
    if not runtime.settings.llm_configured:
        raise HTTPException(status.HTTP_409_CONFLICT, "ia_indisponible")
    queued = await enqueue(runtime.settings, RESCORE_JOB)
    return RescoreResponse(result="queued" if queued else "already_queued")
