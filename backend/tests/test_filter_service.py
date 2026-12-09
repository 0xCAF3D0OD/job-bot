from collections.abc import AsyncIterator, Iterator
from datetime import UTC, datetime

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import create_engine, select, text

from jobbot.api.app import create_app
from jobbot.core.filter import ContractType, Criteria, RemotePolicy
from jobbot.db.models import Evaluation, Offer, OfferStatus
from jobbot.filtering.service import load_criteria, run_filter, save_criteria
from jobbot.runtime import Runtime
from jobbot.settings import Settings

from .conftest import admin_engine
from .test_platform import client as account_client
from .test_platform import invite, secured  # noqa: F401

NOW = datetime(2026, 10, 5, 8, 0, tzinfo=UTC)


@pytest.fixture
async def fresh(runtime: Runtime) -> AsyncIterator[Runtime]:
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE offers, criteria, searches, job_runs CASCADE"))
    yield runtime


async def add_offer(runtime: Runtime, title: str, location: str | None, **extra: object) -> int:
    async with runtime.sessionmaker.begin() as session:
        offer = Offer(
            fingerprint=f"{title}|{location}",
            title=title,
            location=location,
            first_seen_at=NOW,
            last_seen_at=NOW,
            **extra,
        )
        session.add(offer)
        await session.flush()
        return offer.id


async def statuses(runtime: Runtime) -> dict[str, str]:
    async with runtime.sessionmaker() as session:
        return {o.title: o.status for o in await session.scalars(select(Offer))}


async def test_filter_sets_statuses_and_reasons(fresh: Runtime) -> None:
    await add_offer(fresh, "Ingénieur système", "Pully, VD")
    await add_offer(fresh, "Admin", "Zürich, ZH")
    await add_offer(fresh, "Admin jobup", "Prilly")
    await add_offer(fresh, "Admin Prilly Indeed", "Prilly, VD")
    async with fresh.sessionmaker.begin() as session:
        await save_criteria(session, Criteria(locations=("VD",)))

    result = await run_filter(fresh)

    assert (result.examined, result.to_review, result.filtered_out) == (4, 3, 1)
    async with fresh.sessionmaker() as session:
        cantons = {o.title: o.canton for o in await session.scalars(select(Offer))}
    # « Prilly » seul : canton appris de « Prilly, VD ».
    assert cantons["Admin jobup"] == "VD" and cantons["Admin"] == "ZH"
    assert (await statuses(fresh))["Admin"] == "filtered_out"
    async with fresh.sessionmaker() as session:
        evaluation = await session.scalar(
            select(Evaluation).join(Offer).where(Offer.title == "Admin")
        )
    assert evaluation is not None and not evaluation.filter_passed
    assert evaluation.filter_reasons == [
        {"rule": "locations", "message": "Lieu : Zürich, ZH n'est pas dans tes lieux acceptés"}
    ]


async def test_refilter_is_idempotent_and_follows_new_criteria(fresh: Runtime) -> None:
    await add_offer(fresh, "Stage DevOps", "Lausanne, VD")
    async with fresh.sessionmaker.begin() as session:
        await save_criteria(session, Criteria(excluded_types=(ContractType.INTERNSHIP,)))
    await run_filter(fresh)
    await run_filter(fresh)
    assert await statuses(fresh) == {"Stage DevOps": "filtered_out"}

    async with fresh.sessionmaker.begin() as session:
        await save_criteria(session, Criteria())
    await run_filter(fresh)
    assert await statuses(fresh) == {"Stage DevOps": "to_review"}


async def test_manual_statuses_are_never_touched(fresh: Runtime) -> None:
    await add_offer(fresh, "Stage gardé", "Lausanne", status=OfferStatus.LATER)
    async with fresh.sessionmaker.begin() as session:
        await save_criteria(session, Criteria(excluded_types=(ContractType.INTERNSHIP,)))
    result = await run_filter(fresh)
    assert result.examined == 0
    assert await statuses(fresh) == {"Stage gardé": "later"}


async def test_criteria_round_trip(fresh: Runtime) -> None:
    criteria = Criteria(
        locations=("VD", "Genève"), remote_policy=RemotePolicy.FROM_SWITZERLAND, min_rate=80
    )
    async with fresh.sessionmaker.begin() as session:
        await save_criteria(session, criteria)
    async with fresh.sessionmaker() as session:
        assert await load_criteria(session) == criteria


# --- API -----------------------------------------------------------------------------


