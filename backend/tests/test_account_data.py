"""Tes données (docs/65 §6) : l'export ne contient que le compte, la suppression efface tout,
les mentions de l'exploitant sont publiques et ne se changent que par lui."""

import importlib
import io
import json
import zipfile
from collections.abc import AsyncIterator
from datetime import UTC, datetime
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text

from jobbot import accounts, backup
from jobbot.api.app import create_app
from jobbot.auth import passwords
from jobbot.db.models import Application, Document, Draft, Offer, Search, User
from jobbot.runtime import Runtime

from .conftest import make_settings

PASSWORD = "un-mot-de-passe-solide"
NOW = datetime(2026, 10, 16, 9, tzinfo=UTC)


@pytest.fixture
async def secured(tmp_path: Path) -> AsyncIterator[Runtime]:
    runtime = Runtime.create(
        make_settings(
            auth_enabled=True, storage_path=tmp_path, backup_path=tmp_path / "sauvegardes"
        )
    )
    yield runtime
    async with runtime.engine.begin() as conn:
        await conn.execute(text("DELETE FROM users WHERE username = 'camille-donnees'"))
        await conn.execute(text("DELETE FROM offers WHERE fingerprint LIKE 'donnees-%'"))
        await conn.execute(text("DELETE FROM platform_settings"))
    await runtime.dispose()


async def seed(runtime: Runtime, account: int, marker: str) -> None:
    key = f"accounts/{account}/documents/cv.txt"
    runtime.storage.put(key, f"CV {marker}".encode())
    runtime.storage.put(f"accounts/{account}/emails/a.eml", f"Subject: {marker}".encode())
    with accounts.use(account):
        async with runtime.sessionmaker.begin() as session:
            offer = Offer(
                fingerprint=f"donnees-{marker}",
                title=f"Poste {marker}",
                first_seen_at=NOW,
                last_seen_at=NOW,
            )
            session.add(offer)
            await session.flush()
            for kind, version in (("letter", 1), ("letter", 2), ("cv", 1)):
                session.add(
                    Draft(
                        offer_id=offer.id,
                        kind=kind,
                        version=version,
                        language="fr",
                        content={"marker": marker},
                    )
                )
            session.add(
                Document(
                    filename=f"CV {marker}.txt",
                    doc_type="txt",
                    size=3,
                    sha256=marker.ljust(64, "0"),
                    storage_key=key,
                    text_status="ok",
                )
            )
            session.add(
                Search(
                    source="jobup",
                    message_id=f"<{marker}@x>",
                    received_at=NOW,
                    raw_key=f"accounts/{account}/emails/a.eml",
                    parse_status="empty",
                )
            )


async def guest(runtime: Runtime) -> int:
    async with runtime.sessionmaker.begin() as session:
        user = User(username="camille-donnees", password_hash=passwords.hash_password(PASSWORD))
        session.add(user)
        await session.flush()
        return user.id


def client(runtime: Runtime) -> AsyncClient:
    return AsyncClient(
        transport=ASGITransport(app=create_app(runtime.settings, runtime)),
        base_url="http://localhost",
    )


async def login(api: AsyncClient) -> None:
    done = await api.post(
        "/api/auth/login", json={"username": "camille-donnees", "password": PASSWORD}
    )
    assert done.status_code == 204


async def test_export_holds_only_the_account(secured: Runtime, account: int) -> None:
    camille = await guest(secured)
    await seed(secured, account, "SECRET-A")
    await seed(secured, camille, "CAMILLE")
    async with client(secured) as api:
        await login(api)
        summary = (await api.get("/api/account/data")).json()
        assert (summary["offers"], summary["documents"], summary["alert_emails"]) == (1, 1, 1)
        # Audit du 14.12, n° 40 : une offre avec deux versions de lettre compte pour une
        # lettre ; celles de Camille n'apparaissent pas.
        assert (summary["letters"], summary["adapted_cvs"]) == (1, 1)
        assert summary["can_delete"]
        exported = await api.post("/api/account/export", json={"password": PASSWORD})
    assert exported.headers["content-type"] == "application/zip"
    assert "jobA1-camille-donnees-" in exported.headers["content-disposition"]
    archive = zipfile.ZipFile(io.BytesIO(exported.content))
    names = archive.namelist()
    assert "LISEZ-MOI.txt" in names and "data/offers.json" in names
    everything = b"".join(archive.read(n) for n in names)
    assert b"CAMILLE" in everything and b"SECRET-A" not in everything
    offers = json.loads(archive.read("data/offers.json"))
    assert [o["title"] for o in offers] == ["Poste CAMILLE"] and "user_id" not in offers[0]
    document = next(n for n in names if n.startswith("documents/"))
    assert archive.read(document) == b"CV CAMILLE"
    assert [n for n in names if n.startswith("emails/")]
    # Complet (docs/69 §1) : le compte, ses sessions, les formations de ses profils ; jamais
    # l'empreinte du mot de passe ni celle d'un jeton.
    assert {"compte.json", "sessions.json", "data/trainings.json"} <= set(names)
    compte = json.loads(archive.read("compte.json"))
    assert compte["username"] == "camille-donnees" and "password_hash" not in compte
    sessions = json.loads(archive.read("sessions.json"))
    assert len(sessions) == 1 and "token_hash" not in sessions[0]
    assert b"scrypt$" not in everything and b"token_hash" not in everything


