## Responsable du traitement et contact affiché : modifier dans l'onglet Plateforme (Kevin, 02.12.2026, 11 h 58)

- Accord sur la séparation annoncée le 02.12 à 11 h 50 (points 1, 2, 3 et 5 du plan) : deux clés,
  `responsable_traitement` (obligatoire) et `contact_affiche` (facultatif) ; la migration 0102 recopie le texte
  actuel dans les deux ; la page « Protection des données » affiche le responsable ; l'aide et les liens « Une
  question » affichent le contact, ou le responsable s'il est vide.
- Point 4, planche AdministrationOrdinateurPlateformeModifier (lot 6, avec sa version Sombre) :
  - « Modifier » remplace la valeur par un champ de 440 px dans la ligne, avec le focus et le texte actuel. À droite :
    « Annuler » à contour, « Enregistrer » plein, de la largeur de leur texte. La ligne garde 60 px.
  - Un seul champ ouvert à la fois : ouvrir l'autre ligne annule le premier.
  - Échap = Annuler. Entrée = Enregistrer. Après l'enregistrement, le focus revient sur « Modifier » de la même ligne,
    et la valeur affichée est mise à jour.
  - Responsable vide : « Enregistrer » ne part pas, et l'état « Obligatoire » s'affiche dans le champ, à droite.
  - Contact vide : accepté, le repli sur le responsable s'applique.
  - Tout autre état non dessiné : s'arrêter et demander.
