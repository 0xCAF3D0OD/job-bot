"""Point d'entrée unique : `jobbot <commande>`.

api          API HTTP (permanent)
worker       file de tâches + tâches planifiées (permanent)
migrate      applique les migrations puis s'arrête
run-job NOM  exécute une tâche une fois ; code retour 0 (succès) ou 1 (échec)
check        valide la configuration et la connexion à la base
openapi      écrit le schéma OpenAPI de l'API sur la sortie standard (sans base)
imap-sample  copie les derniers e-mails de la boîte dans <stockage>/samples (lecture seule)
reparse      réanalyse les copies brutes stockées (après un analyseur nouveau ou corrigé) ;
             à l'essai sans --appliquer
alertes-sans-offre  alertes reçues sans offre lue, par site puis par compte (--jours, 14)
anonymize-sample ID…  fait des jeux de test anonymisés à partir d'alertes stockées
set-password crée le compte de connexion ou change son mot de passe (saisie masquée)
getemall-tester IDENTIFIANT  marque un compte testeur de Get'emAll (--retirer : l'inverse)
rattraper-notes  compte les offres jamais notées d'avant A2, et leur coût (--lancer : les noter)
noter-offres-manuelles  anciennes offres ajoutées à la main sans note : nombre et coût
             (--lancer : les noter)
logos --clean-generic  retire les logos génériques (--essai : liste sans rien retirer)
mesure-notes-courtes  coût et qualité des notes courtes (score-v9) ; --lancer appelle l'IA
mesure-pourquoi  coût de la ligne « Pourquoi » du CV (cv-v2), 5 CV fictifs ; --lancer appelle l'IA
"""

import argparse
import asyncio
import json
import sys
from datetime import UTC, datetime, timedelta

from jobbot.core.plural import plural
from jobbot.log import configure_logging, get_logger
from jobbot.settings import ConfigError, Settings, load_settings

EXIT_CONFIG_ERROR = 2


def _settings() -> Settings:
    try:
        settings = load_settings()
    except ConfigError as exc:
        print(f"Configuration invalide :\n{exc}", file=sys.stderr)
        raise SystemExit(EXIT_CONFIG_ERROR) from exc
    configure_logging(settings)
    return settings


def cmd_api(_: argparse.Namespace) -> int:
    import uvicorn

    from jobbot.api.app import create_app

    settings = _settings()
    uvicorn.run(
        create_app(settings),
        host=settings.api_host,
        port=settings.api_port,
        log_config=None,
        access_log=False,
        timeout_graceful_shutdown=20,
        proxy_headers=True,
        forwarded_allow_ips=settings.trusted_proxies,
    )
    return 0


def cmd_worker(_: argparse.Namespace) -> int:
    from jobbot.worker.app import run_worker

    settings = _settings()
    if settings.demo:
        # Démo publique (docs/72) : rien ne tourne en arrière-plan.
        print("Démo : pas de worker (JOBBOT_DEMO=true).", file=sys.stderr)
        return 1
    asyncio.run(run_worker(settings))
    return 0


def cmd_demo_seed(_: argparse.Namespace) -> int:
    from jobbot.demo import NotADemoDatabase
    from jobbot.demo.seed import seed
    from jobbot.runtime import Runtime

    settings = _settings()

    async def run() -> int:
        # Commande du propriétaire : elle remplace tous les comptes (docs/78 §3.1).
        runtime = Runtime.create(settings, "admin")
        try:
            return await seed(runtime)
        finally:
            await runtime.dispose()

    try:
        count = asyncio.run(run())
    except NotADemoDatabase as exc:
        print(f"Refusé : {exc}.", file=sys.stderr)
        return 1
    print(f"Démo remplie : {plural(count, 'candidature', 'candidatures')} fictives.")
    return 0


def cmd_migrate(_: argparse.Namespace) -> int:
    from jobbot.db.schema import head_revision, sync_role_passwords, upgrade

    settings = _settings()
    log = get_logger("jobbot.migrate")
    log.info("migrate_started", target=head_revision())
    upgrade(settings)
    for role in sync_role_passwords(settings):
        log.info("migrate_role_password_set", role=role)
    log.info("migrate_finished", revision=head_revision())
    return 0


def cmd_run_job(args: argparse.Namespace) -> int:
    from jobbot.runtime import Runtime
    from jobbot.worker import tasks as _tasks  # noqa: F401  (enregistre les tâches)
    from jobbot.worker.jobs import JOBS, execute

    settings = _settings()
    if args.name not in JOBS:
        print(f"Tâche inconnue : {args.name}. Tâches : {', '.join(sorted(JOBS))}", file=sys.stderr)
        return 1

    async def run() -> bool:
        # Une tâche du worker, lancée à la main : avec l'accès du worker (docs/78 §3.1).
        runtime = Runtime.create(settings, "worker")
        try:
            return await execute(runtime, args.name)
        except Exception:
            return False
        finally:
            await runtime.dispose()

    return 0 if asyncio.run(run()) else 1


