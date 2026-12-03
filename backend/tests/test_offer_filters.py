"""Filtres d'affichage de la page Offres (docs/06 §7)."""

from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text

from jobbot.api.app import create_app
from jobbot.db.models import Evaluation, Offer, OfferLink, OfferStatus, Setting
from jobbot.followups.service import local_today
from jobbot.runtime import Runtime
from jobbot.settings import Settings

from .conftest import admin_engine

NOW = datetime(2026, 10, 5, 8, 0, tzinfo=UTC)


async def add(runtime: Runtime, n: int, title: str, sources: list[str], **extra: Any) -> None:
    async with runtime.sessionmaker.begin() as session:
        offer = Offer(
            fingerprint=f"o{n}",
            title=title,
            first_seen_at=NOW + timedelta(minutes=n),
            last_seen_at=NOW,
            status=extra.pop("status", OfferStatus.TO_REVIEW),
            **extra,
        )
        session.add(offer)
        await session.flush()
        for source in sources:
            session.add(OfferLink(offer_id=offer.id, source=source, url=f"https://x/{n}/{source}"))


@pytest.fixture
async def api(runtime: Runtime, settings: Settings) -> AsyncIterator[AsyncClient]:
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE offers, searches, job_runs CASCADE"))
    await add(
        runtime,
        1,
        "Ingénieur système",
        ["jobup"],
        canton="VD",
        rate_min=80,
        rate_max=100,
        apply_kind="external",
        company="Acme SA",
        description="Linux et Ansible.",
        employment_type="Durée indéterminée",
    )
    await add(
        runtime,
        2,
        "DevOps Engineer",
        ["indeed"],
        canton="GE",
        rate_min=60,
        rate_max=60,
        snippet="Kubernetes, Terraform",
        employment_type="CDD 12 mois",
    )
    await add(
        runtime,
        3,
        "Administrateur réseau",
        ["jobup", "indeed"],
        canton="VD",
        apply_kind="jobup",
        seen_count=2,
    )
    await add(runtime, 4, "Stage DevOps", ["indeed"], canton="ZH", status=OfferStatus.FILTERED_OUT)
    app = create_app(settings, runtime)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


async def titles(api: AsyncClient, **params: Any) -> list[str]:
    body = (await api.get("/api/offers", params={"view": "to_review", **params})).json()
    return [o["title"] for o in body["items"]]


async def test_search_ignores_accents_and_case(api: AsyncClient) -> None:
    assert await titles(api, q="INGENIEUR") == ["Ingénieur système"]
    assert await titles(api, q="kubernetes") == ["DevOps Engineer"]  # dans l'extrait
    assert await titles(api, q="ansible acme") == ["Ingénieur système"]  # tous les mots
    assert await titles(api, q="50%_x") == []


async def test_sources_cantons_rate_and_external(api: AsyncClient) -> None:
    assert await titles(api, sources=["indeed"]) == ["Administrateur réseau", "DevOps Engineer"]
    assert await titles(api, cantons=["vd"]) == ["Administrateur réseau", "Ingénieur système"]
    # Taux inconnu : l'offre reste visible.
    assert await titles(api, min_rate=80) == ["Administrateur réseau", "Ingénieur système"]
    assert await titles(api, external_only=True) == ["Ingénieur système"]
    assert await titles(api, sort="popular", cantons=["VD"]) == [
        "Administrateur réseau",
        "Ingénieur système",
    ]


async def test_counts_and_facets_follow_filters(api: AsyncClient) -> None:
    body = (
        await api.get("/api/offers", params={"view": "to_review", "q": "devops", "cantons": "GE"})
    ).json()
    # « À traiter » sans filtre : le total de « 12 sur 38 offres », le même que la barre (docs/139).
    assert body["counts"].pop("pending_all") == (await api.get("/api/today")).json()["pending"]
    # « À traiter » avec les filtres, comme les autres compteurs (Kevin, 16.11 : le bug du 415).
    pending = (
        await api.get("/api/offers", params={"view": "pending", "q": "devops", "cantons": "GE"})
    ).json()
    assert body["counts"]["pending"] == pending["total"]
    assert body["counts"].pop("pending") == 1
    assert body["counts"] == {
        "to_review": 1,
        "filtered_out": 0,
        "later": 0,
        "in_progress": 0,
        "expired": 0,
        "all": 1,
    }
    # La facette des cantons ignore le filtre de canton : on peut élargir le choix.
    assert body["facets"]["cantons"] == [{"value": "GE", "count": 1}]
    everything = (await api.get("/api/offers", params={"view": "to_review"})).json()
    assert everything["facets"]["cantons"] == [
        {"value": "VD", "count": 2},
        {"value": "GE", "count": 1},
    ]
    assert everything["facets"]["sources"] == [
        {"value": "indeed", "count": 2},
        {"value": "jobup", "count": 2},
    ]


