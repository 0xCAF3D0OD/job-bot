# Paquet du 17.12.2026 soir : listes en pile, onglets en pastilles, filtres

**Version du 18.12 (remplace celle du 17.12 soir).** Alignée sur consignes-maquette.md §2 et §4 de main (18.12) :

- carte d'offre du téléphone à 72 px visibles (feuille de 92 px, 20 px recouverts) ;
- « Gardée » : signet 11 × 14 px --icon-peach juste après le titre (9.12), plus en gris sur la 2e ligne ;
- vrais logos sans cadre ni fond (4.12) ; initiales dans la tuile --logo-tile-compact (32 px, coins de 8, lettres 13 px 700) ;
- pastilles d'onglet non choisies en --text-tertiary ;
- Filtres : titre 20 px 800 et croix ronde de 44 px (contour 1,5 px), comme les autres feuilles ;
- pas de nouveau jeton pour le contour de la pastille choisie en sombre : --tile-dash.

Téléphone seulement. L'ordinateur ne change pas.

Décisions de Kevin (17.12 soir) appliquées ici :

1. Les listes de Candidatures (Offres, Envoyées, Rendez-vous) deviennent une pile de feuilles qui monte du bas de l'écran.
2. Offres : un seul bloc « Les plus proches », trié par note (plus de blocs « Aujourd'hui », « Hier »). Les offres loin du profil restent repliées en bas, sous « Autres offres ».
3. Signet « Gardée » en gris, en 2e ligne. Bouton des filtres dans le champ de recherche.
4. Ouverture d'une offre : la feuille touchée monte et devient la feuille de la fiche.
5. Onglets en dossier remplacés par une barre de pastilles, sur toutes les planches du téléphone.
6. Filtres : pastilles en grille, sans pastille « Toutes » ; ne rien choisir veut dire tout.

Rangement :

- Dossier `planches/` : 73 planches (+ `support.js`).
- Dossier `captures/` : une image par planche, en 390 × 844, animations coupées.
- Dossier `animations/` : ouverture d'une offre (ralenti et vitesse réelle), gestes (indice et glisser pour écarter), défilement.

Toutes les planches sont nouvelles ou remplacent celles du 17.12 ou d'avant. Code n'a jamais reçu la version modifiée par ce paquet.

## 1. Liste en tête

**Nouvelles (5) :**

- CandidaturesChargement
- CandidaturesChargementSombre
- CandidaturesIndice
- CandidaturesIndiceSombre
- FiltresEnvoyeesSombre

**Refaites en pile (15) :**

- Candidatures, CandidaturesSombre
- CandidaturesAgence, CandidaturesAgenceSombre
- CandidaturesSelection, CandidaturesSelectionSombre
- CandidaturesGlisser, CandidaturesGlisserSombre
- Envoyees, EnvoyeesSombre
- RendezVous, RendezVousSombre
- Filtres, FiltresSombre
- FiltresEnvoyees

**Onglets seulement (53) :** la liste est au §4.

**Planches figées.** Ces 14 planches sont du HTML figé, sans états à cliquer :

- Envoyees, EnvoyeesSombre
- RendezVous, RendezVousSombre
- CandidaturesSelection, CandidaturesSelectionSombre
- CandidaturesGlisser, CandidaturesGlisserSombre
- CandidaturesIndice, CandidaturesIndiceSombre
- les 4 planches Filtres

Le dessin fait foi. Les comportements sont écrits au §3.

**Pas encore sur la toile :** CandidaturesChargement(+Sombre) et CandidaturesIndice(+Sombre) sont dans ce paquet, mais pas sur la toile de la maquette, qui a atteint sa limite de fichiers (voir les questions).

## 2. Planche par planche (listes)

### Candidatures, CandidaturesSombre
- **Écran et route :** Candidatures, onglet Offres, route /candidatures.
- **Composants :** en-tête (titre, Alertes), champ de recherche avec le bouton Filtres à droite, bouton +, barre de pastilles, titre « Les plus proches » avec Sélectionner, pile de feuilles, dernière feuille (Afficher 20 offres de plus, Autres offres).
- **État :** chargé.
- **Ce qui change :**
  - **Feuilles :** toute la largeur, coins de 28 px en haut seulement, trait --line en haut. Ombre vers le haut : 0 -6px 16px rgba(27,31,42,.06) en clair, rgba(0,0,0,.35) en sombre.
  - **Empilement :** chaque feuille recouvre la précédente de 20 px. Elle mesure 92 px, dont 72 visibles (carte d'offre de 72 px fixes, 14.12 et 17.12).
  - **Ordre :** tri par note décroissante, les offres pas encore notées à la fin.
  - **Logos et initiales :** vrai logo sans cadre ni fond ; initiales dans la tuile --logo-tile-compact (32 px, coins de 8, lettres 13 px 700).
  - **Signet Gardée :** inchangé, 11 × 14 px --icon-peach juste après le titre.
  - **Note :** calée en haut, alignée sur le titre.
  - **Filtres :** le bouton passe dans le champ de recherche (44 px, séparé par un trait --line).
  - **Autres offres :** plus de cadre, lignes séparées par des traits.
- **Remplace :** Candidatures et CandidaturesSombre d'avant le 17.12 soir.

### CandidaturesAgence, CandidaturesAgenceSombre
- Les mêmes changements, sur la variante avec le logo d'agence (Agence Galaxi Consulting).
- **Remplace :** CandidaturesAgence et CandidaturesAgenceSombre.

### CandidaturesChargement, CandidaturesChargementSombre (nouvelles)
- **État :** chargement de l'onglet Offres.
- **Déjà là :** l'en-tête, la recherche, les pastilles et le titre. Les feuilles sont déjà à leur place.
- **Blocs gris :**
  - **Dans chaque feuille :** 32 × 32 pour le logo, deux barres (62 % × 16 px et 44 % × 12 px), 44 × 44 pour la note.
  - **Dans la dernière feuille :** à la place du bouton et de « Autres offres ».
- **Compteurs des onglets :** pastille vide à leur place.
- **Sélectionner :** masqué, mais sa place est réservée.
- **Reflet :** 1,4 s. Il s'arrête si le téléphone demande moins d'animations.
- `aria-busy="true"` sur la liste.

### CandidaturesSelection, CandidaturesSelectionSombre
- **État :** sélection multiple, 2 offres choisies.
- **Ce qui change :**
  - Le logo devient une case à cocher de 24 px dans sa zone de 32 px, à la même place ; toute la feuille se touche pour cocher.
  - La case porte le nom lu « Sélectionner [titre] ».
  - Feuille choisie : fond --linked-selected-bg, trait --action de 1,5 px en haut.
  - En haut : « ✕ 2 sélectionnées » et le raccourci « Toutes les expirées · 2 » (44 px).
  - En bas : Annuler (contour) et « Écarter 2 offres » (plein), à la place de la barre de navigation.
- **Remplace :** CandidaturesSelection et CandidaturesSelectionSombre. Les pastilles de détail de l'ancienne planche disparaissent, comme dans la liste.

### CandidaturesGlisser, CandidaturesGlisserSombre
- **État :** la 2e feuille est glissée de 150 px, donc au-delà du seuil.
- **Zone découverte :** « ✕ Écarter ».
  - En clair : #1B1F2A, texte blanc.
  - En sombre : #171411, texte #F3EEE6.
  - Ce sont les couleurs du tri des offres du jour (TrierOffresV3).
- **Remplace :** CandidaturesGlisser et CandidaturesGlisserSombre.

### CandidaturesIndice, CandidaturesIndiceSombre (nouvelles)
- **État :** l'indice du premier passage. La feuille du haut est glissée de 112 px, avec un doigt fantôme.
- Le mouvement complet est à gauche de `animations/liste_offres_gestes.gif`.

### Envoyees, EnvoyeesSombre, RendezVous, RendezVousSombre
- **Pile :** la même que dans Offres.
- **Rubriques :** la première rubrique garde son titre posé sur le fond. Les suivantes ont une feuille de titre (76 px, dont 56 visibles) dans la pile.
- **En-tête :** aligné sur Offres. Titre, recherche et pastilles sont à la même hauteur dans les trois onglets.
- **Envoyées :** filtre dans le champ de recherche.
- **Rendez-vous :** pas de filtre, comme avant.
- **Logos :** sans cadre ni fond ; les initiales gardent leur tuile de 44 px, comme avant.
- **Remplace :** les 4 planches du même nom.

### Filtres, FiltresSombre, FiltresEnvoyees, FiltresEnvoyeesSombre
- **Feuille :** part du bas, toute la largeur, coins de 28 px en haut. Poignée gardée. Titre 20 px 800, croix ronde de 44 px à contour de 1,5 px (règle des feuilles).
- **Rubriques :** séparées par des traits --line.
- **Pastilles :**
  - grille de 3 colonnes égales, ou 2 colonnes pour 2 ou 4 choix ; 44 px de haut, coins de 20 ;
  - nombre en 13 px, gris, sur la même ligne ;
  - pastille choisie : fond --primary-soft, contour --action, texte --primary-text en gras (jamais pleine, décision du 16.12).
- **« Toutes » et « Tous » retirés :** sans choix, rien n'est filtré. Retoucher une pastille choisie l'enlève. Trier garde toujours un choix.
- **Distance :** ajout de « Partout ».
- **Contrat :** plusieurs choix, mentionné « plusieurs choix ».
- **Bas de feuille :** Tout effacer (contour) et « Afficher N offres » (plein).
- **Envoyées :** Statut sur 2 colonnes, parce que les libellés ne tiennent pas sur 3.
- **Remplace :** Filtres, FiltresSombre et FiltresEnvoyees. FiltresEnvoyeesSombre est nouvelle.

## 3. Règles de comportement (à écrire par Code)

**Changements de comportement à annoncer avant de coder (§2 de CLAUDE.md) :**

1. Offres triées par note, au lieu d'être groupées par jour.
2. Filtres sans « Toutes » : on enlève un choix en le retouchant.
3. Indice au premier passage.
4. Ouverture animée.

**Ouverture d'une offre** (voir `animations/ouverture_offre_*.gif`) :

- Au toucher, la feuille grandit jusqu'à devenir la feuille de la fiche (haut à 266 px, toute la largeur, coins de 28 px en haut). Le titre et la note ne bougent pas.
- La zone sombre de la fiche descend du haut. Le reste de la liste glisse de 160 px vers le bas en s'effaçant.
- **Durées (proposition de jetons, absents des consignes) :** --motion-open 500 ms, courbe cubic-bezier(.05,.7,.1,1) ; --motion-close 350 ms, courbe cubic-bezier(.3,0,.8,.15). Usage : ouverture et retour d'une feuille de liste vers la fiche.
- **Mouvement réduit :** fondu simple de 150 ms.

**Défilement** (voir `animations/liste_offres_defilement.gif`) :

- **En-tête :** sur les 80 premiers pixels, le titre passe de 30 à 20 px et la recherche se replie. Les pastilles et le titre de rubrique restent en haut.
- **Feuilles :** une feuille qui atteint le haut s'arrête sous le titre de rubrique. Elle rétrécit jusqu'à 95 % et s'assombrit de 6 %. La suivante la recouvre.
- L'effet suit le doigt, sans durée fixe.
- **Mouvement réduit :** pas de rétrécissement ni d'assombrissement. L'en-tête se compacte d'un coup.
- **« Afficher 20 offres de plus » :** les nouvelles feuilles montent du bas, 40 ms d'écart entre chacune.

**Glisser pour écarter** (voir la droite de `animations/liste_offres_gestes.gif`) :

- La feuille suit le doigt.
- Seuil : 35 % de la largeur (le même que le tri du jour). Au seuil, le libellé passe à 108 %.
- Si on lâche après le seuil : la feuille sort en 300 ms, la pile se resserre (350 ms), et le message « Offre écartée · Annuler » apparaît.
- Si on lâche avant le seuil : la feuille revient en 200 ms.

**Indice au premier passage** (voir la gauche de `animations/liste_offres_gestes.gif`) :

- Une seule fois. La feuille du haut glisse de 112 px puis revient avec un petit rebond.
- Plus jamais après le premier vrai glisser.
- Jamais si le téléphone demande moins d'animations.

**Onglets en pastilles :**

- **Barre :** pastilles de 40 px avec une zone de toucher de 44 px (`data-cible`), espacées de 4 px, coins de 20 ; barre avec 4 px de marge intérieure et des coins de 24.
- **En clair :** barre --surface-muted ; pastille choisie --surface, ombre 0 1px 3px rgba(27,31,42,.12), texte --text 700 ; les autres sont transparentes, en --text-tertiary 600.
- **En sombre :** barre --bg avec un trait --line ; pastille choisie --surface-muted avec un contour --tile-dash ; texte des autres en --text-tertiary.

## 4. Onglets seulement (53 planches)

Seule la barre d'onglets change (pastilles et zone de 44 px). Ces planches remplacent les planches du même nom :

AjouterOffreTel, AjouterRechercheOrpTel(+Sombre), AucuneOffre, BilanCatalogue(+Sombre), BilanChargement(+Sombre), BilanErreur(+Sombre), BilanFormations(+Sombre), BilanFormationsVide(+Sombre), BilanResultats, BilanTropTot(+Sombre), CandidaturesVide(+Sombre), CandidaturesVideAlertes(+Sombre), DemandeFinancement(+Sombre), EnvoyeesVide(+Sombre), MaCandidatureCV(+Sombre), MaCandidatureCVPourquoi(+Sombre), MaCandidatureCVRecherche(+Sombre), MaCandidatureChargement(+Sombre), MaCandidatureV2(+Sombre), Orp(+Sombre), OrpExports(+Sombre), OrpMois(+Sombre), OrpMoisActions(+Sombre), OrpMoisAncien(+Sombre), OrpMoisPrecedents(+Sombre), PreparerMiseEnPage(+Sombre), RendezVousPreparer(+Sombre), RendezVousVide(+Sombre).

Les planches CandidaturesScoreCarre (A à E), qui sont des explorations anciennes, n'ont pas été touchées.

## 5. Contrôle (script controle.py, 18.12 12:15)

Le script a tourné avant et après, avec la même version, en 390 × 844, animations coupées. Avant : les 68 planches qui existaient déjà. Après : 73 planches (les 68, plus les 5 nouvelles).

| Contrôle | Avant (68) planches / occurrences | Après (73) planches / occurrences |
|---|---|---|
| couleur hors jeton | 68 / 804 | 55 / 490 |
| espacement hors grille | 68 / 2236 | 73 / 1818 |
| rayon hors jeton | 68 / 1560 | 73 / 1081 |
| taille hors échelle | 24 / 88 | 22 / 86 |
| tiret cadratin | 0 / 0 | 0 / 0 |
| date relative | 0 / 0 | 0 / 0 |
| contraste | 0 / 0 | 0 / 0 |
| cible téléphone | 0 / 0 | 0 / 0 |
| sans nom lu | 0 / 0 | 0 / 0 |
| police | 0 / 0 | 0 / 0 |
| texte sous 12 px | 6 / 16 | 6 / 16 |
| débordement | 2 / 2 | 2 / 2 |
| texte sombre sur fond sombre | 0 / 0 | 0 / 0 |
| fond clair en sombre | 0 / 0 | 0 / 0 |

Ce qui reste est antérieur à ce paquet :

- Texte sous 12 px : les titres de rubrique du CV (Profil, Expérience, Compétences) en 11 px, dans la feuille A4.
- Débordement : « Gratuites » dans BilanCatalogue(+Sombre).
- Couleurs, espacements, rayons : écarts du paquet 3 (jetons et grille), pas encore fait.

**Contrôles faits à l'œil :**

- Les 73 captures, en planches-contact de 20.
- Les animations (ouverture, gestes, défilement), filmées en clair seulement.

## 6. Questions (chacune avec ma recommandation)

1. **Toile pleine.** La maquette a atteint 512 fichiers, donc CandidaturesChargement(+Sombre) et CandidaturesIndice(+Sombre) ne sont pas sur la toile.
   - **Recommandation :** retirer de la toile les 5 explorations CandidaturesScoreCarre (A à E) et TrierOffresV2(+Sombre), marquée « REMPLACÉE ». Elles restent dans les paquets datés.
2. **Fonds des planches à feuille.** AjouterOffreTel, AjouterRechercheOrpTel et DemandeFinancement montrent encore l'ancienne liste en cartes sous leur voile.
   - **Recommandation :** les refaire dans le paquet suivant. Le voile les rend peu visibles et rien n'y est faux.
3. **Alertes et +** restent seulement dans l'onglet Offres (validé le 17.12 soir).
