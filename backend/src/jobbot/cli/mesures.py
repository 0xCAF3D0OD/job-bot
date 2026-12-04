"""Mesures sans rien écrire : comparaison de modèles, notes courtes, ligne « Pourquoi » du CV."""

import argparse
import asyncio
import sys

from jobbot.cli.commun import cli_settings
from jobbot.core.plural import plural


def cmd_score_compare(args: argparse.Namespace) -> int:
    """Compare la note d'un autre modèle à la note actuelle (docs/125 §9)."""
    from jobbot import accounts
    from jobbot.runtime import Runtime
    from jobbot.scoring.compare import compare
    from jobbot.scoring.scale import word

    settings = cli_settings()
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


def cmd_mesure_notes_courtes(args: argparse.Namespace) -> int:
    """Notes courtes (score-v9, Kevin 15.11) : sans --lancer, compte les offres et estime le coût ;
    avec --lancer, note de nouveau ces offres et compare. Rien n'est écrit en base."""
    from jobbot.runtime import Runtime
    from jobbot.scoring import short_notes

    settings = cli_settings()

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

    settings = cli_settings()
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
