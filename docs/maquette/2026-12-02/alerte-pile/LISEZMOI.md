# Paquet jobA1_maquette_2026-12-02_alerte_pile_complet

À ranger dans docs/maquette/2026-12-02/. Ce paquet remplace le paquet « alerte_pile » qui n'est pas arrivé. Il réunit l'état actuel de toutes les planches de la pile : le paquet d'origine, la partie 2 du lot2 et le lot4. Toutes les planches existent en clair et en sombre.

## Décisions de Kevin (2 décembre 2026)

1. **Barre de progression : des points reliés.**
   - Étape faite : point bleu de 12 px, trait plein jusqu'au point suivant.
   - Étape en cours : point pêche #E8B48A de 16 px, entouré d'un anneau de la couleur du fond.
   - Étape à venir : point gris de 12 px, trait pointillé.
   - `role="img"`, aria-label « Étape N sur T ».
2. **Une seule barre pour tout le parcours.**
   - Téléphone : 7 points (les 6 questions des PremiersPas, puis l'alerte). Le texte devient « Étape N sur 7 ».
   - Ordinateur : 4 points, en haut à droite.
3. **Alerte jobup à la main : une pile de 3 étapes**, à la place de la liste dépliante.
   - L'étape en cours prend toute la place.
   - Une étape faite reste au-dessus sous forme de bande de 72 px : coche verte, titre, « Modifier ».
   - Couleur des bandes : bleu, ambre, vert. L'étape en cours reste blanche.
4. **Les 3 étapes :**
   1. « Ouvre jobup » : aide « Créer un compte jobup », action « Ouvrir jobup ».
   2. « Colle l'adresse sur jobup » : l'adresse avec la coche « Copiée », action « J'ai créé l'alerte ».
   3. « Recopie le code sur jobup » : 6 cases et « Copier et rouvrir jobup », action « J'ai validé l'alerte ».
5. **Boutons :**
   - L'action qui fait avancer est le bouton noir en bas sur téléphone, le bouton bleu du pied de page sur ordinateur.
   - Les boutons à contour dans l'étape sont des aides.
6. **Poignée (téléphone seulement) :** glisser l'étape vers le bas ramène à l'étape précédente. C'est un changement de comportement : annonce-le avant de le coder.
7. **Sorties :**
   - Téléphone : « Passer », en haut à droite. Il n'y a pas de « Plus tard ».
   - Ordinateur : « Plus tard ».

## Extension en pile (ordinateur)

- OnboardingOrdinateurAlerteExtPileInstaller, ExtPile et ExtPileSuivi : même modèle que la pile, avec l'action dans le pied de page.
- Suivi : une liste à traits, l'état à droite de chaque ligne (coche ou rond qui tourne). Il n'y a pas de bouton principal.

## Code expiré (OnboardingAlertePile3Expire, OnboardingOrdinateurAlertePile3Expire)

- Les 6 cases sont vides, en pointillés.
- Encart orange : « Ce code a expiré. Sur jobup, demande un nouveau code : il s'affichera ici tout seul. »
- « Rouvrir jobup » est à contour.
- « J'ai validé l'alerte » reste désactivé jusqu'à l'arrivée du nouveau code.

## Après la pile

- **AccueilAlerteCreee :** l'état `v = 'alerte'`, avec « C'est prêt, tes offres arrivent bientôt » et « Premiers pas » à 3 sur 5.
- **AccueilReprendreAlerte, après « Passer » :** la ligne affiche « Ta place est gardée : il reste 1 minute » et le bouton « Reprendre · étape N sur 3 », qui rouvre la pile à l'étape enregistrée sur le serveur.

## Planches retirées (historique seulement)

OnboardingAlerteDebut, Code, CodeRecu, Compte*, CodeExpire, ainsi que OnboardingOrdinateurAlerte, Code, CodeRecu, Ext, ExtInstaller, ExtSuivi, Compte* et CodeExpire.

## Pas encore dessiné (s'arrêter et demander)

- La remise ORP en pile : c'est une proposition, pas encore validée.
