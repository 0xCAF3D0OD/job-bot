# Paquet du 18.12.2026 : fiche d'une offre, logo de l'entreprise et zone teintée

Téléphone seulement. L'ordinateur ne change pas. Décision de Kevin du 18.12 (13 h 54).

Écran : fiche d'une offre, route /candidatures/offres/:id, quand l'entreprise a un vrai logo. Sans logo, rien ne change : Offre et OffreSombre restent la référence (zone noire, tuile d'initiales).

Dossiers :

- `planches/` : 10 planches et `support.js`, nécessaire pour les ouvrir.
- `captures/` : une image par planche (390 × 844, animations coupées).

Les entreprises et les logos sont fictifs.

## 1. Liste en tête

**Nouvelles (10)** : aucune ne remplace une planche existante.

| Planche (clair et Sombre) | État |
|---|---|
| OffreLogo | Chargé : logo en symbole (Alpstack), zone teintée en vert |
| OffreLogoMots | Logo en mots, plus large que haut (Léman Data) : tuile élargie, zone teintée |
| OffreLogoSansCouleur | Logo noir, sans couleur vive (Basalte) : tuile blanche, zone noire |
| OffreLogoChargement | Logo pas encore arrivé : tuile blanche avec un bloc gris de 28 px, zone noire |
| OffreLogoDefilee | Fiche défilée : barre compacte teintée |

**Sur la toile** : seules OffreLogo et OffreLogoSombre y sont. La toile a atteint 512 fichiers, la limite. Les 8 autres sont seulement dans ce paquet.

## 2. Planche par planche

**Composants de toutes les planches** :

- zone du haut : retour, Garder, ⋯, logo et « entreprise · lieu », titre, note, Compatibilité ;
- feuille : L'offre en bref, Le poste, L'entreprise, Autres offres ;
- barre du bas.

Seule la zone du haut change par rapport à Offre et OffreDefilee.

1. **OffreLogo** : le logo, sur une tuile blanche de 44 px, coins de 12, logo de 28 px.
   - Teinte : #1E3036 en clair, #1B2721 en sombre (le vert #2E7D6B à 18 %).
   - « Compatibilité » prend un voile blanc de 10 %.
2. **OffreLogoMots** : un logo en mots, plus de 2 fois plus large que haut.
   - Il mesure 20 px de haut ; la tuile s'élargit avec 8 px de marge de chaque côté, 96 px au plus.
   - Teinte : #402925 en clair, #3D2010 en sombre (l'orange #E8590C à 18 %).
   - Le nom long « Léman Data SA · Morges » tient sur une ligne ; s'il dépasse, il se coupe avec « … ».
3. **OffreLogoSansCouleur** : un logo noir et blanc.
   - Il n'a aucune couleur vive (saturation sous 45 % ou luminosité sous 35 %), donc la zone reste --bg du haut : #1B1F2A en clair, #171411 en sombre.
   - Le logo garde sa tuile blanche.
4. **OffreLogoChargement** : le logo n'est pas encore là.
   - La tuile blanche est déjà à sa place, avec un bloc gris (#ECE9E1) de 28 px, coins de 8. La zone reste noire.
   - Quand le logo arrive, la teinte apparaît en fondu de 200 ms, ou d'un coup si le téléphone demande moins d'animations.
   - Le logo et la couleur sont gardés : à la visite suivante, la fiche s'ouvre directement teintée.
5. **OffreLogoDefilee** : la barre compacte (titre et note) prend la même teinte que la zone du haut.

**États** :

- Chargé, chargement, logo en mots (le cas le plus large) et logo sans couleur sont dessinés.
- Erreur, vide et arrivée directe ne changent pas : ce sont ceux de la fiche (Offre, OffreProvisoireIllisible…).
- Si le logo ne se charge pas, la fiche montre la tuile d'initiales et la zone noire.

## 3. Règles (à écrire par Code dans regles-ecrans.md)

**Exception écrite à la règle du 4.12** (« un vrai logo sans cadre ni fond ») : dans la zone sombre du haut, le logo garde une tuile blanche. Sinon, un logo noir disparaîtrait. Partout ailleurs, il reste sans cadre ni fond.

**Couleur de l'entreprise** : la couleur vive la plus présente dans le logo. On ignore le blanc, le gris et le noir. Elle est calculée une fois et gardée.

**Teinte** : 18 % de cette couleur, mélangée au fond de la zone (#1B1F2A en clair, #171411 en sombre).
- Ce qui doit rester à 4,5:1 au moins : le blanc et le gris de la zone (#ABA398).
- Ce qui doit rester à 3:1 au moins : la note verte (grand texte).
- Si un de ces contrastes n'est pas tenu, la teinte baisse par paliers de 2 %, jusqu'à 0.

**Ce qui suit la teinte** : « Compatibilité » et la barre compacte de la fiche défilée, avec un voile blanc de 10 %.

**Nom** : il reste écrit à côté du logo. La tuile porte le nom lu « Logo de … ».

**Proposition de jeton** : --hero-tint-max, 18 %, en clair comme en sombre, pour la zone du haut de la fiche. La couleur elle-même n'est pas un jeton : elle est calculée.

## 4. Contrôle (script controle.py, 18.12)

Sur les 10 planches, 0 écart en contraste, cible téléphone, nom lu, police, texte sous 12 px, débordement, texte sombre sur fond sombre et fond clair en sombre.

Pour les jetons, la grille et les rayons, les écarts sont ceux d'Offre et OffreDefilee : ils attendent le paquet 3. Les seules valeurs nouvelles sont les teintes calculées (#1E3036, #1B2721, #402925, #3D2010), hors jeton par nature.

Contrastes de la teinte d'Alpstack, la plus claire en sombre :

| Texte | Clair | Sombre |
|---|---|---|
| Gris de la zone | 5,5:1 | 6,2:1 |
| Note verte | 7,43:1 | 8,38:1 |
| Lien bleu | 7,53:1 | 8,48:1 |

Contrôle à l'œil : les 10 captures.

## 5. Questions (chacune avec ma recommandation)

1. **Changement de données** : récupérer le logo et calculer sa couleur, à annoncer par Code avant de coder. Recommandation : le calculer une seule fois par entreprise, pas à chaque fiche.
2. **Toile pleine** : 8 planches de ce paquet n'y sont pas. Recommandation : ouvrir une deuxième toile pour les paquets à partir du 18.12.
3. **Une entreprise orange ou rouge** donne une teinte brun-rouge (Léman Data). Elle reste très sombre et ne se confond pas avec l'orange « à creuser » ni avec le rouge d'erreur. Recommandation : la garder, sans exclure de couleur.
