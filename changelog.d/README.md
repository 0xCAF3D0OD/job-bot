# Une version, un fichier

Chaque PR dépose ici un fragment **sans numéro**, `<sujet>.md` (minuscules, chiffres et tirets, par exemple
`boutons-segmentes.md`) :

- la première ligne : le contenu de la version, en une phrase (sans « | ») ;
- une ligne facultative `État : …` quand la version n'est pas simplement « livrée » : livrée en partie, en pause,
  ou livrée avec une réserve à connaître.

Par exemple, `changelog.d/collecte-indeed.md` :

```
La collecte des offres d'Indeed, à côté de jobup
État : livrée (analyseur Indeed) ; Job-Room en pause, sans analyseur dédié
```

Sans ligne `État`, la version est « livrée ».

Le numéro suit l'ordre des fusions : à chaque assemblage, `scripts/changelog.py` donne à chaque fragment le numéro
qui suit le dernier `X.Y.Z.md`, dans l'ordre où main a reçu les fragments (l'historique de git). Rien n'est renommé
et `CHANGELOG.md` n'est pas dans git (décision de Kevin du 8.12, `docs/decisions/archive/2026-12-08-assemblage-hors-main.md`) :
il est assemblé par `make changelog`, par les images du serveur, et sur la branche « assemblage ». Deux PR ne prennent
donc jamais le même numéro, et aucune ne touche un fichier partagé.

Ne crée pas de fichier `X.Y.Z.md` (la CI le refuse) et n'ajoute pas `CHANGELOG.md` à git. En local : `make changelog` pour
voir l'assemblage, `make changelog-check` pour vérifier les fichiers.