def cmd_check(_: argparse.Namespace) -> int:
    from jobbot.health import check_database
    from jobbot.runtime import Runtime

    settings = _settings()

    async def run() -> int:
        runtime = Runtime.create(settings)
        try:
            check = await check_database(runtime.engine)
        finally:
            await runtime.dispose()
        print(f"configuration : ok (env={settings.env.value})")
        if not check.ok:
            print(f"base de données : injoignable ({check.error})")
            return 1
        state = "à jour" if check.up_to_date else f"à migrer (attendu {check.head})"
        print(f"base de données : ok, migration {check.revision} {state}")
        return 0 if check.up_to_date else 1

    return asyncio.run(run())


def cmd_openapi(_: argparse.Namespace) -> int:
    from jobbot.api.app import create_app

    # Aucune connexion n'est ouverte : l'URL ne sert qu'à construire l'application.
    settings = Settings(database_url="postgresql+psycopg://openapi@localhost/openapi")
    print(json.dumps(create_app(settings).openapi(), indent=2, ensure_ascii=False))
    return 0


def cmd_imap_sample(args: argparse.Namespace) -> int:
    from datetime import UTC, datetime, timedelta

    from jobbot.mail.imap import ImapMailbox, MailboxError
    from jobbot.storage.base import create_storage

    settings = _settings()
    if not settings.imap_configured:
        print(
            "Collecte non configurée : JOBBOT_IMAP_USER et JOBBOT_IMAP_PASSWORD.", file=sys.stderr
        )
        return 1
    since = (datetime.now(UTC) - timedelta(days=settings.imap_backfill_days)).date()
    try:
        emails = ImapMailbox.from_settings(settings).fetch_since(
            since, limit=args.limit, skip_message_ids=lambda _: set(), newest_first=True
        )
    except MailboxError as exc:
        print(f"Erreur IMAP : {exc}", file=sys.stderr)
        return 1
    storage = create_storage(settings)
    for email in emails:
        storage.put(f"samples/{email.uid:08d}.eml", email.raw)
    copied = plural(len(emails), "e-mail copié", "e-mails copiés")
    print(f"{copied} dans {settings.storage_path / 'samples'}")
    return 0


def cmd_reparse(args: argparse.Namespace) -> int:
    from jobbot import accounts
    from jobbot.collect.service import reparse_all
    from jobbot.db.models import ParseStatus
    from jobbot.runtime import Runtime
    from jobbot.worker import tasks as _tasks  # noqa: F401  (enregistre les tâches)
    from jobbot.worker.jobs import execute
    from jobbot.worker.tasks.backup import read_status
    from jobbot.worker.tasks.filter import FILTER_JOB

    settings = _settings()

    async def run() -> int:
        # Comme la collecte, avec l'accès du worker (docs/78 §3.1), dans chaque compte : les
        # e-mails des invités sont rangés dans leur propre compte.
        runtime = Runtime.create(settings, "worker")
        try:
            if args.appliquer:
                # Écrire dans tous les comptes : seulement avec une sauvegarde de moins de 24 h
                # (Kevin, 2.12), pour pouvoir revenir en arrière.
                last = backup_age(await read_status(runtime), datetime.now(UTC))
                if last is None:
                    print(
                        "Refusé : aucune sauvegarde de moins de 24 h. Lance d'abord une "
                        "sauvegarde (Réglages, Administration), puis relance.",
                        file=sys.stderr,
                    )
                    return 1
                print(f"Dernière sauvegarde : il y a {last}.")
            status = ParseStatus.UNRECOGNIZED if args.unrecognized else None
            results = await reparse_all(
                runtime,
                source=args.source or None,
                parse_status=status,
                dry_run=not args.appliquer,
            )
            # Un numéro de compte et des chiffres, jamais d'adresse ni de nom (R-1, J-1).
            for account, result in sorted(results.items()):
                if not result.updated:
                    continue
                print(
                    f"compte {account} : "
                    f"{plural(result.updated, 'alerte relue', 'alertes relues')}, "
                    f"{plural(result.found, 'offre trouvée', 'offres trouvées')}, "
                    f"{plural(result.already, 'déjà présente', 'déjà présentes')}, "
                    f"{plural(result.corrected, 'à corriger', 'à corriger')}"
                )
            updated = sum(r.updated for r in results.values())
            examined = sum(r.examined for r in results.values())
            missing = sum(r.missing_raw for r in results.values())
            if not args.appliquer:
                print(
                    f"Essai : {updated} sur {plural(examined, 'alerte', 'alertes')} à relire, "
                    f"{plural(missing, 'copie manquante', 'copies manquantes')}. "
                    "Rien n'est écrit ; relance avec --appliquer."
                )
                return 0
            # Les nouvelles offres passent par le filtre de leur compte, comme après une
            # collecte ; la lecture des pages et la note suivent aux tâches planifiées.
            touched = sorted(a for a, r in results.items() if r.new_offers)
            for account in touched:
                with accounts.use(account):
                    await execute(runtime, FILTER_JOB)
            new = sum(r.new_offers for r in results.values())
            corrected = sum(r.corrected for r in results.values())
            print(
                f"Appliqué : {plural(updated, 'alerte relue', 'alertes relues')}, "
                f"{plural(new, 'nouvelle offre', 'nouvelles offres')}, "
                f"{plural(corrected, 'offre corrigée', 'offres corrigées')}, "
                f"{plural(len(touched), 'compte filtré', 'comptes filtrés')}, "
                f"{plural(missing, 'copie manquante', 'copies manquantes')}."
            )
        finally:
            await runtime.dispose()
        return 0

    return asyncio.run(run())