async def test_rate_counts_follow_the_other_filters(api: AsyncClient) -> None:
    """Le nombre sous chaque choix de taux (§65) : tous les autres filtres, sans celui du taux ;
    le choix actif donne le même nombre que la liste (« Afficher n offres »)."""

    def rates(body: dict[str, Any]) -> dict[str, int]:
        return {f["value"]: f["count"] for f in body["facets"]["rates"]}

    everything = (await api.get("/api/offers", params={"view": "to_review"})).json()
    # 100 % (80-100), 60 % (60), taux inconnu (toujours visible).
    assert rates(everything) == {"all": 3, "60": 3, "80": 2, "100": 2}
    for value in (60, 80, 100):
        chosen = (
            await api.get("/api/offers", params={"view": "to_review", "min_rate": value})
        ).json()
        assert rates(chosen) == rates(everything)
        assert chosen["total"] == rates(everything)[str(value)]
    # Un autre filtre actif (le canton) change les nombres.
    vaud = (await api.get("/api/offers", params={"view": "to_review", "cantons": "VD"})).json()
    assert rates(vaud) == {"all": 2, "60": 2, "80": 2, "100": 2}


async def test_contract_filter_and_counts(api: AsyncClient) -> None:
    """Filtre « Contrat » (issue #468) : plusieurs choix ; « Non précisé » est un choix avec son
    nombre ; chaque catégorie est listée, même à 0 ; les nombres suivent les autres filtres, sans
    celui du contrat, et la somme des choix cochés égale la liste."""

    def contracts(body: dict[str, Any]) -> dict[str, int]:
        return {f["value"]: f["count"] for f in body["facets"]["contracts"]}

    everything = (await api.get("/api/offers", params={"view": "to_review"})).json()
    expected = {"cdi": 1, "cdd": 1, "stage": 0, "temporaire": 0, "non_precise": 1}
    assert contracts(everything) == expected
    assert await titles(api, contracts=["cdi"]) == ["Ingénieur système"]
    assert await titles(api, contracts=["cdi", "cdd"]) == ["DevOps Engineer", "Ingénieur système"]
    # L'offre sans contrat reste trouvable : « Non précisé » la montre.
    assert await titles(api, contracts=["non_precise"]) == ["Administrateur réseau"]
    both = await api.get("/api/offers", params={"view": "to_review", "contracts": ["cdi", "cdd"]})
    assert contracts(both.json()) == expected
    assert both.json()["total"] == expected["cdi"] + expected["cdd"]
    # Une catégorie à 0 : choisie seule, la liste est vide, et le nombre le disait.
    assert await titles(api, contracts=["stage"]) == []
    vaud = (await api.get("/api/offers", params={"view": "to_review", "cantons": "VD"})).json()
    assert contracts(vaud) == {"cdi": 1, "cdd": 0, "stage": 0, "temporaire": 0, "non_precise": 1}


async def test_unknown_contract_is_refused_not_silently_empty(api: AsyncClient) -> None:
    """Une valeur inconnue ne vide jamais la liste sans le dire : le serveur la refuse."""
    response = await api.get("/api/offers", params={"contracts": "apprentissage"})
    assert response.status_code == 422


