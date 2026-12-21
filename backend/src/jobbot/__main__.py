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
reparer-titres  offres abîmées par l'encodage (« â€\u201c ») : à blanc, nombre par compte et
             5 exemples ; --appliquer les répare (sauvegarde de moins de 24 h)
logos --clean-generic  retire les logos génériques (--essai : liste sans rien retirer)
mesure-notes-courtes  coût et qualité des notes courtes (score-v9) ; --lancer appelle l'IA
mesure-pourquoi  coût de la ligne « Pourquoi » du CV (cv-v2), 5 CV fictifs ; --lancer appelle l'IA
"""

import argparse
import sys

from jobbot.cli.alertes import (
    cmd_anonymize_sample,
    cmd_empty_alerts,
    cmd_imap_sample,
    cmd_reparse,
)
from jobbot.cli.comptes import (
    cmd_getemall_tester,
    cmd_set_password,
)
from jobbot.cli.mesures import (
    cmd_mesure_notes_courtes,
    cmd_mesure_pourquoi,
    cmd_score_compare,
)
from jobbot.cli.offres import (
    cmd_logos,
    cmd_noter_offres_manuelles,
    cmd_premieres_offres_web,
    cmd_rattraper_notes,
    cmd_reparer_titres,
)
from jobbot.cli.sauvegarde import (
    cmd_backup,
    cmd_maintenance,
    cmd_restore,
)
from jobbot.cli.serveur import (
    cmd_api,
    cmd_check,
    cmd_demo_seed,
    cmd_migrate,
    cmd_openapi,
    cmd_run_job,
    cmd_worker,
)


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
    titles = sub.add_parser("reparer-titres", help="offres abîmées par l'encodage (#1271)")
    titles.add_argument(
        "--appliquer",
        action="store_true",
        help="écrit la réparation ; sans cette option, rien n'est écrit",
    )
    titles.set_defaults(func=cmd_reparer_titres)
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