def backup_age(status: dict[str, object], now: datetime) -> str | None:
    """L'âge de la dernière sauvegarde réussie, en clair (« 3 h »), si elle a moins de 24 h."""
    from jobbot import backup

    last = backup._when(status.get("last_at"))
    if last is None or now - last > timedelta(hours=24):
        return None
    hours = int((now - last).total_seconds() // 3600)
    return f"{hours} h" if hours else "moins d'une heure"


def cmd_empty_alerts(args: argparse.Namespace) -> int:
    """Les alertes reçues sans aucune offre lue, par site puis par compte (Kevin, 2.12, option 2 :
    une commande, sans écran ni migration). Un numéro de compte et des chiffres (C-3, R-1)."""
    from collections import Counter

    from jobbot.collect.service import empty_alerts
    from jobbot.runtime import Runtime

    settings = _settings()

    async def run() -> dict[int, dict[str, int]]:
        runtime = Runtime.create(settings, "worker")
        try:
            return await empty_alerts(runtime, args.jours)
        finally:
            await runtime.dispose()

    counts = asyncio.run(run())
    if not counts:
        print(f"Aucune alerte reçue sans offre lue ces {args.jours} derniers jours.")
        return 0
    by_site: Counter[str] = Counter()
    for sites in counts.values():
        by_site.update(sites)
    print(f"Alertes reçues sans offre lue, {args.jours} derniers jours :")
    for site, count in sorted(by_site.items()):
        print(f"  {site} : {count}")
    print("Par compte :")
    for account, sites in sorted(counts.items()):
        detail = ", ".join(f"{site} {count}" for site, count in sorted(sites.items()))
        print(f"  compte {account} : {detail}")
    return 0


def cmd_score_compare(args: argparse.Namespace) -> int:
    """Compare la note d'un autre modèle à la note actuelle (docs/125 §9)."""
    from jobbot import accounts
    from jobbot.runtime import Runtime
    from jobbot.scoring.compare import compare
    from jobbot.scoring.scale import word

    settings = _settings()
    if not settings.llm_configured:
        print("IA non configurée : JOBBOT_ANTHROPIC_API_KEY manque.")
        return 1

    async def run() -> int:
        runtime = Runtime.create(settings)
        try:
            await accounts.act_as_owner(runtime.sessionmaker)
            rows = await compare(runtime, args.model, args.limit)
        finally:
            await runtime.dispose()
        done = [r for r in rows if r.other is not None]
        for r in rows:
            other = "refusé" if r.other is None else f"{r.other:>3} {word(r.other)}"
            print(f"{r.current:>3} {word(r.current):<12} → {other:<18} {r.title[:50]}")
        if not done:
            print("Aucune offre notée à comparer.")
            return 0
        gap = sum(abs(r.current - (r.other or 0)) for r in done) / len(done)
        same = sum(word(r.current) == word(r.other or 0) for r in done) / len(done)
        now = [r.current_usd for r in done if r.current_usd is not None]
        then = [r.other_usd for r in done if r.other_usd is not None]
        print(f"\n{len(done)} offres · écart moyen {gap:.1f} points · même mot {same:.0%}")
        if now and then:
            print(
                f"coût moyen par offre : {sum(now) / len(now):.4f} $ ({settings.score_model}) "
                f"→ {sum(then) / len(then):.4f} $ ({args.model})"
            )
        return 0

    return asyncio.run(run())


def cmd_anonymize_sample(args: argparse.Namespace) -> int:
    from pathlib import Path

    from sqlalchemy import select

    from jobbot import accounts
    from jobbot.db.models import Search
    from jobbot.mail.anonymize import anonymize
    from jobbot.runtime import Runtime

    settings = _settings()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)

    async def run() -> int:
        runtime = Runtime.create(settings)
        try:
            await accounts.act_as_owner(runtime.sessionmaker)
            async with runtime.sessionmaker() as session:
                rows = list(await session.scalars(select(Search).where(Search.id.in_(args.ids))))
        finally:
            await runtime.dispose()
        for index, search in enumerate(sorted(rows, key=lambda s: s.id), start=1):
            target = out / f"{search.source}-{index}.eml"
            target.write_bytes(anonymize(runtime.storage.get(search.raw_key), index=index))
            print(f"alerte {search.id} → {target}")
        print("À relire avant tout commit : le dépôt est public.")
        return 0

    return asyncio.run(run())


def _size(size: int) -> str:
    return f"{size / 1_000_000:.1f} Mo" if size >= 1_000_000 else f"{max(1, round(size / 1000))} Ko"


