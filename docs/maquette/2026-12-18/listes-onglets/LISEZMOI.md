# Paquet du 18.12.2026 : sections des listes en onglets repliables

Téléphone seulement. Décision de Kevin du 18.12 (15 h 05) :

- les sections des listes deviennent des intercalaires blancs ;
- tout est déplié par défaut ;
- chaque section se replie et se rouvre en touchant son onglet ;
- l'animation doit être douce.

Écran : Candidatures, route /candidatures, onglets Offres, Envoyées et Rendez-vous, en clair et en sombre.

Dossiers :

- `planches/` : 24 planches et `support.js`. Les planches sont interactives : toucher un onglet replie ou rouvre la section, avec l'animation finale.
- `captures/` : une image par planche, 390 × 844, animations coupées.
- `animations/` : deux films, l'un sur Envoyées en clair, l'autre sur Offres en sombre, filmés directement depuis les planches. On y voit replier puis rouvrir.

Données fictives.

## 1. Liste en tête

**Nouvelles (6)** : sections repliées.

- CandidaturesRepliee et CandidaturesReplieeSombre : « Les plus proches » repliée.
- EnvoyeesRepliee et EnvoyeesReplieeSombre : « À relancer » et « Entretiens » repliées.
- RendezVousRepliee et RendezVousReplieeSombre : « À venir » repliée.

**Modifiées (18)** : les en-têtes de section deviennent des onglets, tout déplié. Chacune remplace la planche de même nom du 17.12, ou du paquet rendez-vous du 18.12.

- Candidatures, CandidaturesAgence, CandidaturesChargement, CandidaturesGlisser, CandidaturesIndice et CandidaturesSelection, en clair et en sombre.
- Envoyees et EnvoyeesSombre.
- RendezVous, RendezVousAucunAVenir, en clair et en sombre.

**Sur la toile** : les planches modifiées qui y figuraient sont mises à jour. Les 6 nouvelles ne sont que dans ce paquet, parce que la toile est pleine.

## 2. Le composant : onglet de section

Les sections concernées :

| Onglet | Sections |
|---|---|
| Offres | Les plus proches, Autres offres |
| Envoyées | À relancer, Entretiens, Cette semaine, Plus tôt |
| Rendez-vous | À venir, À noter, Passés |

### Forme

