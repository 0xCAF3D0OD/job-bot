# Structure de dossiers cible

Tirée de l'audit du code du 3.12.2026 (section C.3, texte complet dans docs/archive/2026-12-03-audit-code.md). CLAUDE.md §6 la cite : tout lot range au passage les fichiers qu'il touche à leur place ici.

## Interface (`frontend/src/`)

```
src/
  main.ts  App.vue  router.ts
  api/                client, schéma OpenAPI (inchangé)
  lib/                fonctions pures, sans Vue, testées à côté
    dates/ format/ offers/ applications/ orp/ droits/ letters/ alerts/ i18n/
  composables/        état et logique réutilisables (useXxx), inchangé
  components/
    ui/               briques communes : AppIcon, BottomSheet, ChoiceSheet, DateField, CopyButton…
    layout/           AppHeader, BottomNav, SidePanel, PageTransition…
    offers/           OfferDetail, OfferLine, OfferFilter*, Triage*…
    applications/     ApplicationPanel, SentDetail, FollowUp*…
    orp/              Orp*, RendezVous*, FairePoint*…
    profile/  alerts/  assistant/  account/  welcome/  trainings/  droits/
    admin/  bilan/    (existent déjà)
  views/              une vue par route (inchangé)
  styles/             tokens.css, base.css, motion.css, bottom-bar.css, pile.css, fichiers de zone
  locales/  assets/
```

## Serveur (`backend/src/jobbot/`)

```
jobbot/
  __main__.py         enregistre les commandes, rien d'autre
  cli/                une commande ou un groupe par fichier
  api/
    app.py  deps.py   (_runtime, profil courant : une seule fois)
    routes/           routes minces : lire la requête, appeler le service, répondre
    schemas/          modèles Pydantic d'entrée et de sortie, par domaine
  <domaine>/          offers/, applications/, letters/, orp/, alerts/, accounts/…
    service.py        la logique métier
    queries.py        les requêtes SQL du domaine (si besoin)
  llm/                appels à l'IA et leurs consignes (avec web_search commun)
  db/
    models/           un fichier par domaine, réexporté par __init__.py
    migrations/       inchangé
  worker/  mail/  notify/  storage/  core/
```

## En quoi c'est plus simple pour la suite

- **On sait où chercher.** Une modification de la fiche offre se fait dans `components/offers/` ; une règle de calcul dans `lib/offers/` ou `offers/service.py`. Aujourd'hui il faut fouiller 257 composants et 55 utilitaires à plat.
- **Des fichiers courts, un seul rôle.** Une route qui ne fait qu'appeler un service se lit en une minute, et la logique se teste sans HTTP. Moins de conflits entre fils qui travaillent en parallèle, parce qu'ils ne touchent plus le même fichier géant.
- **Une seule copie de chaque chose.** Corriger la recherche web de l'IA ou le « retour à la ligne cliquée » se fait à un endroit, pas à quatre.
- **Des règles qui se vérifient.** Le lint dans la CI empêche que le code se dégrade de nouveau.

## Chemins écrits en dur à suivre lors d'un déplacement

Déplacer un composant ou un utilitaire ne se limite pas aux imports. Ces endroits citent des chemins en dur et devront suivre :

- `frontend/vite.config.ts` (le groupe « commun » nomme `api/client.ts`, `icons.ts`, `dates.ts`, `lang.ts`, `brandPaths.ts`, `AppIcon.vue`) : un déplacement mal suivi change le découpage des fichiers et le poids des pages ;
- `frontend/scripts/poids.mjs` (la liste des fichiers par page pour les limites de poids) ;
- `scripts/ci_formats.py` (les composants réservés au téléphone ou à l'ordinateur) ;
- `.github/workflows/audit-regles.yml` (chemins de `WelcomeView.vue` et `GoalReached.vue`) ;
- une trentaine de documents de `docs/` qui citent des chemins de fichiers.

On déplace **au fil de l'eau** : un lot range les fichiers qu'il touche, dans un commit séparé « refactor: déplacement » (CLAUDE.md §6), jamais un fichier d'un autre fil en cours.
