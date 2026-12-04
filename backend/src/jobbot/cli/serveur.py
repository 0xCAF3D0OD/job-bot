"""Lancer et vérifier : API, worker, migrations, tâches, configuration, schéma OpenAPI, démo."""

import argparse
import asyncio
import json
import sys

from jobbot.cli.commun import cli_settings
from jobbot.core.plural import plural
from jobbot.log import get_logger
from jobbot.settings import Settings


def cmd_api(_: argparse.Namespace) -> int:
    import uvicorn

    from jobbot.api.app import create_app

    settings = cli_settings()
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

    settings = cli_settings()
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

    settings = cli_settings()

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

    settings = cli_settings()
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

    settings = cli_settings()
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

    settings = cli_settings()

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