def cmd_rattraper_notes(args: argparse.Namespace) -> int:
    """Offres jamais notées d'avant A2 (13 novembre) : le nombre et le coût, puis, sur
    `--lancer`, la note par la tâche des 10 minutes. Rien n'est noté sans `--lancer`."""
    from decimal import Decimal

    from jobbot.runtime import Runtime
    from jobbot.scoring import backlog

    settings = _settings()

    async def run() -> int:
        runtime = Runtime.create(settings, "admin")
        try:
            found = await backlog.count(runtime)
            if args.compte is not None:
                found = [b for b in found if b.account == args.compte]
            if not found:
                print("Aucune offre à rattraper.")
                return 0
            print("compte  offres  sans texte  appels IA  coût estimé")
            for b in found:
                calls = b.offers - b.without_text
                counts = f"{b.account:>6}  {b.offers:>6}  {b.without_text:>10}  {calls:>9}"
                print(f"{counts}  CHF {b.cost_chf}")
            total = sum((b.cost_chf for b in found), start=Decimal(0))
            print(f"Total estimé : CHF {total}")
            if not args.lancer:
                print("Rien n'est lancé. Ajoute --lancer pour les noter (tâche des 10 minutes).")
                return 0
            released = await backlog.release(runtime, args.compte)
            print(f"{released} offres rendues à la tâche de notation.")
            return 0
        finally:
            await runtime.dispose()

    return asyncio.run(run())


def cmd_noter_offres_manuelles(args: argparse.Namespace) -> int:
    """Anciennes offres ajoutées à la main et jamais notées (dont la 726) : le nombre et le
    coût estimé par compte, puis, sur `--lancer`, la note, avec le bilan à la fin (notées, en
    échec, jetons). Idempotente : une offre notée n'est plus reprise."""
    from decimal import Decimal

    from jobbot.runtime import Runtime
    from jobbot.scoring import manual_backlog

    settings = _settings()
    if args.lancer and not settings.llm_configured:
        print("IA non configurée (JOBBOT_ANTHROPIC_API_KEY).", file=sys.stderr)
        return 1

    async def run() -> int:
        # Comme une tâche du worker : un passage par compte (docs/78 §3.1).
        runtime = Runtime.create(settings, "worker")
        try:
            found = await manual_backlog.count(runtime, args.compte)
            if not found:
                print("Aucune offre ajoutée à la main sans note.")
                return 0
            print("compte  offres  coût estimé")
            for item in found:
                print(f"{item.account:>6}  {item.offers:>6}  CHF {item.cost_chf}")
            total = sum((item.cost_chf for item in found), start=Decimal(0))
            offers = sum(item.offers for item in found)
            print(f"Total : {plural(offers, 'offre', 'offres')}, CHF {total} estimés.")
            if not args.lancer:
                print("Rien n'est lancé. Ajoute --lancer pour les noter.")
                return 0
            done = await manual_backlog.score_all(runtime, args.compte)
            print(
                f"{plural(done.scored, 'offre notée', 'offres notées')}, "
                f"{done.failed} en échec, {done.skipped} non traitées ; "
                f"jetons : {done.input_tokens} en entrée, {done.output_tokens} en sortie "
                f"(CHF {done.cost_chf.quantize(Decimal('0.01'))})."
            )
            if done.budget_reached or done.limit_reached:
                print("Plafond du mois ou limite de la formule atteint : relance plus tard.")
            return 0
        finally:
            await runtime.dispose()

    return asyncio.run(run())


def cmd_backup(args: argparse.Namespace) -> int:
    """Une sauvegarde tout de suite, ou la liste des sauvegardes (docs/82)."""
    from jobbot import backup
    from jobbot.runtime import Runtime
    from jobbot.worker.tasks.backup import save_now

    settings = _settings()
    if args.list:
        present = backup.saved(settings)
        if not present:
            print(f"Aucune sauvegarde dans {settings.backup_path}.")
        else:
            print(f"Dans {settings.backup_path} :")
        for item in present:
            print(f"{item.path.name}  {_size(item.size)}")
        return 0

    async def run() -> backup.Saved:
        runtime = Runtime.create(settings, "admin")
        try:
            return await save_now(runtime)
        finally:
            await runtime.dispose()

    try:
        made = asyncio.run(run())
    except backup.BackupError as exc:
        print(f"Sauvegarde impossible : {exc}.", file=sys.stderr)
        return 1
    print(f"Sauvegarde faite : {made.path} ({_size(made.size)}).")
    return 0


