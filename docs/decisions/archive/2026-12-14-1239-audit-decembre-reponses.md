## Réponses de Kevin au rapport d'audit du 14.12.2026 (12 h 39)

Rapport : [docs/audit-2026-12/RAPPORT.md](https://github.com/0xCAF3D0OD/job-bot/blob/audit-2026-12/docs/audit-2026-12/RAPPORT.md) (branche `audit-2026-12`). Les numéros renvoient à ses questions et à ses écarts.

Oui aux recommandations des questions 1, 3, 5, 6, 7, 8, 10, 11, 12, 13 et 14.

- Question 2. Accueil : la phrase sous le titre est retirée, sans exception (aucune phrase d'explication hors carte, consignes § 4). Même chose pour les phrases sous les titres de section du Bilan et des Résultats.
- Question 4. En-tête de Compte : logo + titre en 30 px, comme tous les onglets (Candidatures, Bilan, Assistant, Compte). docs/design/regles.md § 6 est corrigé dans ce sens ; la session Maquette corrige sa planche Compte.
- Question 9. Production : Kevin déploie le dernier main vert, puis vérifie « 3 offres à trier ».
- Écart n° 2. « Garder » de l'éventail en bouton bleu plein (paire « Écarter » à contour + « Garder » plein, comme Trier).

Ordre des corrections : celui du rapport, une PR par page, d'abord les 4 bloquants. L'ordre 1 (fiche d'une offre) et les écarts n° 31, 55, 40 et 45 sont des changements de comportement : chacun s'annonce en 5 lignes dans sa PR, Kevin a donné son accord.

Planches : la session Maquette livre un paquet qui retire le nom réel et l'adresse d'alerte réelle de toutes les planches (remplacés par « Camille Exemple » et une adresse fictive), corrige les planches listées dans le rapport et ajoute les planches manquantes. D'ici là, aucune donnée réelle tirée d'une planche n'entre dans le code, les tests ou les captures.