async def test_export_is_announced_and_limited(secured: Runtime, account: int) -> None:
    """Contre une session volée (docs/regles-securite-donnees.md X-1 à X-3) : chaque export est
    dans la cloche, sans rien des données ; le quatrième en 24 heures est refusé ; le mot de
    passe est exigé (X-1)."""
    camille = await guest(secured)
    await seed(secured, camille, "CAMILLE")
    async with client(secured) as api:
        await login(api)
        # Une session seule ne suffit pas : sans le bon mot de passe, rien ne sort (X-1).
        assert (await api.get("/api/account/export")).status_code == 405
        wrong = await api.post("/api/account/export", json={"password": "pas-le-bon"})
        assert wrong.status_code == 403 and "zip" not in wrong.headers["content-type"]
        for _ in range(3):
            done = await api.post("/api/account/export", json={"password": PASSWORD})
            assert done.status_code == 200 and done.headers["cache-control"] == "no-store"
        refused = await api.post("/api/account/export", json={"password": PASSWORD})
        assert refused.status_code == 429 and int(refused.headers["retry-after"]) > 0
        bell = (await api.get("/api/inbox")).json()
    exports = [n for n in bell["items"] if n["title"] == "Tes données ont été exportées"]
    assert len(exports) == 3
    assert all("CAMILLE" not in json.dumps(n) for n in exports)


async def test_guest_deletes_own_account(secured: Runtime, account: int) -> None:
    camille = await guest(secured)
    await seed(secured, camille, "CAMILLE")
    async with client(secured) as api:
        await login(api)
        wrong = await api.post("/api/account/delete", json={"password": "pas-le-bon"})
        assert wrong.status_code == 403
        done = await api.post("/api/account/delete", json={"password": PASSWORD})
        assert done.status_code == 204 and "Max-Age=0" in done.headers["set-cookie"]
        assert (await api.get("/api/offers")).status_code == 401
    assert not secured.storage.exists(f"accounts/{camille}/documents/cv.txt")
    async with secured.engine.begin() as conn:
        left = await conn.execute(text("select count(*) from users where id = :c"), {"c": camille})
        assert left.scalar() == 0
    # Notée avant d'être effacée : une restauration ne la fera pas revenir.
    assert camille in backup.deletions(secured.settings)


async def test_deletion_refused_when_it_cannot_be_noted(secured: Runtime) -> None:
    """Sans la note des suppressions, rien n'est effacé : sinon une restauration ferait
    revenir le compte (décision de Kevin du 2.12.2026)."""
    camille = await guest(secured)
    await seed(secured, camille, "CAMILLE")
    # Un fichier à la place du dossier des sauvegardes : la note ne peut pas s'écrire.
    secured.settings.backup_path.write_text("pas un dossier")
    async with client(secured) as api:
        await login(api)
        refused = await api.post("/api/account/delete", json={"password": PASSWORD})
        assert refused.status_code == 503
        assert "sauvegardes" not in refused.text
    assert secured.storage.exists(f"accounts/{camille}/documents/cv.txt")
    async with secured.engine.begin() as conn:
        left = await conn.execute(text("select count(*) from users where id = :c"), {"c": camille})
        assert left.scalar() == 1


async def test_delete_limits_wrong_passwords(secured: Runtime) -> None:
    """Comme à la connexion : après cinq mots de passe faux, il faut attendre (docs/69 §1)."""
    await guest(secured)
    async with client(secured) as api:
        await login(api)
        for _ in range(5):
            wrong = await api.post("/api/account/delete", json={"password": "pas-le-bon"})
            assert wrong.status_code == 403
        blocked = await api.post("/api/account/delete", json={"password": PASSWORD})
        assert blocked.status_code == 429 and "Retry-After" in blocked.headers


async def test_owner_cannot_delete_from_the_platform(runtime: Runtime) -> None:
    async with client(runtime) as api:
        refused = await api.post("/api/account/delete", json={"password": "x"})
        assert refused.status_code == 409
        assert not (await api.get("/api/account/data")).json()["can_delete"]


async def test_privacy_text_public_and_set_by_owner(runtime: Runtime, secured: Runtime) -> None:
    async with client(runtime) as owner:
        saved = await owner.put(
            "/api/privacy",
            json={
                "responsable_traitement": " Kevin, Lausanne · kevin@exemple.ch ",
                "contact_affiche": "aide@exemple.ch",
            },
        )
        assert saved.json() == {
            "responsable_traitement": "Kevin, Lausanne · kevin@exemple.ch",
            "contact_affiche": "aide@exemple.ch",
            "contact": "aide@exemple.ch",
            "guest_mailbox": False,
            "billing": False,
            "getemall": False,
        }
    await guest(secured)
    async with client(secured) as api:
        # Sans connexion : lisible.
        assert (await api.get("/api/privacy")).json()["responsable_traitement"].startswith("Kevin")
        await login(api)
        refused = await api.put("/api/privacy", json={"responsable_traitement": "autre"})
        assert refused.status_code == 403


