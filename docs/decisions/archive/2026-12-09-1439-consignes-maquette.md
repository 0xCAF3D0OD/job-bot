## Consignes Maquette : 11 décisions (Kevin, 09.12.2026, 14 h 39)

1. Pastille Rendez-vous : compte les rendez-vous à noter (passés, sans notes). Rien à 0.
2. « Carte Objectif ORP d'Envoyées » sort de « Ce qui reste ouvert » : la carte a été retirée d'Envoyées le 3.12.
3. Cartes de liste : « Gardée » = signet 11 × 14 px juste après le titre ; « Provisoire » = ScoreTile à contour de 2 px, sans fond, de la couleur du chiffre, lue « …, provisoire » ; « Agence » va dans la ligne « Agence · Lieu » ; « Ajoutée par toi » est retirée.
4. Ajouts au §4 des consignes : tri du jour = 3 offres fixées par le serveur une fois par jour, les mêmes sur les deux appareils ; noms d'entreprise en capitales affichés en casse normale ; tri d'Envoyées à 2 options ; Réglages en une seule page, Connexions = Get'emAll seulement, la section Extension reste ; fiche ORP en casse normale.
5. Mettre jobA1_maquette_2026-12-03_tout.zip dans docs/maquette/2026-12-02/ et retirer le point ouvert. Le paquet n'est pas dans les fichiers du projet le 9.12 : le point reste ouvert.
6. Toast : 5 s partout ; bandeau « Annuler » : 6 s.
7. Jeton proposé --logo-tile-compact = 32 px, pour les cartes de liste fines. La carte d'offre du téléphone sera redessinée avec un rayon de 20 et des marges sur la grille de 4 ; paquet à venir.
8. Vérifier dans l'app les conditions WCAG 2.2.1 des « Annuler » : (a) un équivalent permanent ailleurs ; (b) pause au survol et au focus. Lister les « Annuler » sans équivalent et ajouter la règle.
9. Signet Gardée = icône de couleur, --icon-peach (#B4631F / #F2B98E), jamais --warning. Ajouter « Gardée = signet 11 × 14 px, --icon-peach ».
10. Règle d'affichage des noms d'entreprise en capitales : liste des sigles connus, formes juridiques, petits mots, trait d'union, élision, tests. La PR qui l'applique liste les 20 noms en capitales les plus fréquents.
11. Vérifier le contraste de --icon-peach sur les fonds des cartes, au moins 3:1 ; si un fond est sous 3:1, s'arrêter et le dire.

Résultats des vérifications (9.12) : point 11, aucun fond sous 3:1 (le plus bas : 3,92:1 sur #EEF1FC). Point 8, la pause au survol et au focus est en place ; les actions sans équivalent permanent sont listées dans docs/decisions/a-appliquer.md, Kevin décide pour chacune.
