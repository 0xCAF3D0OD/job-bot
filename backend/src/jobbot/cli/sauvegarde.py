"""Sauvegardes et maintenance (docs/82, docs/79)."""

import argparse
import asyncio
import sys
from datetime import UTC, datetime

from jobbot.cli.commun import cli_settings, size_label
from jobbot.core.plural import plural


def cmd_backup(args: argparse.Namespace) -> int:
    """Une sauvegarde tout de suite, ou la liste des sauvegardes (docs/82)."""
    from jobbot import backup
    from jobbot.runtime import Runtime
    from jobbot.worker.tasks.backup import save_now

    settings = cli_settings()
    if args.list:
        present = backup.saved(settings)
        if not present:
            print(f"Aucune sauvegarde dans {settings.backup_path}.")
        else:
            print(f"Dans {settings.backup_path} :")
        for item in present:
            print(f"{item.path.name}  {size_label(item.size)}")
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
    print(f"Sauvegarde faite : {made.path} ({size_label(made.size)}).")
    return 0


def cmd_restore(args: argparse.Namespace) -> int:
    """Essaie une sauvegarde dans une base à part (`--essai`), ou remet toute la plateforme à
    cette sauvegarde, pendant une maintenance complète (docs/82 §4)."""
    from pathlib import Path

    from jobbot import backup, maintenance
    from jobbot.db.schema import sync_role_passwords, upgrade
    from jobbot.runtime import Runtime
    from jobbot.worker.tasks.backup import write_status

    settings = cli_settings()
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

    settings = cli_settings()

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
