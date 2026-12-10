# Décisions de Kevin : où elles vont

Décision de Kevin du 9.12 : les décisions ne s'empilent pas. Pour travailler, on lit CLAUDE.md et les règles qu'il cite ; on n'a jamais besoin de lire ce dossier.

- **Décision prise, pas encore appliquée** : une ligne dans `a-appliquer.md`, avec sa date, l'écran concerné, la décision et ce qu'on attend. Pas de fichier à part.
- **Décision appliquée** : dans la PR qui l'applique, sa règle devient une ligne du document de règles concerné (CLAUDE.md, `docs/regles-ecrans.md`, `docs/regles-ui-ergonomie.md`, `docs/regles-securite-donnees.md`, `docs/regles-lettre.md`), sa ligne quitte `a-appliquer.md`, et son texte complet va dans `archive/AAAA-MM-JJ-HHMM-sujet.md`.
- **Décision qui en remplace une autre** : dans la même PR, la règle est réécrite (pas complétée) et l'ancienne décision reste dans l'archive, marquée remplacée dans `archive/README.md`.

Un fichier d'archive s'appelle `AAAA-MM-JJ-HHMM-sujet.md` : la date, l'heure de la décision si on la connaît (`AAAA-MM-JJ-sujet.md` sinon), puis le sujet en minuscules, chiffres et tirets. Sa première ligne est un titre `## …`, la suite est le texte de la décision (liste, tableau ou phrases). Par exemple :

```
## Bandeau pêche (Kevin, 15.11.2026, 19 h 07)

- Bandeau : pêche partout (#F3B08A, la teinte du PDF et de la planche PreparerMiseEnPage).
```

Les commentaires du code et des workflows qui citent `docs/decisions/<fichier>.md` désignent le fichier de même nom dans `archive/`.

`scripts/decisions.py` assemble l'historique `docs/mobile/DECISIONS.md` à partir de `archive/`, trié par date puis par heure, hors de git (`make decisions` en local, ou la branche « assemblage », tenue à jour par l'action `assemblage.yml` : [DECISIONS.md](https://github.com/0xCAF3D0OD/job-bot/blob/assemblage/docs/mobile/DECISIONS.md)). N'ajoute pas `docs/mobile/DECISIONS.md` à git (la CI le refuse). `make changelog-check` vérifie les noms et les titres des fichiers d'archive.
