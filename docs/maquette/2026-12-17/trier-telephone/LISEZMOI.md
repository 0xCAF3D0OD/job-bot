# jobA1 · Trier les offres du jour, téléphone, nouveau style · 17.12.2026, soir

Décisions de Kevin du 17.12 :
- style inspiré de la vidéo « The Web Can Do What!? » : paquet de cartes, la carte se glisse, une vague de couleur annonce l’action ;
- positionnement des cartes repris de sa deuxième référence ;
- structure de la carte validée.

**Téléphone seulement : la version ordinateur ne change pas.**

## Planches

Toutes sur la route /aujourdhui/tri, sur téléphone.

**Nouvelles :**
- TrierOffresV3 et TrierOffresV3Sombre : au repos, avec l’indice du geste ;
- TrierOffresV3Gauche et TrierOffresV3GaucheSombre : carte glissée à gauche, Écarter ;
- TrierOffresV3Droite et TrierOffresV3DroiteSombre : carte glissée à droite, Garder ;
- TrierOffresV3Demo et TrierOffresV3DemoSombre : démo en boucle (référence du mouvement, pas un état de l’app).

**Remplacées :** TrierOffresV2 et TrierOffresV2Sombre du 14.12 (états carte, gardée, longue). Elles restent sur la toile, marquées « REMPLACÉE ».

**Retirées :** aucune.

## Décisions qui remplacent celles du 14.12 (à réécrire dans regles-ecrans.md, section Trier, téléphone)

1. **Plus d’intercalaires numérotés.** Le paquet de cartes visible et « 1 sur 3 » en haut à droite les remplacent.
2. **Plus de barre avec un rond à glisser ni de « Lâche pour garder ».** On glisse la carte elle-même.
3. **Boutons « Écarter » (contour) et « Garder » (plein, avec le signet) toujours visibles en bas.** C’est l’équivalent du geste (WCAG 2.5.7). « Annuler » reste après une action, comme avant.

Ce qui ne change pas : 3 offres au plus, fixées par le serveur ; le contenu de la carte (citation, raisons de 32 caractères au plus, pastilles seulement si la donnée existe, jamais « il y a ») ; « Voir l’offre complète ».

## L’écran

**Fond plein écran.** --action (#2445C2) en clair, #232B45 en sombre (--primary-soft sombre).

**En-tête,** sur le fond :
- retour ;
- « Trier les offres » en 20 px, 800 ;
- « 1 sur 3 » à droite ;
- le titre écrit à la main, « 3 offres pour toi ».

**Paquet de cartes.** La carte est centrée avec 44 px de marge de chaque côté et mesure 440 px de haut ; son haut est à 188 px. Derrière, deux cartes de la même taille sont tournées de −3° et +5°, en --surface-muted.

**La carte,** de haut en bas :
1. Tuile d’initiales de 32 px (--logo-tile-compact), « Entreprise · Lieu », puis le carré de note de 48 px calé à droite. Nom lu : « Note : 92 sur 100, proche de ton profil ».
2. Le titre en 22 px, 800 ; deux lignes au plus, coupé par « … ».
3. Les pastilles : contrat, taux, télétravail.
4. « Pour toi » en 13 px, 700, --text-secondary, puis les raisons, une ligne chacune : ✓ ce qui colle, ? ce qui est à vérifier.
5. La citation de l’annonce, avec un trait de 3 px à gauche (--linked-line) et 3 lignes au plus. Les mots-clés sont surlignés et un surlignage ne se coupe jamais en fin de ligne.
6. « Voir l’offre complète › » en bas à gauche.

## Le geste

- **Glisser la carte horizontalement.** La carte suit le doigt et s’incline : rotation jusqu’à 10° et léger effet 3D, rotateY jusqu’à 16°.
- **Vers la gauche.** Une vague --text (#1B1F2A en clair, #171411 en sombre) grandit depuis le bord gauche, dans la zone entre le titre et les boutons, avec « ✕ Écarter » en 28 px, 800, blanc, en bas à gauche de la vague.
- **Vers la droite.** Une vague --icon-peach sombre (#F2B98E) grandit depuis le bord droit, avec « Garder » et le signet en 28 px, 800, #171411, en bas à droite.
- **La taille de la vague suit la distance glissée.** Elle est pleine au seuil.
- **Seuil :** 35 % de la largeur de l’écran, ou un geste rapide.
  - Lâché après le seuil, la carte sort de l’écran du même côté, l’action s’applique et la carte suivante avance (300 ms, --ease-standard).
  - Lâché avant le seuil, la carte revient à sa place et la vague se retire (200 ms).
- **Invitation au geste**, à la première ouverture du jour : la carte se balance une fois à gauche puis à droite (1,6 s, après 0,8 s), et deux chevrons sont posés sur ses côtés.
- **Mouvement réduit :** pas de balancement ni d’inclinaison, la vague apparaît en fondu ; les boutons suffisent.
- **Clavier et lecteur d’écran :** les boutons Écarter et Garder, et « Voir l’offre complète » ; la carte n’est pas une cible de focus pour le geste.

## Nouvelles valeurs, proposées comme jetons

- --trier-bg : #2445C2 en clair, #232B45 en sombre, le fond plein écran (reprend --action et --primary-soft sombre) ;
- --swipe-discard : #1B1F2A en clair, #171411 en sombre, la vague Écarter ;
- --swipe-keep : #F2B98E, la vague Garder (reprend --icon-peach sombre) ;
- rayon de carte de 24 px (proposition en attente) ; titre de vague en 28 px (--font-title existant).

## Contrôle chiffré

Script controle.py sur les 8 planches :
- 0 écart de contraste, de cible, de nom lu, de police, de texte sous 12 px, de fond clair en sombre ;
- 2 « débordements » sur TrierOffresV3Droite, en clair et en sombre : c’est la carte qui sort de l’écran pendant le glissement, c’est voulu.

Contrôle à l’œil : les 6 captures et la démo (trier_telephone_demo.gif), en clair et en sombre.

## Questions

Aucune : les trois décisions ci-dessus sont validées par Kevin (17.12).
