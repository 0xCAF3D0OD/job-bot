# jobA1, maquette du 21.12.2026 (3) : suite des Notifications

Ce paquet répond aux deux demandes de Code : redessiner NotificationsConfirmer avec le nouvel en-tête, et dessiner les groupes de notifications sur ordinateur.
Il complète jobA1_maquette_2026-12-18_notifications (téléphone), qui reste la référence pour la liste, le glissement et l'indice du geste.

## En tête

**Nouvelles (2)**

| Planche | Écran | Route | Appareil | Thème |
|---|---|---|---|---|
| NotificationsOrdinateurRelances | Page d'un groupe (Relances) | /notifications/relances | Ordinateur | clair |
| NotificationsOrdinateurRelancesSombre | idem | idem | Ordinateur | sombre |

**Modifiées (10)**

| Planche | Appareil | Remplace | Ce qui change |
|---|---|---|---|
| NotificationsConfirmer (+Sombre) | Téléphone | planches du 18.12 (paquet confirmations) | Décor de Notifications du 18.12 (en-tête, onglets, pile). Encart de confirmation sous les onglets : « Annuler » à contour + « Tout marquer lu » bleu plein, au lieu de deux boutons à contour (« Tout marquer », « Garder »). Texte : 3 non lues, comme la pastille (avant : 14). |
| NotificationsVide (+Sombre) | Téléphone | planches du 18.12 | « Voir toutes les notifications » passe en bleu plein : un bouton à contour seul n'est pas permis. En sombre, le personnage a les bras et jambes éclaircis, comme les autres illustrations sombres. |
| NotificationsOrdinateur (+Sombre) | Ordinateur | planches du 13.11 et du 20.12 (sombre) | Voir ci-dessous. |
| NotificationsConfirmerOrdinateur (+Sombre) | Ordinateur | planches du 18.12 | Même page que NotificationsOrdinateur, avec l'encart de confirmation sous l'en-tête. L'ancien en-tête et l'ancienne liste sont retirés. |
| NotificationsOrdinateurVide (+Sombre, nouvelle en sombre) | Ordinateur | planche du 13.11 | Onglets, « Tout marquer lu » grisé, bouton bleu plein. |

**Remplacées** : aucune planche n'est archivée.

### Ordinateur : ce qui change sur Notifications

- « Toutes » / « Non lues » : la barre d'onglets de l'app, comme Offres / Envoyées / Rendez-vous. Fond --surface-muted, onglet choisi en blanc, pastille bleue du nombre de non lues. Les capsules bleu pâle disparaissent.
- « Tout marquer comme lu » devient « Tout marquer lu », comme au téléphone. Il est grisé quand il n'y a rien à marquer.
- Non lue : bord du haut bleu et fin (1,5 px, --action) au lieu du trait à gauche. Le fond reste bleuté et le titre en gras. C'est le même signe qu'au téléphone.
- Groupes « Relances » et « Nouvelles offres » : une ligne avec le nombre et un chevron vers la droite, qui ouvre la page du groupe. On ne déplie plus sur place, comme au téléphone (logique commune, décision du 18.12).
- Page Relances : lien « ‹ Notifications », titre, puis une carte avec une ligne par relance (icône, titre, date, chevron vers Envoyées). Titres sur une ligne avec points de suspension.
- Titre de page en 32 px (avant 34, hors échelle).
- La cloche de l'en-tête affiche 3, comme « Non lues » (avant « 9+ »).

## États

| État | Planche |
|---|---|
| Chargé | NotificationsOrdinateur, NotificationsOrdinateurRelances |
| Chargement, erreur | NotificationsOrdinateur (états du sélecteur de la planche, inchangés) |
| Vide | NotificationsOrdinateurVide, NotificationsVide |
| Confirmation | NotificationsConfirmer, NotificationsConfirmerOrdinateur |
| Texte long | Titres et sous-titres sur une ligne, coupés par des points de suspension (page Relances) |

## Toile

Elle est **pleine : 512 fichiers sur 512.** J'y ai mis les 10 planches qui y étaient déjà, NotificationsConfirmer (+Sombre) et NotificationsOrdinateurRelances (+Sombre).
NotificationsConfirmerOrdinateur (+Sombre) et NotificationsOrdinateurVide (+Sombre) ne sont que dans ce paquet.

## Contrôle chiffré

Contrôle du 21.12.2026 14:06, 12 planches, script controle.py (statique + rendu Chrome 390×844 / 1440×900, animations coupées).
| Contrôle | Planches en écart | Occurrences |
|---|---|---|
| couleur hors jeton | 12 | 94 |
| espacement hors grille | 12 | 596 |
| rayon hors jeton | 12 | 188 |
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

Lecture :
- 0 écart de contraste, de cible, de nom lu, de police, de taille de texte et de débordement, en clair et en sombre.
- Les écarts de jetons, de grille et de rayons viennent des planches de départ : pile du 18.12 au téléphone, liste du 13.11 sur ordinateur. Comparaison du résultat statique de chaque planche avec sa base : ce paquet n'ajoute aucun écart, il en retire (60 sur la page Relances, qui n'a plus l'ancienne liste).
- Captures relues à l'œil : les 12 planches.

## À transmettre à Code

```
Maquette, 21.12 (3) : suite des Notifications. Paquet jobA1_maquette_2026-12-21_notifications-suite.
Téléphone :
1. NotificationsConfirmer (+Sombre) : décor de Notifications du 18.12.
   - Encart de confirmation sous les onglets : titre « Tout marquer comme lu ? », texte « Tes N notifications non lues passent en lues. » (N = la pastille).
   - Boutons à droite : « Annuler » à contour, puis « Tout marquer lu » bleu plein.
2. NotificationsVide (+Sombre) : « Voir toutes les notifications » en bouton bleu plein.
Ordinateur :
3. Notifications :
   - barre d'onglets de l'app pour Toutes / Non lues (même composant qu'au téléphone, avec la pastille) ;
   - « Tout marquer lu » (grisé à 0) ;
   - non lue = bord du haut de la ligne de 1,5 px en --action (box-shadow inset), fond bleuté, titre en gras, aria « Non lue » ; pas de trait à gauche ;
   - groupes Relances / Nouvelles offres : une ligne avec le nombre et un chevron, qui ouvre la page du groupe, sans dépliage sur place ;
   - cloche : même nombre que « Non lues » ;
   - titre de page en 32 px.
4. Page de groupe (NotificationsOrdinateurRelances) :
   - lien « ‹ Notifications », titre, une carte avec une ligne par relance ;
   - chaque ligne ouvre Envoyées ;
   - texte sur une ligne avec points de suspension.
5. Confirmer et Vide sur ordinateur : planches NotificationsConfirmerOrdinateur et NotificationsOrdinateurVide.
Nouveau comportement sur ordinateur (page de groupe, route) : règle 2 du 14.11, annonce-le à Kevin en cinq lignes.
```

## Questions

1. La toile est pleine (512 sur 512). Pour la suite, j'archive les planches qui n'ont plus de rôle de référence ? **Recommandation : oui**, en commençant par celles qui restent « À vérifier » depuis le 20.12 et que Code confirme comme inutiles (Reglages, DemandeFinancement, Systeme), puis je fais une seconde toile pour les états secondaires si nécessaire.
2. Les Notifications ont des écarts de jetons anciens (pile du 18.12, liste du 13.11). Je les passe aux jetons dans un paquet à part, sur toutes les planches Notifications d'un coup, comme pour l'Assistant ? **Recommandation : oui**, après la page Aujourd'hui sur ordinateur.
