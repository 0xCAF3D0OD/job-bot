# Consignes pour Claude Code

Réécrit au lot F1 de l'audit (résumé : docs/AUDIT.md). Ce fichier et les règles qu'il cite suffisent pour travailler : docs/regles-ecrans.md (règles par écran), docs/regles-ui-ergonomie.md, docs/design/regles.md, docs/regles-securite-donnees.md, docs/regles-lettre.md (lettre de motivation). On n'a jamais besoin de lire docs/decisions/ (§4). Au démarrage d'un fil : ce fichier, docs/decisions/a-appliquer.md, puis docs/passation.md.

## 1. Ce qui fait foi pour l'interface

Les maquettes remplacent Figma, qui n'est plus mis à jour. Dans l'ordre :

1. une décision de Kevin : donnée dans la conversation, puis écrite dans docs/regles-ecrans.md (ou la règle concernée) une fois appliquée, ou dans docs/decisions/a-appliquer.md en attendant (§4) ;
2. les décisions écrites des paquets de maquette (point 4 de docs/mobile/LISEZMOI.md, docs/design/regles.md, LISEZMOI des paquets datés de docs/maquette/) ;
3. le dessin des planches : la plus récente qui couvre l'écran (docs/maquette/AAAA-MM-JJ/, puis docs/maquette/2026-11-15/, puis le paquet de référence du 13.11 dans docs/mobile/maquettes/ avec son lot de corrections du soir, docs/mobile/LISEZMOI_CORRECTIONS.md). Le HTML d'une planche donne les valeurs exactes, docs/mobile/tokens.css les couleurs et les tailles ;
4. le texte des prompts, du plus récent au plus ancien ;
5. docs/regles-ui-ergonomie.md pour ce que les maquettes ne disent pas.

Une planche sans « Ordinateur » dans son nom est le téléphone. Les paquets remplacés restent comme historique. Un écran ou un état dessiné nulle part ne s'invente pas : s'arrêter et demander la planche.

## 2. Changer l'interface

- Style seul (couleur, taille, rayon, espacement, illustration, libellé) dessiné sur une planche : coder directement. Comportement, données ou parcours (nouvelle étape, route, enregistrement, appel à l'IA, migration) : annoncer d'abord ce qui change en cinq lignes au plus, attendre l'accord de Kevin, puis coder.
- Si suivre la planche retire ou modifie une fonction qui marche dans main : s'arrêter et poser la question. Ne rien retirer : la planche peut avoir tort.
- Partir de la planche, jamais d'un composant existant qui « ressemble ». Un écran qui a sa planche se refait à partir d'elle (gabarit, styles, mise en page) ; les fichiers de logique ne changent pas (stores, composables, services, routes, types, textes non dessinés, tests). Kevin décide sur les captures avant et après s'il veut la page. Toute fonction de main absente de la planche est listée dans la PR et gardée tant que Kevin n'a pas dit de la retirer.
- Une information n'apparaît qu'une fois par carte.
- Une page, une branche, une PR, qui applique sur cette page toutes les règles de docs/design/regles.md, et rien d'autre.
- Un chantier de nettoyage ne change pas l'interface et ne refait aucun écran.

## 3. Contrôle visuel avant toute PR d'interface

Une PR qui touche l'interface n'est prête que si ces points sont faits (décision du 18.11) :

1. Captures Playwright de chaque écran touché, en 390×844 et 1440×900, en clair et en sombre. Pour chaque écran, une image côte à côte, planche à gauche, app à droite, et l'avant à côté de l'après quand l'écran existait déjà ; écarts entourés en rouge, un écart volontaire dit pourquoi. Ne jamais livrer un écran sans l'avoir vu en capture. Pas de capture, pas de PR.
2. Les images vont dans docs/captures/<sujet>/ ; le corps de la PR donne le lien vers ce dossier, et le workflow captures-pr.yml les affiche dans un commentaire (une image dans le corps d'une PR créée depuis le cloud est cassée).
3. Le corps contient une section « Conformité maquette » qui liste les planches comparées et chaque écart restant. Un écart n'est permis que s'il s'appuie sur une règle de docs/regles-ecrans.md ou sur une planche manquante (dans ce cas, s'arrêter et la demander). Une PR déjà ouverte est vérifiée de la même façon avant sa fusion.
4. Avant d'écrire « prêt à relire », relire ses captures et répondre dans la PR : « J'ai comparé chaque écran à sa planche : oui / non, écarts : … ».
5. Le test d'affichage est bloquant en CI (`make test-affichage`) : captures de référence et contrôles a à h (débordement, pastille de plus de 32 px ou étirée, même état deux fois dans une carte, police autre que Figtree, contraste sous 4,5:1, ou sous 3:1 pour un grand texte de 24 px ou de 18,66 px en gras, cible sous 24×24 px, bouton ou lien sans action, icône cliquable sans nom, texte noir sur fond sombre ou fond blanc en mode sombre). Nouvelles références : un commit dont le message contient « [maj-captures] ».
6. Captures prises animations coupées (`prefers-reduced-motion`), pour que planche et app se comparent à l'état final (18.11).

## 4. Décisions

Les décisions ne s'empilent pas (décision du 9.12). Une décision de Kevin pas encore appliquée est une ligne de docs/decisions/a-appliquer.md (date, écran, décision, ce qu'on attend). La PR qui l'applique écrit sa règle en une ligne dans le document de règles concerné (ce fichier, docs/regles-ecrans.md, docs/regles-ui-ergonomie.md, docs/regles-securite-donnees.md, docs/regles-lettre.md), retire sa ligne de a-appliquer.md et range le texte complet dans docs/decisions/archive/AAAA-MM-JJ-HHMM-sujet.md (titre « ## … »). Une décision qui en remplace une autre réécrit la règle au lieu de la compléter. L'archive est l'historique, personne ne la lit pour travailler ; docs/mobile/DECISIONS.md et CHANGELOG.md en sont assemblés hors de git (make decisions, make changelog, branche « assemblage ») ; aucune action ne pousse sur main, et la CI refuse une PR qui les ajoute. Détail : docs/decisions/README.md.

