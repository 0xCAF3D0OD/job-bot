# Audit du code de jobA1 (3 décembre 2026), texte complet

Archive : l'audit est clos depuis le 8.12.2026. Résumé d'une page : docs/AUDIT.md. Structure cible (C.3), toujours en usage : docs/structure-cible.md.

Audit fait sur `main` au commit `e00e198`, **sans rien modifier** : aucun fichier du dépôt, aucune PR, aucun label. Les sections suivent ta demande : A rendu, B nettoyage, C structure, D maquette, E accessibilité, F règles, G historique des PR, puis H l'ordre des lots.

Fichiers joints : pr-classement.csv (les 1 044 PR, une ligne chacune, avec sa raison) et rendu/ (films du chargement). Ces fichiers restent dans les fichiers du projet, hors du dépôt. Audit validé par Kevin le 3.12.2026 ; ce fichier est entré dans le dépôt avec le lot 0, et chaque lot coche sa case dans « Avancement des lots » à la fin.


## En bref

- **A. Rendu** : aucun tremblement continu, mais **9 défauts de chargement** où la page se réarrange. Le pire : la fiche d'une offre ouverte par son adresse sur téléphone, qui se superpose à la liste en fondu ; le Profil sur ordinateur, qui affiche « Rien pour l'instant » avant les vraies données ; Préparer et la page publique, qui sautent de plus de 100 px. Cause commune : des blocs de chargement qui ne ressemblent pas à la page finale.
- **B. Nettoyage** : le code est propre (pas de `console.log`, de TODO, de route ou de dépendance inutile). Peu de code mort (3 composants, 10 restes), des copies à factoriser (`_runtime` ×38, recherche web de l'IA ×4). Le lint échoue et la CI ne le lance pas.
- **C. Structure** : des fichiers géants (`style.css` 4 924 lignes, 3 vues de plus de 1 800), 257 composants dans un seul dossier. Structure cible par domaine.
- **D. Maquette** : 35 écrans sur 198 planches ont été comparés le 18.11 ; les 12 « à refaire » ont reçu une PR depuis, à recomparer ; **135 planches n'ont jamais été comparées**.
- **E. Accessibilité** : 8 défauts WCAG 2.2 AA, dont deux de contraste (4,21:1 et 4,41:1), un lien distingué par la seule couleur (1,54:1) et le focus caché sous les barres fixes (2.4.11, nouveau critère de la 2.2) sur toutes les pages.
- **F. Règles** : 10 à garder, 8 obsolètes (Figma surtout), **8 contradictions** à trancher (la 8e relevée le 4.12), 5 doublons.
- **G. PR** : 1 044 PR fermées, **678 jalons et 366 bruit**, en 8 phases du MVP (2.10) aux alertes en pile (3.12).


## A. Bugs de rendu (éléments qui s'intervertissent, rendu qui tremble)

**Méthode.** Démo locale construite comme en production (`npm run build` puis `vite preview`, API de démo, 36 candidatures fictives), Chromium. 28 pages, à 390 × 844 et 1440 × 900, en clair et en sombre (112 passages). Pour chaque passage : les décalages de mise en page mesurés par le navigateur (`layout-shift`, le CLS), la position de chaque titre, carte et bouton relevée à 150, 400, 800, 1 500 et 3 000 ms pour repérer deux éléments qui changent d'ordre, puis toutes les 100 ms de 3 à 4 s pour repérer un tremblement continu. Les cas trouvés sont ensuite filmés (8 images de 100 ms à 2,5 s, dans rendu/).

**Bilan.** Aucun tremblement continu (rien ne bouge après 3 s), aucune erreur JavaScript. Sept défauts au chargement, tous du même genre : le premier rendu ne ressemble pas au rendu final, puis la page se réarrange. CLS de référence : au-dessus de 0,1, Google parle d'une page instable.

| # | Écran, format | Ce qu'on voit | Cause | Correctif proposé | Reproduire | Risque |
|---|---|---|---|---|---|---|
| A1 | Fiche d'une offre ouverte par son adresse, **téléphone** | La liste des offres s'affiche d'abord (blocs gris puis cartes), puis la fiche apparaît **par-dessus, en fondu, mélangée à la liste** (≈ 450 ms), avant de prendre tout l'écran. C'est l'interversion la plus visible (film) | La route `/candidatures/offres/:id` monte `OffersView` (la liste), puis ouvre la sous-page avec sa transition d'entrée, même quand on arrive directement sur la fiche (lien de notification, rechargement, retour) | À l'arrivée directe sur une fiche : afficher la sous-page tout de suite, sans transition et sans peindre la liste dessous. La transition reste pour un clic depuis la liste | Téléphone 390 px, ouvrir `/candidatures/offres/28`, ou recharger la page sur une fiche ouverte | moyen ; **grande vue** (`OffersView.vue`, `OfferDetail.vue`) |
| A2 | Fiche d'une offre, **ordinateur** (`?offre=28`) | Vers 450 ms, la colonne de détail se tasse : « L'offre en bref » remonte de 108 px, les boutons « Préparer ma candidature / Écarter » de 44 px. CLS 0,12 (film) | Une ligne au-dessus des actions est affichée avec la première réponse, puis retirée quand la deuxième arrive (logo, liens ou langues, chargés à part dans `routes/collect.py` `_with_languages` / `_with_logo`). La ligne exacte reste à pointer avec l'onglet Performance | Ne rien afficher de ce bloc avant d'avoir la réponse complète, ou lui réserver sa hauteur finale | Ordinateur 1440 px, ouvrir `/candidatures/offres?offre=28` | moyen ; **grande vue** (`OfferDetail.vue`) |
| A3 | Ma candidature (Préparer), **téléphone** | Trois blocs gris collés sous le titre, puis l'en-tête de l'entreprise et les onglets Lettre / CV / Postuler s'insèrent au-dessus : tout le contenu descend de 108 px. CLS 0,11 (film) | `PreparationView.vue:1067` : `<LoadingBlocks v-else-if="!offer" />` remplace aussi l'en-tête et les onglets, alors que la règle « Chargement » (regles-ui §4, Kevin 30.11) veut des blocs à la taille du contenu final | Blocs gris qui reprennent l'en-tête (64 px) et la rangée d'onglets, ou afficher l'en-tête dès que le titre de l'offre est connu | Téléphone, `/candidatures/offres/28/preparer` | moyen ; **grande vue** (`PreparationView.vue`, 2 552 lignes) |
| A4 | Envoyées, **ordinateur** | Blocs gris sur une seule colonne, puis deux colonnes avec la carte « Objectif ORP » insérée en haut : la liste descend de 156 px. CLS 0,03 (film) | `ApplicationsView.vue:656` : `LOADING_DESK` dessine une colonne pleine largeur sans la carte de l'objectif | Blocs gris en deux colonnes, la première commençant par un bloc de la hauteur d'`OrpGoalCard` | Ordinateur, `/candidatures/suivi` | faible ; **grande vue** et **en-tête de Candidatures, en cours dans un autre fil** |
| A5 | Profil, **ordinateur** | Pendant ≈ 200 ms, la page dit des choses fausses : « Rien pour l'instant. Relis ton CV ou ajoute-les à la main » sous Compétences et « Aucune pour l'instant » sous Mon parcours, puis les vraies compétences arrivent et la page se réarrange. CLS 0,07 (film) | `ProfileDesktop.vue:345` : `v-if="!skills.length"` affiche l'écran vide avant que les données soient lues (« jamais d'info erronée », règle de Kevin du 17.11) | Afficher l'état vide seulement une fois la réponse reçue, des blocs gris avant | Ordinateur, `/profil`, regarder la première demi-seconde | faible |
| A6 | Mes alertes e-mail, **téléphone** | Le premier rendu montre l'en-tête de Candidatures (logo, recherche, onglets), puis il est remplacé par « ← Alertes e-mail » : le contenu remonte de 63 px. CLS 0,08 (film) | `JobsView.vue:121` masque son en-tête quand la page Alertes est ouverte ; au premier rendu, la vue Alertes (chargée à part) n'est pas encore là et l'en-tête de Candidatures s'affiche. Cause probable, à confirmer | Décider de l'en-tête d'après l'adresse dès le premier rendu, et des blocs gris sous « ← Alertes e-mail » | Téléphone, `/candidatures/alertes` | faible ; **en-tête de Candidatures, en cours dans un autre fil** |
| A7 | Toutes les pages de Candidatures, **téléphone et ordinateur** | Les onglets glissent de quelques pixels quand la pastille « Offres 5 » arrive ; « 3 recherches suivies » apparaît après coup à côté de « Mes alertes e-mail » | Les compteurs (`JobsView.vue:37`, `counts`) sont lus après le premier rendu, sans place réservée | Réserver la place de la pastille, ou ne peindre la rangée qu'avec ses compteurs | Toute page de Candidatures | faible ; **en-tête de Candidatures, autre fil** |
| A8 | La plateforme (page publique), **téléphone et ordinateur**, premier chargement | L'illustration du haut arrive sans place réservée : titre, texte et « Comment ça marche » descendent de 150 à 210 px. CLS 0,12 (film) | `SceneIllustration.vue:67` : l'image n'a ni `width` / `height` ni `aspect-ratio`, et elle est en `loading="lazy"` même en haut de page. Le composant sert à toutes les scènes (Assistant, réussites, états vides) : le même saut peut s'y produire | Donner ses dimensions (ou un `aspect-ratio`) à l'image dans le composant ; `loading="eager"` pour celle du haut de page | Vider le cache, ouvrir `/la-plateforme` | faible |
| A9 | Cloche, toutes les pages | Le compteur « 2 » s'affiche gris puis passe à l'orange | Couleur appliquée à la deuxième lecture | Peindre la pastille seulement quand son état est connu | Ordinateur, n'importe quelle page | faible |

Hors production : le bandeau « Démo » arrive en retard au premier chargement et pousse la page (57 px). Il n'existe pas sur le site réel ; je ne le compte pas.

Ce que ce relevé ne couvre pas : les états absents de la démo (compte vide, erreurs réseau, offre expirée dans la liste…), les gestes (glisser au tri, piles) et les animations d'entrée. Les défauts A1 à A9 se vérifient avec le même script après correction (CLS sous 0,01 attendu).

---

---

## B. Nettoyage : code mort, dépendances, doublons, code commenté

Taille actuelle (référence pour le rapport final) :

| Partie | Lignes |
|---|---|
| Serveur `backend/src` (hors migrations) | 47 983 |
| Migrations | 5 800 |
| Tests serveur | 28 991 |
| Interface `frontend/src` (hors tests et schema.d.ts) | 84 093 |
| Tests interface | 32 371 |
| Extension | 2 559 |
| Outils (`scripts/`, `frontend/scripts/`) | 6 391 |

Méthode : graphe des imports de l'interface depuis `main.ts` (script maison, knip n'a pas pu être lancé ici), analyse AST du Python (définitions de premier niveau jamais citées), comparaison des 300 routes d'`openapi.json` avec les appels de l'interface et de l'extension, recherche de blocs identiques de 6 lignes et plus, `ruff`, `mypy`, `eslint`, `vue-tsc`. Tout est contrôlé à la main ensuite.

Niveaux de risque : **faible** = suppression ou déplacement vérifié par les tests et le typage ; **moyen** = touche du code qui tourne, à vérifier par les captures ou les audits ; **élevé** = nombreux fichiers, conflits probables avec les autres fils.

---

### B.1 Priorité 1 : sans risque, à faire en premier

#### B.1.1 Remettre le lint au vert (préalable à tout le reste)

| Fichier : ligne | Problème | Action | Risque |
|---|---|---|---|
| `backend/src/jobbot/alerts/service.py:199`, `api/routes/collect.py:132, 239, 246, 776`, `assistant/tools.py:62, 70`, `demo/data.py:28` | Lignes de plus de 100 caractères (E501) | Couper les lignes | faible |
| `backend/src/jobbot/demo/seed.py:627` | Caractère `×` dans un commentaire (RUF003) | Remplacer par « x » dans le commentaire | faible |
| `backend/tests/test_accounts.py:90`, `test_letters.py:674`, `test_mise_a_l_ecart.py:1`, `test_offer_filters.py:530`, `test_orp_meeting.py:441` | E501 dans les tests | Couper les lignes | faible |
| `backend/src/jobbot/filtering/duplicates.py:145` + un fichier de test | Formatage ruff | `ruff format` | faible |
| `backend/tests/test_insights_advice.py:40, 41, 56`, `test_web_offers.py:86`, `test_profile.py:281`, `test_offer_filters.py:228`, `test_collect.py:629`, `test_oauth.py:213`, `test_agency.py:181` | 10 erreurs mypy, toutes dans les tests (types, `type: ignore` inutile) | Corriger les annotations | faible |
| `.github/workflows/tests.yml` | La CI ne lance ni ruff, ni mypy, ni eslint : le lint peut se dégrader sans que personne le voie | Ajouter une étape `make lint` | faible (**accordé le 3.12**, lot 0) |

ESLint (`npm run lint`) et `vue-tsc` passent déjà sans erreur.

#### B.1.2 Code mort vérifié (interface)

Composants que plus aucune page n'importe, seulement leur propre test :

| Fichier | Problème | Action | Risque |
|---|---|---|---|
| `frontend/src/components/ActionBar.vue` (49 l.) + `ActionBar.test.ts` | Remplacé par la barre commune `bottom-bar.css` | Supprimer le composant et son test | faible |
| `frontend/src/components/KeyHints.vue` (28 l.) + `KeyHints.test.ts` | Plus affiché nulle part (seul un commentaire de `useArrowKeys.ts:6` le cite) | Supprimer, ajuster le commentaire | faible |
| `frontend/src/components/ScoreWord.vue` (74 l.) + `ScoreWord.test.ts` | Plus utilisé (cité seulement dans un commentaire de `OfferLine.vue:14`) | Supprimer, ajuster le commentaire | faible |

Exports jamais utilisés :

| Fichier : ligne | Problème | Action | Risque |
|---|---|---|---|
| `frontend/src/format.ts:25` | `parseStatusLabel` jamais importé | Supprimer | faible |
| `frontend/src/droits.ts:21` | `SUBJECTS` jamais importé | Supprimer | faible |
| `frontend/src/composables/useProfileEmpty.ts:23` | `ADD_EXPERIENCE` jamais importé | Supprimer | faible |
| 55 exports dans 25 fichiers (`alertsState.ts:121 Band`, `format.ts:5 SITE_NAMES`, `troupe.ts:55 TROUPE`, `dates.ts:181 dateToDay`…) | Le mot `export` est en trop : ils ne servent que dans leur propre fichier (8 servent aussi aux tests) | Retirer `export` quand aucun test ne l'utilise | faible (gain de lisibilité seulement, à faire en passant) |
| `frontend/src/style.css:778-781` | Sélecteur `.runs.clickable` : la classe `clickable` n'est écrite nulle part | Supprimer la règle | faible (vérifié par les captures) |

#### B.1.3 Code mort vérifié (serveur)

| Fichier : ligne | Problème | Action | Risque |
|---|---|---|---|
| `backend/src/jobbot/news/domain.py:37` | `about_jobs()` servait aux Actualités, retirées le 4.11 | Supprimer | faible |
| `backend/src/jobbot/news/language.py:33` | `from_feed()` idem | Supprimer | faible |
| `backend/src/jobbot/letters/fit.py:50, 105` | `TIGHTEST` et `target_words()` jamais appelés | Supprimer | faible |
| `backend/src/jobbot/llm/proposals.py:22` | `UNDERSTAND_VERSION` jamais lu | Supprimer | faible |
| `backend/src/jobbot/llm/scoring.py:57` | `TIP_ACTIONS` jamais lu | Supprimer | faible |
| `backend/src/jobbot/auth/oidc.py:36` | `PROVIDERS` jamais lu (seul `LABELS` sert) | Supprimer | faible |

#### B.1.4 Fichiers en trop à la racine

| Fichier | Problème | Action | Risque |
|---|---|---|---|
| `launsh.sh` | Script de 3 lignes (`git pull`, `make migrate`, `make dev`), nom mal orthographié, cité seulement dans docs/136 | Supprimer et renvoyer docs/136 à `make update` | faible |

---

### B.2 À garder, mais à te faire confirmer (je n'y touche pas sans ta réponse)

Usage dynamique, autre dépôt ou outil manuel : je ne supprime rien de cette liste.

| Élément | Pourquoi je doute | Proposition |
|---|---|---|
| `frontend/src/components/Illustration.vue` + `personnage.ts` (132 l.) | Plus importés par aucune page, mais `personnage.test.ts` s'en sert pour faire respecter la règle du personnage (docs/141) sur toutes les pages | Garder tant que la règle s'appuie dessus |
| `frontend/src/motion.css` (classes `motion-sheet-*`, `motion-scrim-*`, `motion-bar`, `motion-enter-*`) | Pas encore utilisées : ce sont les jetons d'animation prévus pour les zones suivantes (plan du 19.11) | Garder |
| 4 routes `/api/partenaires/getemall/*` | Aucun appel dans job-bot : c'est l'app Get'emAll qui les appelle | Garder |
| `backend/src/jobbot/db/models.py:754 AccountMilestone`, `:1059 ProfileSource`, `NewsSource`, `NewsItem` | Modèles sans lecteur ; les tables restent (déclencheurs de la migration 0072, décision du 4.11) | Garder (les retirer ne change rien en base, mais Alembic et les politiques d'accès les citent) |
| `scoring/scale.py:24 nearest_level`, `db/policies.py:89 FAMILIES` | Servent aux migrations 0092 et 0064 | Garder (règle : on ne touche pas aux migrations) |
| `notify/service.py:79 DEADLINE_KINDS` | Lu seulement par un test | **Déplacer dans le test** (ta réponse du 3.12, lot N1) |
| `worker/tasks/*.py` (`collect_job`, `score_job`…) | Jamais appelés par leur nom : enregistrés par le décorateur `@register` | Garder |
| `devDependencies` `vue-eslint-parser` | Jamais importé directement, déjà tiré par `eslint-plugin-vue` | Retirer serait sans effet, mais le gain est nul : garder |
| `python-multipart` (pyproject) | Jamais importé, mais FastAPI en a besoin pour les envois de fichiers | Garder |
| `frontend/scripts/icones.py`, `accessibilite.py`, `explore.py`, `compare.py`, `captures.py`, `css-inutilise.mjs` | Lancés à la main, pas par la CI | Garder (outils documentés) |
| `scripts/comparer_notes_v7_v8.py`, `scripts/inventaire_employeurs.py` | Outils ponctuels, lancés depuis `deploy/prod/mac.sh` ou à la main | Garder |
| `frontend/reserve/illustrations-undraw/` (14 SVG) | Gardés exprès « pour revenir en arrière » | Garder |
| `extension/releve-formulaire.js` (3 `console.log`) | Outil de relevé : le `console.log` est voulu | Garder |
| `docs/` pèse 800 Mo (3 590 planches, 1 002 captures) | Alourdit chaque clone, mais ce n'est pas du code | **Hors de ce chantier** (ta réponse du 3.12) |

---

### B.3 Priorité 2 : code dupliqué à factoriser

| Fichiers : lignes | Problème | Action | Risque |
|---|---|---|---|
| 38 fichiers de `backend/src/jobbot/api/routes/` (ex. `account.py:54`, `agenda.py:21`) | La même fonction `_runtime(request)` recopiée 38 fois | Une seule fonction dans `api/deps.py`, importée partout | faible (mécanique, couvert par les tests) |
| `collect/web_offers.py:49`, `employer/service.py:353`, `registry/web.py:45`, `trainings/service.py:167` | La même requête « recherche web » à l'IA (modèle, outil `web_search`, lieu CH) et le même `clean()` recopiés 4 fois | Une fonction `web_search_request()` dans `llm/` | moyen (appels à l'IA : vérifier par les tests existants) |
| `api/routes/cvs.py:423` et `api/routes/letters.py:821` | « J'ai relu » (CV et lettre) : même code | Une fonction commune dans `writing` | faible |
| `api/routes/trainings.py:206` et `:420` | Construction de `TrainingMarkOut` recopiée | Une fonction `_mark_out()` | faible |
| `llm/cv.py:166` et `llm/letter.py:132`, `llm/letter.py:68` et `llm/scoring.py:133` | Préparation des messages à l'IA en double | Fonction commune dans `llm/` | moyen |
| `frontend/src/views/AccountView.vue:123` et `SettingsView.vue:411` | `rememberRow()` (retour à la ligne cliquée) recopié | Un composable `useReturnRow` | faible |
| `frontend/src/components/OrpRemisePile.vue:109` et `WelcomeAlertSteps.vue:101` | Glisser d'une pile au doigt (pointer events) recopié | Un composable `usePileDrag` | moyen (geste au doigt : à vérifier au téléphone) |
| `frontend/src/components/CvPanel.vue:123` et `views/PreparationView.vue:510` | « Enregistrer puis écrire » recopié | Un composable commun | moyen |
| `frontend/src/components/AccountDataPanel.vue:173` et `:254` | Le formulaire d'export écrit deux fois dans le même fichier (téléphone et ordinateur) | Un seul bloc, ou un petit composant | moyen |
| `frontend/src/views/TodayView.vue:482` et `:813` | Les mêmes 7 propriétés passées deux fois au même composant | Un objet calculé commun | faible, **mais l'Accueil est en cours dans un autre fil** |
| `ChoiceSheet.vue:21` et `LanguagePanel.vue:35` ; `ChoiceMenu.vue:47` et `MoreMenu.vue:112` ; `NotificationCard.vue` et `NotificationRow.vue` ; `FairePointPanel.vue:26` et `FairePointView.vue:21` | Blocs de logique identiques | À regrouper au cas par cas | moyen |
| Vues de connexion (`LoginView`, `ForgotPasswordView`, `NewPasswordView`, `AddressConfirmView`, `AccessView`) | Même en-tête et même pied recopiés | Un gabarit commun (`AuthSplit` existe déjà) | moyen |
| `frontend/src/style.css:292` et `:398` (et 54 autres blocs) | Chaque jeton sombre écrit deux fois (`@media` + `[data-theme="dark"]`) | Rien : le CSS sans préprocesseur l'impose | — |

---

---

## C. Structure : fichiers trop longs, nommage, structure cible

### C.1 Priorité 3 : fichiers trop longs ou qui mélangent plusieurs rôles