async def test_near_counts_match_the_phone_button(api: AsyncClient, runtime: Runtime) -> None:
    """Téléphone (Kevin, 18.11, choix a) : la liste cache les offres « Loin » (sous 50) sans filtre
    de note, et « Afficher n offres » vaut total moins ces offres. Avec `hide_far`, le nombre du
    choix actif (Statut, Type de note, Taux, Contrat, Distance) égale toujours ce nombre ; sans
    offre « Loin », rien ne change."""
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE offers CASCADE"))
    rows = [
        (42, 100, OfferStatus.TO_REVIEW, "1020 Renens VD"),
        (30, 60, OfferStatus.LATER, "Morges, VD"),
        (63, 100, OfferStatus.TO_REVIEW, "Morges, VD"),
        (88, 80, OfferStatus.TO_REVIEW, None),
        (None, None, OfferStatus.TO_REVIEW, "Fribourg"),
    ]
    async with runtime.sessionmaker.begin() as session:
        session.add(Setting(key="identity_postcode", value="1020"))
        for n, (score, rate, state, place) in enumerate(rows):
            offer = Offer(
                fingerprint=f"far{n}",
                title=f"Offre {n}",
                first_seen_at=NOW + timedelta(minutes=n),
                last_seen_at=NOW,
                status=state,
                rate_max=rate,
                location=place,
            )
            session.add(offer)
            await session.flush()
            session.add(
                Evaluation(
                    offer_id=offer.id,
                    filter_passed=True,
                    criteria_hash="x",
                    score=score,
                    scored_at=NOW if score is not None else None,
                )
            )

    def facet(items: list[dict[str, Any]], value: str) -> int:
        count: int = next(f["count"] for f in items if f["value"] == value)
        return count

    async def button(**params: Any) -> tuple[int, dict[str, Any]]:
        body = (await api.get("/api/offers", params={"hide_far": True, **params})).json()
        far = sum(body["facets"]["scores"][:10])
        return body["total"] - far, body["facets"]["near"]

    for view in ("pending", "to_review", "later"):
        shown, near = await button(view=view)
        assert facet(near["views"], view) == shown
    for rate in (60, 80, 100):
        shown, near = await button(view="pending", min_rate=rate)
        assert facet(near["rates"], str(rate)) == shown
    # Contrat (issue #468) : ces offres n'ont pas de contrat, « Non précisé » les compte.
    shown, near = await button(view="pending", contracts=["non_precise"])
    assert facet(near["contracts"], "non_precise") == shown
    # Distance (issue #468) : un choix de km et « Lieu non précisé ».
    for choice in ("15", "50", "unknown"):
        shown, near = await button(view="pending", distance=choice)
        assert facet(near["distances"], choice) == shown
    shown, near = await button(view="pending")
    assert facet(near["rates"], "all") == facet(near["distances"], "all") == shown == 3
    shown, near = await button(view="pending", basis="provisional")
    assert near["provisional"] == shown == 2
    # Sans `hide_far`, ou avec un filtre de note, les nombres restent ceux de la liste.
    plain = (await api.get("/api/offers", params={"view": "pending"})).json()
    assert plain["facets"]["near"] is None
    assert facet(plain["facets"]["rates"], "all") == plain["total"] == 5
    scored = (await api.get("/api/offers", params={"hide_far": True, "min_score": 50})).json()
    assert scored["facets"]["near"] is None
    async with admin_engine().begin() as conn:
        await conn.execute(text("DELETE FROM settings WHERE key = 'identity_postcode'"))


async def test_near_counts_without_far_offers(api: AsyncClient) -> None:
    """Aucune offre « Loin » : les nombres « near » égalent ceux de la liste."""
    body = (await api.get("/api/offers", params={"view": "to_review", "hide_far": True})).json()
    near = body["facets"]["near"]
    assert near["rates"] == body["facets"]["rates"]
    assert next(f["count"] for f in near["views"] if f["value"] == "to_review") == body["total"]


async def test_invalid_parameters(api: AsyncClient) -> None:
    assert (await api.get("/api/offers", params={"sources": "Monster!"})).status_code == 422
    assert (await api.get("/api/offers", params={"min_rate": 0})).status_code == 422


