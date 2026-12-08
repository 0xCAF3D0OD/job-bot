"""Tri manuel des offres, candidatures, coordonnées et relances (docs/08, 0.5.0-a)."""

from collections.abc import AsyncIterator
from datetime import UTC, date, datetime, timedelta
from typing import Any

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select, text, update

from jobbot.api.app import create_app
from jobbot.db.models import (
    Application,
    Draft,
    Notification,
    Offer,
    OfferLink,
    OfferStatus,
    Setting,
)
from jobbot.notify import service as notify
from jobbot.notify.service import Message
from jobbot.runtime import Runtime
from jobbot.settings import Settings
from jobbot.worker.jobs import JOBS

from .conftest import admin_engine, make_settings

NOW = datetime(2026, 10, 5, 8, 0, tzinfo=UTC)


@pytest.fixture
async def rt(runtime: Runtime) -> AsyncIterator[Runtime]:
    async with admin_engine().begin() as conn:
        await conn.execute(
            text("TRUNCATE offers, searches, job_runs, applications, notifications CASCADE")
        )
        await conn.execute(
            text("DELETE FROM settings WHERE key LIKE 'identity_%' OR key LIKE 'apply_%'")
        )
    yield runtime


@pytest.fixture
async def api(rt: Runtime, settings: Settings) -> AsyncIterator[AsyncClient]:
    app = create_app(settings, rt)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client


async def add_offer(rt: Runtime, n: int, **extra: Any) -> int:
    async with rt.sessionmaker.begin() as session:
        offer = Offer(
            fingerprint=f"o{n}",
            title=f"Ingénieur DevOps {n}",
            company="Acme SA",
            location="Lausanne, VD",
            first_seen_at=NOW + timedelta(minutes=n),
            last_seen_at=NOW,
            status=extra.pop("status", OfferStatus.TO_REVIEW),
            **extra,
        )
        session.add(offer)
        await session.flush()
        return offer.id


async def offer_status(rt: Runtime, offer_id: int) -> str:
    async with rt.sessionmaker() as session:
        offer = await session.get(Offer, offer_id)
        assert offer is not None
        return offer.status


async def test_manual_status_and_views(api: AsyncClient, rt: Runtime) -> None:
    later = await add_offer(rt, 1)
    ignored = await add_offer(rt, 2)
    preparing = await add_offer(rt, 3)
    for offer_id, new in ((later, "later"), (ignored, "ignored"), (preparing, "preparing")):
        response = await api.patch(f"/api/offers/{offer_id}/status", json={"status": new})
        assert response.json() == {"id": offer_id, "status": new}

    counts = (await api.get("/api/offers")).json()["counts"]
    assert (counts["to_review"], counts["later"], counts["in_progress"], counts["all"]) == (
        0,
        1,
        1,
        3,
    )
    later_view = (await api.get("/api/offers", params={"view": "later"})).json()
    assert [o["id"] for o in later_view["items"]] == [later]

    assert (
        await api.patch(f"/api/offers/{later}/status", json={"status": "applied"})
    ).status_code == 422
    assert (
        await api.patch("/api/offers/999999/status", json={"status": "later"})
    ).status_code == 404


@pytest.mark.parametrize(
    ("rate", "expected"),
    [
        ((100, 100), "plein temps"),
        ((80, 100), "plein temps ou temps partiel (80-100 %)"),
        ((60, 60), "temps partiel (60 %)"),
        ((60, 80), "temps partiel (60-80 %)"),
        ((None, None), None),
    ],
)
async def test_prefill(
    api: AsyncClient, rt: Runtime, rate: tuple[int | None, int | None], expected: str | None
) -> None:
    offer_id = await add_offer(rt, 1, rate_min=rate[0], rate_max=rate[1])
    prefill = (await api.get(f"/api/offers/{offer_id}/application-prefill")).json()
    assert prefill["rate_text"] == expected
    assert (prefill["company"], prefill["job_title"], prefill["method"]) == (
        "Acme SA",
        "Ingénieur DevOps 1",
        "electronique",
    )
    assert prefill["assigned_by_orp"] is False and prefill["sent_at"]


