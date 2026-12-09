## Aucune action ne pousse sur main : CHANGELOG.md et DECISIONS.md assemblés hors de git (Kevin, 08.12.2026, 21 h 30)

Kevin bloque lui-même le force push et la suppression de main, et veut pouvoir exiger une branche à jour avant chaque fusion. Il a demandé une PR pour que decisions.yml et changelog.yml ne poussent plus directement sur main (PR automatique ou autre solution). Solution retenue :

- `CHANGELOG.md` et `docs/mobile/DECISIONS.md` ne sont plus suivis par git. Ils sont assemblés là où ils servent : `make changelog` et `make decisions` en local, les images du serveur (images.yml assemble `CHANGELOG.md` avant de construire, pour la ligne « Version » de À propos).
- Pour les lire sans rien lancer : la branche « assemblage », c'est-à-dire main plus un commit qui ajoute les deux fichiers, remplacée après chaque envoi sur main par l'action assemblage.yml. Cette action remplace decisions.yml et changelog.yml.
- Le numéro de version suit toujours l'ordre des fusions : à chaque assemblage, un fragment `changelog.d/<sujet>.md` prend le numéro qui suit le dernier `changelog.d/X.Y.Z.md`, dans l'ordre où main l'a reçu (historique de git, premier parent). Rien n'est renommé. Les fichiers déjà numérotés gardent leur numéro.
- La CI refuse une PR qui ajoute `CHANGELOG.md` ou `docs/mobile/DECISIONS.md` à git, ou un fichier `changelog.d/X.Y.Z.md`.

Confirmé par Kevin le 09.12.2026 (10 h 08, option A) : avant la fusion, tout ce qui lisait `CHANGELOG.md` ou `DECISIONS.md` dans le dépôt pointe vers les sources (`docs/decisions/`, `changelog.d/`) ou vers le fichier assemblé au build. Les textes d'historique (docs/AUDIT.md, docs/HISTORIQUE.md, docs/135, docs/coordination-historique.md, anciennes décisions, fragments numérotés) restent tels quels.
