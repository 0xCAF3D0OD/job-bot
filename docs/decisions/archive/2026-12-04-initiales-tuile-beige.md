## Initiales d'entreprise en tuile beige (Kevin, 04.12.2026)

Remplace le point 4 de la décision du 1.12 « score sobre » (`2026-12-01-1515-score-sobre.md`) sur les initiales : elles ne sont plus du texte gris sans fond.

1. Initiales d'entreprise : tuile beige, téléphone et ordinateur, clair et sombre, avec la couleur, la taille et l'arrondi exacts de la planche. Valeurs prises dans le HTML des planches du paquet score-sobre (`docs/maquette/2026-12-01/score-sobre/maquettes/`) :
   - couleurs (planche `Envoyees`) : fond #F1EEE7, lettres #3D4250 (8,7:1) ; sombre (`EnvoyeesSombre`) fond #2C2722, lettres #D9D2C7 (9,9:1) ;
   - listes Offres et Envoyées : 44 px, coins de 12 sur téléphone (`Envoyees`), de 10 sur ordinateur (`CandidaturesOrdinateurB`), lettres 15 px, 700 ;
   - tri du jour sur téléphone (`TrierOffresV2`) : même fond, lettres #1B1F2A (sombre #F3EEE6), 17 px, 800.
2. Les tuiles orange, noires, bleues, menthe et ciel des initiales sont retirées. La note reste la seule couleur forte de la carte.
3. Contraste des initiales sur la tuile : au moins 4,5:1, en clair et en sombre (vérifié par `contrast.test.ts`).
4. Une entreprise qui a un vrai logo : le logo prend la place de la tuile, à la même taille, sans cadre ni fond.
5. Captures planche | app à 390×844 et 1440×900, en clair et en sombre, sur Offres et Envoyées.
