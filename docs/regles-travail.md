# Règles de travail

Le détail des règles que [CLAUDE.md](../CLAUDE.md) résume en une page : ce qui fait foi pour l'interface, comment la changer, le contrôle visuel, les branches, la CI et les PR, le travail dans les fils. Sorti de CLAUDE.md le 17.12.2026 (contrôle de conformité, point 7) sans changer une règle, sauf « une branche, une PR » (§4) ajoutée le même jour.

## 1. Ce qui fait foi pour l'interface

Les maquettes remplacent Figma, qui n'est plus mis à jour. Dans l'ordre :

1. une décision de Kevin : donnée dans la conversation, puis écrite dans docs/regles-ecrans.md (ou la règle concernée) une fois appliquée, ou dans docs/decisions/a-appliquer.md en attendant (CLAUDE.md §4) ;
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
- Un changement visuel qui touche la structure d'une page (disposition, titres de groupe, cartes, espacements entre blocs, ordre des éléments) : la page est refaite entière, à neuf, d'après toutes ses planches, puis remplace l'ancienne, qu'on ne retouche jamais ; un changement hors structure (logo, icône, image) remplace seulement l'élément (Kevin, 22.12, [décision](decisions/2026-12-22-refaire-la-page-entiere.md)). Méthode « construire à neuf, puis remplacer » : composants dans frontend/src/ui/, page neuve dans frontend/src/pages/, test contre chaque planche à 1 %, puis la route et la suppression de l'ancienne page ([méthode](decisions/2026-12-22-methode-nouveau-style.md)).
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

## 4. Branches, CI et PR

- Chaque PR part de main, sur sa propre branche ; jamais de PR empilée sur une autre.
- Une branche, une PR : une branche ne sert qu'à une seule PR et n'est jamais réutilisée après sa fusion ou sa fermeture, même dans un fil qui ouvre plusieurs PR ; la PR suivante part de main sur une branche neuve (Kevin, 17.12).
- Avant chaque push : `make audits-ci` en local, et la CI doit passer du premier coup. Jamais de PR rouge : une PR reste en brouillon tant que la CI n'est pas verte, et toute PR rouge est corrigée.
- Les limites de poids des pages ne se relèvent jamais : une PR qui dépasse compense ou attend. Le poids se mesure avant d'ouvrir la PR, sur main et avec les autres PR ouvertes (des PR vertes une à une peuvent dépasser ensemble). Un allègement compte seulement s'il baisse le poids réel ; la PR donne le poids avant et après, ce qui est allégé et « limite inchangée : oui / non ». Une vue chargée à part a sa propre page et ses limites dans frontend/scripts/poids.mjs (15.11, 2.12, 3.12).
- Pas de limite au nombre de PR ouvertes : chacune s'ouvre dès qu'elle est prête, tant qu'elle ne touche pas les fichiers d'une PR en attente (18.11).
- Migrations : le numéro suit la tête de main et les migrations des PR déjà ouvertes ; à chaque fusion, la `down_revision` de la PR suivante passe au numéro fusionné (sinon main a deux têtes alembic) ; les PR à migration se fusionnent une par une (18.11, 2.12, 3.12).
- Après une fusion, vérifier les conflits des PR encore ouvertes.
- Rangement au fil de l'eau (décision du 8.12 ; pas de lots 10+) : tout lot qui touche un fichier le range au passage à sa place dans la structure cible (docs/structure-cible.md), dans un commit séparé « refactor: déplacement », avec la mise à jour des chemins écrits en dur (frontend/vite.config.ts, frontend/scripts/poids.mjs, scripts/ci_formats.py, .github/workflows/audit-regles.yml). Jamais de déplacement d'un fichier touché par un autre fil en cours.
- Ne pas toucher aux variables d'environnement, aux migrations de base de données ni à la configuration CI/CD sans que Kevin le demande.
- Production : Kevin déploie lui-même (`git pull` puis `make deploy` depuis son Mac ; `make deploy` envoie le dernier commit de main dont la CI est verte). Ne jamais créer de compte ni saisir de mot de passe sur app.joba1.ch : Kevin crée le compte de test ; pour regarder l'interface sans compte, demo.joba1.ch (10.11, 19.11).

## 5. Travail dans les fils

- Réponses en français. Un fil par chantier ; une demande sans rapport part dans un autre fil.
- « Chercher les bugs » veut dire un contrôle intégral et une liste exhaustive. Ce qui compte : rien ne saute ni ne clignote à l'écran, et jamais une information fausse (17.11).
- Avant chaque PR, poster le plan ; à la fin, lister les écarts et les questions.
- Questions groupées : un seul message numéroté, chaque question avec sa recommandation ; pas de question une par une pendant un lot.
- Compte rendu à Kevin toujours dans ce format : Fusionné / Prêt à fusionner (dans l'ordre de fusion) / En cours / T'attend.
- Ni tiret cadratin, ni nom d'utilisateur dans les docs : l'auteur des décisions est « Kevin ».
- Chaque correction ou ajout d'interface se montre en image (avant et après) ; un lien vers le dossier d'images suffit.
- Ne jamais supprimer une branche distante ni changer la protection de `main` sans l'accord de Kevin ; un code dont l'utilité est douteuse ne se supprime pas, il se liste à part. Les fichiers du projet (hors dépôt) : on propose la liste, Kevin les retire lui-même.