@pytest.fixture
def clean_queue(settings: Settings) -> Iterator[None]:
    engine = create_engine(settings.sqlalchemy_url)
    with engine.begin() as conn:
        conn.execute(text("DELETE FROM procrastinate_jobs"))
    yield
    with engine.begin() as conn:
        conn.execute(text("DELETE FROM procrastinate_jobs"))
    engine.dispose()


@pytest.fixture
async def api(fresh: Runtime, settings: Settings) -> AsyncIterator[AsyncClient]:
    app = create_app(settings, fresh)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


@pytest.mark.usefixtures("clean_queue")
async def test_api_criteria_save_and_refilter(api: AsyncClient) -> None:
    empty = (await api.get("/api/criteria")).json()
    assert empty["criteria"]["locations"] == [] and empty["saved_at"] is None
    assert "internship" in empty["keywords"]["contract_types"]["stage"]

    body = {
        "locations": ["VD", " Genève ", "vd"],
        "remote_policy": "from_switzerland",
        "min_rate": 80,
        "excluded_types": ["stage"],
        "banned_words": ["vente"],
        "language_levels": {"allemand": "notions", " Espagnol ": "fluent", "anglais": "unknown"},
    }
    response = (await api.put("/api/criteria", json=body)).json()
    assert response["saved_at"] is not None
    saved = response["criteria"]
    assert saved["locations"] == ["VD", "Genève"]  # espaces retirés, doublons écartés
    assert saved["language_levels"] == {
        "allemand": "notions",
        "espagnol": "fluent",
        "anglais": "unknown",
    }
    assert (await api.get("/api/criteria")).json()["criteria"] == saved

    # Le filtre a tourné tout de suite (plus de tâche en file) ; « Collecter » en relance une.
    assert response["returned"] == 0
    assert (await api.post("/api/filter")).json() == {"result": "queued"}
    assert (await api.put("/api/criteria", json={"min_rate": 150})).status_code == 422


async def test_api_settings(api: AsyncClient) -> None:
    defaults = (await api.get("/api/settings")).json()
    assert defaults == {
        "orp_monthly_target": None,
        "notify_score_threshold": 75,
        "llm_monthly_budget_chf": 10,
        "orp_due_day": 5,
        "employer_search_threshold": 70,
        "rhythm_days": [0, 1, 2, 3, 4],
        "offers_notify_mode": "daily",
        "offers_notify_hour": 9,
        "rhythm_pause_from": None,
        "rhythm_pause_until": None,
        "notify_offers": True,
        "notify_follow_ups": True,
        "notify_orp": True,
        "notify_news": False,
    }
    new = {
        "orp_monthly_target": 8,
        "notify_score_threshold": 85,
        "llm_monthly_budget_chf": 5,
        "orp_due_day": 10,
        "employer_search_threshold": 70,
        "rhythm_days": [0, 1, 2, 3, 4],
        "offers_notify_mode": "daily",
        "offers_notify_hour": 9,
        "rhythm_pause_from": None,
        "rhythm_pause_until": None,
        "notify_offers": True,
        "notify_follow_ups": True,
        "notify_orp": True,
        "notify_news": False,
    }
    assert (await api.put("/api/settings", json=new)).json() == new
    assert (await api.get("/api/settings")).json() == new
    assert (await api.put("/api/settings", json={"notify_score_threshold": 120})).status_code == 422
    assert (await api.put("/api/settings", json={"orp_due_day": 31})).status_code == 422
    await api.put("/api/settings", json=defaults)


async def test_api_offer_views(api: AsyncClient, fresh: Runtime) -> None:
    await add_offer(fresh, "Admin", "Pully, VD")
    await add_offer(fresh, "Admin ZH", "Zürich, ZH")
    await add_offer(fresh, "Pas encore filtrée", "Bern, BE")
    async with fresh.sessionmaker.begin() as session:
        await save_criteria(session, Criteria(locations=("VD",)))
    await run_filter(fresh)
    await add_offer(fresh, "Arrivée après le filtre", "Sion, VS")

    page = (await api.get("/api/offers", params={"view": "to_review"})).json()
    assert page["counts"] == {
        "to_review": 2,
        "pending": 2,
        "pending_all": 2,
        "filtered_out": 2,
        "later": 0,
        "in_progress": 0,
        "expired": 0,
        "all": 4,
    }
    assert sorted(o["title"] for o in page["items"]) == ["Admin", "Arrivée après le filtre"]
    out = (await api.get("/api/offers", params={"view": "filtered_out"})).json()
    assert out["total"] == 2
    assert all(o["filter_reasons"] for o in out["items"])


