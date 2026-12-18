# Paquet du 18.12.2026 : Rendez-vous, cas « aucun rendez-vous à venir » et planches ordinateur réparées

Écran : Candidatures, onglet Rendez-vous, route /candidatures/rendez-vous. Téléphone et ordinateur, clair et sombre.

Origine : capture de l'app du 18.12 (14 h 17). L'app montrait une carte « Aucun rendez-vous à venir » puis un bloc « Derniers rendez-vous ORP » (Objectif, Modifier). Ce bloc n'est dessiné sur aucune planche. La carte venait d'un état caché de RendezVousVide.

Dossiers :

- `planches/` : 21 planches et `support.js`, nécessaire pour les ouvrir.
- `captures/` : une image par planche, à 390 × 844 ou 1440 × 900, animations coupées.

Données fictives.

## 1. Liste en tête

**Nouvelles (4)** : aucune ne remplace une planche existante.

- RendezVousAucunAVenir, RendezVousAucunAVenirSombre (téléphone)
- RendezVousOrdinateurAucunAVenir, RendezVousOrdinateurAucunAVenirSombre (ordinateur)

**Modifiées (17)**, chacune remplace la planche de même nom du 17.12 :

- RendezVous, RendezVousSombre : la pastille de l'onglet passe de 1 à 2.
- RendezVousVide, RendezVousVideSombre : l'état caché est retiré, et le bouton ouvre la feuille d'ajout.
- 13 planches ordinateur dont le contenu sortait du cadre : la structure est réparée, le dessin ne change pas.
  - EnvoyeesOrdinateurAucuneOuverte et EnvoyeesOrdinateurVide ;
  - RendezVousOrdinateurAucunOuvert, RendezVousOrdinateurOuvert et RendezVousOrdinateurVide ;
  - CandidaturesOrdinateurEpinglee ;
  - toutes en clair et en sombre, plus CandidaturesOrdinateurStatut (clair seulement).

**Sur la toile** : les 17 planches modifiées y sont mises à jour. Les 4 nouvelles ne sont que dans ce paquet, parce que la toile est pleine (512 fichiers).

## 2. Planche par planche

### RendezVousAucunAVenir (téléphone, clair et sombre)

Il n'y a aucun rendez-vous à venir, mais des rendez-vous passés ou à noter.

- **Composants** : en-tête, recherche, onglets en pastilles, liste en pile, barre du bas.
- **Ce qui change par rapport à RendezVous** :
  - la section « À venir » perd son compteur ;
  - elle ne contient plus qu'une ligne : « Aucun rendez-vous à venir », « jobA1 prépare ta feuille la veille. », et un bouton à contour « Ajouter » de 44 px de haut, dont le nom lu est « Ajouter un rendez-vous » ;
  - « À noter », « Passés » et « Carnet ORP » ne changent pas.
- **Ce qui disparaît** : le bloc « Derniers rendez-vous ORP » de l'app. Ce qui a été convenu s'ouvre depuis le rendez-vous, dans « Passés » ou le Carnet ORP. Sinon, la même information apparaîtrait deux fois.

### RendezVousOrdinateurAucunAVenir (ordinateur, clair et sombre)

C'est le même cas, construit à partir de RendezVousOrdinateurAucunOuvert.

- Dans la liste de gauche, « À venir » contient une seule ligne : « Aucun rendez-vous à venir », « jobA1 prépare ta feuille la veille. ».
- **Il n'y a pas de bouton dans la ligne** : « + Ajouter » est déjà en haut à droite de la page. Un deuxième bouton ferait la même action deux fois.
- Le panneau de droite reste « Choisis un rendez-vous ».

### RendezVous (téléphone, clair et sombre)

La pastille de l'onglet indiquait 1 alors que la section « À noter » compte 2 rendez-vous. Elle indique maintenant 2.

Règle de consignes-maquette.md §4 : la pastille de l'onglet Rendez-vous compte les rendez-vous à noter, et n'apparaît pas à 0.

### RendezVousVide (téléphone, clair et sombre)

C'est l'état « aucun rendez-vous du tout » : illustration, « Aucun rendez-vous », bouton bleu « Ajouter un rendez-vous ».

- **Retiré** : un second état caché dans la planche (la carte « Aucun rendez-vous à venir » seule). C'est lui que l'app avait repris.
- **Ajouté** : le bouton bleu ouvre la feuille d'ajout. Avant, il n'avait aucune action.

### Planches ordinateur réparées (13)

Défaut : dans le code des onglets cachés, une balise fermante en trop terminait la page avant la liste. Sur les onglets Envoyées et Rendez-vous, la liste et le détail sortaient donc sous le cadre de 900 px. Sur la toile, la page paraissait vide sous les onglets. Le défaut existait déjà dans le paquet du 16.11.

- **Correction** : la balise en trop est retirée. Rien d'autre ne change.
- **Vérification sur une planche témoin** : CandidaturesOrdinateurB, dont le contenu ne sortait pas du cadre, a été capturée avec et sans la correction. Les deux images sont identiques au pixel près.

### États couverts

| État | Planche |
|---|---|
| Chargé | RendezVous, RendezVousOrdinateurOuvert et RendezVousOrdinateurAucunOuvert |
| Aucun rendez-vous à venir | RendezVousAucunAVenir et RendezVousOrdinateurAucunAVenir |
| Vide | RendezVousVide et RendezVousOrdinateurVide |

Chargement, erreur et texte long ne changent pas.

## 3. Contrôle (script controle.py, 18.12.2026, 14 h 32, 21 planches)

| Contrôle | Planches en écart | Occurrences |
|---|---|---|
| couleur hors jeton | 20 | 746 |
| espacement hors grille | 21 | 2789 |
| rayon hors jeton | 21 | 1074 |
| taille hors échelle | 17 | 65 |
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

**Lecture des écarts de jetons, de grille, de rayons et de tailles** : ce sont ceux des planches existantes. Ils attendent le paquet 3.

**Nouvelles planches comparées à leur planche de départ** :

| Planche | Valeur nouvelle |
|---|---|
| RendezVousAucunAVenir (clair et sombre) | aucune |
| RendezVousOrdinateurAucunAVenir | #ECE8DF |
| RendezVousOrdinateurAucunAVenirSombre | #25201B |

Ces deux couleurs ne sont pas nouvelles dans le dessin : c'est le fond des onglets non choisis, déjà affiché. Le script ne la voyait pas, parce qu'elle était écrite dans une variable du modèle.

La nouvelle ligne n'utilise que des jetons :

| Élément | Jeton |
|---|---|
| Titre | --text |
| Phrase | --text-secondary |
| Contour du bouton | --action |
| Texte du bouton | --primary-text |

**Contrôle à l'œil** : 21 captures relues (alignements, actions en double, espacements).

## 4. Questions (chacune avec ma recommandation)

1. **Pastille de l'onglet Rendez-vous sur ordinateur.**
   - Le constat : les planches RendezVousOrdinateur* n'ont pas de pastille, alors que « À noter » contient 1 rendez-vous. CandidaturesOrdinateurEpinglee en a une.
   - Ma recommandation : appliquer la règle de §4 sur ordinateur aussi, puisque c'est de la logique. Je corrige ces planches dans le paquet des planches ordinateur du tri et des filtres.
2. **Fond des onglets non choisis sur ordinateur** (#ECE8DF, #25201B).
   - Ma recommandation : le remplacer par --chip-soft (#F1EFE9, #2C2722) dans le paquet 3.
