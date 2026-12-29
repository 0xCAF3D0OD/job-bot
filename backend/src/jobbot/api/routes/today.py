"""Page « Aujourd'hui » : les premiers pas (docs/128) et le point du jour (docs/10 §2 b)."""

from datetime import UTC, date, datetime, timedelta
from typing import Literal

from fastapi import APIRouter, Request, status
from pydantic import BaseModel
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql.expression import Exists

from jobbot import first_steps as first_steps_service
from jobbot import welcome
from jobbot.alerts import service as alert_service
from jobbot.api.deps import get_runtime
from jobbot.api.routes.collect import count_pending
from jobbot.contacts import service as contact_service
from jobbot.core.orp import LOCAL_TZ, due_date, shift_month
from jobbot.db.models import (
    Application,
    ApplicationStatus,
    Contact,
    Draft,
    DraftKind,
    JobRun,
    JobRunStatus,
    Offer,
    OfferStatus,
    OrpMeeting,
    OrpMonth,
    Setting,
)
from jobbot.followups.remind import remind_due
from jobbot.insights import service as insights_service
from jobbot.notify import interviews as interview_reminders
from jobbot.orp import meeting as orp_meeting
from jobbot.orp import outcome as orp_outcome
from jobbot.orp import service as orp_service
from jobbot.orp.service import load_canton, load_due_day
from jobbot.rhythm import service as rhythm
from jobbot.worker.tasks.collect import COLLECT_JOB, next_collect

router = APIRouter(prefix="/api", tags=["today"])
NO_ANSWER_AFTER = timedelta(days=14)


class FirstStepsOut(BaseModel):
    """Les premiers pas (docs/128 §1) : la carte en haut d'Aujourd'hui tant qu'il en manque."""

    key: Literal["cv", "criteria", "alerts", "keep", "send"]
    done: bool


class FirstStepsSummaryOut(BaseModel):
    """Les sous-titres des lignes faites (§22 du 15.11) : compétences, métier, lieu, taux, offres
    gardées (16.11)."""

    skills: int
    trade: str | None
    place: str | None
    min_rate: int | None
    kept: int


class FirstApplicationOut(BaseModel):
    """La première candidature sur la carte « Première candidature notée » (section 44, Kevin le
    17.11) : l'entreprise et la date d'envoi ; « Voir » l'ouvre."""

    id: int
    company: str
    sent_at: date


class InterviewToReview(BaseModel):
    """Entretien passé sans retour (docs/23 §1)."""

    application_id: int
    company: str
    interview_on: date
    link: str


class UpcomingInterview(BaseModel):
    """Entretien aujourd'hui ou demain : en tête d'Aujourd'hui (docs/43 n° 30)."""

    application_id: int
    company: str
    at: datetime


class FollowUp(BaseModel):
    """Une candidature à relancer, en tête d'« À faire » sur Aujourd'hui (docs/95)."""

    application_id: int
    company: str
    job_title: str
    orp_month: str
    sent_at: date
    # « relancee » : relancée sans réponse depuis 14 jours ; sinon en attente depuis 10 jours.
    status: str


class DayActivity(BaseModel):
    """Un jour de la semaine en tableau de bord (docs/54 §5)."""

    day: date
    offers: int
    applications: int


class MonthResult(BaseModel):
    """Un mois passé, pour la jauge de l'objectif ORP (docs/54 §5)."""

    month: str
    count: int


class RhythmDay(BaseModel):
    day: date
    research: bool
    sent: int
    paused: bool = False


class RhythmWeek(BaseModel):
    """Le bon rythme (docs/86) : la part de l'objectif ORP pour cette semaine."""

    target: int | None
    count: int
    days: list[RhythmDay]
    research_today: bool
    # En pause aujourd'hui (0.68.1) : jusqu'à cette date, comprise.
    pause_until: date | None = None


class GoogleJobsOut(BaseModel):
    """« <Métier> · <Lieu> » dans la pastille ; l'adresse ne contient qu'eux et le mot « emploi »,
    qui ouvre le panneau Google Emplois."""

    terms: str
    location: str | None = None
    url: str


class GoogleJobsIn(BaseModel):
    """« Masquer » sur la carte Google Emplois (ou l'annuler)."""

    hidden: bool


