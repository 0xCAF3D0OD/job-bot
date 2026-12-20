# jobA1, maquette du 18.12.2026 : listes à 80 px, en-tête qui se replie, Alertes et Sélectionner

Décisions de Kevin du 18.12 (« fais comme ça », 21 h 05, et 21 h 08). À noter par Code dans docs/decisions/2026-12-18-2105-listes-entete.md.

1. Les listes en pile passent à 80 px par élément visible (au lieu de 72).
2. « Tout effacer » n'apparaît qu'à partir de 2 filtres actifs. Avec un filtre, le × de la puce suffit.
3. Le lien « Alertes » quitte l'en-tête de Candidatures. La page « Alertes reçues » se trouve dans Compte › Ma recherche › Alertes e-mail. Un encart orange apparaît dans la liste seulement quand une alerte n'a pas pu être lue.
4. « Sélectionner » quitte l'intercalaire « Les plus proches » et prend la place d'« Alertes », en haut à droite. En mode sélection, le × apparaît au même endroit.
5. En mode sélection, « Annuler » en bas est retiré : le × en haut fait la même chose. « Écarter 2 offres » prend toute la largeur.
6. L'en-tête de Candidatures, Envoyées et Rendez-vous reste accessible au défilement : la recherche, les filtres, « + » et les onglets restent en haut ; la ligne du titre « Candidatures » se replie quand on descend et revient dès qu'on remonte.

**Fonction déplacée (règle 3 du 14.11)** : le lien « Alertes » existe dans main. Il est déplacé, pas retiré. Sur décision de Kevin du 18.12, 21 h 05.

## Liste des planches

**Nouvelles**
- CandidaturesFiltre, CandidaturesFiltreSombre : un filtre actif.
- CandidaturesAlerteIllisible, CandidaturesAlerteIllisibleSombre : une alerte e-mail n'a pas pu être lue.
- CandidaturesDefilee, CandidaturesDefileeSombre : en-tête replié pendant le défilement.
- animations/entete_repliable.mp4 : le titre se replie en descendant et revient en remontant (filmé image par image, donc un peu ralenti).

**Modifiées**
- Les 24 planches de listes du paquet « listes-onglets » du 18.12 : Candidatures, CandidaturesAgence, CandidaturesChargement, CandidaturesGlisser, CandidaturesIndice, CandidaturesRepliee, CandidaturesSelection, Envoyees, EnvoyeesRepliee, RendezVous, RendezVousRepliee, RendezVousAucunAVenir, chacune en clair et en sombre. Ce qui change : 80 px par élément, Sélectionner en haut (Offres), en-tête qui se replie, et pour CandidaturesSelection « Annuler » retiré.
- CandidaturesVide(+Sombre), CandidaturesVideAlertes(+Sombre), AucuneOffre : le lien « Alertes » est retiré. La ligne du titre garde ses 44 px de haut, pour que rien ne saute d'un état à l'autre.
- Compte, CompteSombre : ligne « Alertes e-mail » dans Ma recherche, entre « Objectif ORP et sites » et « Rythme ».
- FicheOffreOrdinateur(+Sombre), FicheOffreOrdinateurIllisible(+Sombre) : « Mes alertes e-mail » est remplacé par « Sélectionner » dans l'en-tête de Candidatures (même logique que le téléphone).

**Remplacées**
- Les 24 planches du paquet jobA1_maquette_2026-12-18_listes-onglets, par les mêmes noms.
- FicheOffreOrdinateur(+Sombre, +Illisible, +IllisibleSombre) du paquet jobA1_maquette_2026-12-18_fiche-offre-raisons, par les mêmes noms.
- Compte(+Sombre) du paquet jobA1_maquette_2026-12-18_compte.

## Planche par planche

