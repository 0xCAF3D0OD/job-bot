# Audit du code de jobA1 : résumé

L'audit a été fait le 3.12.2026 sur `main` (commit `e00e198`), validé par Kevin le même jour, et clos le 8.12.2026 à 15 h 39. Ce résumé tient en une page. Le texte complet, avec ses tableaux, la méthode et la chronologie des PR, est dans [archive/2026-12-03-audit-code.md](archive/2026-12-03-audit-code.md).

## Ce qui a été trouvé et fait

| Partie | Constat | Lots et PR |
|---|---|---|
| A. Rendu | 9 défauts au chargement : la page se réarrange parce que les blocs gris ne ressemblent pas à la page finale | R1 à R6 : #1056, #1057, #1058, #1059, #1076, #1085 |
| B. Nettoyage | Peu de code mort, des copies à factoriser (`_runtime` ×38, recherche web de l'IA ×4), lint absent de la CI | Lot 0 (#1055), N1 à N4 : #1060, #1061, #1062, #1068 |
| C. Structure | Fichiers géants, 257 composants dans un seul dossier | S1 à S4 : #1069, #1070, #1077, #1071. Structure cible : [structure-cible.md](structure-cible.md), appliquée au fil de l'eau (CLAUDE.md §6) |
| D. Maquette | 35 écrans comparés le 18.11, 135 planches jamais comparées | D0a (#1086), D0b (#1087 à #1093, #1117 à #1128). Récapitulatif : [conformite-recap-d0.md](conformite-recap-d0.md) |
| E. Accessibilité | 8 défauts WCAG 2.2 AA (contraste, lien distingué par la seule couleur, focus caché sous les barres fixes) | E1 à E6 : #1072, #1073, #1074, #1075, #1083, #1084 |
| F. Règles | 8 règles obsolètes, 8 contradictions, 5 doublons | F1 : CLAUDE.md réécrit (#1078) ; décisions rangées (#1116) ; doublons retirés (#1129) |
| G. Historique | 1 044 PR fermées : 678 jalons, 366 bruit, en 8 phases | G1 : labels et [HISTORIQUE.md](HISTORIQUE.md) (#1079) |
| Sécurité des bibliothèques | Ajouté par Kevin le 7.12 | #1081, #1082 |
| À traiter plus tard | Bandeau « Démo » qui descend, règles CSS `.action-bar` mortes | #1096, #1095 |

Les lots 10+ (grand rangement de `lib/`, `components/` et `style.css`) ne sont pas un chantier : chaque lot range les fichiers qu'il touche (décision du 8.12, CLAUDE.md §6).

## Ce qui reste après l'audit

- Corrections d'interface tirées de D0 : après les réponses de Kevin aux questions Q1 à Q10 du récapitulatif, dans un nouveau fil, une PR par écran.
- Contrôle du code mort dans la CI (knip, vulture, css-inutilise.mjs) : demandé par Kevin le 9.12, en mode avertissement d'abord.
- Décisions prises mais pas encore appliquées : [decisions/a-appliquer.md](decisions/a-appliquer.md).
