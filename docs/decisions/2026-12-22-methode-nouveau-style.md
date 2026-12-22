## Construire à neuf, puis remplacer (Kevin, 22.12.2026)

Une page refaite (règle de [2026-12-22-refaire-la-page-entiere.md](2026-12-22-refaire-la-page-entiere.md)) suit ces étapes, une PR par page.

Étape 0, avant de coder
- Le zip de la page est décompressé dans docs/maquette/<date>/ et commité : le test visuel compare l'app à ces planches, en local comme en CI. Le LISEZMOI du zip liste les états ; chaque planche s'ouvre seule dans un navigateur et donne les valeurs exactes.
- Ces planches sont la seule référence de la page : ni l'écran actuel, ni d'anciennes planches.
- La PR liste chaque fonction de la page actuelle (boutons, liens, champs, filtres, gestes, états, entrées de menu, messages) avec la planche où elle se trouve. Une fonction sur aucune planche est gardée, listée et posée à Kevin (règle 3 du 14.11).
- Les fichiers de logique ne changent pas : stores, composables, services, appels au serveur, routes, types.

Étape 1, les composants
- Dans frontend/src/ui/, d'après le HTML des planches, sans importer aucun ancien style ; ceux des PR précédentes sont réutilisés.
- Couleurs, tailles, rayons et espacements par jetons (docs/mobile/tokens.css), aucune valeur en dur. Une valeur sans jeton s'ajoute à tokens.css et se signale dans la PR.

Étape 2, la page neuve
- Un fichier neuf dans frontend/src/pages/, construit d'après tous les états de ses planches, avec seulement les composants de frontend/src/ui/, branché sur les mêmes données et la même logique que l'ancienne page.
- Chaque état listé dans le LISEZMOI du zip existe dans la page.

Étape 3, le test, avant de brancher
- Test Playwright à 390×844, en clair et en sombre, pour chaque état : chaque capture est comparée à la planche du même nom (toHaveScreenshot, seuil 1 %). Une planche qui montre un panneau ouvert, un geste ou une animation se compare à l'état final affiché.
- La PR n'est prête que si tous les tests passent ; ils sont dans la CI et restent bloquants.

Étape 4, le remplacement
- La route téléphone de la page pointe vers la page neuve.
- L'ancienne page téléphone et tout son CSS sont supprimés dans la même PR. Un morceau qui sert encore ailleurs : s'arrêter et dire où.
- Ordinateur : rien ne change, vérifié par une capture avant/après de la même page à 1440×900.

Dans chaque PR
- Pour chaque état, en clair et en sombre : la planche à gauche, l'app à droite, les écarts entourés en rouge.
- Le résultat des tests visuels.
- La liste des fonctions de l'étape 0, avec la planche de chacune, et celles gardées sans planche.
- La section « Conformité maquette » et la phrase « J'ai comparé chaque écran à sa planche : oui / non, écarts : … ».