async def test_sort_by_last_activity(api: AsyncClient, runtime: Runtime) -> None:
    from datetime import UTC, datetime, timedelta

    from jobbot.db.models import Application, Draft, Offer, OfferStatus

    now = datetime.now(UTC)
    async with runtime.sessionmaker.begin() as session:
        offers = [
            Offer(
                fingerprint=f"act{n}",
                title=title,
                first_seen_at=now - timedelta(days=30 - n),
                last_seen_at=now,
                status=status,
            )
            for n, (title, status) in enumerate(
                [
                    ("Envoyée hier", OfferStatus.APPLIED),
                    ("Lettre aujourd'hui", OfferStatus.PREPARING),
                    ("Envoyée il y a 5 jours", OfferStatus.APPLIED),
                    ("Préparation sans document", OfferStatus.PREPARING),
                ]
            )
        ]
        session.add_all(offers)
        await session.flush()
        session.add_all(
            [
                Application(
                    offer_id=offers[0].id,
                    sent_at=local_today() - timedelta(days=1),
                    method="electronique",
                    company="A",
                    job_title="x",
                    orp_month="2026-10",
                ),
                Application(
                    offer_id=offers[2].id,
                    sent_at=local_today() - timedelta(days=5),
                    method="electronique",
                    company="B",
                    job_title="y",
                    orp_month="2026-10",
                ),
                Draft(
                    offer_id=offers[1].id,
                    kind="letter",
                    version=1,
                    language="fr",
                    content={"subject": "s", "paragraphs": []},
                ),
            ]
        )
    page = (await api.get("/api/offers", params={"view": "all", "sort": "activity"})).json()
    mine = {
        "Lettre aujourd'hui",
        "Envoyée hier",
        "Envoyée il y a 5 jours",
        "Préparation sans document",
    }
    assert [o["title"] for o in page["items"] if o["title"] in mine] == [
        "Lettre aujourd'hui",
        "Envoyée hier",
        "Envoyée il y a 5 jours",
        "Préparation sans document",
    ]
    # En préparation : sans les envoyées, qui sont dans Envoyées (section 38 du 16.11).
    page = (await api.get("/api/offers", params={"view": "in_progress", "sort": "activity"})).json()
    assert [o["title"] for o in page["items"]] == [
        "Lettre aujourd'hui",
        "Préparation sans document",
    ]
    assert page["counts"]["in_progress"] == 2


async def test_sort_by_day_then_score(api: AsyncClient, runtime: Runtime) -> None:
    """Par jour (heure suisse), le plus récent d'abord ; dans un jour, la mieux notée d'abord."""
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE offers CASCADE"))
    # 5 oct. 23 h 30 en Suisse = 21 h 30 UTC : encore le 5 ; 6 oct. 00 h 30 = 22 h 30 UTC le 5.
    rows = [
        ("Lundi matin, 60", datetime(2026, 10, 5, 6, 0, tzinfo=UTC), 60),
        ("Lundi soir, 90", datetime(2026, 10, 5, 21, 30, tzinfo=UTC), 90),
        ("Lundi midi, sans note", datetime(2026, 10, 5, 10, 0, tzinfo=UTC), None),
        ("Mardi 0 h 30, 40", datetime(2026, 10, 5, 22, 30, tzinfo=UTC), 40),
        ("Mardi, 75", datetime(2026, 10, 6, 9, 0, tzinfo=UTC), 75),
    ]
    async with runtime.sessionmaker.begin() as session:
        for n, (title, seen, score) in enumerate(rows):
            offer = Offer(
                fingerprint=f"day{n}",
                title=title,
                first_seen_at=seen,
                last_seen_at=seen,
                status=OfferStatus.TO_REVIEW,
            )
            session.add(offer)
            await session.flush()
            session.add(
                Evaluation(
                    offer_id=offer.id,
                    filter_passed=True,
                    criteria_hash="x",
                    score=score,
                    scored_at=seen if score is not None else None,
                )
            )
    assert await titles(api, sort="day") == [
        "Mardi, 75",
        "Mardi 0 h 30, 40",
        "Lundi soir, 90",
        "Lundi matin, 60",
        "Lundi midi, sans note",
    ]


