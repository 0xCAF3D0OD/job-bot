# Conformité de Candidatures : planches ajoutées après le 18.11 (audit D0b, zone 2)

Suite de [conformite-candidatures-d0b.md](conformite-candidatures-d0b.md), même format et même méthode (planche la plus récente à gauche, app à droite, clair en haut, sombre en bas ; démo locale, `main` au commit `38724af`). Cette zone couvre les planches de Candidatures arrivées avec le paquet du 2.12 et absentes de [maquette-map.md](maquette-map.md) : sélection multiple, rendez-vous ouvert et ajout d'un entretien sur ordinateur, alertes reçues, critères changés et compte sans alerte (18 planches).

La zone « fiche d'une offre » prévue au départ n'a pas de planche restante : toutes ont été comparées en D0a ([conformite.md](conformite.md)).

Méthode propre à cette zone, en plus de celle de conformite.md :
- Sélection multiple : la démo n'a aucune offre expirée. Deux offres sont marquées expirées dans le navigateur (liste `/api/offers` modifiée), puis « Sélectionner » et « Toutes les expirées ».
- Critères changés : `criteria_changed` est forcé dans la réponse `/api/alert-searches` ; compte sans alerte : la même réponse est vidée.
- Rendez-vous ouvert : `?rdv=orp` ; ajouter un entretien : `?rdv=ajouter-48` (candidature SRE junior de la démo), champs vides.
- Les planches `RendezVousOrdinateurOuvert` et `AjouterEntretienOrdinateur` (et leurs versions sombres) écrivent le contenu de l'onglet **hors du cadre** de 900 px, comme les planches signalées en D0a : elles sont rendues en entier (1815 et 1388 px), l'en-tête et le contenu bout à bout. En sombre, elles dessinent un fond blanc sous la colonne de droite : c'est la planche qui est fausse.

| # | Écran | Planche | Planche du | Taille | Classement |
|---|---|---|---|---|---|
| 1 | Sélection multiple | CandidaturesSelection | 2.12 (dépôt) | 390 | écarts mineurs |
| 2 | Sélection multiple | CandidaturesOrdinateurSelection | 2.12 (dépôt) | 1440 | écarts mineurs |
| 3 | Rendez-vous ORP ouvert | RendezVousOrdinateurOuvert | 2.12 (dépôt) | 1440 | écarts mineurs |
| 4 | Ajouter un entretien | AjouterEntretienOrdinateur | 2.12 (dépôt) | 1440 | conforme |
| 5 | Alertes reçues | AlertesRecues | 2.12 (dépôt) | 390 | écarts mineurs |
| 6 | Alertes reçues | AlertesRecuesOrdinateur | 2.12 (dépôt) | 1440 | écarts mineurs |
| 7 | Alertes, critères changés | AlertesTelCriteres | 2.12 (dépôt) | 390 | écarts mineurs |
| 8 | Alertes, critères changés | AlertesOrdinateurCriteres | 2.12 (dépôt) | 1440 | écarts mineurs |
| 9 | Alertes, compte sans alerte | AlertesVide | 2.12 (dépôt) | 390 | conforme |

Total : 2 conformes, 7 avec écarts mineurs, aucun à refaire.

`RendezVousOrdinateurOuvert` comble « l'écran sans planche » signalé le 18.11 pour le rendez-vous ouvert sur ordinateur.

**Pas comparés, état absent de la démo** (à ajouter, sans le coder dans ce lot) :
- Alertes reçues : une alerte « Pas pu être lu » (avec « Réessayer » sur ordinateur), une alerte « Aucune offre lue » (avec « Ouvrir jobup ↗ »), et « 2 sur 10 » (offres lues sur offres annoncées). La démo n'a que des alertes lues en entier.
- Alertes, critères changés : la section « À confirmer » (déjà notée en zone 1 pour `AlertesTelConfirmer`).

**Questions de maquette** (réponses groupées à la fin du lot)

| # | Écran | Planche A | Planche B | Ce qui diffère | Proposition |
|---|---|---|---|---|---|
| 1 | Onglet Rendez-vous | CandidaturesSelection (téléphone) : pastille orange « 1 » sur Rendez-vous | CandidaturesOrdinateurSelection : aucune pastille sur Rendez-vous, avec les mêmes données | L'app n'en montre nulle part. | Comme pour l'onglet Offres (décision du 8.12) : la pastille partout, téléphone et ordinateur, dès qu'un rendez-vous est à préparer ; rien à 0. |
| 2 | Carte ouverte d'une liste (ordinateur) | RendezVousOrdinateurOuvert (2.12) : la carte ouverte a seulement un bord bleu | Décision du 15.11 « Liaison carte → détail » (`2026-11-15-liaison-carte-detail.md`), appliquée dans l'app : la carte ouverte pointe vers le détail | La planche est plus récente que la décision, mais une décision passe avant une planche. | Garder la liaison (décision du 15.11), sauf si la planche du 2.12 voulait la retirer. |
| 3 | Résumé des alertes | AlertesTelCriteres et AlertesOrdinateurCriteres : « 5 recherches suivies · dernière le 7 nov. » dans une pastille grise | AlertesTel et AlertesOrdinateur (18.11) : la phrase sans pastille, comme dans l'app | Pastille ou phrase. | La pastille, la planche la plus récente (2.12). |
| 4 | Ligne d'une alerte (téléphone) | AlertesTelCriteres : deux lignes, « Site · Lieu » | AlertesTel (18.11) : trois lignes, lieu puis « site · reçue hier », comme dans l'app | Ordre et nombre de lignes. | Deux lignes de la planche du 2.12 ; « reçue hier » n'apparaît qu'en ouvrant l'alerte. |