def _google_jobs(found: alert_service.GoogleJobs | None) -> GoogleJobsOut | None:
    return (
        None
        if found is None
        else GoogleJobsOut(terms=found.terms, location=found.location, url=found.url)
    )


class FirstStepsAlertOut(BaseModel):
    """L'alerte jobup des premiers pas en trois états prouvés (Kevin, 29.12.2026) : « code »
    en attente de ta validation, « validated » en attente du premier envoi, « active » reçue ;
    `since`, l'heure de l'état."""

    state: Literal["none", "code", "validated", "active"]
    since: datetime | None = None


class TodayOut(BaseModel):
    # Les premiers pas (docs/128) : les cinq étapes, faites ou non, dans l'ordre.
    first_steps: list[FirstStepsOut] = []
    first_steps_summary: FirstStepsSummaryOut | None = None
    first_steps_dismissed: bool = False
    # Une offre visible existe ; sinon, alertes créées : « les premières arrivent ».
    has_offers: bool = True
    # L'offre à préparer pour les étapes 4 et 5.
    first_steps_offer_id: int | None = None
    # Les cinq étapes faites, la réussite pas encore montrée : la carte de réussite.
    first_steps_finished: bool = False
    # La pile de l'alerte commencée puis mise de côté (« Passer ») : l'étape la plus avancée, 1 à 3
    # (Kevin, 2.12.2026, AccueilReprendreAlerte : « Reprendre · étape N sur 3 »).
    first_steps_alert_step: int | None = None
    # L'alerte jobup des premiers pas et son état (cartes AujourdhuiAlerte* du 29.12).
    first_steps_alert: FirstStepsAlertOut = FirstStepsAlertOut(state="none")
    # Seulement avec `first_steps_finished` : la candidature que la carte de réussite nomme.
    first_application: FirstApplicationOut | None = None
    # Tant qu'aucune offre n'est arrivée et que la carte n'est pas masquée (docs/144, accord de
    # Kevin du 15.11) : la recherche du métier sur Google Emplois.
    google_jobs: GoogleJobsOut | None = None
    to_review: int
    # Les lignes « Envoyer » et « Préparer » d'« À faire » (Kevin, 3.12.2026, accueil_preparer) :
    # les offres en préparation dont la lettre et le CV sont prêts, la plus ancienne d'abord ;
    # et les offres gardées.
    ready_to_send: int = 0
    ready_offer_id: int | None = None
    kept: int = 0
    # « À traiter » (docs/139, C2) : à examiner, plus tard, en préparation ; le calcul de la liste.
    pending: int = 0
    # Le même, sans les offres « Loin » (note sous 50) que la liste du téléphone cache : la
    # pastille de la barre du bas (Kevin, 6.11).
    pending_near: int = 0
    month: str
    month_count: int
    month_target: int | None
    # L'échéance du mois en cours (le 5 du mois suivant, reporté au jour ouvrable du canton) :
    # « Encore 2 d'ici le 5 décembre » (MODIFICATIONS du 9 novembre, §11).
    month_due_date: date | None = None
    # Candidatures en attente depuis 10 jours ou plus : à relancer.
    to_follow_up: int
    # Les 3 plus anciennes à relancer, pour la carte « À relancer » (docs/95, docs/129).
    follow_ups: list[FollowUp] = []
    # Prochain mois ORP à remettre, s'il y en a un.
    orp_due_month: str | None
    orp_due_date: date | None
    last_collect_at: datetime | None
    # La prochaine collecte planifiée (§41 du 16.11), absente si le planificateur est arrêté :
    # jamais une heure inventée.
    next_collect_at: datetime | None = None
    # Alertes créées sur un site depuis 24 heures sans rien envoyé (docs/20, docs/121 §B.3).
    alerts_waiting: int = 0
    # Prises de contact sans réponse depuis 7 jours (docs/31 §4).
    contacts_to_follow_up: int = 0
    interviews_to_review: list[InterviewToReview] = []
    upcoming_interviews: list[UpcomingInterview] = []
    # Les 7 derniers jours (le plus ancien d'abord) et les 3 mois précédents (docs/54).
    week: list[DayActivity] = []
    orp_history: list[MonthResult] = []
    # Rendez-vous ORP aujourd'hui ou demain : la feuille est prête (docs/83).
    orp_meeting_at: datetime | None = None
    # Rendez-vous ORP passés sans rien de noté : avec les entretiens à noter, le badge de
    # l'onglet Rendez-vous (planche RendezVous §72u, Kevin 19.11), comme « À noter ».
    orp_meetings_to_note: int = 0
    # Ta semaine (docs/86) : la part de l'objectif, et si aujourd'hui est un jour de recherche.
    rhythm: RhythmWeek | None = None
    # Suivi par un ORP (Kevin, 1.12, bug 21) : sinon, ni bande ORP, ni justificatifs à remettre.
    orp_followed: bool = True


