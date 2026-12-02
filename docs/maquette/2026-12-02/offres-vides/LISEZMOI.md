# Paquet jobA1_maquette_2026-12-02_offres_vides

À ranger dans docs/maquette/2026-12-02/. Planches : CandidaturesVide et CandidaturesOrdinateurVide, avec leur version Sombre. Chacune a deux états :

- sans alerte (par défaut) ;
- v = alertes : au moins une alerte créée, mais aucune offre.

Les captures des deux états sont dans captures/ : `_sansalerte` et `_alertes`.

## Ce qui change

1. **Un seul bouton principal** sous la pastille :
   - sans alerte : « Créer mes alertes » ;
   - avec des alertes : « Collecter maintenant ».
   - Taille :
     - téléphone : même largeur que la carte (342 px), les bords sont alignés ;
     - ordinateur : largeur du texte, centré.
2. **État « alertes »** : pas de pastille. Le titre devient « Tes offres arrivent demain à 7 h », avec l'heure réelle de la prochaine collecte (« aujourd'hui à … » si elle a lieu le jour même). Sans alerte, le titre « Pas encore d'offre » et sa pastille ne changent pas.
3. **Titre « Autres pistes »** et une carte, avec des lignes de 56 px séparées par un trait, une icône colorée sans cadre, et un chevron ou ↗ :
   - téléphone : Ajouter une offre, Voir les offres sur Google Emplois ↗, Faire une candidature spontanée ;
   - ordinateur : seulement les deux dernières, parce que « + Ajouter » est déjà dans l'en-tête. Sur ordinateur, ce sont 2 tuiles côte à côte et non une carte :
     - grille de 2 colonnes sur 720 px au plus, centrée, 16 px d'écart ;
     - tuiles de 64 px de haut, texte sur une seule ligne ;
     - le titre « Autres pistes » est aligné sur le bord gauche des tuiles.
4. **Ordinateur, état « alertes »** : sous « Mes alertes e-mail », le nombre réel de recherches suivies.
5. **Ce qui ne change pas :**
   - « Collecter maintenant » reste dans les Réglages ;
   - la liste des offres n'a pas de bouton permanent.
