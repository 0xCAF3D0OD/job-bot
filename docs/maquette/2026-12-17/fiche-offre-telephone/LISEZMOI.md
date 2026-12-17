# jobA1 · fiche d’une offre, téléphone, nouveau style · 17.12.2026, soir

Style validé par Kevin le 17.12 : **zone sombre en haut, feuille qui monte du bas**. Téléphone seulement, l’ordinateur ne change pas.

## Planches

- **Nouvelles :** OffreProvisoireIllisible et OffreProvisoireIllisibleSombre (route /candidatures/offres/:id, quand l’annonce est illisible) ; OffreDefilee et OffreDefileeSombre (la même fiche une fois défilée).
- **Remplacées :** chacune remplace la planche du même nom du 17.12. Route /candidatures/offres/:id pour toutes.
  - Offre et OffreSombre : offre notée.
  - OffreAgence et OffreAgenceSombre : offre d’une agence de placement.
  - OffreNonNotee et OffreNonNoteeSombre : offre pas encore notée.
  - OffreProvisoire et OffreProvisoireSombre : note provisoire, lecture de l’annonce en cours.
  - OffreEcartee et OffreEcarteeSombre : offre écartée.
  - OffreExpiree et OffreExpireeSombre : offre expirée.
- **Retirées :** OffreStyleProposition et OffreStylePropositionSombre (la proposition de 17 h 15, devenue OffreProvisoireIllisible).
- **Pas encore redessinées dans ce style :** les feuilles posées sur la fiche (OffreAdresse…, OffreCompatibilite, ActionsOffre). Elles sont au prochain paquet.

## Structure commune

**Zone du haut.** Fond #1B1F2A en clair (proposition de jeton --hero-bg) et --bg (#171411) en sombre. Elle utilise toujours les jetons sombres.
1. Barre du haut : retour, garder, ⋯.
2. Tuile d’initiales de 44 px, puis « entreprise · lieu ».
3. Titre en 28 px, 800.
4. Ligne d’état (« Proche de ton profil », « Note provisoire · À creuser », « Pas encore notée », « Écartée le 12 nov. »), puis la note en 48 px (proposition de jeton --font-score) suivie de « sur 100 ». La note est verte à partir de 75, orange de 50 à 74, et « ? » quand il n’y a pas de note. Nom lu « Note : N sur 100 », avec « , provisoire » s’il y a lieu.
5. Pilule à droite de la note : « Compatibilité › », ou « Noter maintenant › » pour une offre pas encore notée.
6. Carte d’état facultative, avec des coins de 20 px :
   - orange plein (--warning) pour ce qui change ce qu’on peut faire : annonce illisible, offre expirée ;
   - --surface-muted pour une information : agence, lecture en cours, pas de note.
7. Pilule à deux actions facultative : « Donner l’annonce | Ouvrir sur Indeed ↗ », « Remettre dans le tri | Voir l’annonce ».

**Feuille.** Fond --surface, coins de 28 px en haut seulement, sans poignée : rien ne se tire. Les sections sont dans cet ordre :
- « Ce qui correspond », pour une offre provisoire ;
- « L’offre en bref » : Taux, Contrat, Télétravail, puis « Reçue le » (ou « Publiée le »). Une ligne de 56 px par donnée, avec une icône de couleur sans fond, le libellé en gris et la valeur à droite. Une donnée inconnue n’a pas de ligne ;
- « Le poste », avec les surlignés et « Voir l’annonce complète ⌄ », ou bien « Extrait de l’alerte » ;
- « Autres offres chez … ».

**Barre du bas,** dans la feuille : « Écarter » à contour, puis « Préparer ma candidature » plein. Offre écartée : « Préparer ma candidature » seul. Offre expirée : « Écarter », puis « Écrire quand même ».

## Défilement

1. Un seul défilement, celui de la page entière : la feuille n’a pas de défilement à elle.
2. Une fois la zone sombre passée, il reste une barre compacte en haut (fond de la zone du haut) : retour, titre de l’offre en 17 px, 700, note dans sa couleur, Garder, ⋯. Voir OffreDefilee.
3. La barre du bas reste fixe.

## Ce que cela change dans les règles (à écrire par Code)

1. La date de réception sort de la ligne de l’entreprise et va dans « L’offre en bref » (règle du 17.12). La pastille « Reçue le » de l’offre provisoire disparaît.
2. Annonce illisible sur une offre provisoire : « Indeed bloque la lecture : la note reste provisoire. » À la place de « … jobA1 ne peut pas la noter », qui serait faux quand il y a une note.
3. « Chercher sur le site de [entreprise] ↗ » passe dans le menu ⋯.
4. Zone du haut : deux couleurs fortes sont permises (la note et la carte orange). Exception à « une seule couleur forte » pour cette zone seulement.

## Contrôle chiffré

Script controle.py sur les 14 planches :
- 0 écart de contraste, de cible, de nom lu, de police, de débordement, de texte sous 12 px, de fond clair en sombre ;
- les valeurs hors jetons signalées par le script viennent du bloc de style hérité de l’ancienne planche Offre, qui n’est plus utilisé dans ce dessin (il sera nettoyé au paquet 3).

Nouvelles valeurs, proposées comme jetons : --hero-bg #1B1F2A (clair), --font-score 48 px, coins de 28 px de la feuille (déjà demandés).

Contrôle à l’œil : les 16 captures (fiches_offre_clair.png, fiches_offre_sombre.png, fiche_offre_defilement.png).