### Listes en pile (Candidatures, Envoyees, RendezVous et leurs états)
- Routes : /candidatures/offres, /candidatures/envoyees, /candidatures/rendez-vous. Téléphone 390 × 844, clair et sombre.
- Composant : carte de pile. Hauteur 100 px (une carte haute d'Envoyées : 152 px), dont 20 px recouverts par la suivante, donc 80 px visibles (132 px pour une carte haute). Marges intérieures 20 px en haut, 20 px sur les côtés, 16 px en bas. Le contenu ne change pas.
- États : chargé, chargement (squelettes à la même hauteur), sections repliées, glisser pour écarter, indice du geste, sélection, aucun rendez-vous à venir.

### En-tête qui se replie (toutes les listes, CandidaturesDefilee)
- La ligne du titre (logo, « Candidatures », « Sélectionner ») se replie quand on descend, une fois qu'on a défilé plus que sa hauteur (44 px).
- Elle revient dès qu'on remonte de plus de 8 px, ou quand on revient en haut.
- Mouvement : hauteur en 200 ms, courbe --ease-soft (proposée le 18.12), fondu en 150 ms. En mouvement réduit : fondu de 150 ms seul.
- Recherche, filtres, « + » et onglets restent toujours en haut. Dès que la liste passe dessous, un trait de 1 px (--line) sépare l'en-tête de la liste.
- Une ligne repliée est cachée aux lecteurs d'écran et au clavier (inert). Pour atteindre « Sélectionner », on remonte d'un geste.
- Les planches interactives contiennent le comportement (script data-entete-repliable) : on peut le tester en faisant défiler.

### CandidaturesSelection, CandidaturesSelectionSombre
- Écran : mode sélection, 2 offres choisies. Le × en haut quitte la sélection. « Écarter 2 offres » occupe toute la largeur.
- Remplace CandidaturesSelection et CandidaturesSelectionSombre du 18.12.

### CandidaturesFiltre, CandidaturesFiltreSombre (nouvelles)
- Écran : Offres avec un filtre actif (« Statut : Nouvelles »). Route : /candidatures/offres?statut=nouvelles.
- Puce de filtre : 36 px, fond --primary-soft, texte --primary-text, ×. Elle a une zone de toucher de 44 px (data-cible) et un nom lu « Retirer le filtre Statut : Nouvelles ».
- Le bouton des filtres porte une pastille avec le nombre de filtres actifs. Son nom lu devient « Filtres, 1 actif ».
- Pas de « Tout effacer » avec un seul filtre. À partir de 2, il revient à droite de la ligne des puces (comme sur AucuneOffre).
- La ligne des puces est à 14 px des onglets (l'écart de l'en-tête), comme les autres éléments de l'en-tête.

### CandidaturesAlerteIllisible, CandidaturesAlerteIllisibleSombre (nouvelles)
- Écran : Offres, quand au moins une alerte e-mail n'a pas pu être lue.
- Encart orange (--warning-box-bg, -line, -text), 52 px, rayon 16 : « 1 alerte e-mail n'a pas pu être lue › ». Il mène à « Alertes reçues ».
- Il disparaît quand plus aucune alerte n'est en erreur. Il n'apparaît jamais pour une simple information.

### Compte, CompteSombre
- Ligne « Alertes e-mail » (icône enveloppe --action) dans Ma recherche. Elle mène à « Alertes reçues ».

## Valeurs nouvelles

- Aucune couleur, taille ni rayon nouveau dans ce que j'ai dessiné. Comparaison des clés avant et après, même script : les seules clés nouvelles sont #3A342D dans les trois nouvelles planches sombres. C'est le fond du bouton « Retour en haut », qui était déjà sur CandidaturesSombre. Le script le voit maintenant parce que ces planches sont figées. Il est hors jeton ; à remplacer par --snackbar-bg dans un prochain paquet (question 3).
- Les anciennes marges de 18 px des cartes de pile (hors grille) passent à 20 et 16 px : il y a moins d'écarts qu'avant.
- Durées : 200 ms et 150 ms existent déjà dans les consignes. La courbe --ease-soft reste une proposition de jeton (paquet listes-onglets).

## Contrôle (script controle.py, 18.12.2026 21 h 25, 41 planches)

| Contrôle | Planches en écart | Occurrences |
|---|---|---|
| couleur hors jeton | 23 | 103 |
| espacement hors grille | 41 | 779 |
| rayon hors jeton | 41 | 542 |
| taille hors échelle | 2 | 2 |
| tiret cadratin | 0 | 0 |
| date relative | 0 | 0 |
| contraste | 0 | 0 |
| cible téléphone | 0 | 0 |
| cible ordinateur | 0 | 0 |
| sans nom lu | 0 | 0 |
| police | 0 | 0 |
| texte sous 12 px | 0 | 0 |
| débordement | 0 | 0 |
| texte sombre sur fond sombre | 0 | 0 |
| fond clair en sombre | 0 | 0 |

Les écarts statiques viennent des planches d'origine. Avant et après, même script, total des écarts statiques par planche :

- Listes Offres (Candidatures et états) : 33 à 41 avant, 29 à 37 après (les marges de 18 px disparaissent).
- Envoyees(+Repliee) : 36 à 43 avant, 29 à 36 après. RendezVous(+Repliee, +AucunAVenir) : 28 à 36 avant, 25 à 30 après.
- CandidaturesVide(+Alertes), AucuneOffre : un écart de moins chacune.
- Compte : 48 avant, 50 après ; CompteSombre : 44 avant, 46 après. La ligne ajoutée reprend les valeurs des lignes voisines, sans clé nouvelle.
- FicheOffreOrdinateur ×4 : inchangé (78 et 70).
- Nouvelles planches, comparées à Candidatures(+Sombre) : 31 à 37, seule clé nouvelle #3A342D en sombre (voir plus haut).

Détail par planche : controle.json.

Contrôles faits à l'œil, en plus, sur les 41 captures : alignements, écarts de l'en-tête (14 px au-dessus et au-dessous de la puce et de l'encart), hauteur de la ligne du titre dans les états vides. L'en-tête qui se replie a été vérifié en faisant défiler Candidatures, Envoyées et Rendez-vous dans le navigateur, jusqu'en bas de la liste : il reste replié en bas et ne saute pas.

## À savoir pour Code

- **Annoncer avant de coder (règle 2 du 14.11)** : l'encart « alerte illisible » demande de savoir, sur la page Offres, si une alerte est en erreur (l'état « Pas pu être lu » d'Alertes reçues). Si la donnée n'arrive pas déjà sur cette page, c'est une donnée nouvelle à annoncer.
- La pile est un composant : 80 px s'appliquent à toutes les piles, y compris celles qui n'ont pas de planche ici.
- L'en-tête qui se replie s'applique aux trois onglets de Candidatures. Pas aux autres pages pour l'instant.
- Sur ordinateur, « Mes alertes e-mail » devient « Sélectionner ». L'en-tête ordinateur ne se replie pas : il y a la place.

## Questions

1. Faut-il aussi faire coller sous l'en-tête l'intercalaire de la section en cours (« Les plus proches » reste visible tant qu'on est dans la section) ? Recommandation : oui, dans un paquet à part, parce qu'il touche au moteur de repli des sections.
2. Le bouton « + » doit-il proposer « Ajouter une alerte e-mail » à côté d'« Ajouter une offre » ? Recommandation : oui. C'est le chemin naturel quand on veut plus d'offres, et ça complète la ligne de Compte.
3. Le bouton « Retour en haut » en sombre utilise #3A342D, hors jeton. Recommandation : --snackbar-bg (#1B1F2A) avec le texte --snackbar-text, comme le toast noir, dans le prochain paquet listes.