async def test_api_offer_filters(api: AsyncClient, fresh: Runtime) -> None:
    async with fresh.engine.begin() as conn:
        await conn.execute(
            text(
                "DELETE FROM settings WHERE key IN ('offer_filters_visible', 'offer_filters_known')"
            )
        )
    default = (await api.get("/api/offer-filters")).json()
    assert default == {
        "visible": ["score", "remote", "sources", "cantons", "rate", "external", "doubtful"]
    }
    # Liste choisie avant l'arrivée du télétravail : le nouveau filtre y apparaît.
    async with fresh.engine.begin() as conn:
        await conn.execute(
            text(
                "INSERT INTO settings (key, value) VALUES "
                '(\'offer_filters_visible\', \'["score", "cantons", "rate"]\')'
            )
        )
    assert (await api.get("/api/offer-filters")).json() == {
        "visible": ["score", "remote", "cantons", "rate", "doubtful"]
    }
    saved = (
        await api.put("/api/offer-filters", json={"visible": ["rate", "score", "rate"]})
    ).json()
    assert saved == {"visible": ["score", "rate"]}
    assert (await api.get("/api/offer-filters")).json() == saved
    assert (await api.put("/api/offer-filters", json={"visible": []})).json() == {"visible": []}
    assert (await api.put("/api/offer-filters", json={"visible": ["salaire"]})).status_code == 422
    async with fresh.engine.begin() as conn:
        await conn.execute(
            text(
                "DELETE FROM settings WHERE key IN ('offer_filters_visible', 'offer_filters_known')"
            )
        )


@pytest.mark.usefixtures("clean_queue")
async def test_changing_criteria_brings_offers_back(api: AsyncClient, fresh: Runtime) -> None:
    """Changer les critères réévalue les offres écartées et dit combien reviennent."""
    await add_offer(fresh, "A Berne", "Berne, Suisse 80-100%")
    await add_offer(fresh, "A Zurich", "Zurich 80\u2013100 %")
    await add_offer(fresh, "A Lugano", "Lugano")
    first = (await api.put("/api/criteria", json={"locations": ["zurich"]})).json()
    assert first["returned"] == 0
    assert await statuses(fresh) == {
        "A Berne": "filtered_out",
        "A Zurich": "to_review",
        "A Lugano": "filtered_out",
    }
    second = (await api.put("/api/criteria", json={"locations": ["zurich", "BE"]})).json()
    assert second["returned"] == 1
    assert (await statuses(fresh))["A Berne"] == "to_review"


async def test_api_sent_sort(api: AsyncClient, fresh: Runtime) -> None:
    """Le tri des Envoyées est gardé pour le compte (décision de Kevin du 15.11)."""
    async with fresh.engine.begin() as conn:
        await conn.execute(text("DELETE FROM settings WHERE key = 'sent_sort'"))
    assert (await api.get("/api/sent-sort")).json() == {"sort": "relancer"}
    assert (await api.put("/api/sent-sort", json={"sort": "recentes"})).json() == {
        "sort": "recentes"
    }
    assert (await api.get("/api/sent-sort")).json() == {"sort": "recentes"}
    assert (await api.put("/api/sent-sort", json={"sort": "hasard"})).status_code == 422
    # « Plus anciennes d'abord » est retiré (Kevin, 8.12) : refusé à l'écriture, et un ancien
    # réglage gardé avant revient à « À relancer d'abord ».
    assert (await api.put("/api/sent-sort", json={"sort": "anciennes"})).status_code == 422
    async with fresh.engine.begin() as conn:
        await conn.execute(
            text("UPDATE settings SET value = '\"anciennes\"' WHERE key = 'sent_sort'")
        )
    assert (await api.get("/api/sent-sort")).json() == {"sort": "relancer"}
    async with fresh.engine.begin() as conn:
        await conn.execute(text("DELETE FROM settings WHERE key = 'sent_sort'"))


async def test_api_sent_sort_stays_with_its_account(
    runtime: Runtime,
    fresh: Runtime,
    secured: Runtime,  # noqa: F811
) -> None:
    """Le tri des Envoyées est un réglage du compte, sous sa RLS (docs/regles-securite-donnees.md
    C-1, C-4) : un autre compte garde le tri par défaut."""
    async with account_client(runtime) as owner, account_client(secured) as guest:
        await invite(owner, guest)
        assert (await owner.put("/api/sent-sort", json={"sort": "recentes"})).status_code == 200
        assert (await guest.get("/api/sent-sort")).json() == {"sort": "relancer"}
        assert (await guest.put("/api/sent-sort", json={"sort": "relancer"})).status_code == 200
        assert (await owner.get("/api/sent-sort")).json() == {"sort": "recentes"}
