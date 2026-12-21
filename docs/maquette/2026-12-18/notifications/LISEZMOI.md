# Paquet du 18.12.2026 : Notifications en pile, glisser pour archiver

Téléphone seulement. Ce paquet remplace celui du même jour nommé « notifications-glisser ».

Décisions de Kevin du 18.12 :

- **16 h 36** : glisser archive directement, sans bande beige.
- **16 h 48** : les notifications passent en pile, avec des onglets, comme les listes.
- **16 h 55** : une non lue se signale par un bord fin et bleu.
- **16 h 58** : l'en-tête est adapté.

Écran : Notifications, route /notifications, sous-page, en clair et en sombre.

Dossiers :

- `planches/` : 12 planches et `support.js`. Les onglets se replient en touchant (même moteur que les listes).
- `captures/` : une image par planche, 390 × 844.
- `animations/notifications_glisser_archiver.mp4` : le geste complet, filmé depuis la planche.

Données fictives.

## 1. Liste en tête

**Modifiées (2)** : Notifications et NotificationsSombre remplacent les planches du 17.12.

**Nouvelles (10)**, chacune en clair et en sombre :

| Planche | État |
|---|---|
| NotificationsNonLues | onglet « Non lues » |
| NotificationsGlisser | glissement en cours |
| NotificationsArchivee | notification archivée, avec le bandeau |
| NotificationsVide | « Non lues » sans aucune notification non lue |
| NotificationsRelances | page d'un groupe |

**Sur la toile** : Notifications et NotificationsSombre sont mises à jour. Les 10 nouvelles ne sont que dans ce paquet, parce que la toile est pleine.

**Contredite, à refaire** : NotificationsConfirmer(+Sombre), du paquet confirmations du 18.12, garde l'ancien en-tête et les cartes groupées. Je la refais dans le prochain paquet. D'ici là, seule sa confirmation sur place fait foi, pas son décor.

## 2. Ce qui change

**En-tête**

- La flèche de retour et le titre « Notifications » ne changent pas (sous-page).
- « Tout marquer comme lu » devient « Tout marquer lu », toujours en lien bleu en haut à droite. Quand il n'y a rien à marquer, il est grisé.
- « Toutes » et « Non lues » deviennent la barre d'onglets de l'app, la même que Offres / Envoyées / Rendez-vous : fond --surface-muted, onglet choisi en blanc, zone de toucher de 44 px.
- Le nombre de non lues est une pastille bleue, comme sur l'onglet Offres, et il disparaît à 0.

**Liste en pile**

- Chaque notification est sa propre feuille, empilée comme les offres et les candidatures.
- Les jours (Aujourd'hui, Hier, Plus tôt) sont les onglets repliables des listes, avec le même composant et la même animation. Tout est déplié à l'ouverture.
- « Choisir mes notifications » ferme la pile en bas.

**Non lue**

- Le bord du haut de la feuille devient bleu et fin : 1,5 px, #2445C2 en clair, #7D95FF en sombre, au lieu du trait gris.
- Le fond reste bleuté et le titre en gras.
- Les lecteurs d'écran annoncent « Non lue ».
- La barre bleue à gauche disparaît.

**Groupes « Relances » et « Nouvelles offres »**

- Leur feuille a un chevron vers la droite.
- La toucher ouvre une page (NotificationsRelances), au lieu de la déplier sur place. Il n'y a donc qu'un niveau de repli, celui des onglets.
- Dans la page, chaque relance ouvre Envoyées.

**Glisser pour archiver**

- Pendant le glissement, une bande foncée apparaît derrière la ligne, avec l'icône d'archive et « Archiver » : #1B1F2A et blanc en clair, #171411 et #F3EEE6 en sombre. Elle a la hauteur exacte de la ligne, à l'intérieur de la feuille. Ce n'est pas un bouton.
- Au-delà de 40 % de la largeur, au lâcher :
  1. la ligne sort en 220 ms ;
  2. la bande s'efface ;
  3. la place se referme en 300 ms, avec la courbe cubic-bezier(.2, 0, 0, 1) ;
  4. le bandeau « Notification archivée · Annuler » reste 6 s ;
  5. la pastille « Non lues » se met à jour.
- En dessous de 40 %, la ligne revient à sa place.
- Équivalent sans geste : « ⋯ » puis « Archiver ».
- Mouvement réduit : un fondu de 150 ms.

**Indice du geste** : à la première visite, la première ligne se décale de 44 px et montre le bord foncé avec l'icône, puis revient.

**Vide** : illustration, « Tout est lu », pastille « Offres et rappels ORP arrivent ici », bouton « Voir toutes les notifications ». Pas de pile.

## 3. Contrôle (script controle.py, 18.12.2026, 17 h 09, 12 planches)

| Contrôle | Planches en écart | Occurrences |
|---|---|---|
| couleur hors jeton | 10 | 58 |
| espacement hors grille | 12 | 118 |
| rayon hors jeton | 12 | 170 |
| taille hors échelle | 0 | 0 |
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

**Corrigé grâce au premier passage**

- La barre d'onglets mesurait 40 px de haut. Une zone de toucher de 44 px est ajoutée, la même que sur les listes.
- Le lien grisé en sombre utilisait #8E877D, qui n'est pas un jeton. Il prend #ABA398.

**Corrigé après la remarque de Kevin (17 h 07)**

- La ligne glissée portait une ombre vers la droite. Elle faisait une bande floue à la limite avec la bande « Archiver ». L'ombre est retirée : la limite est nette.
- La ligne était rentrée de 4 px dans la feuille, et la bande foncée dépassait déjà sur le bord droit au repos. La ligne prend maintenant toute la largeur, avec le texte toujours à 20 px du bord.
- La bande suit l'arrondi de la feuille en haut au lieu d'avoir un coin carré.
- Le film est refait image par image, en haute définition.

**Lecture des écarts** : aucune valeur n'est nouvelle par rapport aux planches du 17.12 et aux paquets du jour.

**Contrôle à l'œil** : 12 captures et le film, relu image par image.

## 4. Questions (chacune avec ma recommandation)

1. **Seuil de 40 %** pour archiver. Ma recommandation : le même que pour écarter une offre.
2. **Ordinateur** : la liste ordinateur garde sa mise en page, puisque le glissement n'existe pas à la souris. En revanche, le regroupement en page des « Relances » est de la logique, donc il s'applique aussi à l'ordinateur. Ma recommandation : je le reprends dans le paquet ordinateur.
3. **NotificationsConfirmer** à refaire avec le nouvel en-tête. Ma recommandation : dans le prochain paquet, avec « Modifier les informations » et EnvoyeesStatut.