## 5. Données des utilisateurs

Toute modification qui lit, écrit, envoie, journalise ou efface une donnée d'un utilisateur suit docs/regles-securite-donnees.md. La PR cite les règles concernées (R-1). Une règle qu'on ne peut pas suivre se signale dans la PR et va dans les « Écarts connus » (§14).

## 6. Branches, CI et PR

- Chaque PR part de main, sur sa propre branche ; jamais de PR empilée sur une autre.
- Avant chaque push : `make audits-ci` en local, et la CI doit passer du premier coup. Jamais de PR rouge : une PR reste en brouillon tant que la CI n'est pas verte, et toute PR rouge est corrigée.
- Les limites de poids des pages ne se relèvent jamais : une PR qui dépasse compense ou attend. Le poids se mesure avant d'ouvrir la PR, sur main et avec les autres PR ouvertes (des PR vertes une à une peuvent dépasser ensemble). Un allègement compte seulement s'il baisse le poids réel ; la PR donne le poids avant et après, ce qui est allégé et « limite inchangée : oui / non ». Une vue chargée à part a sa propre page et ses limites dans frontend/scripts/poids.mjs (15.11, 2.12, 3.12).
- Pas de limite au nombre de PR ouvertes : chacune s'ouvre dès qu'elle est prête, tant qu'elle ne touche pas les fichiers d'une PR en attente (18.11).
- Migrations : le numéro suit la tête de main et les migrations des PR déjà ouvertes ; à chaque fusion, la `down_revision` de la PR suivante passe au numéro fusionné (sinon main a deux têtes alembic) ; les PR à migration se fusionnent une par une (18.11, 2.12, 3.12).
- Après une fusion, vérifier les conflits des PR encore ouvertes.
- Rangement au fil de l'eau (décision du 8.12 ; pas de lots 10+) : tout lot qui touche un fichier le range au passage à sa place dans la structure cible (docs/structure-cible.md), dans un commit séparé « refactor: déplacement », avec la mise à jour des chemins écrits en dur (frontend/vite.config.ts, frontend/scripts/poids.mjs, scripts/ci_formats.py, .github/workflows/audit-regles.yml). Jamais de déplacement d'un fichier touché par un autre fil en cours.
- Ne pas toucher aux variables d'environnement, aux migrations de base de données ni à la configuration CI/CD sans que Kevin le demande.
- Production : Kevin déploie lui-même (`git pull` puis `make deploy` depuis son Mac ; `make deploy` envoie le dernier commit de main dont la CI est verte). Ne jamais créer de compte ni saisir de mot de passe sur app.joba1.ch : Kevin crée le compte de test ; pour regarder l'interface sans compte, demo.joba1.ch (10.11, 19.11).

## 7. Travail dans les fils

- Réponses en français. Un fil par chantier ; une demande sans rapport part dans un autre fil.
- « Chercher les bugs » veut dire un contrôle intégral et une liste exhaustive. Ce qui compte : rien ne saute ni ne clignote à l'écran, et jamais une information fausse (17.11).
- Avant chaque PR, poster le plan ; à la fin, lister les écarts et les questions.
- Questions groupées : un seul message numéroté, chaque question avec sa recommandation ; pas de question une par une pendant un lot.
- Compte rendu à Kevin toujours dans ce format : Fusionné / Prêt à fusionner (dans l'ordre de fusion) / En cours / T'attend.
- Ni tiret cadratin, ni nom d'utilisateur dans les docs : l'auteur des décisions est « Kevin ».
- Chaque correction ou ajout d'interface se montre en image (avant et après) ; un lien vers le dossier d'images suffit.
- Ne jamais supprimer une branche distante ni changer la protection de `main` sans l'accord de Kevin ; un code dont l'utilité est douteuse ne se supprime pas, il se liste à part. Les fichiers du projet (hors dépôt) : on propose la liste, Kevin les retire lui-même.