def cmd_restore(args: argparse.Namespace) -> int:
    """Essaie une sauvegarde dans une base à part (`--essai`), ou remet toute la plateforme à
    cette sauvegarde, pendant une maintenance complète (docs/82 §4)."""
    from datetime import UTC, datetime
    from pathlib import Path

    from jobbot import backup, maintenance
    from jobbot.db.schema import sync_role_passwords, upgrade
    from jobbot.runtime import Runtime
    from jobbot.worker.tasks.backup import write_status

    settings = _settings()
    path = Path(args.file).expanduser()
    if not path.is_file():
        # Le seul nom, tel que `jobbot backup --list` l'affiche : cherché dans le dossier des
        # sauvegardes (docs/82, 0.66.1).
        path = settings.backup_path / args.file
    if not path.is_file():
        print(
            f"Fichier introuvable : {args.file}, ni ici ni dans {settings.backup_path}. "
            "« jobbot backup --list » donne les noms.",
            file=sys.stderr,
        )
        return 1

    async def with_runtime(work: object) -> object:
        runtime = Runtime.create(settings, "admin")
        try:
            return await work(runtime)  # type: ignore[operator]
        finally:
            await runtime.dispose()

    async def upkeep(runtime: Runtime, on: bool) -> None:
        async with runtime.sessionmaker.begin() as session:
            if on:
                await maintenance.announce(session, "Restauration d'une sauvegarde")
            else:
                await maintenance.lift(session)

    try:
        if args.essai:
            result = backup.restore_test(settings, path)
            asyncio.run(
                with_runtime(
                    lambda rt: write_status(
                        rt, test_at=datetime.now(UTC).isoformat(), test_ok=True, test_error=None
                    )
                )
            )
            print(
                f"Essai réussi : {plural(result['tables'], 'table', 'tables')}, "
                f"{plural(result['rows'], 'ligne', 'lignes')}, "
                f"{plural(result['files'], 'fichier', 'fichiers')}. Rien n'a été touché."
            )
            return 0
        print(f"Toute la plateforme va revenir à la sauvegarde {path.name} :")
        print(
            "ce qui a changé depuis sera perdu (une sauvegarde de l'état actuel est faite avant)."
        )
        if input("Écris « restaurer » pour continuer : ").strip() != "restaurer":
            print("Rien n'est changé.")
            return 1
        asyncio.run(with_runtime(lambda rt: upkeep(rt, True)))
        print("Maintenance annoncée. Essai de la sauvegarde…")
        backup.restore_test(settings, path)
        before = backup.make_backup(settings, label="avant-restauration")
        print(f"État actuel sauvegardé : {before.path.name}. Restauration…")
        backup.restore(settings, path)
        asyncio.run(with_runtime(lambda rt: upkeep(rt, True)))
        upgrade(settings)
        sync_role_passwords(settings)
        asyncio.run(with_runtime(lambda rt: upkeep(rt, False)))
    except backup.BackupError as exc:
        print(f"Restauration impossible : {exc}.", file=sys.stderr)
        if not args.essai:
            print(
                "Si la maintenance est restée annoncée : jobbot maintenance off.", file=sys.stderr
            )
        return 1
    print("Restauration faite, maintenance levée. Redémarre l'API et le worker (make dev).")
    return 0


def cmd_maintenance(args: argparse.Namespace) -> int:
    """Annonce ou lève une maintenance (docs/79) : entre les deux, l'API répond « en
    maintenance » à tous, sauf à l'exploitant."""
    from jobbot import maintenance
    from jobbot.runtime import Runtime

    settings = _settings()

    async def run() -> dict[str, object] | None:
        runtime = Runtime.create(settings, "admin")
        try:
            async with runtime.sessionmaker.begin() as session:
                if args.action == "on":
                    await maintenance.announce(
                        session, " ".join(args.message), "lecture" if args.lecture else "complete"
                    )
                elif args.action == "off":
                    await maintenance.lift(session)
                return await maintenance.announced(session)
        finally:
            await runtime.dispose()

    found = asyncio.run(run())
    if found is None:
        print("Pas de maintenance annoncée : la plateforme est ouverte.")
    else:
        message = found.get("message")
        reading = found.get("mode") == "lecture"
        print(
            (
                "Maintenance annoncée en lecture seule : les invités consultent, toi seul "
                "enregistres"
                if reading
                else "Maintenance annoncée : seuls toi et les commandes passent"
            )
            + (f" ; message : « {message} »" if message else "")
            + f" (dans les {maintenance.CACHE_S:.0f} s). Pour rouvrir : jobbot maintenance off."
        )
    return 0