- **Onglet**
  - Couleur des feuilles de la pile : --surface (#FFFFFF en clair, #221E1A en sombre), collé au bord gauche de l'écran.
  - 44 px de haut visibles, au moins 160 px de large, coin arrondi de 16 en haut à droite.
  - Trait fin en haut et à droite, le même que celui des feuilles (#E5E2D9 en clair, #38322B en sombre). Petite ombre vers le haut, la même que celle des feuilles.
- **Contenu de l'onglet**
  - Nom de la section en 15 px gras.
  - Nombre en 13 px, --text-secondary.
  - Chevron de 16 px, --text-secondary : vers le haut quand la section est ouverte, vers le bas quand elle est repliée.
  - Le nom commence à 20 px du bord, aligné sur le texte des lignes de la liste.
- **Raccord avec la pile**
  - L'onglet se pose sur la dernière feuille de la section précédente.
  - La première feuille de sa section le recouvre sur 20 px. On voit donc la ligne entre l'onglet et la carte : l'onglet n'est pas soudé à la carte du dessous.
  - Pas de fond beige entre les sections : la feuille du dessus continue derrière l'onglet.
- **Section repliée**
  - Il ne reste que le contour de l'intercalaire : l'onglet, puis une bande de 16 px bordée d'un trait fin, avec un coin arrondi de 16 à droite. Aucune carte n'est visible.
  - Le nombre reste dans l'onglet.
- **Offres**
  - « Sélectionner » reste à droite de l'onglet « Les plus proches ». Il disparaît en fondu quand la section est repliée.
  - « Les plus proches » affiche le nombre d'offres (« 24 offres »). « Autres offres » n'en a pas, parce qu'elle contient des liens et non des offres.
- **Chargement** (CandidaturesChargement) : les onglets sont là dès le début, sans nombre.

### Comportement

- **État de départ** : à chaque ouverture de l'écran, toutes les sections sont dépliées. Replier ne dure que le temps de la visite et n'est pas enregistré.
- **Toucher l'onglet** : replie la section si elle est ouverte, la rouvre si elle est repliée.
- **Accessibilité**
  - L'onglet est un bouton dans un titre de section (h2), avec aria-expanded et aria-controls vers le contenu.
  - Le bord vide d'une section repliée est masqué aux lecteurs d'écran.

### Animation (la douceur demandée)

Les deux sens utilisent la même courbe douce, cubic-bezier(.2, 0, 0, 1) : un départ franc, puis une arrivée très lente, sans à-coup à la fin.

**Replier, 350 ms :**

- la hauteur de la section se réduit jusqu'au contour de l'intercalaire ;
- les cartes remontent de 12 px et s'effacent en 200 ms, de la dernière à la première, à 30 ms d'écart (5 cartes au plus) ;
- le chevron tourne en même temps ;
- les sections du dessous remontent avec la hauteur, sans saut.

**Déplier, 500 ms :**

- la hauteur s'ouvre ;
- les cartes descendent de 12 px et apparaissent en 320 ms (--motion-enter), à partir de 80 ms, avec 40 ms d'écart entre elles (--motion-stagger, 5 cartes au plus) ;
- le chevron tourne en même temps.

**Mouvement réduit** : un fondu seul de 150 ms, comme le prévoient les consignes. La hauteur change d'un coup.

**Pendant l'animation** : un deuxième toucher est ignoré jusqu'à la fin du mouvement.

**Proposition de jeton** : --ease-soft cubic-bezier(.2, 0, 0, 1). Les durées reprennent --motion-open 500 ms et --motion-close 350 ms, validés le 18.12. Ces deux jetons sont associés à d'autres courbes, mais celle de fermeture (.3, 0, .8, .15) finit en accélérant, ce qui donne une fin brusque.

## 3. Contrôle (script controle.py, 18.12.2026, 15 h 16, 24 planches)

| Contrôle | Planches en écart | Occurrences |
|---|---|---|
| couleur hors jeton | 11 | 35 |
| espacement hors grille | 24 | 456 |
| rayon hors jeton | 24 | 368 |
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

**Lecture**

- Aucune valeur de jeton, d'espacement, de rayon ou de taille n'est nouvelle par rapport aux planches du paquet rendez-vous. Les écarts restants sont ceux des planches existantes, qui attendent le paquet 3.
- Le script mesure les planches à l'état de départ, animations coupées. L'animation n'a été vérifiée qu'à l'œil.

**Contrôle à l'œil**

- 24 captures relues : alignements, actions en double, espacements, pas de beige entre les sections.
- Les 2 films relus image par image (planches contact à 12 et 15 images par seconde) : les cartes s'effacent et réapparaissent sans saut, et les sections du dessous suivent la hauteur.

## 4. Planches non reprises

- **EnvoyeesStatut** : planche ancienne, d'avant la pile, avec des cartes séparées. Je ne l'ai pas modifiée : y poser des onglets mélangerait deux styles.
- **RendezVousOrpConfirmer et RendezVousPreparer** : ce sont d'autres écrans, sans sections de liste. Ils ne changent pas.

## 5. Questions (chacune avec ma recommandation)

1. **EnvoyeesStatut est ancienne.** Ma recommandation : la refaire dans un prochain paquet sur le modèle d'Envoyees, avec la pile et les onglets.
2. **Le comportement est nouveau** (replier, déplier). Code doit l'annoncer avant de le coder. Ma recommandation : l'état n'est pas enregistré, il n'y a donc ni donnée ni appel au serveur, seulement un état d'écran.
3. **Ordinateur** : les listes de l'ordinateur ont aussi des sections (À venir, À noter, Passés). Le repli est de la logique : par ta règle du 03.12, il s'applique aux deux appareils. Ma recommandation : je dessine les onglets ordinateur dans le paquet des planches ordinateur du tri et des filtres.