## Sélection multiple

### 1. Sélection multiple (390) · écarts mineurs
![Sélection multiple](maquette/2026-12-08/conformite/d0b-candidatures-2/selection-tel.png)
- Même écran : « × n sélectionnées », puce « ✓ Toutes les expirées · n », cases à gauche des cartes, cartes cochées sur fond bleu clair à bord bleu, « Offre expirée » en orange, barre du bas « Annuler » et « Écarter n offres ».
- Pas de pastille « 1 » sur l'onglet Rendez-vous (question 1).
- Une seule offre expirée était dans la page chargée (« Toutes les expirées · 1 ») : c'est la démo, pas l'écran.

### 2. Sélection multiple (1440) · écarts mineurs
![Sélection multiple](maquette/2026-12-08/conformite/d0b-candidatures-2/selection-ordi.png)
- Même écran : en-tête de la sélection au-dessus de la liste, « Annuler » et « Écarter 2 offres » à droite du nombre, cartes cochées, « Choisis une offre » et l'illustration à droite.
- La pastille « Son détail s'affiche ici » (flèche vers la gauche) sous « Choisis une offre » manque dans l'app.
- Nombre « 5 » sur l'onglet Offres : la planche ne le dessine pas, la décision du 8.12 le veut (oubli de dessin).

## Rendez-vous

### 3. Rendez-vous ORP ouvert (1440) · écarts mineurs
![Rendez-vous ORP ouvert](maquette/2026-12-08/conformite/d0b-candidatures-2/rdv-ordi-ouvert.png)
- Même écran : liste à gauche (À venir, À noter, Passés), à droite le rendez-vous avec le calendrier, « Voir la feuille », « Où tu en es », « Tes questions au conseiller · n cochées » avec « + Ajouter une question », puis « La feuille ».
- La carte ouverte pointe vers le détail dans l'app (question 2).
- Bouton « ⋯ » à droite de « Voir la feuille » en plus (fonction de main, gardée).
- « Où tu en es » n'a que « Ton mois » : la démo n'a ni « Ce qui bloque » ni « Ce qui te manque ».

### 4. Ajouter un entretien (1440) · conforme
![Ajouter un entretien](maquette/2026-12-08/conformite/d0b-candidatures-2/ajouter-entretien-ordi.png)
- Même panneau : « Ajouter un entretien », poste · entreprise, « Quel entretien ? » en trois pilules (1er, 2e, Final), Date et Heure côte à côte, « Lieu ou lien visio », « Ajouter ».
- Champs vides et « 1er » choisi dans l'app (la planche montre un formulaire rempli, « 2e » choisi).
- Nombre sur l'onglet Offres : voir n° 2.

## Alertes reçues

### 5. Alertes reçues (390) · écarts mineurs
![Alertes reçues](maquette/2026-12-08/conformite/d0b-candidatures-2/alertes-recues-tel.png)
- Même écran : « ← Alertes reçues », « Cette semaine », une carte de lignes « site / date », « n offres · n nouvelles » et ›.
- Chaque ligne garde un petit arrondi à gauche : de fines encoches entre les lignes (planche : séparateurs droits).
- La section « Plus tôt » n'est pas dans la hauteur de l'écran : l'app range sous « Cette semaine » les sept derniers jours (jusqu'au jeudi 3 déc.).
- États « Pas pu être lu » et « Aucune offre lue » absents de la démo (voir plus haut).

### 6. Alertes reçues (1440) · écarts mineurs
![Alertes reçues](maquette/2026-12-08/conformite/d0b-candidatures-2/alertes-recues-ordi.png)
- Même tableau : Site, Reçue le, Offres, Nouvelles, État, ›, avec « ‹ Mes alertes e-mail » au-dessus du titre.
- « Afficher plus (149) » sous le tableau en plus (fonction de main, gardée : la démo a 159 alertes).
- États « Pas pu être lu · Réessayer » et « Aucune offre lue · Ouvrir jobup ↗ » absents de la démo.

## Alertes e-mail

### 7. Alertes, critères changés (390) · écarts mineurs
![Alertes, critères changés](maquette/2026-12-08/conformite/d0b-candidatures-2/alertes-criteres-tel.png)
- Même bandeau orange « Tes critères ont changé, pas encore tes alertes. » avec « Mettre à jour ».
- Résumé en phrase au lieu de la pastille grise (question 3).
- Lignes des alertes sur trois lignes au lieu de deux (question 4).
- Pas de section « À confirmer » dans la démo.

### 8. Alertes, critères changés (1440) · écarts mineurs
![Alertes, critères changés](maquette/2026-12-08/conformite/d0b-candidatures-2/alertes-criteres-ordi.png)
- Même page : « ‹ Candidatures », « Mes alertes e-mail », « + Ajouter une recherche », bandeau orange avec « Mettre à jour les alertes », sections Actives et À créer, état à droite de chaque ligne.
- Résumé en phrase au lieu de la pastille grise (question 3).
- Pas de section « À confirmer » dans la démo.

### 9. Alertes, compte sans alerte (390) · conforme
![Alertes, compte sans alerte](maquette/2026-12-08/conformite/d0b-candidatures-2/alertes-vide-tel.png)
- Même écran : « ← Alertes e-mail », illustration, « Pas encore d'alerte », phrase, « Créer une alerte » et la pastille « Environ 2 minutes ».

## Suite

Zones restantes de D0b : Préparer (19 planches de `/candidatures/offres/:id/preparer`, plus PreparerOrdinateurCoordonnees, PreparerRendezVous et PreparerRendezVousQuestion), puis Accueil.
