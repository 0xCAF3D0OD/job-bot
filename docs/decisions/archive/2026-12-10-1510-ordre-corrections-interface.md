## Ordre des corrections d'interface après l'audit (Kevin, 10.12.2026, 15 h 10)

Réponses aux cinq questions du fil « Corriger l'interface après l'audit ».

1. Ordre validé : lot 1 (règles communes), lot 2 (« à refaire » de style seul), lot 3 (changements de parcours), lot 4 (écarts mineurs restants), puis le lot de performance CSS. Cartes de la liste Offres : pas d'attente de paquet. Carte du téléphone avec les jetons : rayon 20 (carte de liste), marges intérieures 12 ou 16 (grille de 4), tuile d'initiales de 32 px (jeton --logo-tile-compact, au § 2 de docs/consignes-maquette.md). La session Maquette aligne ses planches ensuite.
2. Chaque PR « à refaire » corrige aussi les écarts mineurs de la même page. Le lot 4 ne garde que les pages sans « à refaire ».
3. La règle actuelle reste : une réponse d'employeur ne change rien toute seule, la notification fait choisir. Le bandeau « statut changé par un e-mail » n'est pas codé. Les planches EnvoyeesStatut et CandidaturesOrdinateurStatut (et leurs versions sombres) ont tort sur ce point.
4. Glisser pour écarter : oui, planche CandidaturesGlisser, avec trois conditions.
   - Bouton équivalent : « Écarter » dans le menu ⋯ de la carte et dans le détail de l'offre (WCAG 2.5.1).
   - Bandeau « Remettre dans le tri », 6 s, en pause au survol et au focus.
   - Seuil : environ 40 % de la largeur de la carte, sinon la carte revient en place.
   Tests : glisser sous le seuil, rien ; au-delà, écartée et bandeau ; « Remettre », l'offre revient à sa place. Changement de comportement accordé, annoncé en 5 lignes dans la PR.
5. Le tri du jour à 3 et la fiche offre Indeed restent dans leurs fils ; le fil des corrections ne touche pas à leurs fichiers.

Q10 du 9.12 (Administration › Suivi, vrais noms des étapes) n'appelle aucun code : sa règle est écrite dans docs/regles-ecrans.md par la même PR.
