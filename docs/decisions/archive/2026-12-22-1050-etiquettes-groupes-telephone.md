## Étiquettes des groupes au téléphone : un titre en petites capitales (Kevin, 22.12.2026)

- Sur téléphone, l'étiquette en forme d'onglet blanc au-dessus des groupes de cartes devient un titre en petites capitales posé sur le fond.
- Un composant GroupHeader commun aux 4 pages : un h2 qui contient un bouton de 44 px de haut sur toute la largeur, sans fond, sans bord, sans ombre ; titre en 13 px gras, letter-spacing .06em, en capitales ; à droite le nombre (« 24 offres ») en 13 px demi-gras puis le chevron ; aria-expanded et aria-controls ; jamais de point « · ».
- Couleurs par jetons : titre #474C59 et nombre #596070 en clair, #C7BFB3 et #ABA398 en sombre.
- Le groupe suivant commence 24 px sous la dernière carte ; les cartes ne passent plus sous le titre.
- Le changement touche la structure de 4 pages : chacune est refaite en entier ([2026-12-22-refaire-la-page-entiere.md](../2026-12-22-refaire-la-page-entiere.md)), une PR par page, dans cet ordre : Candidatures › Offres, Candidatures › Envoyées, Candidatures › Rendez-vous, Notifications. Paquets du 22.12 (jobA1_maquette_2026-12-22_<page>-telephone), rangés dans docs/maquette/2026-12-22/.
