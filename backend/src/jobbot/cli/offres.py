"""Offres : rattrapage des notes, offres ajoutées à la main, logos, recherche web des premières
offres."""

import argparse
import asyncio
import sys
from datetime import UTC, datetime

from jobbot.cli.commun import cli_settings
from jobbot.core.plural import plural


def cmd_rattraper_notes(args: argparse.Namespace) -> int:
    """Offres jamais notées d'avant A2 (13 novembre) : le nombre et le coût, puis, sur
    `--lancer`, la note par la tâche des 10 minutes. Rien n'est noté sans `--lancer`."""
    from decimal import Decimal

    from jobbot.runtime import Runtime
    from jobbot.scoring import backlog

    settings = cli_settings()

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

    settings = cli_settings()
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


def cmd_logos(args: argparse.Namespace) -> int:
    """Retire les images génériques prises pour des logos (docs/14 §4)."""
    from jobbot.logos.service import CleanResult, clean_generic
    from jobbot.runtime import Runtime

    if not args.clean_generic:
        print("Rien à faire : jobbot logos --clean-generic [--essai]", file=sys.stderr)
        return 1
    settings = cli_settings()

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

    from jobbot.collect import web_offers
    from jobbot.llm.client import Refused, client_factory
    from jobbot.llm.pricing import cost_usd

    settings = cli_settings()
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


def cmd_reparer_titres(args: argparse.Namespace) -> int:
    """Offres abîmées par l'encodage avant #1271 (Kevin, 21.12) : à blanc, le nombre par compte
    et 5 exemples avant/après ; `--appliquer` les répare, avec une sauvegarde de moins de 24 h."""
    from jobbot.cli.commun import backup_age
    from jobbot.collect.reparer_titres import repair_all
    from jobbot.runtime import Runtime
    from jobbot.worker.tasks.backup import read_status

    settings = cli_settings()

    async def run() -> int:
        runtime = Runtime.create(settings, "worker")
        try:
            if args.appliquer:
                last = backup_age(await read_status(runtime), datetime.now(UTC))
                if last is None:
                    print(
                        "Refusé : aucune sauvegarde de moins de 24 h. Lance d'abord "
                        "`jobbot backup`, puis relance.",
                        file=sys.stderr,
                    )
                    return 1
                print(f"Dernière sauvegarde : il y a {last}.")
            results = await repair_all(runtime, write=args.appliquer)
        finally:
            await runtime.dispose()
        # Un numéro de compte et des chiffres ; les exemples sont des titres d'offres, à
        # l'écran seulement, jamais dans un journal (R-1, J-1).
        for account, result in sorted(results.items()):
            if result.offers:
                print(f"compte {account} : {plural(result.offers, 'offre', 'offres')}")
        total = sum(r.offers for r in results.values())
        examples = [e for r in results.values() for e in r.examples]
        if examples:
            print("Exemples (avant → après) :")
            for before, after in examples:
                print(f"  {before!r} → {after!r}")
        if args.appliquer:
            print(f"Total : {plural(total, 'offre réparée', 'offres réparées')}.")
        else:
            print(f"Total : {plural(total, 'offre à réparer', 'offres à réparer')}.")
        if not args.appliquer:
            print("Rien n'est écrit ; relance avec --appliquer.")
        return 0

    return asyncio.run(run())