@pytest.fixture
async def mentions(runtime: Runtime) -> AsyncIterator[Runtime]:
    yield runtime
    async with runtime.engine.begin() as conn:
        await conn.execute(text("DELETE FROM platform_settings"))


async def test_privacy_contact_falls_back_on_the_responsable(mentions: Runtime) -> None:
    """Contact affiché vide : l'aide et les liens reprennent le responsable du traitement."""
    async with client(mentions) as owner:
        saved = await owner.put(
            "/api/privacy",
            json={"responsable_traitement": "Kevin, Lausanne", "contact_affiche": " "},
        )
        assert saved.json()["contact_affiche"] is None
        assert saved.json()["contact"] == "Kevin, Lausanne"
        # Le contact peut aussi être omis.
        saved = await owner.put("/api/privacy", json={"responsable_traitement": "Kevin, Renens"})
        assert saved.json()["contact"] == "Kevin, Renens"


@pytest.mark.parametrize("body", [{"responsable_traitement": "   "}, {"contact_affiche": "aide"}])
async def test_privacy_responsable_required(mentions: Runtime, body: dict[str, str]) -> None:
    async with client(mentions) as owner:
        await owner.put("/api/privacy", json={"responsable_traitement": "Kevin, Lausanne"})
        assert (await owner.put("/api/privacy", json=body)).status_code == 422
        # Rien n'a changé.
        kept = (await owner.get("/api/privacy")).json()
        assert kept["responsable_traitement"] == "Kevin, Lausanne"


async def test_migration_copies_the_old_text_into_both_fields(mentions: Runtime) -> None:
    """0102 : le texte unique est recopié dans les deux clés ; relancée, la copie ne change rien."""
    migration = importlib.import_module("jobbot.db.migrations.versions.0102_responsable_traitement")
    async with mentions.engine.begin() as conn:
        await conn.execute(text("DELETE FROM platform_settings"))
        await conn.execute(
            text(
                "INSERT INTO platform_settings (key, value) "
                "VALUES ('privacy_contact', to_jsonb('Kevin, Renens · contact@exemple.ch'::text))"
            )
        )
        for statement in migration.COPY:
            await conn.execute(text(statement))
    async with client(mentions) as owner:
        copied = (await owner.get("/api/privacy")).json()
        assert copied["responsable_traitement"] == "Kevin, Renens · contact@exemple.ch"
        assert copied["contact_affiche"] == "Kevin, Renens · contact@exemple.ch"
        await owner.put(
            "/api/privacy", json={"responsable_traitement": "Kevin", "contact_affiche": "aide"}
        )
    async with mentions.engine.begin() as conn:
        for statement in migration.COPY:
            await conn.execute(text(statement))
    async with client(mentions) as owner:
        kept = (await owner.get("/api/privacy")).json()
        assert (kept["responsable_traitement"], kept["contact_affiche"]) == ("Kevin", "aide")
    async with mentions.engine.begin() as conn:
        await conn.execute(text("DELETE FROM platform_settings"))


async def test_debrief_in_export_and_gone_with_the_account(secured: Runtime, account: int) -> None:
    """« Faire le point » (0097) : ressenti, suite et notes sont dans l'export du compte, et partent
    avec lui (règles V-2, V-3 de docs/regles-securite-donnees.md)."""
    camille = await guest(secured)
    with accounts.use(camille):
        async with secured.sessionmaker.begin() as session:
            application = Application(
                company="Alpstack",
                job_title="DevOps Engineer",
                sent_at=NOW.date(),
                method="electronique",
                orp_month="2026-10",
                status="entretien",
                interview_at=NOW,
            )
            session.add(application)
            await session.flush()
            app_id = application.id
    async with client(secured) as api:
        await login(api)
        saved = await api.put(
            f"/api/applications/{app_id}/debrief",
            json={"feeling": "moyen", "next_step": "reponse", "notes": "NOTE-PRIVEE-CAMILLE"},
        )
        assert saved.status_code == 200
        exported = await api.post("/api/account/export", json={"password": PASSWORD})
        archive = zipfile.ZipFile(io.BytesIO(exported.content))
        interviews = json.loads(archive.read("data/interviews.json"))
        assert [(i["feeling"], i["next_step"], i["notes"]) for i in interviews] == [
            ("moyen", "reponse", "NOTE-PRIVEE-CAMILLE")
        ]
        assert (
            await api.post("/api/account/delete", json={"password": PASSWORD})
        ).status_code == 204
    async with secured.engine.begin() as conn:
        left = await conn.execute(
            text("select count(*) from interviews where user_id = :c"), {"c": camille}
        )
        assert left.scalar() == 0