async def test_prefill_too_long_still_applies(api: AsyncClient, rt: Runtime) -> None:
    """« J'ai postulé » envoie la proposition telle quelle : elle tient toujours dans les limites
    du formulaire, même avec un lien d'alerte Indeed trop long ou des coordonnées de l'IA hors
    format (sinon : « Enregistrement impossible pour l'instant »)."""
    long_link = "https://ch.indeed.com/pagead/clk?mo=r&ad=" + "x" * 1500
    offer_id = await add_offer(
        rt,
        1,
        apply_url=long_link,
        employer_url="https://www.academicwork.ch/" + "y" * 1200,
        company_address="Rue du Marché 1\n" + "1003 Lausanne " * 40,
    )
    async with rt.sessionmaker.begin() as session:
        session.add(
            OfferLink(offer_id=offer_id, source="indeed", url="https://ch.indeed.com/viewjob?jk=1")
        )
        session.add(
            Draft(
                offer_id=offer_id,
                kind="letter",
                version=1,
                language="fr",
                content={
                    "employer": {"contact_name": ["Mme", "Dupont"], "contact_phone": "0" * 400}
                },
            )
        )
    response = await api.get(f"/api/offers/{offer_id}/application-prefill")
    assert response.status_code == 200
    prefill = response.json()
    assert prefill["application_url"] == "https://ch.indeed.com/viewjob?jk=1"
    assert prefill["company_address"].startswith("Rue du Marché 1, 1003 Lausanne")
    assert len(prefill["company_address"]) == 300 and prefill["company_address"].endswith("…")
    assert prefill["contact_name"] is None and len(prefill["contact_phone"]) == 300
    created = await api.post("/api/applications", json=prefill)
    assert created.status_code == 201
    assert await offer_status(rt, offer_id) == "applied"


async def test_application_lifecycle(api: AsyncClient, rt: Runtime) -> None:
    offer_id = await add_offer(rt, 1)
    body = {
        "offer_id": offer_id,
        "sent_at": "2026-10-03",
        "company": " Acme SA ",
        "job_title": "Ingénieur DevOps",
        "contact_name": "  ",
        "rate_text": "plein temps",
    }
    created = await api.post("/api/applications", json=body)
    assert created.status_code == 201
    app = created.json()
    assert (app["company"], app["contact_name"], app["orp_month"], app["status"]) == (
        "Acme SA",
        None,
        "2026-10",
        "en_attente",
    )
    assert await offer_status(rt, offer_id) == "applied"
    assert (await api.post("/api/applications", json=body)).status_code == 409
    blocked = await api.patch(f"/api/offers/{offer_id}/status", json={"status": "later"})
    assert blocked.status_code == 409

    updated = await api.put(
        f"/api/applications/{app['id']}",
        json={**body, "status": "entretien", "interview_at": "2026-10-12T09:30:00+02:00"},
    )
    assert updated.json()["status"] == "entretien" and updated.json()["status_at"]
    assert updated.json()["interview_place"] is None
    # Le lieu ou lien de l'entretien : texte libre, nettoyé, borné (E-1).
    placed = await api.put(
        f"/api/applications/{app['id']}",
        json={**body, "status": "entretien", "interview_place": "  Visio Teams  "},
    )
    assert placed.json()["interview_place"] == "Visio Teams"
    blank = await api.put(f"/api/applications/{app['id']}", json={**body, "interview_place": "   "})
    assert blank.json()["interview_place"] is None
    too_long = await api.put(
        f"/api/applications/{app['id']}", json={**body, "interview_place": "x" * 1001}
    )
    assert too_long.status_code == 422
    # Le format de l'entretien (PR 41) : une valeur connue, gardée quand un autre écran ne
    # l'envoie pas, effacée avec la date.
    meeting = {**body, "status": "entretien", "interview_at": "2026-10-12T09:30:00+02:00"}
    visio = await api.put(
        f"/api/applications/{app['id']}", json={**meeting, "interview_format": "visio"}
    )
    assert visio.json()["interview_format"] == "visio"
    kept = await api.put(f"/api/applications/{app['id']}", json=meeting)
    assert kept.json()["interview_format"] == "visio"
    unknown = await api.put(
        f"/api/applications/{app['id']}", json={**meeting, "interview_format": "pigeon"}
    )
    assert unknown.status_code == 422
    cleared = await api.put(
        f"/api/applications/{app['id']}", json={**body, "interview_format": "visio"}
    )
    assert cleared.json()["interview_format"] is None

    assert (await api.delete(f"/api/applications/{app['id']}")).status_code == 204
    assert await offer_status(rt, offer_id) == "preparing"


