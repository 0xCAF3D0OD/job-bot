# Conformité du Bilan (audit D0b, zone 5)

Suite de [conformite-accueil-d0b.md](conformite-accueil-d0b.md). Même format et même méthode : la planche la plus récente à gauche, l'app à droite, le clair en haut, le sombre en bas. Démo locale sur `main` au commit `202d780`.

Cette zone couvre `/bilan` (ORP, Résultats, Formations), téléphone et ordinateur, et les écrans poussés depuis le Bilan : remise en pile, « Pour l'ORP » d'une candidature, « Ajouter une recherche », « Ton nom sur la feuille ». Soit les 28 planches marquées « à faire » dans [maquette-map.md](maquette-map.md) pour cette zone (sauf PremiersPas4Orp, comparée avec les Premiers pas, et BarreOrpEtats, déjà comparée avec l'Accueil), plus OrpMoisActions, OrpMoisAncien, OrpRemisePile et AjouterRechercheOrpTel du 2.12, qui n'y figurent pas encore. 30 écrans, 59 planches avec les sombres (BilanResultats n'a pas de version sombre).

Planches les plus récentes : le paquet remise-orp du 2.12 (`docs/maquette/2026-12-02/remise-orp/`) pour tout le Bilan ordinateur, la remise en pile et le mois ancien ; le lot du 2.12 (`docs/maquette/2026-12-02/maquettes/`) pour OrpMoisActions et AjouterRechercheOrpTel ; le soir du 1.12 pour OrpRemisV2 ; le paquet §72 du 18.11 pour le reste du téléphone ; le paquet §71 du 18.11 pour BilanAccueil et Orp.

Méthode propre à cette zone, en plus de celle de conformite.md :
- **Réponses de l'API modifiées dans le navigateur**, rien n'arrive dans la base. La démo est au 9 décembre : le mois ORP affiché est décembre, le mois à remettre novembre (planches : novembre et octobre). Les écarts de dates, de noms et de nombres qui en viennent ne sont pas listés.
- **Mois à remettre** : `/api/orp?month=2026-11` rendu à l'état `a_remettre` (la démo l'a déjà remis).
- **Mois remis** : « Je l'ai déjà remis » avec l'écriture simulée, puis `/api/orp?month=2026-11` relu à l'état `remis`.
- **Chargement et erreur** : `/api/insights` qui ne répond jamais, ou qui répond 500. Les planches dessinent l'onglet Résultats.
- **Trop tôt** : tous les chiffres de `/api/insights` à 0. **Aucune formation** : `/api/trainings` vide.
- **États des formations** : une formation en cours avec un avancement écrit, deux gardées, une terminée, écrits dans la réponse `/api/trainings`.
- **Adresse manquante** (fiche ordinateur) : rue, numéro et lieu effacés d'une ligne de `/api/orp`.
- **Ton nom sur la feuille** : ouverte depuis Rendez-vous ORP ; un champ enregistré, un champ dont l'enregistrement ne répond jamais.
- **Mois déplié** : adresse `?tout=1`, capture de la page entière (le bouton Assistant ou la barre du bas fixes apparaissent au milieu de l'image : c'est la capture, pas l'app).
- Planches plus hautes que l'écran (ordinateur) : comparées sur la planche entière ou sur son bas, menu ouvert.

| # | Écran | Planche | Planche du | Taille | Classement |
|---|---|---|---|---|---|
| 1 | Accueil du Bilan (trois feuilles) | BilanAccueil | 18.11 (§71) | 390 | écarts mineurs |
| 2 | Résultats, chargement | BilanChargement | 18.11 (§72) | 390 | écarts mineurs |
| 3 | Résultats, erreur | BilanErreur | 18.11 (§72) | 390 | écarts mineurs |
| 4 | Résultats | BilanResultats | 18.11 (§72) | 390 | à refaire |
| 5 | Résultats, trop tôt | BilanTropTot | 18.11 (§72) | 390 | écarts mineurs |
| 6 | Formations | BilanFormations | 18.11 (§72) | 390 | écarts mineurs, un bug |
| 7 | Formations, aucune | BilanFormationsVide | 18.11 (§72) | 390 | écarts mineurs |
| 8 | Catalogue | BilanCatalogue | 18.11 (§72) | 390 | écarts mineurs |
| 9 | ORP | Orp | 18.11 (§71) | 390 | à refaire (liste) |
| 10 | ORP, mois déplié | OrpMois | 18.11 (§72) | 390 | à refaire (liste) |
| 11 | ORP, mois avec actions | OrpMoisActions | 2.12 | 390 | à refaire (liste) |
| 12 | Mois précédents | OrpMoisPrecedents | 18.11 (§72) | 390 | conforme |
| 13 | Mois ancien pas remis | OrpMoisAncien | 2.12 (remise-orp) | 390 | écarts mineurs |
| 14 | Autres exports | OrpExports | 18.11 (§72) | 390 | conforme |
| 15 | Remise en pile | OrpRemisePile | 2.12 (remise-orp) | 390 | conforme |
| 16 | Justificatifs remis | OrpRemisV2 | 1.12 (soir) | 390 | écarts mineurs |
| 17 | Ajouter une recherche | AjouterRechercheOrpTel | 2.12 | 390 | écarts mineurs |
| 18 | Pour l'ORP (une candidature) | OrpFiche | 18.11 (§72) | 390 | à refaire |
| 19 | Ton nom sur la feuille | FeuilleNom | 18.11 (§72) | 390 | écarts mineurs |
| 20 | ORP | BilanOrdinateur | 2.12 (remise-orp) | 1440 | à refaire (liste) |
| 21 | ORP, mois déplié | BilanOrdinateurMois | 2.12 (remise-orp) | 1440 | à refaire (liste) |
| 22 | Autres exports | BilanOrdinateurExports | 2.12 (remise-orp) | 1440 | écarts mineurs |
| 23 | Mois précédents | BilanOrdinateurMoisPrecedents | 2.12 (remise-orp) | 1440 | conforme |
| 24 | Pour l'ORP (panneau) | BilanOrdinateurFiche | 18.11 (§72) | 1440 | écarts mineurs |
| 25 | Résultats, chargement | BilanOrdinateurChargement | 2.12 (remise-orp) | 1440 | écarts mineurs |
| 26 | Résultats, erreur | BilanOrdinateurErreur | 2.12 (remise-orp) | 1440 | écarts mineurs |
| 27 | Résultats, trop tôt | BilanOrdinateurTropTot | 2.12 (remise-orp) | 1440 | écarts mineurs |
| 28 | Formations, aucune | BilanOrdinateurFormVide | 2.12 (remise-orp) | 1440 | écarts mineurs |
| 29 | Formations, les états | BilanOrdinateurFormEtats | 2.12 (remise-orp) | 1440 | écarts mineurs |
| 30 | Catalogue | BilanOrdinateurCatalogue | 2.12 (remise-orp) | 1440 | écarts mineurs |

Total : 4 conformes, 19 avec écarts mineurs, 7 à refaire. Cinq des sept « à refaire » sont une seule correction : la liste « À déclarer à l'ORP » (n° 9, 10, 11, 20, 21).

**À refaire, en résumé**
- **Liste « À déclarer à l'ORP »**, téléphone et ordinateur : toutes les planches (18.11 et 2.12) la dessinent en une seule carte, lignes séparées par un trait, rond à cocher à gauche, date à la fin de la deuxième ligne (« · 7 oct. »). L'app fait une carte par ligne, 8 px d'écart ; sur ordinateur, une icône calendrier remplace le rond et la date disparaît de la deuxième ligne (aussi dans « Recherches de … »).
- **Résultats** (n° 4) : structure différente de la planche, question 1.
- **Pour l'ORP, téléphone** (n° 18) : style d'une autre génération que la planche (flèche, pastille, carte des valeurs, boutons copier), et question 2 pour les titres de section.

**Bugs vus pendant la comparaison** (à corriger avec l'écran, aucune modification dans ce lot)
- Formations, téléphone (n° 6) : l'avancement écrit s'affiche un mot par ligne, coincé entre « Noter l'avancement » et « Continuer le cours ». Sur ordinateur, il tient sur une ligne.
- ORP, téléphone (n° 10) : « DevOps Engineer (80-100 %) · 7 déc. » passe à la ligne et laisse « déc. » seul sur une troisième ligne ; la carte grandit de 24 px. Les planches coupent la deuxième ligne par « … ».
- Catalogue, téléphone et ordinateur : « Chercher d'autres formations » manque sous le catalogue (TrainingsView.vue ne le met que sous « Mes formations »).

**États sans planche** (rien à comparer, notés pour la liste finale) : l'accueil du Bilan en chargement (feuilles vides avec barres grises) et en erreur (phrase « Bilan indisponible pour l'instant. » dans la feuille ORP).

**Écarts communs au téléphone**, pas répétés écran par écran : les onglets ORP / Résultats / Formations sont 8 à 16 px plus bas que sur la planche ; les états vides et d'erreur sont collés sous les onglets au lieu d'être centrés dans la page ; leur bouton prend presque toute la largeur au lieu de la largeur de son texte. Sur ordinateur, les états vides sont 30 à 70 px plus haut que sur la planche, et le pied de page légal (Protection des données, Conditions d'utilisation, Accessibilité, À propos), absent des planches, est voulu : il reste sur ordinateur (règle des liens légaux du 2.12).

**Questions de maquette** (réponses groupées à la fin du lot)

| # | Écran | Planche A | Planche B | Ce qui diffère | Proposition |
|---|---|---|---|---|---|
| 1 | Résultats, téléphone | BilanResultats (18.11) : « Le mois en bref » (une ligne par mois : barre, réponses, entretiens), « Ce qui bloque » (sites à 0 réponse, « Jamais relancées » avec « Relancer les 22 candidatures › »), « Le carnet » | L'app : phrase de tête, carte du site qui répond le mieux avec « Cibler jobs.ch dans mes alertes », trois tuiles de chiffres, « Parcours » avec « Le plus de pertes », « Ce qui marche », « Entretiens » | Aucune section de la planche n'existe dans l'app ; les cinq blocs de l'app sont des fonctions de main absentes de la planche. Pas de planche Résultats sur ordinateur (seuls ses états chargement, erreur, trop tôt sont dessinés). | Refaire Résultats d'après la planche, et garder les blocs de l'app sous « Le carnet » jusqu'à ce que tu dises lesquels retirer. Demander la planche ordinateur avant d'y toucher. |
| 2 | Pour l'ORP, téléphone | OrpFiche (18.11) : titres de section « Candidature », « La recherche », « L'entreprise » en gras 13 px | docs/design/regles.md §4 : « libellés de section en capitales » dans les feuilles et panneaux ; l'app les met en capitales sur le téléphone comme dans le panneau d'ordinateur | La fiche du téléphone est une page poussée, pas une feuille : la règle des panneaux ne la couvre pas forcément. | Capitales sur les deux formats : c'est le même composant (OrpFiche), et une seule règle pour les titres de section est plus simple à tenir. |

## Bilan du téléphone

### 1. Accueil du Bilan (390) · écarts mineurs
![Accueil du Bilan](maquette/2026-12-09/conformite/d0b-bilan/accueil-tel.png)
- Mêmes trois feuilles (ORP, Résultats, Formations), mêmes libellés, pastille « … à remettre ».
- Chaque feuille commence 8 à 12 px plus bas (marge haute du titre plus grande) : « Formations » arrive à 577 px au lieu de 560.

### 2. Résultats, chargement (390) · écarts mineurs
![Résultats, chargement](maquette/2026-12-09/conformite/d0b-bilan/chargement-tel.png)
- Les blocs gris ne sont pas ceux de la planche (cinq blocs au lieu de trois de 96, 160 et 256 px) : voulu, règle du 16.11 (squelette commun LoadingBlocks, docs/regles-ecrans.md §9).
- Onglets 8 px plus bas.

### 3. Résultats, erreur (390) · écarts mineurs
![Résultats, erreur](maquette/2026-12-09/conformite/d0b-bilan/erreur-tel.png)
- Même illustration, titre, pastille et bouton.
- Bloc collé sous les onglets (planche : centré, 120 px plus bas) ; « Réessayer » sur presque toute la largeur (planche : environ 150 px).

### 4. Résultats (390) · à refaire
![Résultats](maquette/2026-12-09/conformite/d0b-bilan/resultats-tel.png)
- Structure entièrement différente, question 1. La planche n'a pas de version sombre.

### 5. Résultats, trop tôt (390) · écarts mineurs
![Résultats, trop tôt](maquette/2026-12-09/conformite/d0b-bilan/trop-tot-tel.png)
- Même état vide. Bloc collé sous les onglets (planche : environ 95 px plus bas), bouton sur presque toute la largeur, onglets 16 px plus bas.

### 6. Formations (390) · écarts mineurs, un bug
![Formations](maquette/2026-12-09/conformite/d0b-bilan/formations-tel.png)
- Même ordre : encart ORP, « En cours », « Gardées », « Chercher d'autres formations ».
- **Bug** : l'avancement écrit s'affiche un mot par ligne (planche : une ligne, les deux actions dessous).
- Marges plus grandes (« En cours » 32 px plus bas) ; fournisseur « The Linux Foundation / CNCF » (planche « · CNCF »).

### 7. Formations, aucune (390) · écarts mineurs
![Formations, aucune](maquette/2026-12-09/conformite/d0b-bilan/formations-vide-tel.png)
- Encart ORP plus haut (75 px au lieu de 64) et bordé de bleu en sombre (planche : trait gris) ; bouton sur presque toute la largeur ; titre un peu plus petit ; onglets 16 px plus bas.

### 8. Catalogue (390) · écarts mineurs
![Catalogue](maquette/2026-12-09/conformite/d0b-bilan/catalogue-tel.png)
- Même structure (« ← Mes formations », encart pêche, filtres, deux groupes, signet).
- « Chercher d'autres formations » absent sous le catalogue.
- Lignes de 66 px au lieu de 63, sous-titres coupés (« The Linux Foundation / CNCF · e… ») parce que la pastille Payant reste sur la même ligne ; tout commence 30 px plus bas.

### 9. ORP (390) · à refaire (liste)
![ORP](maquette/2026-12-09/conformite/d0b-bilan/orp-tel.png)
- Même ordre : En retard, carte du mois, « À déclarer ».
- **Liste « À déclarer »** : une carte par ligne au lieu d'une carte à traits.
- Chevron sur la carte du mois et boutons « Exporter » / « + Ajouter une recherche » : voulus, ils viennent d'OrpMoisActions (2.12), plus récente.
- Piste de la barre beige en clair (planche : bleu très clair).

### 10. ORP, mois déplié (390) · à refaire (liste)
![ORP, mois déplié](maquette/2026-12-09/conformite/d0b-bilan/orp-mois-tel.png)
- Même ordre ; liste « À déclarer » en cartes séparées.
- **Bug** : « · 7 déc. » passe à la ligne et laisse « déc. » seul, la carte grandit de 24 px.

### 11. ORP, mois avec actions (390) · à refaire (liste)
![ORP, mois avec actions](maquette/2026-12-09/conformite/d0b-bilan/orp-mois-actions-tel.png)
- Carte dépliée, « Exporter » / « + Ajouter une recherche », « Recherches de … » avec « Justificatif joint », « Replier le mois », « Mois précédents » / « Autres exports » : conformes.
- Liste « À déclarer » en cartes séparées (planche du 2.12 : une carte à traits).

### 12. Mois précédents (390) · conforme
![Mois précédents](maquette/2026-12-09/conformite/d0b-bilan/orp-mois-precedents-tel.png)
- Feuille identique (titre, croix ronde, mois avec icône, pastille d'état). La démo a novembre « Remis le 3 décembre » au lieu d'octobre « À remettre ».

### 13. Mois ancien pas remis (390) · écarts mineurs
![Mois ancien pas remis](maquette/2026-12-09/conformite/d0b-bilan/orp-mois-ancien-tel.png)
- « Échéance passée le … », encart pêche « Pas encore remis à l'ORP » avec « Déjà remis » et « Remettre … », « + Ajouter une recherche » seul, « Recherches de … » : conformes.
- La démo n'a aucune ligne « À déclarer » pour novembre : la liste n'est pas visible.

### 14. Autres exports (390) · conforme
![Autres exports](maquette/2026-12-09/conformite/d0b-bilan/orp-exports-tel.png)
- Feuille identique. Le fond diffère par la liste « À déclarer » (n° 9).

### 15. Remise en pile (390) · conforme
![Remise en pile](maquette/2026-12-09/conformite/d0b-bilan/orp-remise-pile-tel.png)
- Identique. « de novembre » fait passer la phrase sur deux lignes, sans agrandir la carte.

### 16. Justificatifs remis (390) · écarts mineurs
![Justificatifs remis](maquette/2026-12-09/conformite/d0b-bilan/orp-remis-tel.png)
- Bandeau vert « … est remis ! », date, nombre de recherches, « Annuler · N s », personnage : conformes.
- **La barre verte du compte à rebours** en bas du bandeau manque.
- Le reste de l'écran suit des planches plus récentes (onglets du Bilan, carte du mois blanche, boutons du 2.12) : voulu.

### 17. Ajouter une recherche (390) · écarts mineurs
![Ajouter une recherche](maquette/2026-12-09/conformite/d0b-bilan/orp-ajouter-tel.png)
- Mêmes champs, encart beige et bouton plein.
- Champs 2 px plus hauts et 4 px de plus sous les étiquettes (feuille 8 px plus haute) ; marge de l'encart 16 px au lieu de 12, le texte passe à la ligne ailleurs.

### 18. Pour l'ORP, une candidature (390) · à refaire
![Pour l'ORP](maquette/2026-12-09/conformite/d0b-bilan/orp-fiche-tel.png)
- Mêmes blocs et bouton plein « Marquer comme déclarée » en bas.
- Flèche retour « ‹ » au lieu de « ← ».
- « Recopie chaque valeur dans ton formulaire » : pastille grise sur la planche ; phrase sur deux lignes dans l'app, avec « copie » doublé (« Le bouton copie copie la valeur. »).
- Valeurs de « La recherche » dans une carte à contour sur la planche, posées sur le fond dans l'app.
- Boutons copier : rond à contour bleu (planche), rond beige plein (app).
- Titres de section en capitales : question 2.

### 19. Ton nom sur la feuille (390) · écarts mineurs
![Ton nom sur la feuille](maquette/2026-12-09/conformite/d0b-bilan/feuille-nom-tel.png)
- Trois cartes, champ actif bleu, « ✓ Enregistré » et « Enregistrement… » : conformes (les deux états sont sur les deux premiers champs, dans l'ordre de saisie de la capture).
- La place de la ligne d'état est réservée même vide : la carte « Office régional » fait 142 px au lieu de 112.
- Cartes 8 px plus bas, flèche retour plus petite.

## Bilan de l'ordinateur

### 20. ORP (1440) · à refaire (liste)
![ORP, ordinateur](maquette/2026-12-09/conformite/d0b-bilan/orp-ordi.png)
- Bannière « Justificatifs de … à remettre », carte du mois « dans les temps », boutons à contour, statuts « Prête » / « Infos à compléter », « Voir les N autres » : conformes.
- **Liste « À déclarer »** : cartes séparées avec icône calendrier au lieu d'une carte à traits avec rond à cocher ; date absente de la deuxième ligne.

### 21. ORP, mois déplié (1440) · à refaire (liste)
![ORP, mois déplié, ordinateur](maquette/2026-12-09/conformite/d0b-bilan/orp-mois-ordi.png)
- Même ordre et mêmes libellés ; même liste à refaire qu'au n° 20, date absente aussi dans « Recherches de … ».

### 22. Autres exports (1440) · écarts mineurs
![Autres exports, ordinateur](maquette/2026-12-09/conformite/d0b-bilan/orp-exports-ordi.png)
- Menu au-dessus du bouton, deux lignes, chevron haut : conforme. Image : bas de la planche, menu ouvert.
- Date absente de la deuxième ligne des recherches.

### 23. Mois précédents (1440) · conforme
![Mois précédents, ordinateur](maquette/2026-12-09/conformite/d0b-bilan/orp-mois-precedents-ordi.png)
- Menu identique (six mois, « À remettre » sur le mois non remis, bouton actif).

### 24. Pour l'ORP, panneau (1440) · écarts mineurs
![Pour l'ORP, ordinateur](maquette/2026-12-09/conformite/d0b-bilan/orp-fiche-ordi.png)
- En-tête, encart « Il manque l'adresse de l'entreprise », lignes avec boutons copier, « Compléter », bouton plein : conformes.
- Pastille « Case à cocher dans Job-Room » à contour (planche : fond gris), changée le 16.11, avant la planche.
- Voulus : titres de section en capitales (docs/design/regles.md §4) ; phrase « Elle passe dans « Recherches de … » » retirée (textes retirés partout, §72g, 18.11).

### 25. Résultats, chargement (1440) · écarts mineurs
![Résultats, chargement, ordinateur](maquette/2026-12-09/conformite/d0b-bilan/chargement-ordi.png)
- Trois grands blocs gris au lieu de la carte à trois chiffres et des deux listes : voulu, même règle qu'au n° 2.

### 26. Résultats, erreur (1440) · écarts mineurs
![Résultats, erreur, ordinateur](maquette/2026-12-09/conformite/d0b-bilan/erreur-ordi.png)
- Identique, bloc 70 px plus haut.

### 27. Résultats, trop tôt (1440) · écarts mineurs
![Résultats, trop tôt, ordinateur](maquette/2026-12-09/conformite/d0b-bilan/trop-tot-ordi.png)
- Identique, bloc 70 px plus haut.

### 28. Formations, aucune (1440) · écarts mineurs
![Formations, aucune, ordinateur](maquette/2026-12-09/conformite/d0b-bilan/formations-vide-ordi.png)
- Encart ORP à contour bleu (planche : trait gris) et 16 px plus bas ; bloc vide 30 px plus haut.

### 29. Formations, les états (1440) · écarts mineurs
![Formations, ordinateur](maquette/2026-12-09/conformite/d0b-bilan/formations-ordi.png)
- « En cours » avec barre et « Module N sur 12 », avancement écrit et « Noter l'avancement », gardées, « ✓ Terminée », « Chercher d'autres formations » : conformes.
- La formation à modules a en plus « Noter l'avancement » sur sa propre ligne sous la barre (carte 40 px plus haute ; planche : rien).
- Lignes un peu plus aérées ; encart et listes 16 px plus bas.

### 30. Catalogue (1440) · écarts mineurs
![Catalogue, ordinateur](maquette/2026-12-09/conformite/d0b-bilan/catalogue-ordi.png)
- Même structure ; « Chercher d'autres formations » absent sous le catalogue ; encart et liste 16 px plus bas.