class FirstStepsIn(BaseModel):
    """Ce qui est envoyé change : masquer la carte, ou dire que la réussite a été montrée."""

    dismissed: bool | None = None
    celebrated: bool | None = None


async def _week(session: AsyncSession, today: date) -> list[DayActivity]:
    """Offres reçues (première fois vues, doublons exclus) et candidatures envoyées, par jour,
    sur les 7 derniers jours (heure suisse)."""
    first = today - timedelta(days=6)
    start = datetime.combine(first, datetime.min.time(), LOCAL_TZ)
    seen_day = func.date(func.timezone("Europe/Zurich", Offer.first_seen_at))
    offers: dict[date, int] = dict(
        (
            await session.execute(
                select(seen_day, func.count())
                .where(Offer.first_seen_at >= start, Offer.duplicate_of.is_(None))
                .group_by(seen_day)
            )
        ).all()
    )
    sent: dict[date, int] = dict(
        (
            await session.execute(
                select(Application.sent_at, func.count())
                .where(Application.sent_at >= first, Application.sent_at <= today)
                .group_by(Application.sent_at)
            )
        ).all()
    )
    days = [first + timedelta(days=i) for i in range(7)]
    return [
        DayActivity(day=d, offers=int(offers.get(d, 0)), applications=int(sent.get(d, 0)))
        for d in days
    ]


async def _meetings_to_note(
    session: AsyncSession, meeting: OrpMeeting | None, now: datetime
) -> int:
    """Les rendez-vous ORP passés sans rien de noté, comme `meetingsToNote` (rendezVous.ts) :
    le prochain s'il a commencé, puis ceux d'avant aujourd'hui (le Carnet ORP)."""
    started = [meeting] if meeting is not None and meeting.starts_at <= now else []
    past = await orp_outcome.past(session, now)
    before = [m for m in past if meeting is None or m.id != meeting.id]
    return sum(1 for m in [*started, *before] if m.outcome_at is None)


def _has_draft(kind: str) -> Exists:
    """Une lettre (ou un CV) écrite pour l'offre, quelle que soit sa version."""
    return select(Draft.id).where(Draft.offer_id == Offer.id, Draft.kind == kind).exists()