async def test_manual_application_without_offer_and_validation(api: AsyncClient) -> None:
    ok = await api.post(
        "/api/applications",
        json={
            "sent_at": "2026-09-30",
            "company": "Candidature spontanée SA",
            "job_title": "DevOps",
            "method": "ecrit",
        },
    )
    assert ok.status_code == 201 and ok.json()["offer_id"] is None
    blank = await api.post(
        "/api/applications", json={"sent_at": "2026-09-30", "company": "   ", "job_title": "x"}
    )
    assert blank.status_code == 422
    bad_method = await api.post(
        "/api/applications",
        json={"sent_at": "2026-09-30", "company": "A", "job_title": "x", "method": "pigeon"},
    )
    assert bad_method.status_code == 422


async def test_month_list_and_summary(api: AsyncClient, rt: Runtime) -> None:
    for day in ("2026-09-29", "2026-10-01", "2026-10-03"):
        await api.post("/api/applications", json={"sent_at": day, "company": "A", "job_title": day})
    async with rt.sessionmaker.begin() as session:
        await session.execute(
            update(Setting).where(Setting.key == "orp_monthly_target").values(value=20)
        )
    october = (await api.get("/api/applications", params={"month": "2026-10"})).json()
    assert [a["job_title"] for a in october] == ["2026-10-03", "2026-10-01"]
    summary = (await api.get("/api/applications/summary", params={"month": "2026-10"})).json()
    assert summary == {"month": "2026-10", "count": 2, "target": 20}
    assert (await api.get("/api/applications", params={"month": "octobre"})).status_code == 422
    async with rt.sessionmaker.begin() as session:
        await session.execute(
            update(Setting).where(Setting.key == "orp_monthly_target").values(value=None)
        )


async def test_identity_round_trip(api: AsyncClient) -> None:
    empty = (await api.get("/api/identity")).json()
    assert empty == {
        "name": None,
        "street": None,
        "postcode": None,
        "city": None,
        "phone": None,
        "email": None,
        "linkedin": None,
        "website": None,
        "availability": None,
        "salary": None,
        "permit": None,
        "notice": None,
        "salary_mode": "auto",
        # Aucune adresse : rien à confirmer (décision du 1.12.2026).
        "email_status": "none",
    }
    identity = {
        "name": "Jean Exemple",
        "street": "Rue du Test 1",
        "postcode": " 1020 ",
        "city": "Renens",
        "phone": " +41 79 000 00 00 ",
        "email": "",
        "linkedin": " linkedin.com/in/jean-exemple ",
        "availability": "dès le 1er novembre",
        "salary": "CHF 95'000 par an",
        "permit": "Suisse",
    }
    saved = (await api.put("/api/identity", json=identity)).json()
    assert saved["phone"] == "+41 79 000 00 00" and saved["email"] is None
    assert saved["postcode"] == "1020"
    assert saved["linkedin"] == "https://linkedin.com/in/jean-exemple"
    assert saved["website"] is None and saved["permit"] == "Suisse"
    assert (await api.get("/api/identity")).json() == saved
    # Une réponse des formulaires s'enregistre seule (PR 44) : les autres gardent leur valeur.
    alone = (
        await api.put("/api/identity", json={"notice": " 2 mois ", "salary_mode": "demander"})
    ).json()
    assert (alone["notice"], alone["salary_mode"]) == ("2 mois", "demander")
    assert (alone["name"], alone["salary"]) == ("Jean Exemple", "CHF 95'000 par an")
    assert (await api.put("/api/identity", json={"salary_mode": "parfois"})).status_code == 422
    # Un champ envoyé vide est vidé.
    assert (await api.put("/api/identity", json={"notice": None})).json()["notice"] is None


async def test_identity_rejects_bad_postcode(api: AsyncClient) -> None:
    response = await api.put("/api/identity", json={"postcode": "10200"})
    assert response.status_code == 422
    assert (await api.put("/api/identity", json={"website": "pas une adresse"})).status_code == 422


