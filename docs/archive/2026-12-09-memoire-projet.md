# Mémoire du projet : ce qui n'était écrit nulle part dans le dépôt

Relevé du 9.12.2026 : avant de réduire la mémoire du projet à une page, ce qu'elle seule contenait. Les règles et les décisions sont allées dans CLAUDE.md, docs/regles-ecrans.md et docs/decisions/a-appliquer.md (liste dans la PR). Restent ici les pièges de l'environnement et des notes qui ne sont pas des règles. On ne lit ce fichier que si une tâche bute sur l'un de ces points.

## Pièges de l'environnement

### Conteneur cloud

- Audits Python (`make audit-*`) : lancer avec `CHROME=/opt/pw-browsers/chromium`. Le Playwright Python attend `chromium_headless_shell-1255` : un lien symbolique vers `-1243` dans /opt/pw-browsers suffit.
- Worktree : copier `frontend/node_modules` par `cp -al` (un lien symbolique casse les polices dans vite).
- Un redémarrage du conteneur arrête Postgres, l'API (port 8200) et les vite. Relancer `service postgresql start`, puis l'API et les vite avec `setsid`. Lancer vite avec `JOBBOT_DEV_API_URL=http://127.0.0.1:8200`, sinon tout renvoie vers /connexion.
- Démo locale : pg_hba en `trust` ; `migrate` et `demo-seed` avec le rôle superutilisateur ; l'API tourne en `jobbot_app`. Lancer la démo en arrière-plan avec un long délai, sinon elle s'arrête au milieu des audits téléphone (plus de 10 min).
- Test d'affichage entre deux branches : supprimer la base `jobbot_e2e`, sinon « Can't locate revision ».
- `make test-affichage` (ports 8300 et 5300) laisse parfois tourner le vite de 5300, et le run suivant teste alors l'ancien worktree : `pkill -f "vite --strictPort --port 5300"` avant chaque run. Les mesures de poids-delta laissent des worktrees dans /tmp : `git worktree prune` si le disque est plein.
- Clone superficiel : `git fetch --unshallow` avant tout contrôle d'ascendance.
- `frontend/scripts/css-inutilise.mjs` ne mesure rien sur le serveur de dev : il lui faut un build servi (`vite preview` ou la démo Docker).
- Chromium sans écran réserve 15 px pour `scrollbar-gutter: stable`, même avec les barres masquées, ce qui casse la grille de 4.
- app.joba1.ch n'est pas joignable depuis le conteneur (proxy). GitHub refuse aussi la suppression de branches depuis le cloud : on prépare un script que Kevin lance.

### CI

- Commit `[maj-captures]` poussé par le bot : la CI ne se relance pas. Lancer `workflow_dispatch` sur tests, affichage, audit-telephone et changelog (pas audit.yml).
- Le job « Téléphone (320, 360, 390 px) » peut dépasser 30 min et être annulé : relancer les jobs échoués suffit. Un échec de « Captures et contrôles a à h » sur `playwright install --with-deps` (503 des dépôts Ubuntu) : une relance suffit.
- Le samedi et le dimanche, la démo est en jour de repos : un audit qui ouvre le tri doit intercepter `/api/today` avec `research_today` vrai (comme tri.py et grille.py).
- Le contrôle « Pages hors du français » de poids.mjs ne tolère pas un dépassement déjà présent sur main, contrairement aux `js-*`.

### Démo et tests

- La fiche d'une offre lit l'offre dans la liste `/api/offers`, pas `/api/offers/<id>` : pour simuler un état (agence, expirée, adresse), modifier l'élément de la liste.
- Offre illisible (fiche provisoire Indeed) absente de la démo : `update offers set description=null, text_read='refused', employment_type=null where id=30`.
- La démo affiche une bannière de 40 px absente en production : la masquer pour comparer aux planches.
- Une planche `.dc.html` ne se rend qu'avec `support.js` dans le même dossier.
- Tests VTU : `Transition` est un bouchon, les hooks `@before-enter` ne passent pas (utiliser `realTransition`). Le test d'affichage tourne en `reducedMotion` ; `poser()` attend la fin des animations (2 s au plus).
- `PreparationView.test` : `mockGet` renvoie une liste non vide pour `/cvs` ; la vider pour tester « pas encore de CV ». `usePlan` garde la formule en module : la remettre à « sans limite » en fin de test.
- Sur le Mac de Kevin, `make audits-ci` demande `npm ci` dans frontend, `uv run --with playwright playwright install chromium chromium-headless-shell` dans backend, et `make demo` lancé à côté.

## Get'emAll (dépôt séparé get-emall)

Notes de la mémoire qui concernent l'autre dépôt, à reporter dans ses propres consignes quand on y travaille :

- Étanchéité avec jobA1 : base PostgreSQL séparée, échanges par l'API seulement, serveur à part (choix de Kevin du 5.11 : base, secrets, sauvegardes et accès d'administration séparés). Nom « Get'emAll », domaine getthemall.ch ; code de connexion à usage unique partout.
- Dépendances (13.11) : jamais `npm audit fix --force` (ramènerait Expo 58 à 52) ; ni npm 12 ni ESLint 10 ; les majeures d'expo, react, react-native et eslint se font à la main avec le SDK Expo ; aucune version de Python changée sans l'accord de Kevin.
- La maquette de Get'emAll (PNG) est la référence visuelle ; la mesure des tailles se fait sur les PNG en 2×.

## Notes de contexte

- Stratégie (8.11) : d'abord la fiabilité, puis la distribution par les conseillers ORP ; gratuit, puis environ CHF 10 par mois.
- Chantier des langues (17.11) : au plus 4 PR de traduction prêtes à relire en même temps ; qui relit chaque langue reste à compléter par Kevin (docs/147).
- Paquets de maquette annoncés mais jamais déposés dans le projet : celui du 30.11 et celui du 3.12 (`jobA1_maquette_2026-12-03_tout`), ainsi que `alertes_telephone` du 2.12 et le lot « pastilles » du 3.12.