@router.get("/today", operation_id="getToday")
async def get_today(request: Request) -> TodayOut:
    runtime = get_runtime(request)
    today = datetime.now(UTC).astimezone(LOCAL_TZ).date()
    month = f"{today:%Y-%m}"
    previous = shift_month(month, -1)
    async with runtime.sessionmaker() as session:

        async def count(query: object) -> int:
            return int(await session.scalar(query) or 0)  # type: ignore[call-overload]

        values = {
            s.key: s.value
            for s in await session.scalars(
                select(Setting).where(Setting.key.in_(("orp_monthly_target",)))
            )
        }
        to_review = await count(
            select(func.count())
            .select_from(Offer)
            .where(
                Offer.status.in_((OfferStatus.NEW, OfferStatus.TO_REVIEW)),
                Offer.expired_at.is_(None),
                Offer.duplicate_of.is_(None),
            )
        )
        # Prête à envoyer : en préparation, avec une lettre et un CV écrits pour elle.
        visible = (Offer.expired_at.is_(None), Offer.duplicate_of.is_(None))
        ready_ids = list(
            await session.scalars(
                select(Offer.id)
                .where(
                    Offer.status == OfferStatus.PREPARING,
                    *visible,
                    _has_draft(DraftKind.LETTER),
                    _has_draft(DraftKind.CV),
                )
                .order_by(Offer.id)
            )
        )
        kept = await count(
            select(func.count())
            .select_from(Offer)
            .where(Offer.status == OfferStatus.LATER, *visible)
        )
        pending = await count_pending(session)
        pending_near = await count_pending(session, near=True)
        month_count = await count(
            select(func.count()).select_from(Application).where(Application.orp_month == month)
        )
        to_remind = or_(
            remind_due(today),
            # Relancées sans réponse depuis 14 jours : la même liste que le Suivi (docs/38 §4).
            and_(
                Application.status == ApplicationStatus.RELANCEE,
                Application.followed_up_at <= today - NO_ANSWER_AFTER,
            ),
        )
        to_follow_up = await count(select(func.count()).select_from(Application).where(to_remind))
        # Les plus anciennes d'abord, comme le Suivi.
        follow_ups = [
            FollowUp(
                application_id=a.id,
                company=a.company,
                job_title=a.job_title,
                orp_month=a.orp_month,
                sent_at=a.sent_at,
                status=a.status,
            )
            for a in await session.scalars(
                select(Application).where(to_remind).order_by(Application.sent_at).limit(3)
            )
        ]
        previous_count = await count(
            select(func.count()).select_from(Application).where(Application.orp_month == previous)
        )
        previous_record = await session.get(OrpMonth, previous)
        due_day = await load_due_day(session)
        canton = await load_canton(session)
        interviews_to_review = [
            InterviewToReview(
                application_id=p.application_id,
                company=p.company,
                interview_on=p.interview_on,
                link=p.link,
            )
            for p in await interview_reminders.to_review(session, today)
        ]
        # Entretiens d'ici la fin de demain (heure suisse), dossiers clos exceptés.
        now = datetime.now(UTC)
        until = datetime.combine(today + timedelta(days=2), datetime.min.time(), LOCAL_TZ)
        upcoming_interviews = [
            UpcomingInterview(application_id=a.id, company=a.company, at=a.interview_at)
            for a in await session.scalars(
                select(Application)
                .where(
                    Application.interview_at >= now,
                    Application.interview_at < until,
                    Application.status.not_in(
                        (
                            ApplicationStatus.REFUS,
                            ApplicationStatus.ENGAGEMENT,
                            ApplicationStatus.SANS_REPONSE,
                        )
                    ),
                )
                .order_by(Application.interview_at)
            )
            if a.interview_at is not None
        ]
        alerts_waiting = await alert_service.waiting(session)
        contacts_to_follow_up = await count(
            select(func.count())
            .select_from(Contact)
            .where(
                Contact.answered_on.is_(None),
                Contact.contacted_on <= today - contact_service.FOLLOW_UP_AFTER,
            )
        )
        last_collect_at = await session.scalar(
            select(func.max(JobRun.finished_at)).where(
                JobRun.job == COLLECT_JOB, JobRun.status == JobRunStatus.SUCCESS
            )
        )

        week = await _week(session, today)
        # Rien avant la première activité du compte (1.6.62) : pas de « 0 / 13 manqué » pour un mois
        # où le compte n'existait pas encore.
        first = await insights_service.first_activity(session)
        since = f"{first:%Y-%m}" if first else month
        orp_history = [
            MonthResult(
                month=m,
                count=await count(
                    select(func.count()).select_from(Application).where(Application.orp_month == m)
                ),
            )
            for m in (shift_month(month, -3), shift_month(month, -2), previous)
            if m >= since
        ]

    target = values.get("orp_monthly_target")
    due_month = (
        previous
        if previous_count and (previous_record is None or not previous_record.submitted_at)
        else None
    )
    # Les premiers pas gardent l'étape la plus haute atteinte : une session qui écrit.
    async with runtime.sessionmaker.begin() as session:
        steps = await first_steps_service.load(session)
    async with runtime.sessionmaker() as session:
        summary = (
            await first_steps_service.summary(session)
            if not steps.dismissed and not all(done for _, done in steps.rows())
            else None
        )
        google_jobs = await alert_service.google_jobs(session, steps.has_offers)
        alert_step = (await welcome.state(session)).get("alert_step")
        alert = await first_steps_service.alert_progress(session)
        first_sent = (
            await first_steps_service.first_application(session) if steps.just_finished else None
        )
        followed = await orp_service.followed(session)
        meeting = await orp_meeting.next_meeting(session, datetime.now(UTC))
        orp_meetings_to_note = await _meetings_to_note(session, meeting, datetime.now(UTC))
        this_week = await rhythm.week(session, rhythm.local_today())
    soon = meeting is not None and (
        meeting.starts_at.astimezone(LOCAL_TZ).date()
        - datetime.now(UTC).astimezone(LOCAL_TZ).date()
    ) <= timedelta(days=1)
    return TodayOut(
        first_steps=[FirstStepsOut(key=key, done=done) for key, done in steps.rows()],
        first_steps_summary=(
            FirstStepsSummaryOut(
                skills=summary.skills,
                trade=summary.trade,
                place=summary.place,
                min_rate=summary.min_rate,
                kept=summary.kept,
            )
            if summary
            else None
        ),
        first_steps_dismissed=steps.dismissed,
        has_offers=steps.has_offers,
        first_steps_offer_id=steps.offer_id,
        first_steps_finished=steps.just_finished,
        first_steps_alert_step=(
            alert_step if isinstance(alert_step, int) and 1 <= alert_step <= 3 else None
        ),
        first_steps_alert=FirstStepsAlertOut(state=alert.state, since=alert.since),
        first_application=(
            FirstApplicationOut(
                id=first_sent.id, company=first_sent.company, sent_at=first_sent.sent_at
            )
            if first_sent
            else None
        ),
        google_jobs=_google_jobs(google_jobs),
        to_review=to_review,
        ready_to_send=len(ready_ids),
        ready_offer_id=ready_ids[0] if ready_ids else None,
        kept=kept,
        pending=pending,
        pending_near=pending_near,
        month=month,
        month_count=month_count,
        month_target=int(target) if target else None,
        month_due_date=due_date(month, due_day, canton),
        to_follow_up=to_follow_up,
        follow_ups=follow_ups,
        orp_due_month=due_month if followed else None,
        orp_due_date=due_date(due_month, due_day, canton) if due_month and followed else None,
        orp_followed=followed,
        last_collect_at=last_collect_at,
        next_collect_at=next_collect(datetime.now(UTC))
        if runtime.settings.scheduler_enabled
        else None,
        alerts_waiting=alerts_waiting,
        contacts_to_follow_up=contacts_to_follow_up,
        interviews_to_review=interviews_to_review,
        upcoming_interviews=upcoming_interviews,
        week=week,
        orp_history=orp_history,
        orp_meeting_at=meeting.starts_at if meeting is not None and soon else None,
        orp_meetings_to_note=orp_meetings_to_note,
        rhythm=RhythmWeek(
            target=this_week.target,
            count=this_week.count,
            days=[
                RhythmDay(day=d.day, research=d.research, sent=d.sent, paused=d.paused)
                for d in this_week.days
            ],
            research_today=this_week.research_today,
            pause_until=this_week.pause_until,
        ),
    )


