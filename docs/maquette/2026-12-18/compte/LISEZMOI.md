# Paquet du 18.12.2026 : onglet Compte, nouvelle mise en page

Téléphone seulement. Kevin a validé la piste le 18.12 (15 h 38) : zone sombre en haut et feuille blanche en dessous, comme la fiche d'une offre.

Écran : Compte, route /compte, téléphone, en clair et en sombre.

Dossiers :

- `planches/` : 2 planches et `support.js`.
- `captures/` : haut et bas de page pour chaque planche, 390 × 844.

Données fictives (Camille Exemple).

## 1. Liste en tête

**Modifiées (2)** : Compte et CompteSombre remplacent les planches de même nom du 17.12.

**Non touchées** : CompteImage, CompteOrp et CompteOrpSombre. Ce sont d'autres écrans.

## 2. Ce qui change

**Zone sombre en haut**, sur le modèle de la fiche d'une offre :

- fond #1B1F2A en clair, #171411 en sombre ;
- logo et titre « Compte » en blanc, 32 px gras ;
- avatar rond de 64 px, initiales sur fond --action (#2445C2) ;
- nom en 24 px gras, blanc ; adresse e-mail en 14 px, #ABA398 ;
- pastille « Mon profil et mon CV › » : 44 px de haut, fond blanc à 10 %, comme la pastille « Compatibilité » de la fiche. Elle remplace la carte de profil.

**Feuille en dessous**, comme les rubriques de la fiche (L'offre en bref, Le poste) :

- fond --surface, coins de 28 en haut ;
- elle remonte de 28 px sur la zone sombre ;
- titres de rubrique en 18 px gras ;
- lignes de 56 px sans cadre, séparées par un trait fin --list-card-line ;
- icônes en couleur sans fond ;
- valeur à droite (« 312 jours restants », « Auto »), puis chevron.

Les rubriques :

| Rubrique | Lignes |
|---|---|
| Mon parcours | Tes droits, Formations, CV et lettres |
| Préférences | Critères de recherche, Notifications, Apparence |
| Recherche et outils | Objectif ORP et sites, Rythme, IA |
| Confidentialité et aide | Mes données, L'IA et tes données, Protection des données, À propos de jobA1, Aide |

**Recherche et outils** existe dans l'app, mais pas sur les planches. Je l'ai ajoutée pour ne retirer aucune fonction.

**Se déconnecter** :

- dernière ligne, en --danger (#B4371F en clair, #FF8A73 en sombre), séparée par un trait ;
- l'adresse e-mail n'y est plus répétée, puisqu'elle est déjà dans la zone sombre.

**Bas de page** : la feuille va jusqu'à la barre du bas, sans bande beige. Le rond « Compte » de la barre passe devant la liste.

**Corrigé au passage** : en sombre, « Se déconnecter » utilisait #FF9B85, qui n'est pas un jeton. Il prend maintenant --danger (#FF8A73).

**États** : la page n'a pas de chargement, d'état vide ni d'erreur propres. Les valeurs des lignes (jours restants, formations, CV) n'apparaissent qu'une fois chargées, comme avant. Pour le texte long, un nom de plus de 20 caractères se coupe avec « … » sur une ligne.

## 3. Contrôle (script controle.py, 18.12.2026, 15 h 39, 2 planches)

| Contrôle | Planches en écart | Occurrences |
|---|---|---|
| couleur hors jeton | 1 | 4 |
| espacement hors grille | 2 | 72 |
| rayon hors jeton | 2 | 14 |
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

**Lecture des écarts** : les valeurs relevées hors jeton, hors grille ou hors échelle sont celles des planches existantes, qui attendent le paquet 3. Aucune valeur n'est nouvelle par rapport aux paquets du jour.

**Contrôle à l'œil** : 4 captures relues (haut et bas, clair et sombre). J'ai vérifié les alignements, l'absence d'action en double et les espacements. J'ai mesuré les pixels du bas de page : pas de bande beige.

## 4. Questions (chacune avec ma recommandation)

1. **Doublon « IA » et « L'IA et tes données ».** Ma recommandation : une seule entrée « IA » dans Recherche et outils, qui regroupe les réglages et ce qui touche aux données. Les deux restent sur la planche tant que Kevin n'a pas tranché.
2. **Ordinateur.** C'est une demande visuelle, et Kevin a précisé le téléphone. Ma recommandation : l'ordinateur garde sa page Compte actuelle.
3. **Initiales de l'avatar** sur fond --action. Ma recommandation : garder les initiales tant que la personne n'a pas mis de photo. La photo prend la même place, ronde, 64 px.