def cmd_set_password(args: argparse.Namespace) -> int:
    """Le mot de passe est saisi au clavier, sans écho ; il n'apparaît ni à l'écran, ni dans
    l'historique du terminal, ni dans les journaux. Les sessions ouvertes sont fermées."""
    import getpass

    from sqlalchemy import func, select

    from jobbot import accounts
    from jobbot.auth import passwords, service
    from jobbot.db.models import User
    from jobbot.runtime import Runtime

    settings = _settings()

    async def existing_username() -> str:
        runtime = Runtime.create(settings, "admin")
        try:
            async with runtime.sessionmaker() as session:
                return await session.scalar(select(User.username).order_by(User.id)) or ""
        finally:
            await runtime.dispose()

    # Saisies au clavier hors de la boucle asynchrone.
    default = args.username or asyncio.run(existing_username())
    username = (input(f"Identifiant [{default}] : ") or default).strip()
    if not username:
        print("Identifiant vide : rien n'est changé.", file=sys.stderr)
        return 1
    password = getpass.getpass("Nouveau mot de passe : ")
    if problem := passwords.check_strength(password):
        print(f"Mot de passe refusé : {problem}.", file=sys.stderr)
        return 1
    if getpass.getpass("Encore une fois : ") != password:
        print("Les deux saisies diffèrent : rien n'est changé.", file=sys.stderr)
        return 1
    password_hash = passwords.hash_password(password)

    async def save() -> tuple[bool, int]:
        runtime = Runtime.create(settings, "admin")
        try:
            async with runtime.sessionmaker.begin() as session:
                user = await session.scalar(
                    select(User).where(func.lower(User.username) == username.lower())
                )
                if user is None:
                    # Le compte créé d'office (docs/65) prend l'identifiant choisi.
                    user = await session.scalar(
                        select(User).where(User.password_hash == accounts.UNUSABLE_PASSWORD)
                    )
                    adopted = user is not None
                    if user is not None:
                        user.username = username
                else:
                    adopted = False
                created = user is None or adopted
                if user is None:
                    user = User(username=username, password_hash=password_hash)
                    session.add(user)
                    await session.flush()
                else:
                    user.password_hash = password_hash
                    user.password_changed_at = func.now()
                return created, await service.end_all_sessions(session, user.id)
        finally:
            await runtime.dispose()

    created, closed = asyncio.run(save())
    what = "Compte créé" if created else "Mot de passe changé"
    print(f"{what} pour « {username} » ; {plural(closed, 'session fermée', 'sessions fermées')}.")
    return 0


def cmd_getemall_tester(args: argparse.Namespace) -> int:
    """Phase de test de Get'emAll (docs/140) : seuls les comptes marqués relient l'app. Retirer
    la marque coupe aussi la lecture du suivi (la base ne reconnaît plus le jeton)."""
    from sqlalchemy import func, select

    from jobbot.db.models import User
    from jobbot.runtime import Runtime

    settings = _settings()
    tester = not args.retirer

    async def save() -> bool:
        runtime = Runtime.create(settings, "admin")
        try:
            async with runtime.sessionmaker.begin() as session:
                user = await session.scalar(
                    select(User).where(func.lower(User.username) == args.username.lower())
                )
                if user is None:
                    return False
                user.getemall_tester = tester
                return True
        finally:
            await runtime.dispose()

    if not asyncio.run(save()):
        print(f"Aucun compte « {args.username} ».", file=sys.stderr)
        return 1
    what = "est maintenant testeur" if tester else "n'est plus testeur"
    print(f"« {args.username} » {what} de Get'emAll.")
    return 0


def cmd_logos(args: argparse.Namespace) -> int:
    """Retire les images génériques prises pour des logos (docs/14 §4)."""
    from jobbot.logos.service import CleanResult, clean_generic
    from jobbot.runtime import Runtime

    if not args.clean_generic:
        print("Rien à faire : jobbot logos --clean-generic [--essai]", file=sys.stderr)
        return 1
    settings = _settings()

    async def run() -> CleanResult:
        # Décode des images venues d'Internet : avec l'accès du worker, jamais le propriétaire.
        runtime = Runtime.create(settings, "worker")
        try:
            return await clean_generic(runtime, dry_run=args.essai)
        finally:
            await runtime.dispose()

    result = asyncio.run(run())
    for company, reason in result.removed:
        print(f"{company} : {reason}")
    verb = "à retirer" if args.essai else "retirés"
    print(f"{result.examined} logos examinés, {len(result.removed)} {verb}.")
    return 0


def cmd_premieres_offres_web(args: argparse.Namespace) -> int:
    """Essai de la recherche web des premières offres (docs/104) : affiche ce qu'elle trouve
    pour un métier et un lieu. Rien n'est enregistré, aucun compte n'est touché ; l'appel à
    l'IA est payé par la clé du serveur (environ 0,05 CHF)."""
    from datetime import UTC, datetime

    from jobbot.collect import web_offers
    from jobbot.llm.client import Refused, client_factory
    from jobbot.llm.pricing import cost_usd

    settings = _settings()
    if not settings.llm_configured:
        print("IA non configurée (JOBBOT_ANTHROPIC_API_KEY).", file=sys.stderr)
        return 1

    try:
        raw = asyncio.run(
            client_factory(settings).score(web_offers.request_params(args.metier, args.lieu))
        )
    except Refused:
        print("L'IA a refusé de répondre.", file=sys.stderr)
        return 1
    chosen = web_offers.select_offers(raw, datetime.now(UTC).date())
    offers = chosen.offers
    lieu = args.lieu or "Suisse romande"
    print(f"{args.metier} · {lieu} : {plural(len(offers), 'offre gardée', 'offres gardées')}")
    print(
        f"({plural(chosen.results, 'résultat rendu', 'résultats rendus')} par le moteur, "
        f"dont {chosen.dated} avec une date ; "
        f"{plural(chosen.too_old, 'offre écartée', 'offres écartées')} car de plus de 14 jours ; "
        f"{plural(chosen.undated, 'offre écartée', 'offres écartées')} sans date connue ; "
        f"{plural(raw.usage.web_searches, 'recherche', 'recherches')}, "
        f"{cost_usd(raw.model, raw.usage):.4f} USD)"
    )
    for number, offer in enumerate(offers, start=1):
        details = " · ".join(v for v in (offer.company, offer.location) if v)
        print(f"{number:>2}. {offer.title}" + (f" ({details})" if details else ""))
        print(f"    {offer.url}")
    for query in raw.web_queries:
        print(f"Recherche : {query}")
    if chosen.problem:
        print(f"\nRéponse de l'IA illisible : {chosen.problem}.")
    dropped = [v for v in chosen.verdicts if v.reason != web_offers.KEPT]
    if dropped:
        print(f"\nÉcartés ({len(dropped)}) :")
    for verdict in dropped:
        age = f" · {verdict.page_age}" if verdict.page_age else ""
        print(f"  - {verdict.reason} : {verdict.title or '(sans titre)'}{age}")
        print(f"    {verdict.url}")
    if not offers and chosen.note:
        note = chosen.note if len(chosen.note) <= 800 else chosen.note[:800] + "…"
        print(f"\nNote de l'IA : {note}")
    return 0


