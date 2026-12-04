"""Alertes reçues : copie des e-mails, réanalyse, alertes sans offre, jeux anonymisés."""

import argparse
import asyncio
import sys
from datetime import UTC, datetime, timedelta

from jobbot.cli.commun import backup_age, cli_settings
from jobbot.core.plural import plural


def cmd_imap_sample(args: argparse.Namespace) -> int:
    from datetime import UTC, datetime

    from jobbot.mail.imap import ImapMailbox, MailboxError
    from jobbot.storage.base import create_storage

    settings = cli_settings()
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

    settings = cli_settings()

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


def cmd_empty_alerts(args: argparse.Namespace) -> int:
    """Les alertes reçues sans aucune offre lue, par site puis par compte (Kevin, 2.12, option 2 :
    une commande, sans écran ni migration). Un numéro de compte et des chiffres (C-3, R-1)."""
    from collections import Counter

    from jobbot.collect.service import empty_alerts
    from jobbot.runtime import Runtime

    settings = cli_settings()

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


def cmd_anonymize_sample(args: argparse.Namespace) -> int:
    from pathlib import Path

    from sqlalchemy import select

    from jobbot import accounts
    from jobbot.db.models import Search
    from jobbot.mail.anonymize import anonymize
    from jobbot.runtime import Runtime

    settings = cli_settings()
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