Découpages sans changement de comportement. À faire un fichier par PR.

| Fichier | Lignes | Ce qu'il mélange | Découpage proposé | Risque |
|---|---|---|---|---|
| `backend/src/jobbot/api/routes/collect.py` | 1 413 | Schémas de réponse, construction des filtres SQL (`_filters`, `_distance_condition`, `_remote_condition`…), facettes, routes « offres », « recherches », « agence », logos | `api/schemas/offers.py` + `collect/offer_filters.py` (SQL) + routes seules | moyen |
| `backend/src/jobbot/manual_offers.py` (à la racine) | 1 090 | Téléchargement des pages, robots.txt, lecture PDF, lecture par l'IA, enregistrement | Paquet `manual_offers/` : `fetch.py`, `extract.py`, `read_ai.py`, `service.py` | moyen |
| `backend/src/jobbot/__main__.py` | 1 002 | 25 commandes en ligne (`cmd_api`, `cmd_backup`, `cmd_mesure_pourquoi`…) | Paquet `cli/` : une commande ou un groupe par fichier ; `__main__.py` ne fait que les enregistrer | faible |
| `backend/src/jobbot/db/models.py` | 1 507 | 60 modèles de tous les domaines | Paquet `db/models/` (offres, candidatures, comptes, ORP, formations…) qui réexporte tout depuis `__init__.py` : les imports actuels ne changent pas | moyen (Alembic lit les modèles : vérifier `jobbot check` et que l'autogénération ne voit aucune différence) |
| `backend/src/jobbot/api/routes/applications.py` | 873 | Candidatures, mais aussi identité et photo de profil (`get_identity`, `put_profile_image`) | Identité et photo vers `routes/profile.py` (mêmes URL) | moyen |
| `backend/src/jobbot/api/routes/letters.py`, `interviews.py`, `extension.py`, `today.py` | 650 à 900 | Schémas Pydantic et logique dans le fichier de routes | Schémas dans `api/schemas/`, logique dans le paquet métier | faible à moyen |
| `frontend/src/style.css` | 4 924 | Jetons, base, et des styles de dizaines d'écrans | `styles/tokens.css`, `styles/base.css`, puis un fichier par zone ; ou rapatrier les styles d'un écran dans son composant | **élevé** (ordre des règles = rendu ; limites de poids par page) |
| `frontend/src/views/PreparationView.vue` | 2 552 | Lettre, CV, mise en page, envoi | Sous-composants par onglet | **élevé** (CLAUDE.md : refaire un écran demande sa planche et des captures) |
| `frontend/src/components/OfferDetail.vue` | 2 238 | Fiche offre téléphone et ordinateur, feuilles, barre du bas | Sous-composants (en-tête, compatibilité, actions) | élevé (zone touchée par le fil du tri) |
| `frontend/src/views/WelcomeView.vue` | 1 830 | Toutes les étapes de l'accueil d'inscription | Une étape par composant (certaines existent déjà : `WelcomeQuestions`, `WelcomeCriteria`) | élevé |
| `OffersView.vue` (1 611), `SettingsView.vue` (1 370), `CvPanel.vue` (1 337), `ApplicationsView.vue` (1 311) | | Logique de données et gabarit mêlés | Sortir la logique dans des composables (`useOffersPage`…), le gabarit reste | moyen ; `ApplicationsView` est en cours dans un autre fil |

Pour l'interface, je conseille de commencer par **sortir la logique** (composables, fichiers `.ts` testables) et de ne pas toucher aux gabarits et au CSS : le rendu ne bouge pas et les captures restent identiques.

---

### C.2 Incohérences de structure et de nommage

| Où | Problème | Action proposée | Risque |
|---|---|---|---|
| `frontend/src/` | 55 fichiers utilitaires `.ts` en vrac (`format.ts`, `dates.ts`, `sentDetail.ts`, `droitsPdf.ts`…) à côté de `main.ts`, `router.ts` et des CSS | Les ranger dans `lib/` par domaine (voir C.3) | moyen |
| `frontend/src/components/` | 257 composants à plat ; seuls `admin/` et `bilan/` sont rangés | Sous-dossiers par zone (voir C.3) | élevé |
| `frontend/src/components/` | Des fichiers qui ne sont pas des composants : `addForms.ts`, `offerSelect.ts`, `status.ts`, `pile.css`, `bottom-bar.css`, `DateField.testing.ts` | `.ts` vers `lib/`, `.css` vers `styles/`, l'aide de test vers `test-utils/` | faible |
| Noms de composants | Mélange français et anglais : `AjouterEntretienPanel`, `FairePointPanel`, `FeuilleNomSheet`, `SuiviCalendar`, `OrpRemisePile`, `RendezVousDesktop`, `DroitsDetail` à côté de `InterviewForm`, `OfferDetail`… | Convention pour la suite plutôt que tout renommer : noms en anglais, sauf les noms propres du produit (Droits, ORP, Rendez-vous) | faible si on ne renomme que les nouveaux |
| Suffixes de format | `Desktop`, `Desk`, `Wide`, `Phone` mélangés (`ProfileDesktop`, `AlertsDeskStart`, `BilanResultsWide`, `HomePhone`) | Convention : `…Phone` / `…Desktop` | faible |
| Suffixes de rôle | `Panel`, `Sheet`, `Form`, `Card` utilisés sans règle claire (`ChoicePanel` / `ChoiceSheet` / `ChoiceMenu`) | Fixer : `Sheet` = feuille du bas, `Panel` = panneau latéral, `Card` = carte de liste | faible |
| `backend/src/jobbot/` (racine) | Modules et paquets mélangés : `manual_offers.py`, `first_steps.py`, `agency.py`, `plans.py`, `welcome.py`, `platform.py`, `accounts.py`, `backup.py` à côté de 36 paquets | Chacun dans un paquet (`offers/`, `accounts/`, `billing/`…) | moyen |
| `backend/src/jobbot/profile/` et `profiles/` | Deux paquets aux noms presque identiques (lecture du CV / profils multiples) | Renommer `profile/` en `cv_reading/` | moyen |
| `backend/src/jobbot/news/` | Ne contient plus que « Mon domaine » et le catalogue des métiers ; la route s'appelle encore `/api/news` | Renommer le paquet en `domain/`, garder l'URL `/api/news` | moyen |
| `backend/src/jobbot/core/` et `sources/` | `core/` mêle géographie, contrats, jours fériés, ORP ; `sources/registry.py` et `registry/` sont deux choses différentes | Noms plus parlants (`core/geo`…), ou au moins un `__init__.py` qui dit ce qui est dedans | faible |
| `backend/src/jobbot/api/routes/` | Les schémas Pydantic vivent dans chaque fichier de routes ; certaines routes portent la logique métier | `api/schemas/` + logique dans le paquet métier | moyen |

---

### C.3 Structure de dossiers cible

#### Interface (`frontend/src/`)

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

#### Serveur (`backend/src/jobbot/`)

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

#### En quoi c'est plus simple pour la suite

- **On sait où chercher.** Une modification de la fiche offre se fait dans `components/offers/` ; une règle de calcul dans `lib/offers/` ou `offers/service.py`. Aujourd'hui il faut fouiller 257 composants et 55 utilitaires à plat.
- **Des fichiers courts, un seul rôle.** Une route qui ne fait qu'appeler un service se lit en une minute, et la logique se teste sans HTTP. Moins de conflits entre fils qui travaillent en parallèle, parce qu'ils ne touchent plus le même fichier géant.
- **Une seule copie de chaque chose.** Corriger la recherche web de l'IA ou le « retour à la ligne cliquée » se fait à un endroit, pas à quatre.
- **Des règles qui se vérifient.** Le lint dans la CI empêche que le code se dégrade de nouveau.

#### Ce qui freine les déplacements de fichiers (à savoir avant de valider)

Déplacer un composant ou un utilitaire ne se limite pas aux imports. Ces endroits citent des chemins en dur et devront suivre :

- `frontend/vite.config.ts` (le groupe « commun » nomme `api/client.ts`, `icons.ts`, `dates.ts`, `lang.ts`, `brandPaths.ts`, `AppIcon.vue`) : un déplacement mal suivi change le découpage des fichiers et le poids des pages ;
- `frontend/scripts/poids.mjs` (la liste des fichiers par page pour les limites de poids) ;
- `scripts/ci_formats.py` (les composants réservés au téléphone ou à l'ordinateur) ;
- `.github/workflows/audit-regles.yml` (chemins de `WelcomeView.vue` et `GoalReached.vue`) : accordé le 3.12 pour le moment des lots 10+ ;
- une trentaine de documents de `docs/` qui citent des chemins de fichiers.

C'est pour cela que je propose de déplacer **zone par zone**, en commençant par ce qu'aucun autre fil ne touche.

---

---

## D. Écarts avec la maquette, écran par écran

**Ce qui existe déjà.** `docs/maquette-map.md` relie les **198 planches** du paquet du 18.11 à leur route et à leur composant. `docs/conformite.md` (18.11) en a comparé **35**, planche à gauche, app à droite : 4 conformes, 19 avec des écarts mineurs, **12 à refaire**.

**Ce que j'ai recoupé.** Les 12 écrans « à refaire » et les écarts communs ont chacun reçu une PR fusionnée depuis :

| # | Écran | Planche | Classement du 18.11 | PR fusionnée depuis | À faire |
|---|---|---|---|---|---|
| 4 | Envoyées, liste (tél.) | Envoyees | à refaire | #869, #1040 | recomparer |
| 5 | Envoyées, filtres (tél.) | FiltresEnvoyees | à refaire | #876, #885 | recomparer |
| 7 | Détail d'une candidature (tél.) | EnvoyeeDetail | à refaire | #869, #880 | recomparer |
| 11 | Rendez-vous, liste (tél.) | RendezVous | à refaire | #878, #937 | recomparer |
| 23 | Fiche d'une offre (tél.) | Offre | à refaire | #906, #926, #954, #1005 | recomparer |
| 26 | Offre pas encore notée | OffreNonNotee | à refaire | #891, #902, #915 | recomparer |
| 28 | Offre expirée | OffreExpiree | à refaire | #891, #932 | recomparer |
| 29 | Adresse trouvée | OffreAdresseTrouvee | à refaire | #891 | recomparer |
| — | Écarts communs : barre du bas, encoche, pastille du disque | (toutes) | écarts mineurs | #874, #952–#965 | recomparer |
| — | Logo d'initiales en tuile colorée (orange, bleu, noir) au lieu de la tuile beige | (toutes) | écart commun | aucune | **reste** : voir aussi E2 |
| — | Icône Bilan (flèche ↗ au lieu de la courbe) | (toutes) | écart commun | à vérifier | recomparer |
| 34, 35 | Accueil tél. et Aujourd'hui ordinateur | AccueilV2, AujourdhuiOrdinateurV2 | écarts mineurs | #866, #882, #980, #1002 | recomparer ; **Accueil en cours dans un autre fil** |

Les 19 autres écrans « écarts mineurs » n'ont pas de PR dédiée : leurs écarts listés dans `docs/conformite.md` (marges, tailles de zones de texte, ligne « 8 offres » sur ordinateur, liens verts au lieu de bleus…) sont **toujours ouverts** jusqu'à preuve du contraire.

**Ce qui manque.** **135 planches n'ont jamais été comparées** (« à faire » dans `maquette-map.md`) et **16 planches** demandent un état que la démo ne sait pas produire (compte sans offre, justificatif en retard, rendez-vous ORP le lendemain, note provisoire, offre d'agence dans la liste…). Les paquets plus récents (30.11, 1.12, 2.12) ajoutent des planches qui ne sont pas encore dans la table.

Je n'ai pas refait ces 135 comparaisons dans cet audit : il faut ouvrir chaque planche du zip dans le moteur des maquettes, préparer son état dans la démo et photographier l'app au même format, en clair et en sombre, soit environ 600 images. C'est un lot à part entière, que je propose en tête de la partie « maquette » (lot D0 en section 7), avec le même format que `docs/conformite.md`. Les défauts de rendu A1 à A9 sont aussi des écarts : aucune planche ne dessine d'état intermédiaire faux.

---

---

## E. Accessibilité WCAG 2.2 AA

**Méthode.** axe-core 4.10 (règles WCAG 2.0, 2.1 et 2.2, niveaux A et AA) sur les 28 pages, aux deux formats et dans les deux thèmes ; parcours au clavier (70 tabulations) sur 6 pages aux deux formats, en vérifiant que l'élément qui a le focus reste visible et n'est pas caché par une barre fixe ; relevé des cibles de moins de 24 px ; revue du code pour les critères nouveaux de la 2.2. Le mode sombre ne montre **aucun** défaut de contraste.

| # | Critère | Où | Constat | Correctif | Risque |
|---|---|---|---|---|---|
| E1 | **1.4.3 Contraste (minimum)** | Carré de note « vert » (`.score-tile.high`) : Accueil tél., Assistant tél. (5 occurrences par page) | Texte `#17734a` sur `#bfe3cf` : **4,21:1** pour 4,5:1 demandé. Le carré est `aria-hidden` mais visible : le critère s'applique | Foncer le texte ou éclaircir le fond (jeton) | faible ; **touche style.css ou les jetons** |
| E2 | **1.4.3 Contraste (minimum)** | Initiales d'entreprise sur la carte orange de l'éventail (`OfferFan`, Aujourd'hui ordinateur ; vu aussi sur Compte et Assistant à 1440) | Texte `#1b1f2a` sur fond orange `#c66d30` : **4,41:1**. Contredit aussi la règle « initiales jamais sur l'orange » (regles-ui §4) | Tuile neutre sur la carte orange | faible ; **Accueil en cours dans un autre fil** |
| E3 | **1.4.1 Utilisation de la couleur** | Conditions d'utilisation, lien « Protection des données » | Lien sans soulignement, distingué du texte par la seule couleur : **1,54:1** entre les deux (3:1 demandé) | Souligner les liens dans le texte courant | faible |
| E4 | **2.4.11 Focus non masqué (minimum)** | Toutes les pages, téléphone et ordinateur | Le lien « Aller au contenu », premier arrêt du clavier, reçoit le focus **sous la barre du haut** : invisible | Le passer au-dessus de la barre (z-index) quand il a le focus | faible ; **style.css** |
| E5 | **2.4.11 Focus non masqué (minimum)** | Bilan, téléphone | Les onglets de la barre du bas reçoivent le focus **sous les feuilles empilées** du Bilan (`bilan-sheet-trainings`) | Ordre d'empilement ou `scroll-padding` | moyen |
| E6 | **2.4.11 Focus non masqué (minimum)** | Préparer, ordinateur (et toute page avec une barre fixe en bas) | En tabulant, les paragraphes de la lettre passent **sous la barre du bas** (`prep-desk-bottom`) ; aucune page ne déclare de `scroll-padding` | `scroll-padding-top` / `scroll-padding-bottom` à la hauteur des barres fixes | faible ; **style.css** |
| E7 | **2.4.7 Visibilité du focus** (à vérifier à l'œil) | Barre du bas du téléphone, zone « Que changer ? » de Préparer | Ni contour ni ombre au focus ; un autre signe (fond) existe peut-être | Vérifier en capture ; sinon ajouter l'anneau commun | faible |
| E8 | **2.5.8 Taille de la cible (minimum)** | Relances, lien « ← Suivi » | 54 × 21 px : sous 24 px de haut. L'exception d'espacement peut s'appliquer ; la règle du projet (44 px sur téléphone) ne l'est pas | Zone cliquable agrandie, comme les autres liens texte | faible |
| E9 | 2.5.7 Mouvements de glissement | Tri, piles (justificatifs ORP, alerte des premiers pas) | Conforme : chaque glissement a des boutons équivalents (Écarter / Garder, flèches, « Remettre ») | — | — |
| E10 | 3.3.8 Authentification accessible | Connexion, inscription, nouveau mot de passe | Conforme : `autocomplete` présent, collage permis, pas d'énigme | — | — |
| E11 | 3.1.1, 2.4.2, 1.4.10 | Toutes les pages | Conforme : `lang`, titres d'onglet, pas de défilement horizontal à 390 px (320 px est couvert par l'audit téléphone de la CI) | — | — |

Ce qu'un outil automatique ne voit pas, et qui reste à faire à la main : la lecture au lecteur d'écran (VoiceOver, NVDA) des feuilles, du tri et de la cloche (4.1.2, 4.1.3 messages d'état), les messages d'erreur des formulaires (3.3.1, 3.3.3) dans des états que la démo ne produit pas, et l'espacement du texte (1.4.12). Le script `frontend/scripts/accessibilite.py` du dépôt ne regarde que 14 pages en clair et ne signale que les défauts « graves » : il a vu E1 et E2 mais pas E3 à E8.

---

---

## F. Classement des règles du projet

Sources lues : `CLAUDE.md`, `docs/regles-ui-ergonomie.md` (370 lignes), `docs/design/regles.md`, `docs/regles-securite-donnees.md`, `docs/decisions/README.md` et les règles de travail gardées dans la mémoire du projet. Je ne modifie aucune de ces règles : `CLAUDE.md` et `regles-ui` changent seulement sur ta décision, notée dans `docs/decisions/`.

### À garder

| Règle | Où | Remarque |
|---|---|---|
| Ordre de ce qui fait foi : décision de Kevin datée, décisions du LISEZMOI, planche, prompts | CLAUDE.md « Règle des maquettes » (13.11) | Le cœur du système ; à garder tel quel |
| Style seul = coder ; comportement = annoncer en 5 lignes et attendre ; ne rien retirer qui marche | CLAUDE.md « Style ou comportement » 1 à 3 (14.11) | Claire et utile |
| Contrôle visuel : captures 390 et 1440, clair et sombre, planche à côté, phrase « J'ai comparé… » | CLAUDE.md (18.11) points 1, 2 et 4 | À garder, voir les contradictions ci-dessous |
| Données des utilisateurs : suivre `regles-securite-donnees.md`, citer les règles dans la PR | CLAUDE.md | — |
| Décisions dans leur propre fichier, jamais `docs/mobile/DECISIONS.md` | CLAUDE.md (15.11) | — |
| Jamais de PR rouge, brouillon tant que la CI n'est pas verte ; `make audits-ci` avant de pousser ; limites de poids jamais relevées ; une PR par lot, base main, jamais empilée | mémoire du projet (15 au 18.11, 1.12) | Ne sont écrites que dans la mémoire : à recopier dans un document du dépôt |
| Gabarit de page, une action principale, enregistrement immédiat, « une confirmation dit ce qui est vraiment fait » | regles-ui §3 | — |
| Composants (note, orange réservé à l'action, pastille d'état, champ, feuille du bas, chargement à la taille finale…) | regles-ui §4 | Sauf les lignes classées plus bas |
| Accessibilité WCAG 2.2 AA, cibles 44 px sur téléphone, vrais éléments, lien « Aller au contenu » | regles-ui §7 | — |
| Mouvement : changement de page instantané, jetons `--motion-*`, mouvement réduit | regles-ui §6 (19.11) | — |

### Obsolètes

| Règle | Où | Pourquoi |
|---|---|---|
| « Lire le cadre Figma avant toute modification ; ne coder que des composants et variables présents dans Figma » | CLAUDE.md ligne 3 ; regles-ui §0 (Figma n° 2 des sources), §10 points 1 à 3 | Remplacé par la maquette du 13.11 puis du 15.11 « à la place de Figma » (CLAUDE.md lignes 6 et 18). Figma n'est plus mis à jour |
| Exception du 23.10 : migration des échelles 1.6.x | CLAUDE.md ligne 4 | La migration est terminée (1.6.0 à 1.6.74, fin octobre) |
| Exception du 2.11 : maquettes de `docs/mobile/` à la place de Figma | CLAUDE.md ligne 5 | Remplacée par la règle du 13.11 |
| Test d'affichage « ajouté par sa propre PR, avant toute autre PR d'interface » | CLAUDE.md (18.11) point 3 | Fait (#871) ; il suffit de dire que le test est bloquant |
| Candidatures : sous-onglets « À traiter · Envoyées · Rendez-vous » | regles-ui §2 | L'onglet s'appelle « Offres » depuis #641 (11.11) |
| Raccourcis ← → affichés sous les boutons (`KeyHints`) | regles-ui §4, ligne 148 | Le composant n'est plus affiché nulle part (code mort, §1.2 de l'audit) |
| « Panneau de commande (téléphone) … sous 600 px » | regles-ui §4, ligne 146 | Le seuil de 600 px a disparu (D8 : un seul seuil, 820 px, même tableau) |
| Annexe « écarts à reprendre dans Figma » | regles-ui, fin du document | Figma n'est plus la référence |

### En contradiction

| Règle A | Règle B | Ce qu'il faut trancher |
|---|---|---|
| CLAUDE.md (18.11) : contraste « 3:1 dès 18 px » | regles-ui §7 : « ≥ 3:1 au-delà de 24 px » ; WCAG : grand texte = 24 px, ou 18,66 px en gras | CLAUDE.md est plus permissif que la norme : à corriger en « 24 px, ou 18,66 px en gras » |
| CLAUDE.md (18.11) point 2 : image côte à côte **dans la description** de la PR | Mémoire (2.12) : les images se cassent dans le corps d'une PR créée depuis le cloud ; elles passent par le commentaire automatique de `captures-pr.yml` (#1017) | Écrire la règle telle qu'elle se pratique : liens dans le corps, images dans le commentaire |
| regles-ui §3 point 5 et §8 : « Pied de page sur chaque page » | #1022 (2.12) : pied de page retiré sur téléphone, liens dans Compte › À propos | Mettre §3 et §8 à jour |
| regles-ui §6 : « Voile de chargement : au moins 1,2 s » | regles-ui §4 « Chargement » (Kevin 30.11) : blocs gris **tout de suite**, à la taille finale | Retirer la durée minimale, ou dire où elle vaut encore |
| regles-ui §4 « Feuille du bas » : filtres appliqués par « Afficher N offres » | Mémoire (17.11) : « Filtres : toute fermeture applique » | Dire si le bouton reste et ce que fait la croix |
| regles-ui §4 « Initiales d'entreprise » : jamais l'orange, fond accent / menthe / ciel | L'app : tuiles orange, noires (`style.css:3938-3940`) ; planches : tuile beige (conformite.md, écart commun 4) | Trois versions de la même règle : choisir celle de la planche |
| Décision du 1.12 « score sobre » (`docs/decisions/archive/2026-12-01-1515-score-sobre.md`, point 4) : initiales sans logo en texte gris (#596070, 17 px, 800), sans fond, téléphone et ordinateur | Validation de l'audit (3.12, ci-dessous) : initiales en tuile beige partout | Relevée le 4.12, à trancher avant F1 et E4 : texte gris sans fond, ou tuile beige |
| CLAUDE.md « Écran qui a sa planche : refaire le visuel à partir de zéro » (14.11, point 4) | Ta consigne de ce chantier : aucun changement d'interface pendant le nettoyage | Pas un vrai conflit : le nettoyage ne refait aucun écran. À préciser dans les conventions finales |

### Doublons

| Règle | Répétée dans | Proposition |
|---|---|---|
| Captures 390 et 1440, clair et sombre, planche à côté | CLAUDE.md « Contrôle de conformité » (13.11), « Maquette du 14 novembre et captures » (14.11), « Contrôle visuel » (18.11), mémoire | Une seule règle (celle du 18.11), les deux autres renvoient vers elle |
| Une PR par page / par écran | CLAUDE.md (14.11) « Une PR par page » ; mémoire « une branche par écran » (18 et 19.11) | Une seule phrase : une page, une branche, une PR |
| Ordre de priorité des sources | CLAUDE.md (13.11, 4 niveaux) ; regles-ui §0 (4 niveaux différents, Figma n° 2) | Garder celui de CLAUDE.md, renvoyer regles-ui §0 vers lui |
| Règles de la maquette du 14 novembre | `docs/design/regles.md` (recopie) ; CLAUDE.md (renvoi) ; décisions dans `docs/decisions/` | Rien à changer : la recopie est voulue, mais `design/regles.md` devrait dire en tête qu'il suit le paquet du 15.11 |
| Décisions du 2 au 9 novembre recopiées en fin de regles-ui | `docs/decisions/` et `docs/mobile/DECISIONS.md` | Les retirer de regles-ui et renvoyer vers `docs/decisions/` |

**Proposition pour la suite** : une seule PR « règles » (lot F1) qui réécrit `CLAUDE.md` en une page (sources, processus d'interface, données, décisions, CI), sans rien perdre, et un fichier `docs/decisions/` qui note ta décision sur chaque contradiction. Je l'écris seulement après tes réponses.

---

## G. Classement des PR fermées et chronologie par phases

**Méthode (corrigée le 3.12 après ta relecture).** Les 1 044 PR fermées lues avec `gh api` : titre, dates, fusionnée ou non, tous les fichiers touchés et leurs lignes (recomptées depuis les commits de fusion pour les 66 PR où GitHub ne donnait pas le détail), en séparant le code des planches, captures, doc et changelog ; labels (il n'en existe aucun). **Jalon** : titre qui annonce une fonctionnalité, un écran, un lot ou un paquet de maquette, un changement d'identité ou une décision structurante, quel que soit le nombre de lignes ; tout autre changement de code d'une certaine taille ; les cas douteux. **Bruit** : fermée sans fusion, doublon, cadrage préparatoire, documentation de coordination ou de versions, entretien de CI ou de tests, ajustement visuel minime (même avec « feat » ou « fix »), correction de moins de 250 lignes dont le titre le dit. Le détail est dans pr-classement.csv et les 87 changements dans pr-changements.md.

Sur 1044 PR fermées : **678 jalons** et **366 bruit**. 3 seulement ont été fermées sans fusion.

| Catégorie | Raison | PR |
|---|---|---|
| jalon | titre : fonction, écran, lot de maquette, identité ou décision | 335 |
| jalon | fonctionnalité, écran, refonte ou correctif important | 314 |
| jalon | outillage ou CI nouveau | 11 |
| jalon | relu à la main : fonctionnalité ou correctif important | 8 |
| jalon | paquet de maquette (référence de l'interface) | 8 |
| jalon | règles du projet | 2 |
| bruit | petit ajustement | 223 |
| bruit | correction ou ajustement | 37 |
| bruit | documentation, versions ou coordination | 30 |
| bruit | ajustement visuel minime | 26 |
| bruit | CI, tests ou outils | 24 |
| bruit | cadrage préparatoire | 22 |
| bruit | fermée sans fusion | 3 |
| bruit | doublon de #968 | 1 |
| **total** | | **1044** |

Par phase :

| Phase | PR | Jalons | Bruit |
|---|---|---|---|
| Phase 1 : le MVP (2 au 5 octobre) | 54 | 33 | 21 |
| Phase 2 : la plateforme s'élargit (6 au 15 octobre) | 94 | 73 | 21 |
| Phase 3 : un produit en ligne (16 au 22 octobre) | 147 | 103 | 44 |
| Phase 4 : règles d'interface et échelles de design (22 au 31 octobre) | 160 | 75 | 85 |
| Phase 5 : la nouvelle identité mobile (1er au 7 novembre) | 98 | 70 | 28 |
| Phase 6 : les maquettes du 8 au 14 novembre | 161 | 129 | 32 |
| Phase 7 : poids, contrôle visuel et planches §60 à §72 (15 au 19 novembre) | 223 | 138 | 85 |
| Phase 8 : comptes, droits et alertes en pile (30 novembre au 3 décembre) | 107 | 57 | 50 |

### Chronologie des jalons par phase

#### Phase 1 : le MVP (2 au 5 octobre)

Le squelette, la collecte des alertes par e-mail, la note des offres par l'IA, le suivi des candidatures, la lettre, le CV adapté et l'export pour l'ORP.

- [#3](https://github.com/0xCAF3D0OD/job-bot/pull/3) (02.10) feat: 0.1.0 squelette de la plateforme
- [#5](https://github.com/0xCAF3D0OD/job-bot/pull/5) (02.10) feat: 0.2.0-a collecte des alertes Gmail
- [#6](https://github.com/0xCAF3D0OD/job-bot/pull/6) (02.10) feat: 0.2.0-b analyseur Indeed
- [#7](https://github.com/0xCAF3D0OD/job-bot/pull/7) (02.10) feat: 0.2.0-c analyseur jobup
- [#8](https://github.com/0xCAF3D0OD/job-bot/pull/8) (02.10) feat: interface inspirée de la maquette Hirace
- [#9](https://github.com/0xCAF3D0OD/job-bot/pull/9) (02.10) feat: interface fidèle à la maquette Hirace
- [#11](https://github.com/0xCAF3D0OD/job-bot/pull/11) (05.10) feat: 0.3.0-a prérequis, filtre et réglages
- [#13](https://github.com/0xCAF3D0OD/job-bot/pull/13) (05.10) feat: 0.3.0-b documents et blocs de profil
- [#14](https://github.com/0xCAF3D0OD/job-bot/pull/14) (05.10) feat: 0.3.1 lien de candidature jobup
- [#16](https://github.com/0xCAF3D0OD/job-bot/pull/16) (05.10) feat: 0.4.0-a page Offres avec filtres toujours visibles
- [#17](https://github.com/0xCAF3D0OD/job-bot/pull/17) (05.10) feat: 0.4.0-b note et résumé des offres par l'IA
- [#18](https://github.com/0xCAF3D0OD/job-bot/pull/18) (05.10) feat: 0.4.1 propositions de blocs de profil par l'IA
- [#19](https://github.com/0xCAF3D0OD/job-bot/pull/19) (05.10) feat: 0.4.0-c notifications ntfy
- [#22](https://github.com/0xCAF3D0OD/job-bot/pull/22) (05.10) 0.5.0-a : suivi des candidatures
- [#23](https://github.com/0xCAF3D0OD/job-bot/pull/23) (05.10) 0.5.0-a : adresse séparée dans Mes coordonnées
- [#24](https://github.com/0xCAF3D0OD/job-bot/pull/24) (05.10) 0.5.0-b : lettre de motivation
- [#25](https://github.com/0xCAF3D0OD/job-bot/pull/25) (05.10) 0.5.0-c : CV adapté
- [#27](https://github.com/0xCAF3D0OD/job-bot/pull/27) (05.10) 0.6.0-a : page ORP et exports
- [#30](https://github.com/0xCAF3D0OD/job-bot/pull/30) (05.10) 0.6.1-a : offres expirées
- [#31](https://github.com/0xCAF3D0OD/job-bot/pull/31) (05.10) 0.6.1-b : page Aujourd'hui, profil en onglets, menu raccourci
- [#32](https://github.com/0xCAF3D0OD/job-bot/pull/32) (05.10) 0.6.1-c : filtres au choix
- [#33](https://github.com/0xCAF3D0OD/job-bot/pull/33) (05.10) 0.6.0-b : rappels ORP
- [#35](https://github.com/0xCAF3D0OD/job-bot/pull/35) (05.10) 0.7.0-a : expiration signalée
- [#37](https://github.com/0xCAF3D0OD/job-bot/pull/37) (05.10) 0.7.1-a : détail allégé et adresse de l'entreprise
- [#38](https://github.com/0xCAF3D0OD/job-bot/pull/38) (05.10) 0.7.1-b : adresse par le registre IDE
- [#40](https://github.com/0xCAF3D0OD/job-bot/pull/40) (05.10) 0.7.2 : adresse cherchée sur Internet
- [#41](https://github.com/0xCAF3D0OD/job-bot/pull/41) (05.10) 0.7.0-b : mots-clés sur les cartes
- [#43](https://github.com/0xCAF3D0OD/job-bot/pull/43) (05.10) 0.7.3 : postuler depuis la préparation, lien pour l'ORP
- [#44](https://github.com/0xCAF3D0OD/job-bot/pull/44) (05.10) 0.7.0-c : sites suivis, jobs.ch et LinkedIn
- [#45](https://github.com/0xCAF3D0OD/job-bot/pull/45) (05.10) fix : PDF sans en-têtes ni pages blanches, sur une page si possible
- [#48](https://github.com/0xCAF3D0OD/job-bot/pull/48) (05.10) 0.7.4-a : page Offres, pastilles, tri « Dernière action »
- [#50](https://github.com/0xCAF3D0OD/job-bot/pull/50) (05.10) ORP : choisir les colonnes affichées
- [#51](https://github.com/0xCAF3D0OD/job-bot/pull/51) (05.10) 0.7.4-b : logos des entreprises

#### Phase 2 : la plateforme s'élargit (6 au 15 octobre)

Actualités, Formations, entretiens, télétravail, offres douteuses, premières versions téléphone, Bilan et assistant.

- [#56](https://github.com/0xCAF3D0OD/job-bot/pull/56) (06.10) 0.8.0-a : cloche des alertes
- [#57](https://github.com/0xCAF3D0OD/job-bot/pull/57) (06.10) 0.8.0-b : onglet Actualités
- [#58](https://github.com/0xCAF3D0OD/job-bot/pull/58) (06.10) 0.9.0-a : actualités filtrées par domaine, pays et langue
- [#59](https://github.com/0xCAF3D0OD/job-bot/pull/59) (06.10) 0.9.0-b : sources suggérées et veilles par recherche
- [#60](https://github.com/0xCAF3D0OD/job-bot/pull/60) (06.10) 0.9.0-c : page Formations
- [#61](https://github.com/0xCAF3D0OD/job-bot/pull/61) (06.10) 0.10.0-a : profils d'essai, Actualités par profil
- [#62](https://github.com/0xCAF3D0OD/job-bot/pull/62) (06.10) 0.10.0-b : Formations par profil, mots-clés proposés par l'IA
- [#63](https://github.com/0xCAF3D0OD/job-bot/pull/63) (06.10) 0.11.0-b : Candidatures et preuves ORP réunies
- [#64](https://github.com/0xCAF3D0OD/job-bot/pull/64) (07.10) 0.11.0-a : page de connexion, API réservée
- [#65](https://github.com/0xCAF3D0OD/job-bot/pull/65) (07.10) Barre du haut sur une seule ligne, menu du compte
- [#66](https://github.com/0xCAF3D0OD/job-bot/pull/66) (07.10) 0.12.0-a : menu à six entrées, rubrique Candidatures
- [#67](https://github.com/0xCAF3D0OD/job-bot/pull/67) (07.10) 0.12.0-b : Aujourd'hui par catégories, Réglages regroupés, retour à la candidature
- [#68](https://github.com/0xCAF3D0OD/job-bot/pull/68) (07.10) Saisie Job-Room dans l'ordre de leur formulaire
- [#70](https://github.com/0xCAF3D0OD/job-bot/pull/70) (07.10) 0.13.0-a : onglet Alertes, Mes alertes
- [#71](https://github.com/0xCAF3D0OD/job-bot/pull/71) (07.10) 0.13.0-b : voir l'offre chez l'employeur
- [#73](https://github.com/0xCAF3D0OD/job-bot/pull/73) (07.10) 0.14.0-a : textes allégés, « Comment ça marche »
- [#74](https://github.com/0xCAF3D0OD/job-bot/pull/74) (07.10) 0.14.0-b : Alertes en assistant, puis résumé
- [#75](https://github.com/0xCAF3D0OD/job-bot/pull/75) (07.10) 0.14.0-c : offre, Preuves ORP, Diagnostic, Profil allégés
- [#76](https://github.com/0xCAF3D0OD/job-bot/pull/76) (07.10) 0.15.0 : suivi et preuves ORP en un onglet, en calendrier
- [#77](https://github.com/0xCAF3D0OD/job-bot/pull/77) (07.10) Suivi : panneau des cartes défilant, à la hauteur du calendrier
- [#78](https://github.com/0xCAF3D0OD/job-bot/pull/78) (07.10) 0.16.0-a : retour d'entretien
- [#79](https://github.com/0xCAF3D0OD/job-bot/pull/79) (07.10) 0.16.0-b : mes enseignements, préparer l'entretien, pistes de l'IA
- [#81](https://github.com/0xCAF3D0OD/job-bot/pull/81) (07.10) 0.17.0-a — Assistant : discussion et lecture des données
- [#82](https://github.com/0xCAF3D0OD/job-bot/pull/82) (07.10) 0.17.0-b — Assistant : contexte de la page, suggestions, liens, raccourcis
- [#84](https://github.com/0xCAF3D0OD/job-bot/pull/84) (07.10) 0.18.0-a — PDF, champs pour les formulaires, fiche à copier
- [#85](https://github.com/0xCAF3D0OD/job-bot/pull/85) (07.10) 0.18.0-b — Extension du navigateur : remplir le formulaire de l'employeur
- [#86](https://github.com/0xCAF3D0OD/job-bot/pull/86) (07.10) 0.18.1 — Extension compatible Firefox
- [#87](https://github.com/0xCAF3D0OD/job-bot/pull/87) (14.10) Offres : tri « Par jour », la mieux notée d'abord
- [#90](https://github.com/0xCAF3D0OD/job-bot/pull/90) (14.10) 0.19.0-a — Télétravail : repérage, règle « ouvert depuis la Suisse », filtre
- [#91](https://github.com/0xCAF3D0OD/job-bot/pull/91) (14.10) 0.19.0-b — Télétravail : sites d'offres à distance, alertes, rappel ORP
- [#92](https://github.com/0xCAF3D0OD/job-bot/pull/92) (14.10) 0.20.0 — Filtres des offres en cartes, courbe des notes
- [#93](https://github.com/0xCAF3D0OD/job-bot/pull/93) (14.10) Filtres : trait vertical, filtres dépliés vers le bas
- [#95](https://github.com/0xCAF3D0OD/job-bot/pull/95) (14.10) 0.21.0 — Accessibilité : contraste, couleur seule, zones de clic
- [#97](https://github.com/0xCAF3D0OD/job-bot/pull/97) (14.10) 0.22.0-a — Une action principale par page
- [#99](https://github.com/0xCAF3D0OD/job-bot/pull/99) (14.10) 0.22.0-b — Aides visibles : « ? », boutons qui expliquent, vérification des saisies
- [#101](https://github.com/0xCAF3D0OD/job-bot/pull/101) (14.10) Aujourd'hui : menus déroulants symétriques, collecte en une ligne
- [#102](https://github.com/0xCAF3D0OD/job-bot/pull/102) (14.10) 0.23.0 — Repérer les offres douteuses
- [#103](https://github.com/0xCAF3D0OD/job-bot/pull/103) (15.10) 0.24.0-a : contacts dans l'entreprise (recherches, suivi, relance)
- [#104](https://github.com/0xCAF3D0OD/job-bot/pull/104) (15.10) 0.24.0-b : premier message à un contact rédigé par l'IA
- [#105](https://github.com/0xCAF3D0OD/job-bot/pull/105) (15.10) 0.25.0-a : bulle temporaire, lignes dépliables, panneau latéral, préparation compacte
- [#106](https://github.com/0xCAF3D0OD/job-bot/pull/106) (15.10) 0.25.0-b : textes d'aide derrière le « ? », coûts dans les boutons
- [#107](https://github.com/0xCAF3D0OD/job-bot/pull/107) (15.10) 0.25.0-c : Actualités en page « journal »
- [#109](https://github.com/0xCAF3D0OD/job-bot/pull/109) (15.10) 0.26.0-a : menu burger, rien ne déborde sur téléphone
- [#110](https://github.com/0xCAF3D0OD/job-bot/pull/110) (15.10) Menu burger : trait droit, page figée derrière
- [#112](https://github.com/0xCAF3D0OD/job-bot/pull/112) (15.10) 0.26.0-b : action en bas, fiches ORP, écran d'accueil, cloche en carte
- [#114](https://github.com/0xCAF3D0OD/job-bot/pull/114) (15.10) 0.27.0 : téléphone, pages longues raccourcies
- [#115](https://github.com/0xCAF3D0OD/job-bot/pull/115) (15.10) Téléphone : envoi au clavier, « Filtrer » en carte, ouvertures fluides
- [#116](https://github.com/0xCAF3D0OD/job-bot/pull/116) (15.10) 0.28.0 : Actualités en modules à la manière de RTS
- [#117](https://github.com/0xCAF3D0OD/job-bot/pull/117) (15.10) 0.29.0 : téléphone, Candidatures et Profil
- [#118](https://github.com/0xCAF3D0OD/job-bot/pull/118) (15.10) 0.30.0-a : une formation terminée entre dans ton profil
- [#119](https://github.com/0xCAF3D0OD/job-bot/pull/119) (15.10) La plateforme s'appelle jobA1 — Less searching. More living.
- [#120](https://github.com/0xCAF3D0OD/job-bot/pull/120) (15.10) 0.30.0-b : demande de financement d'une formation à l'ORP
- [#121](https://github.com/0xCAF3D0OD/job-bot/pull/121) (15.10) 0.31.0 : relancer une candidature
- [#122](https://github.com/0xCAF3D0OD/job-bot/pull/122) (15.10) 0.32.0 : candidatures spontanées
- [#123](https://github.com/0xCAF3D0OD/job-bot/pull/123) (15.10) 0.33.0 : tes dates dans ton agenda
- [#124](https://github.com/0xCAF3D0OD/job-bot/pull/124) (15.10) 0.33.1-a : corrections de la revue 0.24 à 0.33
- [#126](https://github.com/0xCAF3D0OD/job-bot/pull/126) (15.10) 0.34.0 : bilan de ta recherche
- [#127](https://github.com/0xCAF3D0OD/job-bot/pull/127) (15.10) 0.35.0-a : revue des pages, ce qui sert la tâche
- [#128](https://github.com/0xCAF3D0OD/job-bot/pull/128) (15.10) 0.35.0-b : revue des pages, cohérence
- [#129](https://github.com/0xCAF3D0OD/job-bot/pull/129) (15.10) 0.35.0-c : revue des pages, détails
- [#130](https://github.com/0xCAF3D0OD/job-bot/pull/130) (15.10) 0.36.0 : formations, des cartes calmes et le suivi à part
- [#132](https://github.com/0xCAF3D0OD/job-bot/pull/132) (15.10) feat(0.37.0): la fiche d'une offre, en sections claires
- [#133](https://github.com/0xCAF3D0OD/job-bot/pull/133) (15.10) feat(0.38.0): Suivi, une carte, une prochaine étape, le reste à part
- [#134](https://github.com/0xCAF3D0OD/job-bot/pull/134) (15.10) feat(0.39.0): préparer une candidature en trois temps
- [#135](https://github.com/0xCAF3D0OD/job-bot/pull/135) (15.10) feat(0.40.0): réglages, une rubrique à la fois, des lignes calmes
- [#136](https://github.com/0xCAF3D0OD/job-bot/pull/136) (15.10) feat(0.41.0): mon parcours, documents et blocs plus calmes
- [#137](https://github.com/0xCAF3D0OD/job-bot/pull/137) (15.10) fix(0.41.1): revue, menu « ⋯ » commun, une classe de section, ménage CSS
- [#141](https://github.com/0xCAF3D0OD/job-bot/pull/141) (15.10) feat(0.42.0): l'assistant propose, tu confirmes
- [#142](https://github.com/0xCAF3D0OD/job-bot/pull/142) (15.10) feat(0.43.0): moins de « ? », l'assistant explique
- [#143](https://github.com/0xCAF3D0OD/job-bot/pull/143) (15.10) feat(0.44.0): Aujourd'hui en tableau de bord
- [#144](https://github.com/0xCAF3D0OD/job-bot/pull/144) (15.10) feat(0.45.0): le Bilan dans le style du tableau de bord
- [#147](https://github.com/0xCAF3D0OD/job-bot/pull/147) (15.10) feat(0.46.0): illustrations animées
- [#148](https://github.com/0xCAF3D0OD/job-bot/pull/148) (15.10) feat(0.47.0): micro-interactions

#### Phase 3 : un produit en ligne (16 au 22 octobre)

Illustrations et accueil, extension du navigateur, entraînement aux entretiens, comptes étanches et sécurité, sauvegardes, mise en production, formules, version 1.0.

- [#149](https://github.com/0xCAF3D0OD/job-bot/pull/149) (16.10) feat(0.47.1): moments illustrés et retours d'actions
- [#150](https://github.com/0xCAF3D0OD/job-bot/pull/150) (16.10) fix(0.47.2): illustrations à côté des cartes, plus grandes
- [#151](https://github.com/0xCAF3D0OD/job-bot/pull/151) (16.10) feat(0.48.0): carte de réussite, transition des pages, images des blocs larges
- [#152](https://github.com/0xCAF3D0OD/job-bot/pull/152) (16.10) fix(0.48.1): illustrations à leur place
- [#153](https://github.com/0xCAF3D0OD/job-bot/pull/153) (16.10) feat(0.48.2): des blocs à leur taille, de l'information plutôt que du vide
- [#157](https://github.com/0xCAF3D0OD/job-bot/pull/157) (16.10) feat(0.50.0): chaque donnée appartient à un compte, séparé par la base
- [#158](https://github.com/0xCAF3D0OD/job-bot/pull/158) (16.10) feat(0.51.0): comptes invités, rubrique Plateforme, plafonds de l'IA par compte
- [#159](https://github.com/0xCAF3D0OD/job-bot/pull/159) (16.10) feat(0.52.0): une adresse de réception par compte
- [#160](https://github.com/0xCAF3D0OD/job-bot/pull/160) (16.10) feat(0.53.0): tes données, export et suppression du compte
- [#161](https://github.com/0xCAF3D0OD/job-bot/pull/161) (16.10) feat(0.53.1): page de connexion en deux moitiés
- [#162](https://github.com/0xCAF3D0OD/job-bot/pull/162) (16.10) feat(0.54.0): l'accueil après la première connexion, façon Duolingo
- [#163](https://github.com/0xCAF3D0OD/job-bot/pull/163) (16.10) feat(0.55.0): les illustrations de jobA1, des images générées
- [#164](https://github.com/0xCAF3D0OD/job-bot/pull/164) (16.10) feat(0.55.1): les pages qui chargent gardent leurs dessins animés
- [#165](https://github.com/0xCAF3D0OD/job-bot/pull/165) (16.10) feat(0.55.2): la connexion illustrée par la ville et le bureau
- [#166](https://github.com/0xCAF3D0OD/job-bot/pull/166) (17.10) feat(0.55.3): le soir qui tombe sur la connexion, en sombre
- [#169](https://github.com/0xCAF3D0OD/job-bot/pull/169) (17.10) feat(0.56.0): le titre animé, un personnage par heure
- [#170](https://github.com/0xCAF3D0OD/job-bot/pull/170) (18.10) fix(0.56.1): revue des comptes, la sécurité d'abord
- [#171](https://github.com/0xCAF3D0OD/job-bot/pull/171) (18.10) fix(0.56.2): revue, suite — l'assistant, le ménage, l'accessibilité
- [#172](https://github.com/0xCAF3D0OD/job-bot/pull/172) (18.10) feat(0.57.0): l'extension remplit Job-Room, « déclarée dans Job-Room » suivi
- [#174](https://github.com/0xCAF3D0OD/job-bot/pull/174) (18.10) feat(0.58.0): l'extension prête pour la boutique de Mozilla, relier en un clic
- [#176](https://github.com/0xCAF3D0OD/job-bot/pull/176) (18.10) feat(0.59.0): la démo publique, sans connexion, en lecture seule, données fictives
- [#177](https://github.com/0xCAF3D0OD/job-bot/pull/177) (18.10) feat(0.59.1): make demo, la démo en local en une commande
- [#178](https://github.com/0xCAF3D0OD/job-bot/pull/178) (18.10) feat(0.60.0): des offres plus légères, une ligne par jour, une offre sur une ligne
- [#179](https://github.com/0xCAF3D0OD/job-bot/pull/179) (18.10) feat(0.61.0): les actions rangées dans « ⋯ »
- [#180](https://github.com/0xCAF3D0OD/job-bot/pull/180) (18.10) feat(0.62.0): s'entraîner à l'entretien
- [#181](https://github.com/0xCAF3D0OD/job-bot/pull/181) (18.10) fix(0.62.1): revue 0.57-0.62, garde-fou de la démo et jeton de liaison
- [#182](https://github.com/0xCAF3D0OD/job-bot/pull/182) (18.10) fix(0.62.2): revue 0.57-0.62, assistant v8, cohérence, accessibilité, ménage
- [#183](https://github.com/0xCAF3D0OD/job-bot/pull/183) (18.10) feat(0.63.0): la démo en ligne
- [#186](https://github.com/0xCAF3D0OD/job-bot/pull/186) (18.10) feat(0.64.0): étanchéité des comptes dans la base, règles de sécurité écrites
- [#187](https://github.com/0xCAF3D0OD/job-bot/pull/187) (18.10) feat(0.64.1): aucun lien entre deux comptes, tâches qui gardent leur compte
- [#188](https://github.com/0xCAF3D0OD/job-bot/pull/188) (18.10) feat(0.64.2): connexion et protections HTTP
- [#189](https://github.com/0xCAF3D0OD/job-bot/pull/189) (18.10) feat(0.65.0): la page de maintenance
- [#190](https://github.com/0xCAF3D0OD/job-bot/pull/190) (18.10) feat(0.65.1): maintenance en lecture seule, et son dessin animé
- [#192](https://github.com/0xCAF3D0OD/job-bot/pull/192) (19.10) feat(0.66.0): les sauvegardes automatiques
- [#194](https://github.com/0xCAF3D0OD/job-bot/pull/194) (19.10) feat(0.67.0): le rendez-vous ORP
- [#195](https://github.com/0xCAF3D0OD/job-bot/pull/195) (19.10) feat(0.67.1): des textes plus courts
- [#196](https://github.com/0xCAF3D0OD/job-bot/pull/196) (19.10) feat(0.67.2): après le rendez-vous ORP
- [#198](https://github.com/0xCAF3D0OD/job-bot/pull/198) (19.10) feat(0.67.4): la déclaration Job-Room en liste
- [#201](https://github.com/0xCAF3D0OD/job-bot/pull/201) (19.10) feat(0.68.0): le bon rythme
- [#202](https://github.com/0xCAF3D0OD/job-bot/pull/202) (19.10) feat(0.68.1): la pause, le signal de la semaine, tes semaines
- [#203](https://github.com/0xCAF3D0OD/job-bot/pull/203) (19.10) feat(0.69.0): les certificats de travail, décodés
- [#204](https://github.com/0xCAF3D0OD/job-bot/pull/204) (19.10) feat(0.69.1): la lettre de correction, le certificat intermédiaire
- [#205](https://github.com/0xCAF3D0OD/job-bot/pull/205) (19.10) 0.70.0 : des titres qui s'affichent au lieu de parler
- [#206](https://github.com/0xCAF3D0OD/job-bot/pull/206) (19.10) 0.70.1 : les textes d'aide triés, les prix hors des boutons
- [#207](https://github.com/0xCAF3D0OD/job-bot/pull/207) (19.10) 0.70.2 : la capsule à droite
- [#208](https://github.com/0xCAF3D0OD/job-bot/pull/208) (19.10) 0.70.3 : trois entrées, Progresser
- [#209](https://github.com/0xCAF3D0OD/job-bot/pull/209) (19.10) 0.70.4 : la capsule qui se déroule
- [#210](https://github.com/0xCAF3D0OD/job-bot/pull/210) (19.10) 0.70.5 : Progresser dans la capsule, la barre d'onglets du téléphone
- [#211](https://github.com/0xCAF3D0OD/job-bot/pull/211) (19.10) 0.70.6 : les formations en cartes aérées, les logos en carrés arrondis
- [#213](https://github.com/0xCAF3D0OD/job-bot/pull/213) (19.10) 0.71.0 : Aujourd'hui épuré
- [#214](https://github.com/0xCAF3D0OD/job-bot/pull/214) (19.10) 0.71.1 : la page en cours, entourée à main levée
- [#215](https://github.com/0xCAF3D0OD/job-bot/pull/215) (19.10) 0.71.2 : le nouveau logo et la mascotte de l'assistant
- [#216](https://github.com/0xCAF3D0OD/job-bot/pull/216) (19.10) 0.71.3 : le logo au diamant, « jobA1 » sans personnage
- [#217](https://github.com/0xCAF3D0OD/job-bot/pull/217) (19.10) 0.71.4 : retirer la boucle à main levée de la page en cours
- [#218](https://github.com/0xCAF3D0OD/job-bot/pull/218) (19.10) 0.71.5 — Les trois visages de l'assistant
- [#219](https://github.com/0xCAF3D0OD/job-bot/pull/219) (19.10) 0.71.6 — Le logo choisi : un trait qui entoure le diamant
- [#220](https://github.com/0xCAF3D0OD/job-bot/pull/220) (20.10) 0.72.0 — L'iconographie
- [#221](https://github.com/0xCAF3D0OD/job-bot/pull/221) (20.10) 0.73.0 — S'inscrire, sur demande
- [#223](https://github.com/0xCAF3D0OD/job-bot/pull/223) (20.10) feat(0.74.0): le logo, le visage du 1 (docs/102)
- [#226](https://github.com/0xCAF3D0OD/job-bot/pull/226) (20.10) feat(0.75.0): premiers pas d'un nouveau compte, l'interface (docs/104)
- [#229](https://github.com/0xCAF3D0OD/job-bot/pull/229) (20.10) feat(0.75.1): fermer son compte, aussi depuis le menu (docs/105)
- [#230](https://github.com/0xCAF3D0OD/job-bot/pull/230) (20.10) feat(0.76.0): des Réglages épurés (docs/106)
- [#232](https://github.com/0xCAF3D0OD/job-bot/pull/232) (20.10) feat(0.76.2): l'accent au bleu du logo (docs/107)
- [#233](https://github.com/0xCAF3D0OD/job-bot/pull/233) (20.10) feat(0.77.0): annuler plutôt que confirmer, l'aide au doigt, le Diagnostic à l'exploitant (docs/108)
- [#234](https://github.com/0xCAF3D0OD/job-bot/pull/234) (20.10) feat(0.77.1): renommer sur place, plus aucune fenêtre du navigateur (docs/108)
- [#238](https://github.com/0xCAF3D0OD/job-bot/pull/238) (20.10) feat(0.77.5): le menu comme Sphere (docs/109)
- [#240](https://github.com/0xCAF3D0OD/job-bot/pull/240) (20.10) feat(0.78.0): les Réglages comme les CFF (docs/110)
- [#242](https://github.com/0xCAF3D0OD/job-bot/pull/242) (20.10) feat(0.78.2): le Profil comme les CFF (docs/110)
- [#243](https://github.com/0xCAF3D0OD/job-bot/pull/243) (20.10) fix(0.78.3): retours d'affichage des Réglages (docs/110)
- [#245](https://github.com/0xCAF3D0OD/job-bot/pull/245) (20.10) feat(0.79.0): une adresse d'alerte à jobA1 pour les invités (docs/104)
- [#248](https://github.com/0xCAF3D0OD/job-bot/pull/248) (20.10) feat(0.81.0): ajouter une offre trouvée ailleurs (docs/111)
- [#249](https://github.com/0xCAF3D0OD/job-bot/pull/249) (21.10) feat(0.80.0): des offres dès le premier jour, par la recherche publique de jobup (docs/104)
- [#251](https://github.com/0xCAF3D0OD/job-bot/pull/251) (21.10) feat(0.82.0): les codes et les messages des sites (docs/112)
- [#252](https://github.com/0xCAF3D0OD/job-bot/pull/252) (21.10) feat(0.82.0): les codes et les messages des sites, sur main (docs/112)
- [#253](https://github.com/0xCAF3D0OD/job-bot/pull/253) (21.10) fix(0.82.1): la page d'attente refaite (docs/79)
- [#254](https://github.com/0xCAF3D0OD/job-bot/pull/254) (21.10) fix(0.82.2): l'assistant ne sort plus du cadre sur téléphone (docs/101)
- [#257](https://github.com/0xCAF3D0OD/job-bot/pull/257) (21.10) feat(0.83.0): la boîte des invités à part, lue puis vidée (docs/113)
- [#258](https://github.com/0xCAF3D0OD/job-bot/pull/258) (21.10) fix(0.83.1): la page Alertes remise en ordre (docs/113)
- [#259](https://github.com/0xCAF3D0OD/job-bot/pull/259) (21.10) fix(0.83.2): la page Alertes en deux colonnes sur ordinateur (docs/113)
- [#260](https://github.com/0xCAF3D0OD/job-bot/pull/260) (21.10) feat(0.84.0): « Cette note ne me correspond pas » (docs/114)
- [#261](https://github.com/0xCAF3D0OD/job-bot/pull/261) (21.10) fix(0.84.1): l'extension dans la boutique de Mozilla (docs/71)
- [#262](https://github.com/0xCAF3D0OD/job-bot/pull/262) (21.10) fix(0.84.2): la page Alertes resserrée, les pastilles, les guides retrouvables
- [#263](https://github.com/0xCAF3D0OD/job-bot/pull/263) (21.10) fix(0.84.3): le résumé des alertes structuré, l'image de l'assistant, la maintenance sans carte
- [#265](https://github.com/0xCAF3D0OD/job-bot/pull/265) (21.10) feat(0.85.0): seulement le métier — recommandations hors métier écartées, actualités par familles de métiers
- [#266](https://github.com/0xCAF3D0OD/job-bot/pull/266) (21.10) feat(0.86.0): lier ses alertes existantes par un transfert (docs/116 §1)
- [#267](https://github.com/0xCAF3D0OD/job-bot/pull/267) (21.10) fix(0.86.1): les règles de l'interface appliquées, audit des rangées à zéro
- [#269](https://github.com/0xCAF3D0OD/job-bot/pull/269) (21.10) feat(0.87.0): le poids des pages (docs/117 §3)
- [#270](https://github.com/0xCAF3D0OD/job-bot/pull/270) (21.10) feat(0.88.0): l'accessibilité vérifiée (docs/117 §1 et §2)
- [#271](https://github.com/0xCAF3D0OD/job-bot/pull/271) (21.10) feat(0.89.0): les règles de l'interface partout (docs/118)
- [#273](https://github.com/0xCAF3D0OD/job-bot/pull/273) (21.10) feat(0.90.0): le code hors de la notification, les copies d'alertes limitées (docs/120)
- [#275](https://github.com/0xCAF3D0OD/job-bot/pull/275) (22.10) Restaurer la 0.90.0 (#273), perdue de main
- [#277](https://github.com/0xCAF3D0OD/job-bot/pull/277) (22.10) feat(0.91.0): le profil depuis le CV à l'accueil (docs/121 §A)
- [#278](https://github.com/0xCAF3D0OD/job-bot/pull/278) (22.10) feat(0.92.0): les alertes préparées par métier (docs/121 §B, docs/122)
- [#279](https://github.com/0xCAF3D0OD/job-bot/pull/279) (22.10) 0.93.0 : la note expliquée (docs/121 §C)
- [#280](https://github.com/0xCAF3D0OD/job-bot/pull/280) (22.10) 0.93.1 : la note de la démo a du sens pour chaque offre
- [#281](https://github.com/0xCAF3D0OD/job-bot/pull/281) (22.10) 0.94.0 : le visage du 1, le mois ORP et les états (docs/123)
- [#283](https://github.com/0xCAF3D0OD/job-bot/pull/283) (22.10) 0.95.0 : rien d'urgent, les victoires, Aujourd'hui en compact (docs/123)
- [#284](https://github.com/0xCAF3D0OD/job-bot/pull/284) (22.10) 0.96.0 : le personnage se transforme (chargement des pages)
- [#286](https://github.com/0xCAF3D0OD/job-bot/pull/286) (22.10) 0.97.0 : les offres du jour une par une, l'étape « Suivre » (docs/124)
- [#288](https://github.com/0xCAF3D0OD/job-bot/pull/288) (22.10) 0.98.0 : les formules Essentiel et Plus, sans paiement (docs/125)
- [#289](https://github.com/0xCAF3D0OD/job-bot/pull/289) (22.10) 0.99.0 : le paiement de Plus par Payrexx, fermé par défaut (docs/125)
- [#293](https://github.com/0xCAF3D0OD/job-bot/pull/293) (22.10) 1.0.0 : trois entrées, le Bilan au menu, les mêmes mots partout (docs/126)
- [#294](https://github.com/0xCAF3D0OD/job-bot/pull/294) (22.10) 1.0.1 : pied de page, À propos, lettre d'exemple, fiche du test (docs/126, docs/127)

#### Phase 4 : règles d'interface et échelles de design (22 au 31 octobre)

L'interface rangée (1.1 à 1.5), les règles d'interface écrites, les échelles 1.6.x page par page, les premiers audits automatiques en CI.

- [#296](https://github.com/0xCAF3D0OD/job-bot/pull/296) (22.10) feat(1.1.0): les premiers pas, une seule prochaine action
- [#299](https://github.com/0xCAF3D0OD/job-bot/pull/299) (22.10) feat(1.2.0): « À faire » rangé, une carte un rôle
- [#300](https://github.com/0xCAF3D0OD/job-bot/pull/300) (22.10) feat(1.3.0): le Suivi et le Rendez-vous rangés
- [#301](https://github.com/0xCAF3D0OD/job-bot/pull/301) (22.10) feat(1.3.1): Profil, Réglages, Formations et Alertes rangés
- [#302](https://github.com/0xCAF3D0OD/job-bot/pull/302) (22.10) feat(1.4.0): le nécessaire, chaque information aide à décider
- [#303](https://github.com/0xCAF3D0OD/job-bot/pull/303) (22.10) feat(1.4.1): phrases courtes, interrupteurs, texte collé
- [#304](https://github.com/0xCAF3D0OD/job-bot/pull/304) (22.10) feat(1.5.0): les vues choisies, une chose à la fois
- [#305](https://github.com/0xCAF3D0OD/job-bot/pull/305) (22.10) fix(1.5.1): la colonne du Suivi défile à la hauteur du calendrier, les preuves en bandeau
- [#306](https://github.com/0xCAF3D0OD/job-bot/pull/306) (22.10) docs: règles d'interface et d'ergonomie
- [#308](https://github.com/0xCAF3D0OD/job-bot/pull/308) (23.10) 1.6.0 : échelles de design, le socle (rendu identique)
- [#310](https://github.com/0xCAF3D0OD/job-bot/pull/310) (23.10) 1.6.2 : échelles, le commun (graisses, interlignes, orange unique)
- [#311](https://github.com/0xCAF3D0OD/job-bot/pull/311) (23.10) 1.6.3 : Aujourd'hui à l'échelle, initiales sans orange
- [#316](https://github.com/0xCAF3D0OD/job-bot/pull/316) (24.10) 1.6.7 : le Bilan à l'échelle
- [#318](https://github.com/0xCAF3D0OD/job-bot/pull/318) (24.10) 1.6.9 : Alertes, Profil et Réglages à l'échelle
- [#319](https://github.com/0xCAF3D0OD/job-bot/pull/319) (24.10) 1.6.10 : Formations, Actualités et l'assistant à l'échelle
- [#320](https://github.com/0xCAF3D0OD/job-bot/pull/320) (24.10) 1.6.11 : pages publiques et composants partagés à l'échelle
- [#325](https://github.com/0xCAF3D0OD/job-bot/pull/325) (24.10) 1.6.15 : repères du jour et des cases, couleurs sur les variables
- [#326](https://github.com/0xCAF3D0OD/job-bot/pull/326) (24.10) 1.6.16 : tuile du visage sur les variables, étiquette, points des premiers pas
- [#327](https://github.com/0xCAF3D0OD/job-bot/pull/327) (24.10) 1.6.17 : date en étiquette, écrans vides en bouton principal, devise retirée
- [#329](https://github.com/0xCAF3D0OD/job-bot/pull/329) (24.10) 1.6.19 : Bilan, conclusion en haut et détail replié ; tuiles sans libellé coupé
- [#330](https://github.com/0xCAF3D0OD/job-bot/pull/330) (25.10) fix(1.6.20): Suivi, l'essentiel d'abord ; repliables en 600 ; refus en gris
- [#333](https://github.com/0xCAF3D0OD/job-bot/pull/333) (25.10) fix(1.6.23): Rendez-vous, la conclusion en haut avec « Préparer », la feuille sur une colonne, le mois replié
- [#335](https://github.com/0xCAF3D0OD/job-bot/pull/335) (25.10) feat(1.6.25): Actualités retirées de l'interface ; le code serveur reste
- [#337](https://github.com/0xCAF3D0OD/job-bot/pull/337) (25.10) fix(1.6.27): revue sur ordinateur, jours réels, Assistant, deux listes au Suivi, Réglages sans jargon
- [#339](https://github.com/0xCAF3D0OD/job-bot/pull/339) (25.10) 1.6.29 : largeur sur ordinateur
- [#341](https://github.com/0xCAF3D0OD/job-bot/pull/341) (26.10) 1.6.31 : règles d'interface, les références classées par autorité
- [#342](https://github.com/0xCAF3D0OD/job-bot/pull/342) (26.10) 1.6.32 : les largeurs revues à partir des références
- [#343](https://github.com/0xCAF3D0OD/job-bot/pull/343) (26.10) 1.6.33 : une seule pastille de nombre, bordée de la couleur du fond
- [#346](https://github.com/0xCAF3D0OD/job-bot/pull/346) (26.10) 1.6.36 : l'historique sans conflit, un fichier par version (changelog.d/)
- [#356](https://github.com/0xCAF3D0OD/job-bot/pull/356) (26.10) 1.6.46 : en-tête sans capsule, --accent-band, règles d'Aujourd'hui
- [#358](https://github.com/0xCAF3D0OD/job-bot/pull/358) (26.10) 1.6.49 : composant ActionBand, la bande d'action
- [#359](https://github.com/0xCAF3D0OD/job-bot/pull/359) (26.10) 1.6.47 : Offres, un seul « + Ajouter », la Note en ligne, la marge des filtres
- [#360](https://github.com/0xCAF3D0OD/job-bot/pull/360) (26.10) 1.6.50 : écran de tri des offres du jour, bande d'action d'Offres
- [#361](https://github.com/0xCAF3D0OD/job-bot/pull/361) (26.10) 1.6.51 : Aujourd'hui en une colonne
- [#366](https://github.com/0xCAF3D0OD/job-bot/pull/366) (27.10) feat(1.6.55): barre d'outils des Offres
- [#374](https://github.com/0xCAF3D0OD/job-bot/pull/374) (27.10) feat(1.6.62): le Bilan selon la planche « 3 et 4. Bilan »
- [#376](https://github.com/0xCAF3D0OD/job-bot/pull/376) (27.10) 1.6.65 : Réglages, une carte par réglage (composants partagés)
- [#377](https://github.com/0xCAF3D0OD/job-bot/pull/377) (27.10) feat(1.6.66): Réglages en cartes, première partie
- [#379](https://github.com/0xCAF3D0OD/job-bot/pull/379) (27.10) feat(1.6.67): Réglages en cartes, seconde partie
- [#381](https://github.com/0xCAF3D0OD/job-bot/pull/381) (27.10) feat(1.6.70): Alertes selon la planche « 6. Alertes »
- [#383](https://github.com/0xCAF3D0OD/job-bot/pull/383) (27.10) feat(1.6.72): recherche globale
- [#385](https://github.com/0xCAF3D0OD/job-bot/pull/385) (27.10) 1.6.74 : pastille d'état et dates (composants partagés, règles)
- [#386](https://github.com/0xCAF3D0OD/job-bot/pull/386) (27.10) feat(1.6.75): Ligne d'offre, un seul composant partout
- [#387](https://github.com/0xCAF3D0OD/job-bot/pull/387) (27.10) feat(1.6.76): Suivi filtré par mots, « Tout voir (N) » de la recherche
- [#388](https://github.com/0xCAF3D0OD/job-bot/pull/388) (27.10) feat: illustrations aux écrans vides et aux réussites, écran « Pas de connexion »
- [#390](https://github.com/0xCAF3D0OD/job-bot/pull/390) (27.10) Le numéro de version donné à la fusion : plus aucun fichier partagé dans une PR
- [#392](https://github.com/0xCAF3D0OD/job-bot/pull/392) (28.10) Tête de carte, Copier et ⋯ : composants communs
- [#393](https://github.com/0xCAF3D0OD/job-bot/pull/393) (28.10) feat: phrase « pourquoi » du tri sur une ligne, visage du 1 à l'accueil et à l'engagement
- [#394](https://github.com/0xCAF3D0OD/job-bot/pull/394) (28.10) Vide et chargement : composants communs
- [#395](https://github.com/0xCAF3D0OD/job-bot/pull/395) (28.10) feat: la fiche d'une offre en cartes
- [#396](https://github.com/0xCAF3D0OD/job-bot/pull/396) (28.10) CI : audit téléphone de la démo (320, 360, 390 px)
- [#398](https://github.com/0xCAF3D0OD/job-bot/pull/398) (28.10) feat: pastille d'état et dates dans les pages
- [#403](https://github.com/0xCAF3D0OD/job-bot/pull/403) (28.10) Formulaires : composants communs
- [#404](https://github.com/0xCAF3D0OD/job-bot/pull/404) (28.10) feat: composants communs dans les pages
- [#406](https://github.com/0xCAF3D0OD/job-bot/pull/406) (28.10) Structure téléphone : composants communs
- [#409](https://github.com/0xCAF3D0OD/job-bot/pull/409) (29.10) feat: formulaires des pages (FormField, erreurs, boutons)
- [#414](https://github.com/0xCAF3D0OD/job-bot/pull/414) (29.10) Champs : forme commune, cases dessinées, consentements
- [#415](https://github.com/0xCAF3D0OD/job-bot/pull/415) (29.10) Info-bulle : WCAG 1.4.13
- [#416](https://github.com/0xCAF3D0OD/job-bot/pull/416) (29.10) Barres de défilement aux couleurs de la plateforme
- [#417](https://github.com/0xCAF3D0OD/job-bot/pull/417) (29.10) feat: Profil sur téléphone (structure téléphone, étape 1)
- [#422](https://github.com/0xCAF3D0OD/job-bot/pull/422) (29.10) feat: Réglages en liste groupée (structure téléphone, étape 2)
- [#426](https://github.com/0xCAF3D0OD/job-bot/pull/426) (29.10) Cloche en plein écran sur téléphone
- [#427](https://github.com/0xCAF3D0OD/job-bot/pull/427) (29.10) fix: liste des Réglages selon les décisions de Kevin
- [#429](https://github.com/0xCAF3D0OD/job-bot/pull/429) (29.10) feat: relecture de la lettre avant affichage (rédacteur puis relecteur)
- [#431](https://github.com/0xCAF3D0OD/job-bot/pull/431) (29.10) feat: Offres sur téléphone (structure téléphone, étape 3)
- [#433](https://github.com/0xCAF3D0OD/job-bot/pull/433) (29.10) feat: phrase « pourquoi » cohérente avec la note
- [#434](https://github.com/0xCAF3D0OD/job-bot/pull/434) (29.10) feat: la vraie plateforme en ligne, images par GitHub, make deploy depuis le Mac (docs/136)
- [#440](https://github.com/0xCAF3D0OD/job-bot/pull/440) (29.10) feat(panneau): parties communes du tri et du panneau de commande
- [#443](https://github.com/0xCAF3D0OD/job-bot/pull/443) (29.10) feat: tri pas à pas et panneau de commande sur téléphone
- [#444](https://github.com/0xCAF3D0OD/job-bot/pull/444) (29.10) feat: relances une à une sur téléphone
- [#449](https://github.com/0xCAF3D0OD/job-bot/pull/449) (30.10) feat: fiche d'une offre, panneau de commande sur téléphone
- [#451](https://github.com/0xCAF3D0OD/job-bot/pull/451) (30.10) fix(lettres): une affirmation plus forte que le profil est réécrite ou retirée
- [#452](https://github.com/0xCAF3D0OD/job-bot/pull/452) (31.10) feat: Préparer sur téléphone, panneau de commande et feuille des versions
- [#453](https://github.com/0xCAF3D0OD/job-bot/pull/453) (02.11) feat: « Pas vrai » sur une phrase de la lettre
- [#454](https://github.com/0xCAF3D0OD/job-bot/pull/454) (31.10) feat: étapes datées par compte pour le test utilisateurs

#### Phase 5 : la nouvelle identité mobile (1er au 7 novembre)

Jetons clair et sombre, barre du bas, téléphone d'après les maquettes, personnage, Get'emAll, règles de sécurité des données.

- [#459](https://github.com/0xCAF3D0OD/job-bot/pull/459) (02.11) docs(139): nouvelle identité mobile, maquettes, règles et décisions D1 à D10
- [#461](https://github.com/0xCAF3D0OD/job-bot/pull/461) (02.11) feat(style): tokens clair et sombre chaud de la nouvelle identité
- [#462](https://github.com/0xCAF3D0OD/job-bot/pull/462) (02.11) Barre du bas du téléphone : cinq onglets et rond dans un creux
- [#463](https://github.com/0xCAF3D0OD/job-bot/pull/463) (02.11) En-tête du téléphone selon les maquettes (D11)
- [#464](https://github.com/0xCAF3D0OD/job-bot/pull/464) (02.11) Accueil du téléphone selon la maquette (docs/139, étape 4)
- [#466](https://github.com/0xCAF3D0OD/job-bot/pull/466) (02.11) Candidatures : trois vues, Alertes en lien, outils du téléphone (docs/139, étape 5a)
- [#467](https://github.com/0xCAF3D0OD/job-bot/pull/467) (02.11) Candidatures : À traiter, cartes et groupes par jour (docs/139, étape 5b)
- [#469](https://github.com/0xCAF3D0OD/job-bot/pull/469) (02.11) Candidatures : la feuille Filtres de la maquette (docs/139, étape 5c)
- [#470](https://github.com/0xCAF3D0OD/job-bot/pull/470) (02.11) Candidatures : actions « ⋯ », filtres sans résultat et connexion perdue (docs/139, étape 5d)
- [#471](https://github.com/0xCAF3D0OD/job-bot/pull/471) (03.11) Candidatures : un seul nombre « À traiter », anneau de note, taux minimum, « Afficher aussi » (docs/139, étape 5e)
- [#472](https://github.com/0xCAF3D0OD/job-bot/pull/472) (03.11) Candidatures : anneau de note de la maquette, phrase fidèle à la liste, colonne de droite
- [#474](https://github.com/0xCAF3D0OD/job-bot/pull/474) (03.11) Contrôle segmenté en carte sur rail, puces teintées (D4)
- [#475](https://github.com/0xCAF3D0OD/job-bot/pull/475) (03.11) Fiche d'une offre en sous-page sur téléphone (étape 6a)
- [#476](https://github.com/0xCAF3D0OD/job-bot/pull/476) (03.11) Interface : fiche d'une offre selon la maquette mobile (étape 6b)
- [#477](https://github.com/0xCAF3D0OD/job-bot/pull/477) (04.11) Interface : Ma candidature, tête, étapes et barre du bas (étape 7a)
- [#478](https://github.com/0xCAF3D0OD/job-bot/pull/478) (04.11) Interface : Ma candidature, cartes Lettre et CV (étape 7b)
- [#479](https://github.com/0xCAF3D0OD/job-bot/pull/479) (04.11) Interface : Ma candidature, Postuler et « J'ai postulé » (étape 7c)
- [#482](https://github.com/0xCAF3D0OD/job-bot/pull/482) (04.11) Interface : réglage Apparence (Clair, Sombre, Auto)
- [#484](https://github.com/0xCAF3D0OD/job-bot/pull/484) (04.11) Interface : Bilan › ORP (étape 8a)
- [#485](https://github.com/0xCAF3D0OD/job-bot/pull/485) (04.11) Interface : sous-page Suivi ORP (étape 8b)
- [#486](https://github.com/0xCAF3D0OD/job-bot/pull/486) (04.11) Interface : « C'est fait ! » quand l'objectif ORP est atteint (étape 8c)
- [#487](https://github.com/0xCAF3D0OD/job-bot/pull/487) (04.11) Interface : Bilan › Résultats selon la maquette (étape 8d)
- [#489](https://github.com/0xCAF3D0OD/job-bot/pull/489) (04.11) Interface : Bilan › Formations selon la maquette (étape 8e)
- [#491](https://github.com/0xCAF3D0OD/job-bot/pull/491) (04.11) Tests et docs : codes d'adresse d'alerte factices (audit sécurité)
- [#493](https://github.com/0xCAF3D0OD/job-bot/pull/493) (04.11) Notifications 9a : page, filtre, groupes par jour, « Tout lire » annulable
- [#494](https://github.com/0xCAF3D0OD/job-bot/pull/494) (04.11) Sécurité : règles des données utilisateurs, export protégé
- [#495](https://github.com/0xCAF3D0OD/job-bot/pull/495) (04.11) Actualités : retirer le code serveur, garder les tables
- [#497](https://github.com/0xCAF3D0OD/job-bot/pull/497) (04.11) Sécurité : coordonnées, vocaux et export protégé
- [#498](https://github.com/0xCAF3D0OD/job-bot/pull/498) (04.11) Formations : avancement par modules (B19)
- [#499](https://github.com/0xCAF3D0OD/job-bot/pull/499) (04.11) Ménage : consigne assistant v21 et « N sources » des profils d'essai
- [#500](https://github.com/0xCAF3D0OD/job-bot/pull/500) (05.11) Tes données : l'export demande le mot de passe
- [#501](https://github.com/0xCAF3D0OD/job-bot/pull/501) (05.11) Notifications : icône et action par genre, meilleure offre en mots (étape 9b)
- [#502](https://github.com/0xCAF3D0OD/job-bot/pull/502) (05.11) Page Compte : sommaire du profil et des réglages, menu de l'initiale réduit (étape 10a)
- [#504](https://github.com/0xCAF3D0OD/job-bot/pull/504) (05.11) Réglages : une rubrique par page, seuil en mots, « Supprimer mon compte » (étape 10b)
- [#506](https://github.com/0xCAF3D0OD/job-bot/pull/506) (05.11) Interface : l'Assistant en onglet plein écran sur téléphone (étape 11a)
- [#507](https://github.com/0xCAF3D0OD/job-bot/pull/507) (05.11) Interface : les premiers pas en 4 étapes (étape 11b)
- [#508](https://github.com/0xCAF3D0OD/job-bot/pull/508) (05.11) Premiers pas (11b-suite) : « Annuler » après « Écarter », télétravail depuis la Suisse, --on-brand-surface, police, budget css-premier
- [#510](https://github.com/0xCAF3D0OD/job-bot/pull/510) (05.11) Fluidité : barre du bas adoucie, chiffre de la note, Proche dès 75, lignes d'une hauteur, fondu des pages
- [#512](https://github.com/0xCAF3D0OD/job-bot/pull/512) (05.11) « Se connecter avec jobA1 » pour Get'emAll, côté serveur (docs/140)
- [#513](https://github.com/0xCAF3D0OD/job-bot/pull/513) (05.11) Get'emAll : premiers pas { faits, total, prochaine } et interrupteur ORP (docs/140)
- [#514](https://github.com/0xCAF3D0OD/job-bot/pull/514) (05.11) Logos : refuser les images génériques d'une source
- [#515](https://github.com/0xCAF3D0OD/job-bot/pull/515) (05.11) Candidatures : la liste du téléphone comme la maquette
- [#516](https://github.com/0xCAF3D0OD/job-bot/pull/516) (05.11) Connexion : nouvelle page et connexion par Apple, Google et Microsoft
- [#517](https://github.com/0xCAF3D0OD/job-bot/pull/517) (05.11) Ignorer les e-mails qui ne viennent d'aucun site (carte « unknown attend ta confirmation »)
- [#518](https://github.com/0xCAF3D0OD/job-bot/pull/518) (05.11) Interface : les animations du logo de la maquette (étape 12)
- [#519](https://github.com/0xCAF3D0OD/job-bot/pull/519) (05.11) Téléphone : Accueil et barre du bas comme la maquette du 5 novembre
- [#521](https://github.com/0xCAF3D0OD/job-bot/pull/521) (05.11) Candidatures : cartes comme la maquette, logos vides remplacés par les initiales
- [#523](https://github.com/0xCAF3D0OD/job-bot/pull/523) (05.11) Ma candidature sur téléphone comme la maquette Preparer
- [#525](https://github.com/0xCAF3D0OD/job-bot/pull/525) (06.11) Compléter une offre déjà là, et l'avis d'une offre chez la même entreprise
- [#527](https://github.com/0xCAF3D0OD/job-bot/pull/527) (06.11) Candidatures : « Connexion perdue » dans la page, puis l'attente
- [#528](https://github.com/0xCAF3D0OD/job-bot/pull/528) (06.11) Page introuvable et maintenance : le personnage du kit et les maquettes du 5.11
- [#529](https://github.com/0xCAF3D0OD/job-bot/pull/529) (06.11) Premiers pas : le personnage au CV, « Pas de CV à jour ? » et « + Ajouter »
- [#530](https://github.com/0xCAF3D0OD/job-bot/pull/530) (06.11) Compléter une offre venue d'une alerte depuis sa fiche
- [#531](https://github.com/0xCAF3D0OD/job-bot/pull/531) (06.11) Ma candidature : l'aperçu lettre/CV n'est plus coupé, les détails de la maquette
- [#533](https://github.com/0xCAF3D0OD/job-bot/pull/533) (06.11) Get'emAll : page « Relier », carte Connexions et section Données personnelles
- [#535](https://github.com/0xCAF3D0OD/job-bot/pull/535) (06.11) Ma candidature, CV : FR / DE / EN en tête, « Blocs du CV » replié
- [#537](https://github.com/0xCAF3D0OD/job-bot/pull/537) (06.11) Filtres sur téléphone : « Masquer les offres écartées », sans sites ni cantons
- [#540](https://github.com/0xCAF3D0OD/job-bot/pull/540) (06.11) Réglages : une page sur téléphone, trois interrupteurs partout, « Ce qui part à l'IA »
- [#543](https://github.com/0xCAF3D0OD/job-bot/pull/543) (06.11) Candidatures › Rendez-vous sur téléphone selon la maquette RendezVous
- [#545](https://github.com/0xCAF3D0OD/job-bot/pull/545) (06.11) Personnage 1/4 : Illustration.vue, la règle et les écrans 1 à 4
- [#546](https://github.com/0xCAF3D0OD/job-bot/pull/546) (06.11) Lettre : tenir sur une page A4 (PDF mesuré) ; versions au nom court
- [#547](https://github.com/0xCAF3D0OD/job-bot/pull/547) (06.11) Personnage 2/4 : maintenance, pas de connexion, aucune offre
- [#548](https://github.com/0xCAF3D0OD/job-bot/pull/548) (06.11) Personnage 3/4 : candidature envoyée, objectif ORP atteint
- [#549](https://github.com/0xCAF3D0OD/job-bot/pull/549) (06.11) Candidature : lieu ou lien de l'entretien, affiché sur Rendez-vous
- [#552](https://github.com/0xCAF3D0OD/job-bot/pull/552) (06.11) Personnage 4/4 : attente, rendez-vous vide, entretien décroché, refus, au revoir, Alertes
- [#553](https://github.com/0xCAF3D0OD/job-bot/pull/553) (06.11) Personnage 4/4 (vers main) : attente, rendez-vous vide, entretien décroché, refus, au revoir, Alertes
- [#554](https://github.com/0xCAF3D0OD/job-bot/pull/554) (06.11) Note provisoire : bande « Lire l'annonce / Coller le texte » selon la maquette OffreProvisoire
- [#555](https://github.com/0xCAF3D0OD/job-bot/pull/555) (06.11) Extension (A) : la nouvelle fenêtre, non connectée et autre site
- [#557](https://github.com/0xCAF3D0OD/job-bot/pull/557) (06.11) Extension (B) : « Envoyer à jobA1 », compléter ou ajouter l'offre, puis la renoter
- [#558](https://github.com/0xCAF3D0OD/job-bot/pull/558) (07.11) Extension C : remplir le formulaire « Créer une alerte » (maquette ExtAlerte)

#### Phase 6 : les maquettes du 8 au 14 novembre

Les lots de la maquette du 8 novembre, les règles transverses du téléphone, Préparer, Bilan, Alertes et premiers pas refaits d'après les planches.

- [#559](https://github.com/0xCAF3D0OD/job-bot/pull/559) (08.11) Candidatures sur ordinateur : liste et fiche, filtres, barres de défilement (maquette du 7.11)
- [#560](https://github.com/0xCAF3D0OD/job-bot/pull/560) (08.11) Envoyées selon la maquette du 7.11 : objectif à barre, rubriques, carte commune
- [#561](https://github.com/0xCAF3D0OD/job-bot/pull/561) (08.11) Envoyées et Rendez-vous selon les maquettes du 7.11
- [#562](https://github.com/0xCAF3D0OD/job-bot/pull/562) (08.11) Envoyées et Rendez-vous (maquette du 7.11) : faire arriver #560 et #561 dans main
- [#563](https://github.com/0xCAF3D0OD/job-bot/pull/563) (08.11) Maquette du 8 novembre, lot 0 : mise en place (docs/143)
- [#564](https://github.com/0xCAF3D0OD/job-bot/pull/564) (08.11) Maquette du 8 novembre, lot 1 : jetons, ombres, useDismissLayer
- [#565](https://github.com/0xCAF3D0OD/job-bot/pull/565) (08.11) Maquette du 8 novembre, lot 2 : composants partagés
- [#566](https://github.com/0xCAF3D0OD/job-bot/pull/566) (08.11) Maquette du 8 novembre, lot 3 : en-tête et panneaux de l'ordinateur
- [#567](https://github.com/0xCAF3D0OD/job-bot/pull/567) (08.11) Maquette du 8 novembre, lot 4 : Candidatures sur ordinateur
- [#568](https://github.com/0xCAF3D0OD/job-bot/pull/568) (08.11) Maquette du 8 novembre, lot 5 : Aujourd'hui sur ordinateur
- [#569](https://github.com/0xCAF3D0OD/job-bot/pull/569) (08.11) Maquette du 8 novembre, lot 6 : Bilan, Préparer, Profil sur ordinateur
- [#570](https://github.com/0xCAF3D0OD/job-bot/pull/570) (08.11) Maquette du 8 novembre, lot 7 : Notifications, Alertes, Réglages sur ordinateur
- [#571](https://github.com/0xCAF3D0OD/job-bot/pull/571) (08.11) Maquette du 8 novembre, lot 8 : pages d'état, Connexion, Premiers pas sur ordinateur
- [#572](https://github.com/0xCAF3D0OD/job-bot/pull/572) (08.11) Maquette du 8 novembre, lot 9 : éléments partagés sur téléphone
- [#573](https://github.com/0xCAF3D0OD/job-bot/pull/573) (08.11) Maquette du 8 novembre, lot 10 : vérification finale
- [#574](https://github.com/0xCAF3D0OD/job-bot/pull/574) (09.11) Maquette du 8 novembre, lot 11 : corrections (champs, en-tête, Assistant, alertes, rendez-vous)
- [#575](https://github.com/0xCAF3D0OD/job-bot/pull/575) (09.11) Maquette du 8 novembre, lot 12 : détail d'Envoyées en deux colonnes
- [#576](https://github.com/0xCAF3D0OD/job-bot/pull/576) (09.11) Maquette du 8 novembre, lot 13 : À traiter en deux colonnes, lignes de « Ce que je cherche »
- [#577](https://github.com/0xCAF3D0OD/job-bot/pull/577) (09.11) Maquette du 8 novembre, lot 17 : bug de la zone de saisie (une seule pilule, un seul anneau)
- [#578](https://github.com/0xCAF3D0OD/job-bot/pull/578) (09.11) Maquette du 8 novembre, lot 14 : rendez-vous ORP passé en deux colonnes
- [#579](https://github.com/0xCAF3D0OD/job-bot/pull/579) (09.11) Maquette du 8 novembre, lot 15 : Préparer sur ordinateur et « J'ai déjà postulé »
- [#580](https://github.com/0xCAF3D0OD/job-bot/pull/580) (09.11) Maquette du 8 novembre, lot 16 : retours sur le téléphone
- [#581](https://github.com/0xCAF3D0OD/job-bot/pull/581) (09.11) Maquette du 8 novembre au soir, lot 18 (téléphone) : style « blocs », fiche « Pour l'ORP »
- [#582](https://github.com/0xCAF3D0OD/job-bot/pull/582) (09.11) Maquette du 8 novembre, lot 18 (ordinateur) : pages de lecture en blocs, niveau 2 partout, sombre en --action, fiche ORP en panneau
- [#583](https://github.com/0xCAF3D0OD/job-bot/pull/583) (09.11) Lot 18 (ordinateur) vers main : la PR 582 a été fusionnée dans la branche du lot 18 téléphone
- [#584](https://github.com/0xCAF3D0OD/job-bot/pull/584) (09.11) Extension D : transférer ses alertes Gmail, e-mails inconnus supprimés sans être lus
- [#585](https://github.com/0xCAF3D0OD/job-bot/pull/585) (09.11) Aujourd'hui : des offres dès l'inscription (Google Emplois, ajout par lien, relevé rapide)
- [#586](https://github.com/0xCAF3D0OD/job-bot/pull/586) (09.11) Maquette du 9 novembre (téléphone), mise en place : paquet dans docs/mobile, lots 17 et 11 à 16 vérifiés
- [#587](https://github.com/0xCAF3D0OD/job-bot/pull/587) (09.11) Téléphone, règles transverses du 9 novembre (§2.1 à §2.10) : sections et cartes, marges de 20 px, cibles de 44 px, audit-grille.js
- [#588](https://github.com/0xCAF3D0OD/job-bot/pull/588) (09.11) Téléphone §10.1 : détail d'une offre, feuille « Compatibilité », « Écarter » avec « Annuler »
- [#589](https://github.com/0xCAF3D0OD/job-bot/pull/589) (09.11) fix: aucune donnée d'un compte ne reste après la déconnexion ni ne passe au compte suivant
- [#590](https://github.com/0xCAF3D0OD/job-bot/pull/590) (09.11) Téléphone §10.2 à §10.4 : Suivi ORP, Pour l'ORP et Compte (version du 9 novembre)
- [#591](https://github.com/0xCAF3D0OD/job-bot/pull/591) (09.11) Téléphone §10.7 : feuilles du bas « Préparer le rendez-vous » et « Mise en page »
- [#592](https://github.com/0xCAF3D0OD/job-bot/pull/592) (09.11) Téléphone §10.8 : alertes e-mail par famille et feuille « Alerte »
- [#593](https://github.com/0xCAF3D0OD/job-bot/pull/593) (09.11) Téléphone §10.9 : notifications harmonisées et « Tout est lu » avec le personnage
- [#594](https://github.com/0xCAF3D0OD/job-bot/pull/594) (09.11) « justificatif » à la place de « preuve » partout (16.4)
- [#595](https://github.com/0xCAF3D0OD/job-bot/pull/595) (09.11) Série du 9 novembre, PR 1 : composants communs
- [#596](https://github.com/0xCAF3D0OD/job-bot/pull/596) (09.11) Série du 9 novembre, PR 2 : mode sombre de l'ordinateur
- [#597](https://github.com/0xCAF3D0OD/job-bot/pull/597) (09.11) Série du 9 novembre, PR 3a : Préparer sur téléphone
- [#598](https://github.com/0xCAF3D0OD/job-bot/pull/598) (09.11) Série du 9 novembre, PR 3b : Préparer sur ordinateur, étape Lettre
- [#599](https://github.com/0xCAF3D0OD/job-bot/pull/599) (09.11) Série du 9 novembre, PR 3b2 : Préparer sur ordinateur, étape Postuler
- [#600](https://github.com/0xCAF3D0OD/job-bot/pull/600) (09.11) Série du 9 novembre, PR 3c : lettre et CV lancés ensemble, écrans d'échec
- [#601](https://github.com/0xCAF3D0OD/job-bot/pull/601) (09.11) Série du 9 novembre, PR 4 : Candidatures, À traiter et Ajouter sur ordinateur
- [#602](https://github.com/0xCAF3D0OD/job-bot/pull/602) (09.11) Série du 9 novembre, PR 5a : Envoyées sur ordinateur, détail en cartes et relance
- [#603](https://github.com/0xCAF3D0OD/job-bot/pull/603) (09.11) Série du 9 novembre, PR 5b : Envoyées sur téléphone, écran du détail et feuilles
- [#604](https://github.com/0xCAF3D0OD/job-bot/pull/604) (09.11) Série du 9 novembre, PR 3d : étape CV prête sur ordinateur (§14)
- [#605](https://github.com/0xCAF3D0OD/job-bot/pull/605) (09.11) PR 6 : Bilan et Suivi ORP (maquette du 9 novembre)
- [#607](https://github.com/0xCAF3D0OD/job-bot/pull/607) (09.11) PR 8 : Compte sur téléphone, une carte par groupe
- [#608](https://github.com/0xCAF3D0OD/job-bot/pull/608) (09.11) Reprise dans main des PR 605, 606 et 607 (série du 9 novembre)
- [#609](https://github.com/0xCAF3D0OD/job-bot/pull/609) (09.11) PR 9a : Alertes e-mail sur ordinateur, familles et cartes (maquette du 9 novembre, §2.8)
- [#610](https://github.com/0xCAF3D0OD/job-bot/pull/610) (10.11) Compte sur téléphone : la ligne profil selon CompteImage (pastille crayon recalée)
- [#612](https://github.com/0xCAF3D0OD/job-bot/pull/612) (10.11) PR 9b : Profil ordinateur en page unique
- [#613](https://github.com/0xCAF3D0OD/job-bot/pull/613) (10.11) PR 9c : Réglages ordinateur, groupes bordés, Langue et Taille du texte
- [#615](https://github.com/0xCAF3D0OD/job-bot/pull/615) (10.11) PR 10 : premiers pas sur ordinateur, grille commune et scènes
- [#616](https://github.com/0xCAF3D0OD/job-bot/pull/616) (10.11) PR 14 : ligne profil du Compte sur téléphone (maquette du 10 novembre)
- [#618](https://github.com/0xCAF3D0OD/job-bot/pull/618) (10.11) PR 11 : les 4 personnages du logo remplacent le personnage à capuche
- [#620](https://github.com/0xCAF3D0OD/job-bot/pull/620) (10.11) PR 13 : l’annonce complète est lue automatiquement (prompt du 10 novembre)
- [#621](https://github.com/0xCAF3D0OD/job-bot/pull/621) (10.11) PR 12 : Textes, apostrophe typographique, singulier pour 0 et 1, noms en français, téléphones espacés
- [#623](https://github.com/0xCAF3D0OD/job-bot/pull/623) (10.11) Parcours sans CV lu : profil vide expliqué, lien vers Profil, plus de faux « Repris de ton CV »
- [#624](https://github.com/0xCAF3D0OD/job-bot/pull/624) (10.11) PR 17 : parcours sans CV lu (« Complétons ton profil », niveaux de langue, plus d’impasse)
- [#625](https://github.com/0xCAF3D0OD/job-bot/pull/625) (10.11) Relire un CV redéposé ; coordonnées du CV dans le formulaire Coordonnées
- [#626](https://github.com/0xCAF3D0OD/job-bot/pull/626) (10.11) PR 18 : « Comment la note est calculée » (cinq parts du vrai calcul)
- [#627](https://github.com/0xCAF3D0OD/job-bot/pull/627) (10.11) PR 19 : zone de saisie de l’Assistant en boîte, discussions récentes sans débordement
- [#628](https://github.com/0xCAF3D0OD/job-bot/pull/628) (10.11) PR 20 : Profil sur une seule page (ProfilTel), Compte sur ordinateur, Critères, Administration (+ PR 18)
- [#629](https://github.com/0xCAF3D0OD/job-bot/pull/629) (10.11) PR 21 : CV jamais lu, états de la carte « Mon CV » et lecture qui continue hors de la page
- [#630](https://github.com/0xCAF3D0OD/job-bot/pull/630) (10.11) PR 23 : coordonnées reprises du CV, bloc « n champs repris » et marque « Du CV »
- [#631](https://github.com/0xCAF3D0OD/job-bot/pull/631) (10.11) Budget de poids : JS, CSS et images, page par page, limites à + 5 % (docs/performance.md)
- [#632](https://github.com/0xCAF3D0OD/job-bot/pull/632) (11.11) PR 34 : icônes du Compte et du menu « Mon compte »
- [#635](https://github.com/0xCAF3D0OD/job-bot/pull/635) (11.11) PR 35 : bas de la liste des offres sur téléphone
- [#636](https://github.com/0xCAF3D0OD/job-bot/pull/636) (11.11) PR 36 : Accueil, bandes qui s’empilent au défilement (téléphone)
- [#637](https://github.com/0xCAF3D0OD/job-bot/pull/637) (11.11) Inventaire des pages carrières d'employeurs vaudois (docs/145, étape 1)
- [#639](https://github.com/0xCAF3D0OD/job-bot/pull/639) (11.11) Maquettes récapitulatives du 11 novembre (PR 25 à 44) dans docs/mobile/
- [#643](https://github.com/0xCAF3D0OD/job-bot/pull/643) (11.11) Formulaires : libellés flottants (PR 27)
- [#644](https://github.com/0xCAF3D0OD/job-bot/pull/644) (11.11) Panneau « Ajouter » au format unique (PR 37)
- [#645](https://github.com/0xCAF3D0OD/job-bot/pull/645) (11.11) PR 25 (suite) : « Donner l’annonce à jobA1 » quand le site bloque la lecture
- [#646](https://github.com/0xCAF3D0OD/job-bot/pull/646) (11.11) PR 26 : filtre des offres par note (Toutes, Sûres, Provisoires)
- [#647](https://github.com/0xCAF3D0OD/job-bot/pull/647) (12.11) PR 28 : rendez-vous vide et « J’ai contacté quelqu’un » repliables
- [#648](https://github.com/0xCAF3D0OD/job-bot/pull/648) (12.11) Maquettes du lot « Tri des offres et nouveau visuel » (PR 45 à 53) dans docs/mobile
- [#649](https://github.com/0xCAF3D0OD/job-bot/pull/649) (12.11) PR 29 : carte « Justificatifs à remettre » / « remis à l’ORP »
- [#650](https://github.com/0xCAF3D0OD/job-bot/pull/650) (12.11) PR 31 : rendez-vous ORP sur ordinateur, ce qui a été convenu en une colonne
- [#651](https://github.com/0xCAF3D0OD/job-bot/pull/651) (12.11) PR 33 : écarts de maquette sur ordinateur (Bilan › ORP, Résultats, bloc « L’entreprise »)
- [#652](https://github.com/0xCAF3D0OD/job-bot/pull/652) (13.11) PR 38 : panneau Ajouter (champ flottant, PDF de l’annonce, « Ce que jobA1 a lu »)
- [#653](https://github.com/0xCAF3D0OD/job-bot/pull/653) (13.11) PR 39 : filtre des Envoyées (recherche, tri, filtres de statut)
- [#655](https://github.com/0xCAF3D0OD/job-bot/pull/655) (13.11) PR 41 : panneau « Nouveau rendez-vous » et format de l’entretien
- [#656](https://github.com/0xCAF3D0OD/job-bot/pull/656) (13.11) PR 42 : l’entraînement à l’entretien dans sa propre page
- [#657](https://github.com/0xCAF3D0OD/job-bot/pull/657) (13.11) PR 44 : réponses pour les formulaires de candidature (Coordonnées)
- [#660](https://github.com/0xCAF3D0OD/job-bot/pull/660) (13.11) Inventaire corrigé : seuils du 13.11, informatique, tableau par employeur (docs/145)
- [#665](https://github.com/0xCAF3D0OD/job-bot/pull/665) (13.11) Maquette de référence du 13 novembre : seule référence de docs/mobile
- [#667](https://github.com/0xCAF3D0OD/job-bot/pull/667) (13.11) Défaut 2 : le rendez-vous ajouté est annoncé et sélectionné, jamais d'échec silencieux
- [#670](https://github.com/0xCAF3D0OD/job-bot/pull/670) (13.11) « Ce qui a été convenu » : le pied tient dans le volet, « Mesures décidées » grandit avec le texte (volet et fiche)
- [#671](https://github.com/0xCAF3D0OD/job-bot/pull/671) (13.11) PR 45 : « Trier les offres » (carte sur téléphone, livre ouvert sur ordinateur, fin du tri)
- [#672](https://github.com/0xCAF3D0OD/job-bot/pull/672) (13.11) Alertes sur ordinateur : panneau « Alerte <site> » (planche AlertesOrdinateurSite, 440 px)
- [#674](https://github.com/0xCAF3D0OD/job-bot/pull/674) (13.11) docs(maquettes) : lot de corrections du 13 novembre au soir
- [#677](https://github.com/0xCAF3D0OD/job-bot/pull/677) (14.11) Aujourd'hui sur ordinateur selon la maquette du 13 novembre
- [#679](https://github.com/0xCAF3D0OD/job-bot/pull/679) (14.11) En-tête sur ordinateur selon les planches du 13 novembre
- [#680](https://github.com/0xCAF3D0OD/job-bot/pull/680) (14.11) Bilan sur ordinateur : « octobre est remis ! » et calendrier vide du prochain rendez-vous
- [#681](https://github.com/0xCAF3D0OD/job-bot/pull/681) (14.11) Écran de fin : « Il manque l’adresse de l’entreprise » (corrections du 13.11, §8)
- [#682](https://github.com/0xCAF3D0OD/job-bot/pull/682) (14.11) Candidatures sur ordinateur, vue Offres : alignement sur la maquette du 13 novembre
- [#683](https://github.com/0xCAF3D0OD/job-bot/pull/683) (14.11) Bilan sur ordinateur : panneau « Pour l'ORP » selon la maquette du 13 novembre
- [#684](https://github.com/0xCAF3D0OD/job-bot/pull/684) (14.11) Premiers pas : étape « Alerte » entre les critères et les premières offres (corrections du 13.11, §1)
- [#685](https://github.com/0xCAF3D0OD/job-bot/pull/685) (14.11) Candidatures sur ordinateur, Envoyées et panneau Ajouter : alignement sur la maquette du 13 novembre
- [#686](https://github.com/0xCAF3D0OD/job-bot/pull/686) (14.11) Le jour de repos suit le gabarit commun d'Aujourd'hui (état « repos » du 14.11)
- [#687](https://github.com/0xCAF3D0OD/job-bot/pull/687) (14.11) Premières offres dès l'inscription par la recherche web de l'IA, sans note
- [#689](https://github.com/0xCAF3D0OD/job-bot/pull/689) (14.11) « C'est fait ! » en plein écran sur Aujourd'hui à la place de l'ancienne carte
- [#690](https://github.com/0xCAF3D0OD/job-bot/pull/690) (14.11) Candidatures sur ordinateur, Rendez-vous : alignement sur la maquette du 13 novembre
- [#691](https://github.com/0xCAF3D0OD/job-bot/pull/691) (14.11) Bilan › Formations sur ordinateur : carte de l’ORP, En cours et Gardées d’abord
- [#694](https://github.com/0xCAF3D0OD/job-bot/pull/694) (14.11) Bilan › Résultats sur ordinateur : « Ce que jobA1 conseille »
- [#695](https://github.com/0xCAF3D0OD/job-bot/pull/695) (14.11) Préparer ma candidature sur ordinateur : mesures des planches du 13 novembre
- [#696](https://github.com/0xCAF3D0OD/job-bot/pull/696) (14.11) Bilan › Résultats sur ordinateur : visuel refait à zéro d’après la planche
- [#697](https://github.com/0xCAF3D0OD/job-bot/pull/697) (14.11) Écran « Candidature envoyée » sur ordinateur refait d'après la planche, avec la carte « Mois ORP »
- [#698](https://github.com/0xCAF3D0OD/job-bot/pull/698) (14.11) CI : audits d'écran en deux contrôles, Téléphone et Ordinateur, lancés selon les formats touchés
- [#699](https://github.com/0xCAF3D0OD/job-bot/pull/699) (14.11) Relance sur ordinateur refaite d'après la planche, message gardé sur le serveur
- [#701](https://github.com/0xCAF3D0OD/job-bot/pull/701) (14.11) Bilan › Résultats sur ordinateur : visuel refait à zéro (suite de #696, vers main)
- [#702](https://github.com/0xCAF3D0OD/job-bot/pull/702) (14.11) Préparer : la page de la lettre et du CV suit le modèle choisi
- [#703](https://github.com/0xCAF3D0OD/job-bot/pull/703) (14.11) docs: maquette du 14 novembre, règles de design et règle des captures
- [#705](https://github.com/0xCAF3D0OD/job-bot/pull/705) (14.11) Offres sur ordinateur : le détail en cartes (maquette du 14 novembre)
- [#706](https://github.com/0xCAF3D0OD/job-bot/pull/706) (14.11) Feuilles et panneaux : règle §4 de la maquette du 14 novembre
- [#707](https://github.com/0xCAF3D0OD/job-bot/pull/707) (14.11) Alertes : maquette du 14 novembre (ordinateur et téléphone)
- [#708](https://github.com/0xCAF3D0OD/job-bot/pull/708) (14.11) Préparer : maquette du 14 novembre (anneau seul, lignes de 64 px, Postuler téléphone refait)
- [#709](https://github.com/0xCAF3D0OD/job-bot/pull/709) (14.11) Envoyées ordinateur : détail en cartes et volet Filtres (maquette du 14 novembre)
- [#710](https://github.com/0xCAF3D0OD/job-bot/pull/710) (14.11) Réglages : maquette du 14 novembre (téléphone et ordinateur)
- [#711](https://github.com/0xCAF3D0OD/job-bot/pull/711) (14.11) Envoyées sur téléphone : recherche au-dessus des onglets, statuts et tri dans la feuille Filtres
- [#712](https://github.com/0xCAF3D0OD/job-bot/pull/712) (14.11) Rendez-vous ordinateur : un seul « + Ajouter » (maquette du 14 novembre)
- [#713](https://github.com/0xCAF3D0OD/job-bot/pull/713) (14.11) Rendez-vous sur téléphone : champ de recherche au-dessus des onglets
- [#714](https://github.com/0xCAF3D0OD/job-bot/pull/714) (14.11) Offres téléphone et fiche d’offre : maquette du 14 novembre
- [#715](https://github.com/0xCAF3D0OD/job-bot/pull/715) (14.11) Alertes : maquette du 14 novembre, vers main (reprise de #707)
- [#718](https://github.com/0xCAF3D0OD/job-bot/pull/718) (14.11) Maquette « liaison Candidatures » : docs/maquette/2026-11-15 et références à jour
- [#719](https://github.com/0xCAF3D0OD/job-bot/pull/719) (15.11) Maquette : paquet du 15.11 « rendez-vous et code » (sections 1 à 16) dans docs/maquette/2026-11-15
- [#720](https://github.com/0xCAF3D0OD/job-bot/pull/720) (14.11) Allègement du CSS (−0,4 Ko) pour débloquer le déploiement, sans changement visible

#### Phase 7 : poids, contrôle visuel et planches §60 à §72 (15 au 19 novembre)

Budget de poids par page, test d'affichage bloquant, Réglages, filtres et distance, Rendez-vous et premiers pas une question par écran.

- [#721](https://github.com/0xCAF3D0OD/job-bot/pull/721) (15.11) Candidatures téléphone : « + » à côté de la recherche, Filtres des Envoyées, « Voir la compatibilité »
- [#722](https://github.com/0xCAF3D0OD/job-bot/pull/722) (15.11) Candidatures ordinateur : carte reliée au détail (flèche, encoche, trait fin), en-têtes à plat sur Offres et Envoyées (§11)
- [#723](https://github.com/0xCAF3D0OD/job-bot/pull/723) (15.11) Sous-pages Offres téléphone (§17) : offre provisoire, actions, Ajouter, Aucune offre, Compatibilité
- [#724](https://github.com/0xCAF3D0OD/job-bot/pull/724) (15.11) Rendez-vous ordinateur : même liaison qu'Offres et Envoyées, détail en cartes (§14 du 15.11)
- [#725](https://github.com/0xCAF3D0OD/job-bot/pull/725) (15.11) Code jobup dans l'étape Alertes : attente, reçu, expiré (§15 du 15.11)
- [#726](https://github.com/0xCAF3D0OD/job-bot/pull/726) (15.11) Poids : un seul fichier pour ce que toute page charge avec l'application, limites CSS relevées une fois (#664)
- [#727](https://github.com/0xCAF3D0OD/job-bot/pull/727) (15.11) Rendez-vous ordinateur : même liaison qu'Offres et Envoyées, détail en cartes (§14 du 15.11, reprise de #724)
- [#728](https://github.com/0xCAF3D0OD/job-bot/pull/728) (15.11) Premières offres par le web : l'essai dit pourquoi chaque résultat est écarté
- [#729](https://github.com/0xCAF3D0OD/job-bot/pull/729) (15.11) États vides (§13), lot 1 : composant commun et Offres sans offre
- [#731](https://github.com/0xCAF3D0OD/job-bot/pull/731) (15.11) Liaison carte → détail : rail de la section 18 (Offres, Envoyées, Rendez-vous)
- [#732](https://github.com/0xCAF3D0OD/job-bot/pull/732) (15.11) Changement de page sans tremblement, pied de page en bas de l'écran, « Module 6 sur 12 »
- [#734](https://github.com/0xCAF3D0OD/job-bot/pull/734) (15.11) Aujourd'hui ordinateur : l'éventail remplace le livre dans « offres à trier » (§20)
- [#735](https://github.com/0xCAF3D0OD/job-bot/pull/735) (15.11) Trier ne se bloque plus un jour de repos ; rappels du jour de repos ; « Rien à trier pour l'instant »
- [#736](https://github.com/0xCAF3D0OD/job-bot/pull/736) (15.11) Boutons secondaires : « Plus de filtres » à 16 px et jeton --button-outline
- [#737](https://github.com/0xCAF3D0OD/job-bot/pull/737) (15.11) Nouveau compte sans offre : carte Google Emplois sur Aujourd'hui, lien dans Candidatures vide (§22)
- [#741](https://github.com/0xCAF3D0OD/job-bot/pull/741) (15.11) Trier ordinateur : l'éventail remplace le livre (§12)
- [#742](https://github.com/0xCAF3D0OD/job-bot/pull/742) (15.11) Offre ajoutée à la main notée comme les autres, cercle « Pas encore notée » (§21)
- [#744](https://github.com/0xCAF3D0OD/job-bot/pull/744) (15.11) Formations : « Module terminé » retiré sur ordinateur, « Modules faits » dans « Noter l'avancement »
- [#746](https://github.com/0xCAF3D0OD/job-bot/pull/746) (16.11) Code jobup : relevé partagé tant qu'une page attend, boîtes lues à part, boîte jobA1 muette signalée
- [#748](https://github.com/0xCAF3D0OD/job-bot/pull/748) (15.11) Envoyées et Rendez-vous vides : l'état vide commun, centré (§13 du 15.11)
- [#749](https://github.com/0xCAF3D0OD/job-bot/pull/749) (15.11) Notes courtes à la source : forme courte score-v9 et commande de mesure
- [#750](https://github.com/0xCAF3D0OD/job-bot/pull/750) (16.11) Premiers pas d'Aujourd'hui en cinq lignes, Bienvenue et trait de compte à rebours sur les bandeaux « Annuler » (§22, §23)
- [#752](https://github.com/0xCAF3D0OD/job-bot/pull/752) (16.11) docs: une décision, un fichier (docs/decisions/), DECISIONS.md assemblé sur main
- [#753](https://github.com/0xCAF3D0OD/job-bot/pull/753) (16.11) Envoyées : historique replié dans le détail, tri gardé pour le compte
- [#760](https://github.com/0xCAF3D0OD/job-bot/pull/760) (16.11) Bilan ordinateur, ORP : menus, « Replier le mois » et fiche selon les planches du 16.11
- [#761](https://github.com/0xCAF3D0OD/job-bot/pull/761) (16.11) A2 : toute offre jamais notée finit notée, ou « Note impossible » avec sa cause
- [#762](https://github.com/0xCAF3D0OD/job-bot/pull/762) (16.11) A1 : le worker reprend une tâche restée « en cours » et s'arrête proprement
- [#764](https://github.com/0xCAF3D0OD/job-bot/pull/764) (16.11) Étape 3 : trajet du code jobup en 3 points (§24) et scène de la boîte aux lettres (§25)
- [#765](https://github.com/0xCAF3D0OD/job-bot/pull/765) (16.11) Offres et accueil : « Annuler » dans le bandeau commun à trait (§23 du 15.11)
- [#766](https://github.com/0xCAF3D0OD/job-bot/pull/766) (16.11) Bilan ordinateur, Formations : état vide, catalogue et états selon les planches du 16.11
- [#768](https://github.com/0xCAF3D0OD/job-bot/pull/768) (16.11) Bilan ordinateur, Résultats : « Bilan indisponible » avec « Réessayer », et « Trop tôt » selon les planches du 16.11
- [#769](https://github.com/0xCAF3D0OD/job-bot/pull/769) (16.11) B : coordonnées trouvées dans le CV, en tête de la relecture du CV
- [#770](https://github.com/0xCAF3D0OD/job-bot/pull/770) (16.11) Préparer, étape CV : recherche, « Voir les changements » et « Ce CV » sans carte dans la carte (§34 du 16.11)
- [#771](https://github.com/0xCAF3D0OD/job-bot/pull/771) (16.11) Offres : agences de placement, pastille, ligne de la fiche, filtre et détection sans IA (section 35 du 16.11)
- [#772](https://github.com/0xCAF3D0OD/job-bot/pull/772) (16.11) Filtres des offres : libellés compréhensibles
- [#775](https://github.com/0xCAF3D0OD/job-bot/pull/775) (16.11) CV adapté : raison « Pourquoi » par changement (cv-v2 pour la mesure), vérifiée par mots entiers
- [#777](https://github.com/0xCAF3D0OD/job-bot/pull/777) (16.11) Allègement CSS (−189 octets) et relèvement unique de css-total pour #764, #770, #771
- [#778](https://github.com/0xCAF3D0OD/job-bot/pull/778) (16.11) Réponses des entreprises transférées, rattachées à la candidature
- [#779](https://github.com/0xCAF3D0OD/job-bot/pull/779) (16.11) Cartes de rendez-vous en 2 lignes
- [#780](https://github.com/0xCAF3D0OD/job-bot/pull/780) (16.11) Offre renotée hors des filtres : gardée en tête, « Hors de tes filtres », nouvelle note annoncée
- [#783](https://github.com/0xCAF3D0OD/job-bot/pull/783) (16.11) Décision : notes de l'éventail sur une ligne, marge de 16 px
- [#784](https://github.com/0xCAF3D0OD/job-bot/pull/784) (16.11) « Avant ta lettre » préremplie depuis le CV, seulement quand la lecture est sûre
- [#786](https://github.com/0xCAF3D0OD/job-bot/pull/786) (16.11) Offres : statuts Nouvelles, Gardées, En préparation, Toutes
- [#788](https://github.com/0xCAF3D0OD/job-bot/pull/788) (16.11) Formations en soins : diplômes acceptés, vérification des liens, 14 fiches (serveur)
- [#789](https://github.com/0xCAF3D0OD/job-bot/pull/789) (16.11) docs : paquet complet de la maquette du 16.11 (docs/maquette/2026-11-16)
- [#790](https://github.com/0xCAF3D0OD/job-bot/pull/790) (16.11) Annonce illisible : « Ouvrir sur [site] » et « Chercher sur le site de [entreprise] » (§33 du 16.11)
- [#793](https://github.com/0xCAF3D0OD/job-bot/pull/793) (16.11) Bilan téléphone : trop tôt, erreur et aucune formation d'après les planches du 16.11 (§37)
- [#794](https://github.com/0xCAF3D0OD/job-bot/pull/794) (16.11) Offre écartée sans note : « Écartée le 12 nov. », « Remettre dans le tri » (§30 du 16.11)
- [#798](https://github.com/0xCAF3D0OD/job-bot/pull/798) (16.11) Ordinateur : colonne de droite « Choisis… » quand rien n'est ouvert, Annuler après Écarter (§36 du 16.11)
- [#799](https://github.com/0xCAF3D0OD/job-bot/pull/799) (16.11) Bilan › ORP sur téléphone : carte « Mois ORP », cartes de 2 lignes, « Replier le mois », Mois précédents et Autres exports (§37)
- [#800](https://github.com/0xCAF3D0OD/job-bot/pull/800) (16.11) docs : paquet du 16.11 mis à jour, section 40 téléphone (docs/maquette/2026-11-16)
- [#801](https://github.com/0xCAF3D0OD/job-bot/pull/801) (16.11) Budget de poids : limites de JS et de CSS par page, totaux non bloquants
- [#802](https://github.com/0xCAF3D0OD/job-bot/pull/802) (16.11) Bilan › Formations sur téléphone : « Mes formations » d'abord, compteur dans « Noter l'avancement », catalogue sur 2 lignes (§37)
- [#803](https://github.com/0xCAF3D0OD/job-bot/pull/803) (16.11) Ma candidature › CV sur téléphone : changements surlignés, « Pourquoi », recherche, « J'ai relu, continuer » (§37)
- [#804](https://github.com/0xCAF3D0OD/job-bot/pull/804) (16.11) Budget de poids : retirer le groupe « partage » de vite (main repasse sous ses limites par page)
- [#805](https://github.com/0xCAF3D0OD/job-bot/pull/805) (16.11) Extension 0.64.0 : la fenêtre sur « Créer une alerte » de jobup suit l'alerte en 4 étapes (section 42)
- [#806](https://github.com/0xCAF3D0OD/job-bot/pull/806) (16.11) Premiers pas, étape 2 « Quel travail cherches-tu ? » (section 41 du 16.11)
- [#810](https://github.com/0xCAF3D0OD/job-bot/pull/810) (16.11) Fil Offres : une offre déjà postulée sort du fil (même lien) ou porte « Déjà postulé le … » (même titre)
- [#811](https://github.com/0xCAF3D0OD/job-bot/pull/811) (16.11) Poids : le CSS propre aux pages quitte style.css (−0,6 à −4,2 Ko par page, allègement (a) de #797)
- [#812](https://github.com/0xCAF3D0OD/job-bot/pull/812) (17.11) Premiers pas, étape 3 « Crée ton alerte sur jobup » (section 41 du 16.11)
- [#813](https://github.com/0xCAF3D0OD/job-bot/pull/813) (16.11) Extension : le script de la page jobA1 attend &lt;html&gt; au chargement (suite de #805)
- [#814](https://github.com/0xCAF3D0OD/job-bot/pull/814) (17.11) Offres : « C'est une agence de placement » dans le menu de la fiche
- [#815](https://github.com/0xCAF3D0OD/job-bot/pull/815) (17.11) Premiers pas, étape 3 : avec l'extension ou à la main (section 42 du 16.11)
- [#817](https://github.com/0xCAF3D0OD/job-bot/pull/817) (17.11) Offres : filtres gardés jusqu'à la fermeture de l'onglet, pastille du statut
- [#818](https://github.com/0xCAF3D0OD/job-bot/pull/818) (17.11) Ajouter une offre déjà là : message sous le champ, « Ouvrir l'offre » ou « Ajouter quand même »
- [#820](https://github.com/0xCAF3D0OD/job-bot/pull/820) (17.11) Candidatures vide : « Tes premières offres arrivent bientôt » (section 41 du 16.11)
- [#823](https://github.com/0xCAF3D0OD/job-bot/pull/823) (17.11) Ajouter une offre déjà là : icône info, phrase des champs complétés, « Annuler »
- [#824](https://github.com/0xCAF3D0OD/job-bot/pull/824) (17.11) Tableau des retours d'entretien : lecture serveur seule (liste paginée et détail)
- [#826](https://github.com/0xCAF3D0OD/job-bot/pull/826) (17.11) Journal d'accès de Caddy : ni identifiant ni query string
- [#827](https://github.com/0xCAF3D0OD/job-bot/pull/827) (17.11) Première candidature notée : la carte de la section 44, avec « Logitech · 12 nov. »
- [#828](https://github.com/0xCAF3D0OD/job-bot/pull/828) (17.11) Téléphone : la feuille du bas en îlot, 3 hauteurs, une seule à la fois (PR 1/3, §45 et §46 du 17.11)
- [#831](https://github.com/0xCAF3D0OD/job-bot/pull/831) (17.11) Compte et Réglages : lignes simples (§51) et lignes à feuille ou menu (§56)
- [#832](https://github.com/0xCAF3D0OD/job-bot/pull/832) (17.11) Barre du bas : icône Assistant au trait et disque actif à l'encre (§50 et §55 du 17.11)
- [#833](https://github.com/0xCAF3D0OD/job-bot/pull/833) (17.11) Feuilles du bas, migration des écrans : Actions sur une offre, listes sans carte, Langue en feuille (§45-46)
- [#834](https://github.com/0xCAF3D0OD/job-bot/pull/834) (17.11) Préparer le rendez-vous en page entière, « Pourquoi » du CV sans voile (§46)
- [#835](https://github.com/0xCAF3D0OD/job-bot/pull/835) (17.11) Premiers pas sur téléphone : une question par écran (§60)
- [#836](https://github.com/0xCAF3D0OD/job-bot/pull/836) (17.11) Filtres : le choix fait dans la feuille reste après la fermeture ; une entrée d'historique par application
- [#837](https://github.com/0xCAF3D0OD/job-bot/pull/837) (17.11) Accueil téléphone : rappel des justificatifs en haut de l'écran (§57)
- [#840](https://github.com/0xCAF3D0OD/job-bot/pull/840) (17.11) Filtres : tri d'Envoyées hors de l'historique, retour sans clignotement
- [#841](https://github.com/0xCAF3D0OD/job-bot/pull/841) (17.11) Assistant chargé à la demande : −10 Ko par page, bouton inchangé
- [#842](https://github.com/0xCAF3D0OD/job-bot/pull/842) (17.11) Réglages et Compte : lignes à feuille ou menu (§56), feuilles qui se ferment, « 2 en cours » sur Formations
- [#843](https://github.com/0xCAF3D0OD/job-bot/pull/843) (17.11) Alertes ordinateur : « Ta recherche », son volet et le recalcul depuis les critères du Profil
- [#844](https://github.com/0xCAF3D0OD/job-bot/pull/844) (17.11) Onglets « dossier » sur Candidatures, le Bilan et Ma candidature (§47 du 17.11)
- [#845](https://github.com/0xCAF3D0OD/job-bot/pull/845) (17.11) Alertes : ignorer les e-mails d'une recherche retirée ou plus suivie
- [#846](https://github.com/0xCAF3D0OD/job-bot/pull/846) (17.11) Langues, PR 1 : l'outil de traduction et le sélecteur à sept langues (§62)
- [#847](https://github.com/0xCAF3D0OD/job-bot/pull/847) (17.11) Écrans de chargement (§53) : lancement, lecture du CV, écriture de la lettre
- [#848](https://github.com/0xCAF3D0OD/job-bot/pull/848) (17.11) Tâches à cocher : justificatifs en retard, « À déclarer à l'ORP » et bandeau du Bilan (§58, §61, §63 du 17.11)
- [#849](https://github.com/0xCAF3D0OD/job-bot/pull/849) (17.11) Échelle de note unique 50 / 75 / 85 : « À creuser » en orange, « M'avertir dès » migré, Bilan en Proches / À creuser / Loin (§65)
- [#850](https://github.com/0xCAF3D0OD/job-bot/pull/850) (17.11) Poids : suivi-assistant repasse sous sa limite (l'attente de la lettre à part d'AiWriting)
- [#851](https://github.com/0xCAF3D0OD/job-bot/pull/851) (17.11) Filtres : le nombre d'offres sous chaque choix de Note et de Taux, pastilles nommées (§65)
- [#852](https://github.com/0xCAF3D0OD/job-bot/pull/852) (18.11) Candidatures et Profil : corrections du lot 1 de l'audit du 17.11 (N25, N26, N4, K16, N19, bouton flottant)
- [#853](https://github.com/0xCAF3D0OD/job-bot/pull/853) (18.11) Bilan sur téléphone : trois feuilles empilées, collées au défilement (§52, §54 du 17.11)
- [#854](https://github.com/0xCAF3D0OD/job-bot/pull/854) (18.11) Lot 4 de l'audit du 17.11 : Alertes, Rendez-vous, Formations, Profil et rappel
- [#855](https://github.com/0xCAF3D0OD/job-bot/pull/855) (18.11) Réglages : corrections de l'audit du 17.11 (lot 2)
- [#856](https://github.com/0xCAF3D0OD/job-bot/pull/856) (18.11) Offres : l'offre qui change d'état reste à sa place, toast « Déplacée dans Gardées · Voir · Annuler » (audit K5)
- [#858](https://github.com/0xCAF3D0OD/job-bot/pull/858) (18.11) Accueil téléphone d'après AccueilV2 : titre manuscrit, ORP, Top du jour, offres à trier, feuilles empilées, cercle des justificatifs (§40, §54, §61)
- [#859](https://github.com/0xCAF3D0OD/job-bot/pull/859) (18.11) Chevrons de liste et filtres des notifications (§49, §48 du 17.11)
- [#861](https://github.com/0xCAF3D0OD/job-bot/pull/861) (18.11) Maquette §66 : recherche nommée et 44 px, contrastes, Fermer ronds, choix Coordonnées au clavier
- [#862](https://github.com/0xCAF3D0OD/job-bot/pull/862) (18.11) « Ton nom sur la feuille » : nom, conseiller ORP et office régional gardés dans le compte (§70, FeuilleNom)
- [#863](https://github.com/0xCAF3D0OD/job-bot/pull/863) (18.11) Fiche d'une offre : lot 3 de l'audit du 17.11 (calcul, adresse, message, menus, cibles)
- [#865](https://github.com/0xCAF3D0OD/job-bot/pull/865) (18.11) Réglages : planches du 18.11 (§70), section Recherche, Recherche et outils, Rythme et pause à calendrier de plage
- [#867](https://github.com/0xCAF3D0OD/job-bot/pull/867) (18.11) docs : table planches → app et conformité de Candidatures, fiche d'une offre, Accueil
- [#869](https://github.com/0xCAF3D0OD/job-bot/pull/869) (18.11) Envoyées d'après la planche : carte sur 2 lignes, détail sans « Pour l'ORP » en double, règle du contrôle visuel
- [#870](https://github.com/0xCAF3D0OD/job-bot/pull/870) (18.11) Filtres : filtre « Contrat » (CDI, CDD, Stage, Temporaire, Non précisé) avec ses nombres
- [#871](https://github.com/0xCAF3D0OD/job-bot/pull/871) (18.11) Test d'affichage bloquant en CI : captures de référence des 8 écrans et contrôles a à h
- [#873](https://github.com/0xCAF3D0OD/job-bot/pull/873) (18.11) Fiche d'une offre : « Refaire la note » avec un PDF ou une capture, titres lisibles (Q1, Q3 du 17.11)
- [#874](https://github.com/0xCAF3D0OD/job-bot/pull/874) (19.11) Rendre la barre du bas du téléphone conforme aux planches
- [#877](https://github.com/0xCAF3D0OD/job-bot/pull/877) (18.11) Filtres : nombres sans « Loin » sur téléphone, feuille alignée sur la planche, filtre Contrat (suite des #857 et #870 vers main)
- [#878](https://github.com/0xCAF3D0OD/job-bot/pull/878) (18.11) Rendre la liste des Rendez-vous conforme à RendezVous
- [#879](https://github.com/0xCAF3D0OD/job-bot/pull/879) (18.11) Réglages ordinateur : la pause dans une fenêtre centrée, calendrier de plage sur deux mois (§71)
- [#880](https://github.com/0xCAF3D0OD/job-bot/pull/880) (18.11) Détail d'une envoyée : ligne d'état ORP à trois états, aussi sur ordinateur
- [#881](https://github.com/0xCAF3D0OD/job-bot/pull/881) (18.11) Filtres : filtre « Distance depuis Renens » avec les numéros postaux GeoNames (issue #468)
- [#883](https://github.com/0xCAF3D0OD/job-bot/pull/883) (18.11) Préparer le rendez-vous (téléphone) d'après la planche PreparerRendezVous (§71)
- [#884](https://github.com/0xCAF3D0OD/job-bot/pull/884) (18.11) Pause sur ordinateur : flèches « Mois précédent » / « Mois suivant » à la place du défilement
- [#885](https://github.com/0xCAF3D0OD/job-bot/pull/885) (19.11) Statut « Réponse reçue » et filtres des Envoyées
- [#886](https://github.com/0xCAF3D0OD/job-bot/pull/886) (19.11) Faire le point : page entière sur téléphone d'après la planche FairePoint (accord de Kevin, 18.11)
- [#889](https://github.com/0xCAF3D0OD/job-bot/pull/889) (18.11) Filtres : « Distance depuis Renens » sur main (contenu de la #881) et phrases d'aide retirées (§72g)
- [#890](https://github.com/0xCAF3D0OD/job-bot/pull/890) (18.11) Alertes : « À confirmer » tant que le site n'a rien envoyé, plus de faux « Active » ni de faux « Fait »
- [#891](https://github.com/0xCAF3D0OD/job-bot/pull/891) (18.11) Fiche d'une offre : « Pas encore notée », offre expirée, recherche d'adresse et carte « L'entreprise » (planches du 18.11, §70)
- [#892](https://github.com/0xCAF3D0OD/job-bot/pull/892) (18.11) « J'ai contacté quelqu'un » : Rôle et Comment en pastilles
- [#893](https://github.com/0xCAF3D0OD/job-bot/pull/893) (18.11) Rendre « Ajouter une offre » conforme à AjouterOffreTel (§72d) : Coller, Capture ou PDF dans la barre du champ
- [#895](https://github.com/0xCAF3D0OD/job-bot/pull/895) (18.11) « + Ajouter une question » sur Préparer le rendez-vous (téléphone), planches §72
- [#896](https://github.com/0xCAF3D0OD/job-bot/pull/896) (19.11) Rendre le rendez-vous ORP ouvert sur ordinateur conforme à RendezVousOrdinateurOuvert
- [#905](https://github.com/0xCAF3D0OD/job-bot/pull/905) (19.11) textes §72k : textes raccourcis partout
- [#906](https://github.com/0xCAF3D0OD/job-bot/pull/906) (19.11) Rendre l'écran Offre de la fiche d'une offre conforme à la planche Offre
- [#907](https://github.com/0xCAF3D0OD/job-bot/pull/907) (19.11) Rendre Alertes (aucune alerte) conforme à AlertesVide (§72c)
- [#911](https://github.com/0xCAF3D0OD/job-bot/pull/911) (19.11) Premiers pas, alerte : « J'ai créé l'alerte » en bouton noir sur téléphone
- [#912](https://github.com/0xCAF3D0OD/job-bot/pull/912) (19.11) Premiers pas, alerte : « Ouvrir jobup » en bouton à contour (§72h)
- [#914](https://github.com/0xCAF3D0OD/job-bot/pull/914) (19.11) Page Assistant du téléphone : l'écran de lancement ne la cache plus
- [#920](https://github.com/0xCAF3D0OD/job-bot/pull/920) (19.11) Mouvement des éléments : variables partagées et utilitaires d'entrée et de sortie
- [#923](https://github.com/0xCAF3D0OD/job-bot/pull/923) (19.11) Rendre l'écriture de la lettre (téléphone) conforme à ChargementLettre
- [#924](https://github.com/0xCAF3D0OD/job-bot/pull/924) (19.11) Faire le point sur ordinateur : panneau de droite de Rendez-vous (FairePointOrdinateur §72m, §72n)
- [#928](https://github.com/0xCAF3D0OD/job-bot/pull/928) (19.11) Téléphone : barre du bas commune (BottomBar), d'abord sur Ma candidature › Postuler
- [#929](https://github.com/0xCAF3D0OD/job-bot/pull/929) (19.11) Premiers pas : entrées et sorties douces (onboarding motion)
- [#930](https://github.com/0xCAF3D0OD/job-bot/pull/930) (19.11) Rendre « Adapté pour cette offre » conforme à PreparerOrdinateurCVChangements
- [#937](https://github.com/0xCAF3D0OD/job-bot/pull/937) (19.11) Rendez-vous téléphone : les entretiens dans « À noter », le badge compte tout (RendezVous §72u)
- [#938](https://github.com/0xCAF3D0OD/job-bot/pull/938) (19.11) Écriture de la lettre (téléphone) en écran entier, comme ChargementLettre
- [#944](https://github.com/0xCAF3D0OD/job-bot/pull/944) (19.11) Offres : sélection multiple, « Toutes les expirées » et « Écarter N offres » (§72q)

#### Phase 8 : comptes, droits et alertes en pile (30 novembre au 3 décembre)

Ajouter un entretien, Tes droits, mot de passe oublié, Coordonnées, Bilan › ORP, alertes en pile, offres vides, suppression de compte.

- [#948](https://github.com/0xCAF3D0OD/job-bot/pull/948) (30.11) Coordonnées avant la lettre : seulement s'il en manque une (§72o), NPA et localité justes
- [#949](https://github.com/0xCAF3D0OD/job-bot/pull/949) (30.11) Ajouter un entretien sur ordinateur, deux entretiens séparés (AjouterEntretienOrdinateur §72p)
- [#951](https://github.com/0xCAF3D0OD/job-bot/pull/951) (30.11) CV : une demande vide est refusée, sans version ni décompte
- [#953](https://github.com/0xCAF3D0OD/job-bot/pull/953) (01.12) CV traduit en entier dans sa langue, avec un contrôle des phrases restantes
- [#958](https://github.com/0xCAF3D0OD/job-bot/pull/958) (30.11) Tes droits : la page, Ta situation, les détails et leurs actions (§72r)
- [#959](https://github.com/0xCAF3D0OD/job-bot/pull/959) (30.11) Réglages ordinateur : Recherche et Outils rangés comme ReglagesOutils
- [#962](https://github.com/0xCAF3D0OD/job-bot/pull/962) (30.11) Téléphone : Relances sur la barre du bas commune, « Classer sans réponse » dans ⋯
- [#964](https://github.com/0xCAF3D0OD/job-bot/pull/964) (30.11) Téléphone : Autoriser Get'emAll sur la barre du bas commune
- [#966](https://github.com/0xCAF3D0OD/job-bot/pull/966) (01.12) Onglets : la page vue reste, à sa position, et se met à jour sans bouger
- [#967](https://github.com/0xCAF3D0OD/job-bot/pull/967) (01.12) Tes droits : l’export en PDF et la lettre d’opposition en PDF (§72s)
- [#968](https://github.com/0xCAF3D0OD/job-bot/pull/968) (01.12) Squelettes à la taille exacte du contenu, page par page
- [#975](https://github.com/0xCAF3D0OD/job-bot/pull/975) (01.12) Premiers pas : le résumé reprend le taux choisi et toutes les langues (bug 17)
- [#978](https://github.com/0xCAF3D0OD/job-bot/pull/978) (01.12) Décision : ordre des chantiers du parcours et « Mot de passe oublié »
- [#982](https://github.com/0xCAF3D0OD/job-bot/pull/982) (01.12) Premiers pas : « Suivi par un ORP ? » sans réponse d'avance
- [#983](https://github.com/0xCAF3D0OD/job-bot/pull/983) (01.12) Premiers pas : « 3 postes au plus. », « + Autre poste » disparaît au 3e
- [#985](https://github.com/0xCAF3D0OD/job-bot/pull/985) (01.12) « Mot de passe oublié » et confirmation de l'adresse e-mail, côté serveur
- [#986](https://github.com/0xCAF3D0OD/job-bot/pull/986) (01.12) Écran « Mot de passe oublié » d'après les planches du 1.12
- [#990](https://github.com/0xCAF3D0OD/job-bot/pull/990) (01.12) Écrans « Nouveau mot de passe » et « Ce lien a expiré »
- [#991](https://github.com/0xCAF3D0OD/job-bot/pull/991) (01.12) Pages « Adresse confirmée » et « Ce lien a expiré »
- [#992](https://github.com/0xCAF3D0OD/job-bot/pull/992) (01.12) Mot de passe oublié : écrans et lien sur Connexion vers main (#986, #989)
- [#994](https://github.com/0xCAF3D0OD/job-bot/pull/994) (01.12) Premiers pas : logo à gauche après la flèche de retour (planches logo_fuite du 1.12)
- [#995](https://github.com/0xCAF3D0OD/job-bot/pull/995) (01.12) Accès : un seul champ de mot de passe (planche Acces) ; fuite refusée à l'invitation et à la demande de compte
- [#997](https://github.com/0xCAF3D0OD/job-bot/pull/997) (01.12) Coordonnées : page refaite d'après les planches du 1.12 (téléphone et ordinateur)
- [#1000](https://github.com/0xCAF3D0OD/job-bot/pull/1000) (01.12) Score sobre : composant ScoreTile, paquet du 01.12 et test de la carte longue
- [#1001](https://github.com/0xCAF3D0OD/job-bot/pull/1001) (01.12) Score sobre : Candidatures › Offres (carré, pastilles neutres, logos, cartes)
- [#1002](https://github.com/0xCAF3D0OD/job-bot/pull/1002) (01.12) Score sobre : Accueil du téléphone (carré de note)
- [#1004](https://github.com/0xCAF3D0OD/job-bot/pull/1004) (02.12) Extension : annonce, alerte jobup et code de secours d'après la maquette du 1.12
- [#1005](https://github.com/0xCAF3D0OD/job-bot/pull/1005) (02.12) Score sobre : fiche d'une offre (carré de note, Provisoire neutre)
- [#1006](https://github.com/0xCAF3D0OD/job-bot/pull/1006) (02.12) Langues : le CV donne chaque langue à son niveau ; « Intermédiaire (B1-B2) » prêt côté serveur
- [#1007](https://github.com/0xCAF3D0OD/job-bot/pull/1007) (02.12) Notifications sur deux lignes à hauteur fixe, relances remplacées (partie D)
- [#1009](https://github.com/0xCAF3D0OD/job-bot/pull/1009) (02.12) Bilan › ORP : l'ancien « Suivi ORP » redirige vers Bilan › ORP
- [#1010](https://github.com/0xCAF3D0OD/job-bot/pull/1010) (02.12) Extension : remplir Job-Room recherche par recherche (ExtJobRoom, maquette du 1.12)
- [#1011](https://github.com/0xCAF3D0OD/job-bot/pull/1011) (02.12) Trier les offres : carré de la note, logo du téléphone sans cadre
- [#1012](https://github.com/0xCAF3D0OD/job-bot/pull/1012) (02.12) Bilan › ORP : justificatifs remis, « Annuler · 10 s » puis « Mois précédents »
- [#1019](https://github.com/0xCAF3D0OD/job-bot/pull/1019) (02.12) Assistant : accord avant la première dictée en encart doux (planches AssistantDictee du 2.12)
- [#1020](https://github.com/0xCAF3D0OD/job-bot/pull/1020) (02.12) Lire les vraies « Job Alerte » jobup (offres absentes de l'alerte)
- [#1022](https://github.com/0xCAF3D0OD/job-bot/pull/1022) (02.12) Téléphone : liens légaux dans Compte, page « À propos de jobA1 », plus de pied de page
- [#1023](https://github.com/0xCAF3D0OD/job-bot/pull/1023) (02.12) Tuiles de score : une seule échelle de couleurs (lot 5)
- [#1024](https://github.com/0xCAF3D0OD/job-bot/pull/1024) (02.12) Administration sur ordinateur : page à onglets (planches du 02.12)
- [#1027](https://github.com/0xCAF3D0OD/job-bot/pull/1027) (02.12) Bilan › ORP sur téléphone : actions du mois, mois ancien non remis et « Ajouter une recherche »
- [#1028](https://github.com/0xCAF3D0OD/job-bot/pull/1028) (02.12) Rendre la dernière étape de l'onboarding ordinateur conforme à OnboardingOrdinateurEtape3
- [#1030](https://github.com/0xCAF3D0OD/job-bot/pull/1030) (02.12) Alerte jobup : offres annoncées, relecture à l'essai chiffrée et gardée par une sauvegarde
- [#1031](https://github.com/0xCAF3D0OD/job-bot/pull/1031) (02.12) Alertes : adresse d'invité sans « + » et rejet des e-mails sans code connu
- [#1032](https://github.com/0xCAF3D0OD/job-bot/pull/1032) (02.12) Rendre l'en-tête des premiers pas sur ordinateur conforme : points reliés, composant commun
- [#1033](https://github.com/0xCAF3D0OD/job-bot/pull/1033) (02.12) L'alerte jobup des premiers pas en pile de 3 étapes
- [#1034](https://github.com/0xCAF3D0OD/job-bot/pull/1034) (02.12) Responsable du traitement et contact affiché séparés, modifiables dans Administration › Plateforme
- [#1035](https://github.com/0xCAF3D0OD/job-bot/pull/1035) (02.12) Bug 7 : un onglet resté sur un autre compte n'écrit plus rien
- [#1037](https://github.com/0xCAF3D0OD/job-bot/pull/1037) (02.12) Bug 8 côté serveur : remplacer son CV efface l'ancien après la lecture réussie du nouveau
- [#1038](https://github.com/0xCAF3D0OD/job-bot/pull/1038) (02.12) Alertes jobup à tiret : titres sans tiret, entreprise et lieu à leur place
- [#1039](https://github.com/0xCAF3D0OD/job-bot/pull/1039) (02.12) Offres vides : un seul bouton principal, l'heure dans le titre et « Autres pistes » (planches du 2.12, v3)
- [#1044](https://github.com/0xCAF3D0OD/job-bot/pull/1044) (03.12) Une restauration ne fait plus revenir un compte supprimé
- [#1045](https://github.com/0xCAF3D0OD/job-bot/pull/1045) (03.12) Copies des sauvegardes sur le Mac : 6 mois au plus
- [#1046](https://github.com/0xCAF3D0OD/job-bot/pull/1046) (03.12) Alertes reçues : une page d'après les planches AlertesRecues (lot 6)
- [#1047](https://github.com/0xCAF3D0OD/job-bot/pull/1047) (03.12) Remise ORP en pile sur téléphone : « Remettre octobre » en trois étapes
- [#1049](https://github.com/0xCAF3D0OD/job-bot/pull/1049) (03.12) Candidatures : état vide et suivi de collecte chargés à part (poids de main)
- [#1050](https://github.com/0xCAF3D0OD/job-bot/pull/1050) (03.12) Journaux : plus d'identifiant, 14 jours au plus
- [#1051](https://github.com/0xCAF3D0OD/job-bot/pull/1051) (03.12) Remise ORP en pile sur ordinateur : « Remettre octobre » et le volet de 440 px

### Liste du bruit

Pour la relecture, le bruit est listé avec sa raison dans pr-classement.csv (une ligne par PR, triable). Les 3 PR fermées sans fusion :

- [#372](https://github.com/0xCAF3D0OD/job-bot/pull/372) docs(versions): Pages réserve la 1.6.62 (Bilan)
- [#662](https://github.com/0xCAF3D0OD/job-bot/pull/662) Alertes sur ordinateur : liens « Ouvrir … » sur deux colonnes, lues de haut en bas
- [#1041](https://github.com/0xCAF3D0OD/job-bot/pull/1041) Migrations : une seule tête sur main (0104 suit 0102)

---

## H. Ordre des lots (mis à jour avec A, D, E, F et G)

Dans l'ordre que tu as demandé : bugs de rendu, puis nettoyage, puis structure, puis maquette et accessibilité, puis règles et historique. Une PR par lot, base `main`, jamais empilées, brouillon tant que la CI n'est pas verte. Chaque lot passe `make lint`, `npm run typecheck`, `npm run build`, `npm test`, `pytest`, `make audits-ci` et la mesure de poids (limites jamais relevées). Tout lot qui touche l'interface suit la règle du contrôle visuel (captures 390 et 1440, clair et sombre, planche à côté).

Marques : 🎨 = touche `style.css` ; 📄 = touche une grande vue (plus de 1 000 lignes) ; ⚠️ = fichier en cours dans un autre fil (Accueil, tri des offres, en-tête de Candidatures).

**Lot 0, avant tout** : lint au vert (§1.1) et `make lint` ajouté à la CI (lot 1 bis, accordé). Quelques minutes, aucun fichier d'interface ; sans lui, la vérification « lint après chaque lot » échoue dès le premier.

| Lot | Partie | Contenu | Fichiers principaux | Marques |
|---|---|---|---|---|
| 0 | préalable | Lint au vert + `make lint` dans `tests.yml` | serveur, tests, `.github/workflows/tests.yml` | — |
| R1 | rendu | A5 : Profil sans « Rien pour l'instant » avant les données | `ProfileDesktop.vue` | — |
| R2 | rendu | A8 : dimensions des illustrations (`SceneIllustration`) | `SceneIllustration.vue` | — |
| R3 | rendu | A9 : pastille de la cloche peinte avec son état | `NotificationBell.vue` | — |
| R4 | rendu | A3 : blocs gris de Préparer à la taille finale | `PreparationView.vue` | 📄 |
| R5 | rendu | A1 + A2 : fiche d'une offre ouverte par son adresse (téléphone), colonne qui se tasse (ordinateur) | `OffersView.vue`, `OfferDetail.vue` | 📄 ⚠️ (tri des offres : après #1052 et #1053) |
| R6 | rendu | A4, A6, A7 : blocs gris d'Envoyées, en-tête d'Alertes, compteurs des onglets | `ApplicationsView.vue`, `JobsView.vue` | 📄 ⚠️ (en-tête de Candidatures : après l'autre fil) |
| N1 | nettoyage | Code mort vérifié (§1.2, §1.3, §1.4) ; `DEADLINE_KINDS` déplacé dans son test (ta réponse 4) | 3 composants, 6 modules serveur, `launsh.sh` | — |
| N2 | nettoyage | `api/deps.py` : un seul `_runtime` | 38 routes | — |
| N3 | nettoyage | Doublons serveur (recherche web de l'IA, « J'ai relu », `TrainingMarkOut`) | `llm/`, `employer`, `registry`, `trainings`, `cvs`, `letters` | — |
| N4 | nettoyage | Doublons interface sans écran en cours (`useReturnRow`, `usePileDrag`, `.ts` sortis de `components/`) | Compte, Réglages, ORP, premiers pas | — |
| S1 | structure | `cli/` (découpe de `__main__.py`) | 1 fichier → paquet | — |
| S2 | structure | `manual_offers/` en paquet | 1 fichier → paquet | — |
| S3 | structure | `routes/collect.py` : schémas et filtres SQL sortis | 1 route + 2 fichiers | ⚠️ (le tri lit ces routes : après #1052 et #1053) |
| S4 | structure | `db/models/` en paquet (imports inchangés) | `models.py` | — |
| D0 | maquette | Compléter l'audit de conformité : recomparer les 35 écrans déjà audités et comparer les 135 planches jamais vues, plus les paquets du 30.11 au 2.12 (documentation seule, au format de `docs/conformite.md`) | `docs/conformite.md`, `docs/maquette-map.md`, captures | — |
| D1… | maquette | Une PR par écran « rendre X conforme à sa planche », dans l'ordre que D0 donnera ; dont la tuile d'initiales (écart commun, avec E2) | selon l'écran | 🎨 📄 probables |
| E1 | accessibilité | E4 + E6 : « Aller au contenu » au-dessus de la barre, `scroll-padding` à la hauteur des barres fixes | `style.css`, `bottom-bar.css` | 🎨 |
| E2 | accessibilité | E1 + E3 : contraste du carré de note vert, liens soulignés dans le texte | jetons, `style.css` | 🎨 |
| E3 | accessibilité | E5, E7, E8 : focus sous les feuilles du Bilan, anneau de la barre du bas, cible « ← Suivi » | Bilan, `BottomNav.vue`, Relances | — |
| E4 | accessibilité | E2 : initiales sur la carte orange de l'éventail | `OfferFan.vue` | ⚠️ (Accueil) |
| F1 | règles | `CLAUDE.md` réécrit en une page et une décision datée pour chaque contradiction (§F), après tes réponses | `CLAUDE.md`, `docs/decisions/`, `regles-ui` | — |
| G1 | historique | Labels `jalon` et `bruit` appliqués par lots (sans toucher aux PR), `docs/HISTORIQUE.md`, liste des branches distantes à supprimer (attend ton accord) | GitHub, `docs/HISTORIQUE.md` | — |
| 10+ | structure | Rangement de `lib/` et de `components/` zone par zone, découpe de `style.css` et des grandes vues, chemins d'`audit-regles.yml` adaptés à ce moment-là (accordé) | beaucoup de fichiers | 🎨 📄 ⚠️ ; décision après l'audit (ta réponse 3) |

Lots qui touchent `style.css` : E1, E2, les corrections de maquette D1… et les lots 10+. Lots qui touchent une grande vue : R4, R5, R6, probablement une partie des D1… et les lots 10+.

**Pour les lots 10+**, mon avis après A et D : les défauts de rendu ne viennent pas de `style.css` mais des états de chargement écrits dans chaque vue, et les écarts de maquette se corrigent écran par écran. Découper `style.css` n'aiderait ni l'un ni l'autre tout de suite et coûterait cher en conflits. Je propose de le décider après D0, quand on saura combien d'écrans sont à refaire.

## Validation de Kevin (3 décembre 2026, 13 h 27)

Audit validé, avec ces décisions :

- **Ordre des lots** : section H telle quelle. Départ : lot 0, puis R1, R2, R3.
- **Classement des PR** : corrigé (G, pr-changements.md) ; cadrages en bruit confirmés. Les labels attendent le lot G1.
- **Contradictions (F)**, à noter dans `docs/decisions/` au lot F1 :
  - Contraste : grand texte = 24 px, ou 18,66 px en gras (WCAG) ; corriger CLAUDE.md.
  - Images des PR : liens dans le corps, images dans le commentaire de `captures-pr.yml`.
  - Pied de page : supprimé sur téléphone, liens dans Compte › À propos (#1022) ; mettre à jour regles-ui §3 et §8.
  - Voile de chargement de 1,2 s : supprimé ; blocs gris tout de suite, à la taille finale (règle du 30.11).
  - Filtres : toute fermeture de la feuille applique les filtres ; « Afficher N offres » reste pour le nombre ; la croix applique aussi.
  - Initiales d'entreprise : la tuile beige de la planche, partout ; retirer les tuiles orange et noires de `style.css` (corrige aussi E2).
  - Écran qui a sa planche / aucun changement d'interface pendant le nettoyage : à préciser dans les conventions finales.
  - **À trancher (relevée le 4.12)** : la ligne « initiales en tuile beige partout » contredit la décision du 1.12 « score sobre » (initiales en texte gris sans fond). E4 attend cette réponse.
- **D0 en deux lots** : D0a recompare les 35 écrans déjà audités ; D0b compare les 135 planches jamais vues, une PR de documentation par zone, en commençant par Candidatures, fiche d'une offre, Préparer, Accueil. Pour les 16 planches sans état de démo : lister les états à ajouter, sans les coder.
- **Ce fichier** entre dans le dépôt sous `docs/AUDIT.md` avec le lot 0 ; chaque lot y coche sa ligne.

### Avancement des lots

Ordre fixé par Kevin le 4.12 (une PR par lot, depuis main, une fusion à la fois) : N4 ; R5 dès que #1053 est fusionnée et R6 dès que #1054 l'est (ils passent devant le lot en cours) ; S1–S4 ; E1–E4 ; F1 ; G1 (classement corrigé validé avant les labels) ; D0a puis D0b ; « À traiter plus tard ». Ensuite seulement : proposition de protection de `main` et consignes de la session Maquette.

- [x] 0 : lint au vert, `make lint` dans la CI, `docs/AUDIT.md` (#1055)
- [x] R1 : Profil sans « Rien pour l'instant » avant les données (A5) (#1056)
- [x] R2 : dimensions des illustrations (A8) (#1057)
- [x] R3 : pastille de la cloche peinte avec son état (A9) (#1058)
- [x] R4 : blocs gris de Préparer (A3) (#1059)
- [x] R5 : fiche d'une offre ouverte par son adresse, colonne qui se tasse (A1, A2) (#1076)
- [x] R6 : Envoyées, en-tête d'Alertes, compteurs des onglets (A4, A6, A7) (#1085)
- [x] N1 : code mort, `DEADLINE_KINDS` dans son test (#1060)
- [x] N2 : `api/deps.py` (#1061)
- [x] N3 : doublons serveur (#1062)
- [x] N4 : doublons interface (#1068)
- [x] S1 : `cli/` (#1069)
- [x] S2 : `manual_offers/` (#1070)
- [x] S3 : `routes/collect.py` (#1077)
- [x] S4 : `db/models/` (#1071)
- [x] D0a : recomparer les 35 écrans audités (#1086)
- [x] D0b : comparer les planches restantes, zone par zone ; liste des états de démo manquants (Candidatures #1087 et #1090, Préparer #1091, Accueil #1092 ; fiche d'une offre déjà faite en D0a ; réponses de Kevin aux questions de maquette : #1093)
- [x] E1 : « Aller au contenu », `scroll-padding` (#1072)
- [x] E2 : contraste du carré de note, liens soulignés (#1073)
- [x] E3 : focus du Bilan, barre du bas, « ← Suivi » (#1074)
- [x] E4 : initiales en tuile beige partout (décision du 3.12, remplace « initiales sur la carte orange ») (#1075)
- [x] F1 : CLAUDE.md, regles-ui et décisions du 3.12 (#1078)
- [x] G1 : labels, `docs/HISTORIQUE.md`, liste des branches à supprimer (#1079)
- [x] Sécurité des bibliothèques (ajouté par Kevin le 7.12) : vite 8.3.8 (#1081), bibliothèques du serveur (#1082)
- [x] E5 : texte de 18 à 24 px non gras sous 4,5:1 (ajouté le 7.12) (#1083)
- [x] E6 : focus derrière le panneau Compte, 2.4.11 (ajouté le 7.12) (#1084)
- [x] 10+ : pas de chantier (Kevin, 8.12, docs/decisions/archive/2026-12-08-1539-fin-audit.md) ; rangement au fil de l'eau, règle de CLAUDE.md §6 (#1100)

Les cases se cochent dans une PR « docs: avancement de l'audit » ouverte après chaque série de fusions, jamais dans les PR de lot (décision de Kevin du 3.12, 17 h 32 : deux PR ouvertes ne modifient pas le même fichier).

### À traiter plus tard

Les deux points sont faits ; l'audit est clos depuis le 8.12, 15 h 39.

- [x] (#1096) **Bandeau « Démo » qui descend au chargement (téléphone).** Mesuré pendant R4 : sur Préparer, le bandeau de la démo descend de 57 px à l'arrivée et donne à lui seul un CLS d'environ 0,012 (le reste de la page est à 0). Même chose sur main avant R4, et seulement en démo. À corriger dans un lot à part, avec la mesure avant et après.
- [x] (#1095) **Règles CSS `.action-bar`, `.action-bar-row`, `.action-bar-note` de `style.css`.** Seul `ActionBar.vue` posait la classe ; il est retiré avec N1 (#1060), donc ces règles ne servent plus. `UndoToast.test.ts` vérifie encore l'une d'elles (`:root:has(.action-bar) .toast`). À retirer avec la ligne de ce test dans le lot du CSS inutilisé.