def cmd_mesure_notes_courtes(args: argparse.Namespace) -> int:
    """Notes courtes (score-v9, Kevin 15.11) : sans --lancer, compte les offres et estime le coût ;
    avec --lancer, note de nouveau ces offres et compare. Rien n'est écrit en base."""
    from jobbot.runtime import Runtime
    from jobbot.scoring import short_notes

    settings = _settings()

    async def run() -> int:
        runtime = Runtime.create(settings)
        try:
            profile, samples = await short_notes.gather(runtime)
            rate = await short_notes.chf_rate(runtime)
            usd = short_notes.estimate_usd(samples)
            print(
                f"{plural(len(samples), 'offre retenue', 'offres retenues')} (les "
                f"{short_notes.SAMPLE} dernières notées, toutes sources) · modèle "
                f"{settings.score_model}, effort {settings.llm_effort}"
            )
            print(f"Coût estimé : {usd:.4f} $ ({usd * rate:.4f} CHF), hors plafond mensuel.")
            if not args.lancer:
                print("Aucun appel à l'IA. Pour mesurer : jobbot mesure-notes-courtes --lancer")
                return 0
            if not settings.llm_configured:
                print("IA non configurée : JOBBOT_ANTHROPIC_API_KEY manque.", file=sys.stderr)
                return 1
            if not samples:
                return 0
            if not profile:
                print("Aucun bloc de profil actif : rien à noter.", file=sys.stderr)
                return 1
            results = await short_notes.measure(runtime, profile, samples)
        finally:
            await runtime.dispose()
        print()
        print("\n".join(short_notes.report(results, rate)))
        return 0

    return asyncio.run(run())