async def test_remote_filter_and_label(api: AsyncClient, runtime: Runtime) -> None:
    """« Au moins partiel » et « complet » (docs/26 §4) ; un lieu « Remote » compte comme
    complet avant même la notation."""
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE offers CASCADE"))
    rows = [
        ("Partiel", "Lausanne", "hybrid", 2),
        ("Complet", "Genève", "full", None),
        ("Sur site", "Vevey", "onsite", None),
        ("Lieu remote", "Remote, Europe", None, None),
    ]
    async with runtime.sessionmaker.begin() as session:
        for n, (title, location, remote, days) in enumerate(rows):
            offer = Offer(
                fingerprint=f"remote{n}",
                title=title,
                location=location,
                first_seen_at=NOW + timedelta(minutes=n),
                last_seen_at=NOW,
                status=OfferStatus.TO_REVIEW,
            )
            session.add(offer)
            await session.flush()
            if remote:
                session.add(
                    Evaluation(
                        offer_id=offer.id,
                        filter_passed=True,
                        criteria_hash="x",
                        remote=remote,
                        remote_days=days,
                    )
                )
    assert sorted(await titles(api, remote="partial")) == ["Complet", "Lieu remote", "Partiel"]
    assert sorted(await titles(api, remote="full")) == ["Complet", "Lieu remote"]
    body = (await api.get("/api/offers", params={"view": "to_review"})).json()
    by_title = {o["title"]: o for o in body["items"]}
    assert (by_title["Partiel"]["remote"], by_title["Partiel"]["remote_days"]) == ("hybrid", 2)
    assert (
        by_title["Lieu remote"]["remote"] == "full" and by_title["Sur site"]["remote"] == "onsite"
    )


async def test_score_range_and_curve(api: AsyncClient, runtime: Runtime) -> None:
    """Note entre deux bornes, et courbe des notes sans le filtre de note (docs/27 §3)."""
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE offers CASCADE"))
    async with runtime.sessionmaker.begin() as session:
        for n, score in enumerate([42, 63, 64, 88, 100, None]):
            offer = Offer(
                fingerprint=f"curve{n}",
                title=f"Note {score}",
                first_seen_at=NOW + timedelta(minutes=n),
                last_seen_at=NOW,
                status=OfferStatus.TO_REVIEW,
            )
            session.add(offer)
            await session.flush()
            session.add(
                Evaluation(
                    offer_id=offer.id,
                    filter_passed=True,
                    criteria_hash="x",
                    score=score,
                    scored_at=NOW if score is not None else None,
                )
            )
    assert sorted(await titles(api, min_score=60, max_score=90)) == [
        "Note 63",
        "Note 64",
        "Note 88",
    ]
    body = (
        await api.get("/api/offers", params={"view": "to_review", "min_score": 60, "max_score": 90})
    ).json()
    curve = body["facets"]["scores"]
    assert len(curve) == 20 and sum(curve) == 5  # tout, sans le filtre de note
    assert curve[8] == 1 and curve[12] == 2 and curve[17] == 1 and curve[19] == 1
    assert body["facets"]["unscored"] == 1
    # La pastille de la barre du bas ne compte pas les offres « Loin » (sous 50) que le
    # téléphone cache ; une offre sans note reste comptée (Kevin, 6.11).
    today = (await api.get("/api/today")).json()
    assert (today["pending"], today["pending_near"]) == (6, 5)


async def test_pending_view_puts_preparation_first(api: AsyncClient, runtime: Runtime) -> None:
    """À traiter (docs/139, C2) : à examiner, plus tard, en préparation ; celles-ci d'abord."""
    await add(runtime, 10, "Gardée pour plus tard", ["jobup"], status=OfferStatus.LATER)
    await add(runtime, 11, "En préparation", ["jobup"], status=OfferStatus.PREPARING)
    await add(runtime, 12, "Envoyée", ["jobup"], status=OfferStatus.APPLIED)
    await add(runtime, 13, "Écartée", ["jobup"], status=OfferStatus.FILTERED_OUT)
    page = (await api.get("/api/offers", params={"view": "pending", "sort": "recent"})).json()
    titles_ = [o["title"] for o in page["items"]]
    assert titles_[0] == "En préparation"
    assert "Gardée pour plus tard" in titles_
    assert "Envoyée" not in titles_ and "Écartée" not in titles_
    assert page["total"] == page["counts"]["pending"] == len(titles_)
    # La pastille du segment (Accueil, Candidatures) lit le même nombre que la phrase.
    assert (await api.get("/api/today")).json()["pending"] == page["counts"]["pending"]


