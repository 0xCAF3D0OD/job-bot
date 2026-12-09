# Conformité des Notifications (audit D0b, zone 10)

Suite de conformite-connexion-d0b.md (PR #1121). Même format et même méthode : la planche la plus récente à gauche, l'app à droite, le clair en haut, le sombre en bas. Démo locale sur `main` au commit `202d780`.

3 écrans, 4 planches : Notifications (paquet « soir » du 1.12) et NotificationsSombre (18.11) pour le téléphone ; NotificationsOrdinateur et NotificationsOrdinateurVide (18.11), sans planche sombre, pour l'ordinateur. L'app est capturée en sombre quand même.

La cloche du menu (liste courte sous l'icône) a été comparée en D0a avec l'Accueil. Les réglages des notifications sont dans la zone 6 (question 5 de conformite-profil-d0b.md).

Méthode propre à cette zone :
- `/api/inbox` est fixé avec les sept notifications de la planche (quatre non lues aujourd'hui et hier, trois lues le 30 octobre). La démo n'en a que deux.
- **Tout est lu** : les mêmes notifications, toutes lues, puis le filtre « Non lues ».

| # | Écran | Planche | Planche du | Taille | Classement |
|---|---|---|---|---|---|
| 1 | Notifications | Notifications | 1.12 (soir) | 390 | écarts mineurs |
| 2 | Toutes les notifications | NotificationsOrdinateur | 18.11 | 1440 | écarts mineurs |
| 3 | Tout est lu | NotificationsOrdinateurVide | 18.11 | 1440 | à refaire |

Total : 0 conforme, 2 avec écarts mineurs, 1 à refaire, aucune question.

**À refaire, en résumé**
- **Tout est lu, ordinateur** (n° 3) : la planche dessine le Sourire (personnage de 140 px), le titre « Tout est lu » en gras, une pastille avec cloche « Offres et rappels ORP arrivent ici » et « Voir toutes les notifications » en bouton à contour arrondi ; « Tout marquer comme lu » n'y est pas. L'app montre l'arche avec le logo (fin de l'animation de la cloche), un titre plus petit, la phrase en texte simple, un bouton rectangulaire étroit, et « Tout marquer comme lu » grisé. Le commentaire du code dit que NotificationsOrdinateur ne dessine pas cet état : la planche NotificationsOrdinateurVide (15.11, reprise le 18.11) le dessine.

Aucune nouvelle question de maquette dans cette zone.

### 1. Notifications (390) · écarts mineurs
![Notifications](maquette/2026-12-09/conformite/d0b-notifications/nt-1.png)
- En-tête, « Tout lire », filtres « Toutes » et « Non lues (4) », groupes « Aujourd'hui », « Hier », « Plus tôt », cartes sur deux lignes (titre ; message · heure), fond bleu doux et point bleu pour les non lues, chevron, « Choisir mes notifications ». Sombre conforme.
- « Bilan de la semaine » : flèche en diagonale au lieu de la courbe en zigzag de la planche (icône « trend »).

### 2. Toutes les notifications (1440) · écarts mineurs
![Notifications ordinateur](maquette/2026-12-09/conformite/d0b-notifications/no-1.png)
- Titre, filtres, « Tout marquer comme lu », groupes, une carte par groupe avec des lignes séparées par un trait.
- Lignes sur deux lignes avec l'action à droite (« Voir les offres › », « Compléter › », « Relancer › ») au lieu du message sur deux lignes, de l'heure en haut à droite et de l'action en dessous : voulu, docs/decisions/2026-12-01-1700-notifications-deux-lignes.md.
- Fond beige plus foncé sous le contenu et titre 10 px plus bas : même écart que Mon profil (zone 6).
- Pied de page « Protection des données · Conditions d'utilisation · Accessibilité · À propos » absent de la planche : voulu (liens légaux sur ordinateur, décision du 2.12).
- Groupe « Plus tôt » au lieu de « Cette semaine » : regroupement par date des données fixées (30 octobre), cohérent.

### 3. Tout est lu (1440) · à refaire
![Tout est lu](maquette/2026-12-09/conformite/d0b-notifications/no-vide.png)
- Voir le résumé plus haut.