@router.put("/first-steps", operation_id="setFirstSteps", status_code=status.HTTP_204_NO_CONTENT)
async def set_first_steps(request: Request, body: FirstStepsIn) -> None:
    """Masque la carte des premiers pas (« Masquer » : elle ne revient plus), ou retient que
    la carte de réussite a été montrée."""
    async with get_runtime(request).sessionmaker.begin() as session:
        if body.dismissed is not None:
            await first_steps_service.dismiss(session, body.dismissed)
        if body.celebrated:
            await first_steps_service.celebrate(session)


@router.get("/google-jobs", operation_id="getGoogleJobs")
async def get_google_jobs(request: Request) -> GoogleJobsOut | None:
    """Le lien Google Emplois de Candidatures vide : aucune offre, un métier ou une alerte ;
    « Masquer » sur Aujourd'hui ne le cache pas (Kevin, 15.11)."""
    async with get_runtime(request).sessionmaker() as session:
        return _google_jobs(await alert_service.google_jobs(session, card=False))


@router.put("/google-jobs", operation_id="setGoogleJobs", status_code=status.HTTP_204_NO_CONTENT)
async def set_google_jobs(request: Request, body: GoogleJobsIn) -> None:
    """« Masquer » la carte Google Emplois d'Aujourd'hui : retenu pour le compte."""
    async with get_runtime(request).sessionmaker.begin() as session:
        await alert_service.hide_google_jobs(session, body.hidden)