async def test_pending_view_can_show_filtered_out(api: AsyncClient, runtime: Runtime) -> None:
    """« Masquer les offres écartées » coupé : À traiter les montre aussi (docs/139, C2)."""
    await add(runtime, 13, "Écartée", ["jobup"], status=OfferStatus.FILTERED_OUT)
    hidden = (await api.get("/api/offers", params={"view": "pending"})).json()
    shown = (
        await api.get("/api/offers", params={"view": "pending", "with_filtered_out": True})
    ).json()
    assert "Écartée" not in [o["title"] for o in hidden["items"]]
    assert "Écartée" in [o["title"] for o in shown["items"]]
    out = hidden["counts"]["filtered_out"]
    assert out >= 1
    assert shown["total"] == hidden["total"] + out == len(shown["items"])


async def test_pending_view_can_show_expired(api: AsyncClient, runtime: Runtime) -> None:
    """« Afficher aussi : Expirées » : À traiter montre aussi les expirées (docs/139, 5e)."""
    await add(runtime, 14, "Expirée", ["jobup"], expired_at=NOW)
    await add(runtime, 15, "Écartée", ["jobup"], status=OfferStatus.FILTERED_OUT)
    hidden = (await api.get("/api/offers", params={"view": "pending"})).json()
    both = (
        await api.get(
            "/api/offers",
            params={"view": "pending", "with_expired": True, "with_filtered_out": True},
        )
    ).json()
    assert "Expirée" not in [o["title"] for o in hidden["items"]]
    assert {"Expirée", "Écartée"} <= {o["title"] for o in both["items"]}
    counts = hidden["counts"]
    assert counts["expired"] >= 1
    assert both["total"] == hidden["total"] + counts["expired"] + counts["filtered_out"]
    assert both["total"] == len(both["items"])


async def test_counts_pending_is_the_badge_and_total_is_the_list(
    api: AsyncClient, runtime: Runtime
) -> None:
    """Une seule source par nombre (docs/139, 2026-11-03 ; Kevin, 16.11).

    counts.pending_all est le total sans filtre (la barre) ; counts.pending suit les filtres, comme
    la liste « À traiter » ; total décrit la liste affichée.
    """
    await add(runtime, 16, "Kubernetes à Lausanne", ["jobup"])
    await add(runtime, 17, "Comptable", ["jobup"])
    await add(runtime, 18, "Envoyée", ["jobup"], status=OfferStatus.APPLIED)
    badge = (await api.get("/api/today")).json()["pending"]
    searched = (await api.get("/api/offers", params={"view": "pending", "q": "comptable"})).json()
    assert searched["counts"]["pending_all"] == badge
    assert searched["counts"]["pending"] == searched["total"] == len(searched["items"]) == 1
    # Dans une autre vue, la puce « À traiter » compte aussi avec les filtres.
    in_progress = (
        await api.get("/api/offers", params={"view": "in_progress", "q": "comptable"})
    ).json()
    assert in_progress["counts"]["pending_all"] == badge
    assert in_progress["counts"]["pending"] == 1
    assert in_progress["total"] == len(in_progress["items"])