async def test_identity_guessed_from_cv_without_saving(api: AsyncClient) -> None:
    # Test du 10 novembre : l'en-tête des lettres restait vide ; le CV propose les coordonnées.
    cv = "Camille Exemple\nRue du Test 1\n1003 Lausanne\n079 123 45 67\n\nExpériences\nVendeuse"
    uploaded = await api.post(
        "/api/documents", files={"file": ("cv.txt", cv.encode(), "text/plain")}
    )
    document_id = uploaded.json()["id"]
    found = (await api.get(f"/api/identity/from-document/{document_id}")).json()
    assert found["name"] == "Camille Exemple"
    assert (found["street"], found["postcode"], found["city"]) == (
        "Rue du Test 1",
        "1003",
        "Lausanne",
    )
    assert found["phone"] == "079 123 45 67"
    # Une proposition : rien n'est enregistré tant que la personne ne valide pas.
    assert (await api.get("/api/identity")).json()["name"] is None
    assert (await api.get("/api/identity/from-document/999999")).status_code == 404


async def test_profile_image_keeps_only_the_avatar_number(api: AsyncClient) -> None:
    # Maquette du 8 novembre (docs/143 §6) : le numéro de l'avatar, 1 à 8, rien d'autre.
    assert (await api.get("/api/profile-image")).json() == {"avatar": None}
    assert (await api.put("/api/profile-image", json={"avatar": 3})).json() == {"avatar": 3}
    assert (await api.get("/api/profile-image")).json() == {"avatar": 3}
    assert (await api.put("/api/profile-image", json={"avatar": 9})).status_code == 422
    assert (await api.put("/api/profile-image", json={"avatar": None})).json() == {"avatar": None}
    assert (await api.get("/api/profile-image")).json() == {"avatar": None}


# --- Relances ------------------------------------------------------------------------


@pytest.fixture
def sent(monkeypatch: pytest.MonkeyPatch) -> list[Message]:
    messages: list[Message] = []

    async def fake_send(_settings: Settings, message: Message) -> None:
        messages.append(message)

    monkeypatch.setattr(notify, "send", fake_send)
    return messages


async def add_application(rt: Runtime, sent_at: date, status: str = "en_attente") -> int:
    async with rt.sessionmaker.begin() as session:
        application = Application(
            sent_at=sent_at,
            method="electronique",
            company="Acme SA",
            job_title=f"Poste du {sent_at}",
            status=status,
            orp_month=sent_at.strftime("%Y-%m"),
        )
        session.add(application)
        await session.flush()
        return application.id


async def test_reminders_once_after_ten_days(rt: Runtime, sent: list[Message]) -> None:
    today = date(2026, 10, 20)
    old = await add_application(rt, date(2026, 10, 8))
    await add_application(rt, date(2026, 10, 15))  # trop récente
    await add_application(rt, date(2026, 10, 1), status="refus")  # déjà une réponse

    # Sans ntfy : l'alerte est dans la cloche, rien ne part vers le téléphone.
    assert await notify.notify_reminders(rt, today) == 1
    assert sent == []
    async with rt.sessionmaker() as session:
        [bell] = (
            await session.scalars(select(Notification).where(Notification.kind == "follow_up"))
        ).all()
    # Envoyées ouverte sur la candidature (Kevin, 08.12.2026, relance sur ordinateur).
    assert bell.link == f"/candidatures/suivi?candidature={old}" and bell.read_at is None
    # Deux lignes dans la cloche (Kevin, 01.12.2026, partie D) ; la liste part sur le téléphone.
    assert bell.title == "1 relance à faire"
    assert bell.message == "Sans réponse depuis 10 jours"
    assert await notify.notify_reminders(rt, today) == 0  # une seule fois

    configured = Runtime.create(make_settings(ntfy_topic="sujet"))
    try:
        await add_application(configured, date(2026, 10, 9))
        assert await notify.notify_reminders(configured, today) == 1
    finally:
        await configured.dispose()
    [message] = sent
    # La première alerte, non lue, est remplacée : elle compte aussi la relance déjà annoncée.
    assert message.title == "2 relances à faire"
    assert "Acme SA — Poste du 2026-10-09 (envoyée le 09.10)" in message.message
    async with rt.sessionmaker() as session:
        reminded = await session.scalar(
            select(Application.reminded_at).where(Application.id == old)
        )
    assert reminded is not None


