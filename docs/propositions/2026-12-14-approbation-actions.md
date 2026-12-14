# Proposition : plus d'approbation Actions après « [maj-captures] »

Proposition du 14.12.2026, à la demande de Kevin. Rien n'est appliqué : ce document décrit le changement, Kevin décide sur la PR.

## Ce qui se passe

1. Un commit dont le message contient « [maj-captures] » lance le job « Références » de `.github/workflows/affichage.yml`.
2. Ce job reprend les captures de référence et les pousse sur la branche de la PR avec le jeton de la CI (`GITHUB_TOKEN`, auteur github-actions[bot]).
3. Ce push met à jour la PR. GitHub crée alors les exécutions `pull_request` (Tests, Affichage, Audit téléphone, Code mort, Captures de la PR) dans l'état « approbation requise » (`action_required`) : c'est la règle de GitHub pour une PR créée ou mise à jour avec `GITHUB_TOKEN` (documentation GitHub, « GITHUB_TOKEN », exceptions de « events triggered by the GITHUB_TOKEN will not create a new workflow run »). La documentation ne cite aucun réglage du dépôt qui lève cette règle pour `GITHUB_TOKEN` ; elle renvoie au jeton d'une GitHub App ou à un jeton personnel.
4. Tant que personne n'a cliqué « Approve workflows to run », la PR n'a aucun contrôle sur son dernier commit.

Constaté le 14.12 sur 12 PR (#1168, #1170, #1171, #1173, #1176, #1177, #1179, #1180, #1186, #1187, #1188, #1190).

## Le changement proposé

Pousser les références avec le jeton d'une GitHub App installée sur ce seul dépôt, au lieu de `GITHUB_TOKEN`. GitHub traite alors le push comme celui d'un utilisateur : les contrôles partent seuls. C'est la solution que la documentation de GitHub indique pour ce cas.

À faire par Kevin (réglages, pas de code) :

1. Créer une GitHub App privée (Settings › Developer settings › GitHub Apps), sans webhook, permission « Contents : Read and write » seule, installée sur `job-bot` uniquement.
2. Ranger dans les secrets du dépôt (Settings › Secrets and variables › Actions) : `REFERENCES_APP_ID` et `REFERENCES_APP_KEY` (clé privée de l'app).

Puis, dans une PR suivante, ce changement du job « Références » (seul fichier touché : `.github/workflows/affichage.yml`) :

```yaml
    steps:
      - uses: actions/create-github-app-token@v2
        id: jeton
        with:
          app-id: ${{ secrets.REFERENCES_APP_ID }}
          private-key: ${{ secrets.REFERENCES_APP_KEY }}
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.pull_request.head.ref }}
          token: ${{ steps.jeton.outputs.token }}
          persist-credentials: true
```

Le reste du job ne change pas (`git push` utilise le jeton de l'app gardé par checkout). Les commits gardent l'auteur github-actions[bot] ; seul celui qui pousse change.

## Risques pour la sécurité

- **Ce qui ne change pas** : le job ne tourne que pour une branche de ce dépôt (condition `head.repo.full_name == github.repository`), jamais pour une PR venue d'un fork ; il ne pousse que `frontend/e2e/references`. Pousser une branche ici demande déjà le droit d'écriture.
- **Ce qui change** : le job « Références » lance le code de la branche (`npm ci`, `scripts/affichage.sh`) avec un jeton qui peut écrire dans le dépôt, et ce jeton déclenche les workflows. Avec `GITHUB_TOKEN`, c'était déjà un droit d'écriture, mais sans déclenchement. Un code malveillant dans une branche pourrait donc pousser sur une autre branche et lancer la CI ; il ne peut pas pousser sur `main` si une règle de protection l'interdit.
- **Limites du jeton** : un jeton d'app expire après une heure et ne vaut que pour ce dépôt et la permission « Contents ». La clé privée de l'app est le vrai secret : la régénérer si elle fuit.
- **Pour réduire encore** : générer le jeton seulement dans l'étape « Pousser les références », après la génération des captures (le code de la branche tourne alors sans jeton d'écriture). C'est ce que je recommande, au prix de trois lignes de plus.

## Autres voies, non recommandées

- **Jeton personnel (PAT)** : même effet, mais il agit au nom de Kevin, souvent sur tous ses dépôts, et n'expire pas vite. Plus risqué que l'app.
- **Relancer les contrôles par `workflow_dispatch`** après le push : pas de secret, mais les contrôles réservés à `pull_request` (commentaire des captures, conditions `github.event_name`) ne tournent pas, et les exécutions en attente restent affichées.
- **Ne plus pousser depuis la CI** (références jointes au passage, commit fait à la main) : aucun risque, mais un geste manuel à chaque mise à jour, impossible depuis une session dans le nuage.