async def test_score_basis_filter(api: AsyncClient, runtime: Runtime) -> None:
    """Filtre « Note » (PR 26) : sûres (notées sur l'annonce complète) ou provisoires (notées
    sur l'extrait seulement) ; les deux nombres sont réels et se comptent sans ce filtre."""
    async with admin_engine().begin() as conn:
        await conn.execute(text("TRUNCATE offers CASCADE"))
    cases: list[tuple[str, str | None, int | None, bool]] = [
        ("Sûre 1", "Texte complet de l'annonce.", 80, False),
        ("Sûre 2", "Autre texte complet.", 55, False),
        ("Provisoire 1", None, 61, False),
        ("Provisoire 2", "", 70, False),
        ("Provisoire 3", None, 90, False),
        ("Pas notée", None, None, False),
        ("Spontanée", None, 66, True),
    ]
    async with runtime.sessionmaker.begin() as session:
        for n, (title, description, score, spontaneous) in enumerate(cases):
            offer = Offer(
                fingerprint=f"basis{n}",
                title=title,
                description=description,
                spontaneous=spontaneous,
                first_seen_at=NOW + timedelta(minutes=n),
                last_seen_at=NOW,
                status=OfferStatus.TO_REVIEW,
            )
            session.add(offer)
            await session.flush()
            session.add(
                Evaluation(
                    offer_id=offer.id,
                    filter_passed=True,
                    criteria_hash="x",
                    score=score,
                    scored_at=NOW if score is not None else None,
                )
            )
    assert len(await titles(api)) == 7
    assert sorted(await titles(api, basis="sure")) == ["Spontanée", "Sûre 1", "Sûre 2"]
    assert sorted(await titles(api, basis="provisional")) == [
        "Provisoire 1",
        "Provisoire 2",
        "Provisoire 3",
    ]
    # Les nombres ne dépendent pas du choix fait dans ce groupe, mais suivent les autres filtres.
    for basis in (None, "sure", "provisional"):
        params: dict[str, Any] = {"view": "to_review", **({"basis": basis} if basis else {})}
        facets = (await api.get("/api/offers", params=params)).json()["facets"]
        assert (facets["sure"], facets["provisional"]) == (3, 3)
    narrowed = (await api.get("/api/offers", params={"view": "to_review", "min_score": 65})).json()[
        "facets"
    ]
    assert (narrowed["sure"], narrowed["provisional"]) == (2, 2)
    assert (await api.get("/api/offers", params={"basis": "autre"})).status_code == 422


async def test_distance_filter_and_counts(api: AsyncClient, runtime: Runtime) -> None:
    """Filtre « Distance depuis… » (issue #468) : à vol d'oiseau depuis la commune des
    coordonnées ; une offre sans lieu reconnu va dans « Lieu non précisé », avec son nombre, et
    n'est jamais exclue sans le dire. Le choix actif égale « Afficher n offres »."""
    # Sans domicile : pas de groupe, et un choix de km ne retire rien.
    alone = (await api.get("/api/offers", params={"view": "to_review"})).json()
    assert alone["facets"]["distances"] == [] and alone["facets"]["distance_from"] is None
    assert len(await titles(api, distance="15")) == alone["total"]
    for n, place in enumerate(
        ("1020 Renens VD", "Morges, VD", "Yverdon-les-Bains", "Fribourg", "Neuchâtel / Berne"), 10
    ):
        await add(runtime, n, f"Offre {place}", ["jobup"], location=place)
    async with runtime.sessionmaker.begin() as session:
        session.add(Setting(key="identity_postcode", value="1020"))
        session.add(Setting(key="identity_city", value="Renens"))

    def distances(body: dict[str, Any]) -> dict[str, int]:
        return {f["value"]: f["count"] for f in body["facets"]["distances"]}

    body = (await api.get("/api/offers", params={"view": "to_review"})).json()
    assert body["facets"]["distance_from"] == "Renens"
    # 3 offres du départ sans lieu, plus « Neuchâtel / Berne » (deux lieux : on ne choisit pas).
    expected = {"all": 8, "15": 2, "30": 3, "50": 3, "unknown": 4}
    assert distances(body) == expected
    assert await titles(api, distance="15") == ["Offre Morges, VD", "Offre 1020 Renens VD"]
    for choice, count in expected.items():
        params = {"view": "to_review", **({} if choice == "all" else {"distance": choice})}
        chosen = (await api.get("/api/offers", params=params)).json()
        assert chosen["total"] == count
        assert distances(chosen) == expected
    unknown = await titles(api, distance="unknown")
    assert "Offre Neuchâtel / Berne" in unknown and "Administrateur réseau" in unknown
    # Les autres filtres comptent : en Vaud (canton posé sur les offres du départ seulement).
    vaud = (await api.get("/api/offers", params={"view": "to_review", "cantons": "VD"})).json()
    assert distances(vaud)["all"] == vaud["total"]


async def test_unknown_distance_is_refused_not_silently_empty(api: AsyncClient) -> None:
    """Une distance hors des choix ne vide jamais la liste sans le dire : le serveur la refuse."""
    assert (await api.get("/api/offers", params={"distance": "20"})).status_code == 422
