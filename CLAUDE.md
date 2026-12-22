# Consignes pour Claude Code

Une page. Le détail est dans les documents cités ; on n'a jamais besoin de lire docs/decisions/archive/. Au démarrage d'un fil : ce fichier, docs/decisions/a-appliquer.md, puis docs/passation.md.

Règles : [docs/regles-travail.md](docs/regles-travail.md) (façon de travailler), [docs/regles-ecrans.md](docs/regles-ecrans.md) (par écran), [docs/regles-ui-ergonomie.md](docs/regles-ui-ergonomie.md), [docs/design/regles.md](docs/design/regles.md), [docs/regles-securite-donnees.md](docs/regles-securite-donnees.md), [docs/regles-lettre.md](docs/regles-lettre.md) (lettre de motivation).

## 1. Ce qui fait foi pour l'interface

Dans l'ordre : une décision de Kevin, les décisions écrites des paquets de maquette, le dessin de la planche la plus récente (son HTML donne les valeurs, docs/mobile/tokens.css les jetons), le texte des prompts, puis docs/regles-ui-ergonomie.md. Une planche sans « Ordinateur » dans son nom est le téléphone. Un écran ou un état dessiné nulle part ne s'invente pas : s'arrêter et demander la planche. Détail : [regles-travail.md §1](docs/regles-travail.md#1-ce-qui-fait-foi-pour-linterface).

## 2. Changer l'interface

Style dessiné sur une planche : coder directement. Comportement, données ou parcours : annoncer en cinq lignes au plus, attendre l'accord de Kevin. Partir de la planche, jamais d'un composant qui « ressemble » ; ne rien retirer de ce qui marche dans main sans demander. Une information une fois par carte. Un changement qui touche la structure d'une page la fait refaire entière, à neuf, puis remplacer ; hors structure (logo, icône, image), seul l'élément change (22.12). Une page, une branche, une PR. Détail : [regles-travail.md §2](docs/regles-travail.md#2-changer-linterface).

## 3. Contrôle visuel

Pas de capture, pas de PR : chaque écran touché en 390×844 et 1440×900, clair et sombre, planche à gauche, app à droite, avant et après ; images dans docs/captures/<sujet>/ ; section « Conformité maquette » ; test d'affichage bloquant en CI. Détail : [regles-travail.md §3](docs/regles-travail.md#3-contrôle-visuel-avant-toute-pr-dinterface).

## 4. Décisions

Une décision de Kevin pas encore appliquée est une ligne de docs/decisions/a-appliquer.md. La PR qui l'applique écrit sa règle en une ligne dans le document de règles concerné, retire la ligne et range le texte dans docs/decisions/archive/. Une décision qui en remplace une autre réécrit la règle. Détail : [docs/decisions/README.md](docs/decisions/README.md).

## 5. Données des utilisateurs

Toute modification qui touche une donnée d'un utilisateur suit docs/regles-securite-donnees.md et cite ses règles dans la PR (R-1).

## 6. Branches, CI et PR

Chaque PR part de main sur une branche neuve ; une branche, une PR, jamais réutilisée. `make audits-ci` en local avant chaque push ; une PR reste en brouillon tant que la CI n'est pas verte. Les limites de poids ne se relèvent jamais. Migrations fusionnées une par une. Déplacements dans un commit « refactor: déplacement ». Variables d'environnement, migrations et CI/CD : seulement à la demande de Kevin. Kevin déploie lui-même ; jamais de compte ni de mot de passe sur app.joba1.ch. Détail : [regles-travail.md §4](docs/regles-travail.md#4-branches-ci-et-pr).

## 7. Travail dans les fils

Français, sans tiret cadratin ; l'auteur des décisions est « Kevin ». Un fil par chantier. Le plan avant chaque PR ; les questions groupées, numérotées, chacune avec sa recommandation. Compte rendu : Fusionné / Prêt à fusionner (dans l'ordre) / En cours / T'attend. Jamais de branche distante supprimée ni de protection de main changée sans l'accord de Kevin. Détail : [regles-travail.md §5](docs/regles-travail.md#5-travail-dans-les-fils).

## 8. Erreurs

Aucune erreur technique ne s'affiche jamais à l'utilisateur : ni message de serveur, ni nom de variable, ni nom de fournisseur, ni code HTTP, ni trace, ni texte d'exception. Le serveur répond par un code de backend/src/jobbot/api/erreurs.py, l'interface dit sa phrase (frontend/src/lib/erreursPhrases.ts) ; une panne de compte de l'IA prévient l'exploitant, pas la personne. Détail : [regles-ui-ergonomie.md §5 bis](docs/regles-ui-ergonomie.md#5-bis-erreurs).
