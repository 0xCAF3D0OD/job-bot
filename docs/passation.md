# Passation

État au 9.12.2026, fin de l'audit du code. Pour la session suivante : lire d'abord [CLAUDE.md](../CLAUDE.md), puis [decisions/a-appliquer.md](decisions/a-appliquer.md), puis cette page. Elle ne recopie rien : elle dit où trouver.

## État du projet

1. jobA1 automatise les candidatures (alertes, note des offres, lettre et CV, suivi ORP) sur téléphone et ordinateur.
2. L'audit du code est clos (8.12) : rendu, nettoyage, structure, accessibilité et règles sont faits ([AUDIT.md](AUDIT.md)).
3. La comparaison à la maquette est finie (D0a et D0b) : 265 écrans, 87 conformes, 140 écarts mineurs, 33 à refaire ([conformite-recap-d0.md](conformite-recap-d0.md)).
4. L'interface est gelée jusqu'aux réponses de Kevin aux questions Q1 à Q10 ; ensuite, corrections d'interface dans un nouveau fil, une PR par écran.
5. Prochain chantier technique : contrôle du code mort dans la CI (knip, vulture, css-inutilise.mjs), en mode avertissement d'abord.

## En cours

PR ouvertes, toutes de documentation, à fusionner dans cet ordre : #1118, #1119, #1120, #1121, #1122, #1123, #1124, #1125, #1126, #1127 (rapports D0b par zone), #1128 (récapitulatif), #1129 (règles écrites une seule fois), puis la PR de cette page. Aucune ne touche le même fichier qu'une autre.

Fils en attente d'une réponse de Kevin :
- « Rendre la fiche offre Indeed conforme » : correction prête sur sa branche, en pause pendant le gel (ligne dans a-appliquer.md).
- « Finir l'alerte en pile de l'onboarding » et « Recevoir les codes d'inscription d'Indeed et LinkedIn » : bloqués depuis le 2.12.
- « Limiter le tri du jour à 3 offres » : décision consignée dans a-appliquer.md, à coder après le gel.

Branches distantes : 1 059 sur le dépôt. Rien n'est supprimé sans l'accord de Kevin (CLAUDE.md §7).

## Où trouver quoi

| Sujet | Où |
|---|---|
| Règles de travail et ordre des sources | [CLAUDE.md](../CLAUDE.md) |
| Décisions prises, pas encore appliquées | [decisions/a-appliquer.md](decisions/a-appliquer.md) |
| Règles par écran | [regles-ecrans.md](regles-ecrans.md) |
| Conformité à la maquette | [conformite-recap-d0.md](conformite-recap-d0.md), puis les rapports par zone ; table planche → écran : [maquette-map.md](maquette-map.md) |
| Consignes pour la session Maquette | [consignes-maquette.md](consignes-maquette.md) |
| Structure de dossiers cible | [structure-cible.md](structure-cible.md) |
| Historique du projet | [HISTORIQUE.md](HISTORIQUE.md) ; audit complet : [archive/2026-12-03-audit-code.md](archive/2026-12-03-audit-code.md) |

## Questions qui attendent Kevin

- Q1 à Q10 de la maquette, avec recommandation : [conformite-recap-d0.md](conformite-recap-d0.md) §4.
- Les fichiers du projet à retirer : liste dans les fichiers du projet, nettoyage-0912/fichiers-a-retirer.md (Kevin les retire lui-même).
- Le texte proposé pour les instructions du projet (dans le fil « Nettoyer et restructurer le code »).