def cmd_mesure_pourquoi(args: argparse.Namespace) -> int:
    """Ligne « Pourquoi » (cv-v2, Kevin 16.11) : 5 CV fictifs préparés avec cv-v1 puis cv-v2 ;
    sans --lancer, aucun appel. Aucune donnée de compte, rien d'écrit, des chiffres seulement."""
    from jobbot.llm import cv_measure
    from jobbot.scoring.service import make_client

    settings = _settings()
    print(
        f"{len(cv_measure.CASES)} CV fictifs, 2 appels chacun · modèle {settings.llm_model}, "
        f"effort {settings.llm_writing_effort} · hors plafond mensuel"
    )
    if not args.lancer:
        print("Aucun appel à l'IA. Pour mesurer : jobbot mesure-pourquoi --lancer")
        return 0
    if not settings.llm_configured:
        print("IA non configurée : JOBBOT_ANTHROPIC_API_KEY manque.", file=sys.stderr)
        return 1
    rows = asyncio.run(
        cv_measure.measure(make_client(settings), settings.llm_model, settings.llm_writing_effort)
    )
    print("\n".join(cv_measure.report(rows)))
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="jobbot", description="jobA1")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("api", help="API HTTP").set_defaults(func=cmd_api)
    sub.add_parser("worker", help="file de tâches").set_defaults(func=cmd_worker)
    sub.add_parser("migrate", help="applique les migrations").set_defaults(func=cmd_migrate)
    run_job = sub.add_parser("run-job", help="exécute une tâche une fois")
    run_job.add_argument("name")
    run_job.set_defaults(func=cmd_run_job)
    sub.add_parser("check", help="vérifie configuration et base").set_defaults(func=cmd_check)
    sub.add_parser("openapi", help="schéma OpenAPI sur stdout").set_defaults(func=cmd_openapi)
    sample = sub.add_parser("imap-sample", help="copie des e-mails pour écrire les analyseurs")
    sample.add_argument("--limit", type=int, default=30)
    sample.set_defaults(func=cmd_imap_sample)
    empty = sub.add_parser(
        "alertes-sans-offre", help="alertes reçues sans offre lue, par site et par compte"
    )
    empty.add_argument("--jours", type=int, default=14, help="période, en jours (14 par défaut)")
    empty.set_defaults(func=cmd_empty_alerts)
    reparse = sub.add_parser("reparse", help="réanalyse les copies brutes stockées")
    reparse.add_argument("--source", help="identifiant du site (jobup, indeed, jobsch, linkedin…)")
    reparse.add_argument(
        "--unrecognized", action="store_true", help="seulement les alertes non reconnues"
    )
    reparse.add_argument(
        "--appliquer",
        action="store_true",
        help="écrit le résultat ; sans cette option, la relecture est à blanc (rien n'est écrit)",
    )
    reparse.set_defaults(func=cmd_reparse)
    compare_cmd = sub.add_parser(
        "score-compare", help="compare la note d'un autre modèle (docs/125), sans rien changer"
    )
    compare_cmd.add_argument("--model", default="claude-sonnet-5")
    compare_cmd.add_argument("--limit", type=int, default=20)
    compare_cmd.set_defaults(func=cmd_score_compare)
    short_cmd = sub.add_parser(
        "mesure-notes-courtes", help="notes courtes (score-v9) : coût et qualité, sans rien écrire"
    )
    short_cmd.add_argument(
        "--lancer", action="store_true", help="note les 20 offres avec le prompt suivant (payant)"
    )
    short_cmd.set_defaults(func=cmd_mesure_notes_courtes)
    why_cmd = sub.add_parser(
        "mesure-pourquoi", help="ligne « Pourquoi » du CV (cv-v2) : coût sur 5 CV fictifs"
    )
    why_cmd.add_argument(
        "--lancer", action="store_true", help="prépare les 5 CV avec cv-v1 et cv-v2 (payant)"
    )
    why_cmd.set_defaults(func=cmd_mesure_pourquoi)
    anon = sub.add_parser("anonymize-sample", help="jeux de test anonymisés")
    anon.add_argument("ids", nargs="+", type=int, help="identifiants d'alertes (journal)")
    anon.add_argument("--out", required=True, help="dossier de sortie")
    anon.set_defaults(func=cmd_anonymize_sample)
    sub.add_parser(
        "demo-seed", help="remplit une base de démo avec des données fictives (docs/72)"
    ).set_defaults(func=cmd_demo_seed)
    save = sub.add_parser("backup", help="une sauvegarde tout de suite (docs/82)")
    save.add_argument("--list", action="store_true", help="les sauvegardes présentes")
    save.set_defaults(func=cmd_backup)
    back = sub.add_parser("restore", help="essaie ou restaure une sauvegarde (docs/82)")
    back.add_argument(
        "file", help="le fichier .jobA1backup, ou son seul nom (dossier des sauvegardes)"
    )
    back.add_argument(
        "--essai", action="store_true", help="dans une base à part, sans rien toucher"
    )
    back.set_defaults(func=cmd_restore)
    upkeep = sub.add_parser("maintenance", help="annonce ou lève une maintenance (docs/79)")
    upkeep.add_argument("action", choices=["on", "off", "status"])
    upkeep.add_argument("message", nargs="*", help="message montré pendant la maintenance")
    upkeep.add_argument(
        "--lecture",
        action="store_true",
        help="les invités consultent encore, sans enregistrer (docs/80)",
    )
    upkeep.set_defaults(func=cmd_maintenance)
    password = sub.add_parser("set-password", help="compte de connexion (saisie masquée)")
    password.add_argument("--username", help="identifiant (par défaut : le compte existant)")
    password.set_defaults(func=cmd_set_password)
    tester = sub.add_parser("getemall-tester", help="testeur de Get'emAll (docs/140)")
    tester.add_argument("username", help="identifiant du compte")
    tester.add_argument("--retirer", action="store_true", help="retire la marque")
    tester.set_defaults(func=cmd_getemall_tester)
    catch_up = sub.add_parser("rattraper-notes", help="offres jamais notées d'avant A2")
    catch_up.add_argument("--lancer", action="store_true", help="les rendre à la notation")
    catch_up.add_argument("--compte", type=int, default=None, help="un seul compte")
    catch_up.set_defaults(func=cmd_rattraper_notes)
    manual = sub.add_parser(
        "noter-offres-manuelles", help="anciennes offres ajoutées à la main sans note"
    )
    manual.add_argument("--lancer", action="store_true", help="les noter")
    manual.add_argument("--compte", type=int, default=None, help="un seul compte")
    manual.set_defaults(func=cmd_noter_offres_manuelles)
    logos = sub.add_parser("logos", help="logos des entreprises (docs/14 §4)")
    logos.add_argument("--clean-generic", action="store_true", help="retire les images génériques")
    logos.add_argument("--essai", action="store_true", help="liste sans rien retirer")
    logos.set_defaults(func=cmd_logos)
    web = sub.add_parser(
        "premieres-offres-web", help="essai de la recherche web des premières offres (docs/104)"
    )
    web.add_argument("metier", help="le métier cherché, par exemple « électricien de montage »")
    web.add_argument("lieu", nargs="?", help="le lieu (par défaut : Suisse romande)")
    web.set_defaults(func=cmd_premieres_offres_web)
    args = parser.parse_args(argv)
    code: int = args.func(args)
    return code


if __name__ == "__main__":
    sys.exit(main())