async def test_reminders_replace_unread_alert(rt: Runtime, sent: list[Message]) -> None:
    """Décision de Kevin du 01.12.2026 (D4) : une nouvelle alerte « relances à faire » remplace
    la précédente encore non lue et ne compte que les relances encore à faire ; une lue reste."""

    async def bells() -> list[Notification]:
        async with rt.sessionmaker() as session:
            query = select(Notification).where(Notification.kind == "follow_up")
            return list(await session.scalars(query.order_by(Notification.id)))

    first = await add_application(rt, date(2026, 10, 1))
    assert await notify.notify_reminders(rt, date(2026, 10, 12)) == 1
    async with rt.sessionmaker.begin() as session:
        await session.execute(update(Notification).values(read_at=datetime.now(UTC)))
    read = (await bells())[0]

    # La première, lue, reste ; la deuxième, non lue, sera remplacée.
    await add_application(rt, date(2026, 10, 3))
    assert await notify.notify_reminders(rt, date(2026, 10, 14)) == 1
    assert [b.title for b in await bells()] == ["1 relance à faire", "1 relance à faire"]

    # Entre-temps : la première est relancée, une autre reçoit une réponse.
    async with rt.sessionmaker.begin() as session:
        await session.execute(
            update(Application)
            .where(Application.id == first)
            .values(status="relancee", followed_up_at=date(2026, 10, 15))
        )
    replied = await add_application(rt, date(2026, 10, 4))
    await add_application(rt, date(2026, 10, 5))
    assert await notify.notify_reminders(rt, date(2026, 10, 16)) == 2
    async with rt.sessionmaker.begin() as session:
        await session.execute(
            update(Application)
            .where(Application.id == replied)
            .values(reply_at=datetime.now(UTC), reply_kind="autre")
        )
    await add_application(rt, date(2026, 10, 6))
    assert await notify.notify_reminders(rt, date(2026, 10, 17)) == 1

    remaining = await bells()
    # La lue reste ; la dernière compte la deuxième, celle du 5 et celle du 6, pas la relancée
    # ni celle qui a reçu une réponse.
    assert remaining[0].id == read.id and remaining[0].read_at is not None
    assert [b.title for b in remaining] == ["1 relance à faire", "3 relances à faire"]
    assert remaining[1].message == "Sans réponse depuis 10 jours"


@pytest.mark.parametrize(
    ("moment", "active"),
    [
        (datetime(2026, 7, 1, 7, 0, tzinfo=UTC), True),  # 9 h en été
        (datetime(2026, 7, 1, 8, 0, tzinfo=UTC), False),
        (datetime(2026, 1, 15, 8, 0, tzinfo=UTC), True),  # 9 h en hiver
    ],
)
def test_reminders_run_once_a_day_at_nine(moment: datetime, active: bool) -> None:
    assert JOBS["reminders"].is_active_at(moment) is active


async def test_offer_address_manual_and_prefill(api: AsyncClient, rt: Runtime) -> None:
    offer_id = await add_offer(rt, 1)
    saved = (
        await api.patch(
            f"/api/offers/{offer_id}/address", json={"address": " Rue du Port 2 \n\n1201 Genève "}
        )
    ).json()
    assert saved == {
        "id": offer_id,
        "company_address": "Rue du Port 2\n1201 Genève",
        "company_address_source": "manual",
    }
    offer = (await api.get(f"/api/offers/{offer_id}")).json()
    assert offer["company_address_source"] == "manual"
    prefill = (await api.get(f"/api/offers/{offer_id}/application-prefill")).json()
    assert prefill["company_address"] == "Rue du Port 2, 1201 Genève"
    cleared = (await api.patch(f"/api/offers/{offer_id}/address", json={"address": ""})).json()
    assert cleared["company_address"] is None and cleared["company_address_source"] is None
    assert (await api.patch("/api/offers/999999/address", json={})).status_code == 404


async def test_application_url_prefilled_from_offer(api: AsyncClient, rt: Runtime) -> None:
    offer_id = await add_offer(rt, 1, apply_url="https://emploi.exemple.ch/postuler/1")
    prefill = (await api.get(f"/api/offers/{offer_id}/application-prefill")).json()
    assert prefill["application_url"] == "https://emploi.exemple.ch/postuler/1"
    created = (
        await api.post("/api/applications", json={**prefill, "application_url": " rh@exemple.ch "})
    ).json()
    assert created["application_url"] == "rh@exemple.ch"
