# Téléphone : la page Rendez-vous, une carte par groupe avec entête (22.12.2026, 19:45)

Remplace les paquets jobA1_maquette_2026-12-22_cartes-entete_rendezvous-telephone de 19:20, 18:50, 18:40, 18:15, 17:25, 17:15, 17:05 et 16:20 et le paquet jobA1_maquette_2026-12-22_rendezvous-telephone du matin. Ne plus utiliser les anciens.

Ce qui change : la décision de Kevin du 22.12 (fichier `decisions/2026-12-22-1526-cartes-entete-telephone.md`, à copier tel quel dans docs/decisions/). Textes, données, icônes et comportements des lignes sont ceux du paquet du matin ; seuls changent la mise en page des groupes et des lignes, le fond blanc et les cartes grises. `avant-apres.png` montre l'écran principal en clair et en sombre.

- Écran : Rendez-vous, téléphone ; route : `/candidatures (onglet Rendez-vous)`. Ordinateur non concerné.

## Pour Code

- Construire la page à neuf dans frontend/src/pages/ d'après ces planches (méthode « construire à neuf, puis remplacer » du 22.12), puis remplacer l'ancienne. Ne pas corriger l'ancienne page.
- Entête collé : `position: sticky; top: 0` sur chaque carte de groupe, dans la zone qui défile (`main`). La dernière carte prend la hauteur restante (`flex: 1 0 auto`) pour que le fond de carte aille jusqu'en bas.
- Replier : le bouton de l'entête garde `aria-expanded` et `aria-controls` ; le corps replié est `hidden`. Les planches contiennent un petit script de démonstration (`data-bandes`), à remplacer par le code de l'app.
- Appui : sur iPhone, Safari n'applique l'état d'appui que si un écouteur `touchstart` est posé sur la ligne ou un parent. Afficher le voile après 80 ms et l'annuler si le doigt bouge (défilement). Respecter « réduire les animations » : rien d'autre que le voile.
- Valeurs nouvelles proposées comme jetons (Kevin à valider) : --pressed (rgba(36,69,194,.08) / rgba(125,149,255,.14)), --band-radius 32 (déjà utilisé par l'Accueil, hors jetons), --card-muted #F6F6F6 (cartes en clair), --line-muted #E2E2DF, --rail #EDEDEB, --card-peach #F9F1EC / #2A211B, --card-blue #F0F2F9 / #1F2436, et --bg #FFFFFF en clair.
- Captures de conformité : 390×844, clair et sombre, comme d'habitude ; aucune donnée réelle dans le code, les tests ou les captures.

## Planches

Liste : planches nouvelles, modifiées (avec ce qui change), remplacées.

- Nouvelles (0) : aucune.
- Modifiées (9) : RendezVous, RendezVousAucunAVenir, RendezVousAucunAVenirSombre, RendezVousFeuilleV2, RendezVousRepliee, RendezVousReplieeSombre, RendezVousSombre, RendezVousVide, RendezVousVideSombre. Ce qui change : fond blanc et cartes gris clair, groupes en cartes avec entête de 22 px, entête collé en haut, traits en retrait, chevron sur les lignes qui ouvrent une page, teinte très légère des groupes à agir ou à rendez-vous, tuiles blanches, et les corrections « signes IA » du point 9 de la décision (logos, pastilles, virgules, tailles).
- Ajout de 19:40 sur RendezVousAucunAVenir et sa version sombre (point 14 de la décision) : le dernier rendez-vous ORP passé et son objectif sont une ligne du groupe Passés, au-dessus de Carnet ORP ; Carnet ORP a sa valeur et son chevron à droite et un trait en retrait, comme les autres lignes.
- Inchangées, remises pour que le paquet soit complet (1) : RendezVousFeuilleV2Sombre.
- Remplacées : toutes les planches de même nom du paquet du matin.

Ce que chaque planche montre (inchangé depuis le matin) :

| Clair | Sombre | Ce que la planche montre |
|---|---|---|
| RendezVous | RendezVousSombre | Candidatures, rendez-vous, en pile (17.12 soir) |
| RendezVousAucunAVenir | RendezVousAucunAVenirSombre | Rendez-vous, aucun à venir (18.12) |
| RendezVousRepliee | RendezVousReplieeSombre | Rendez-vous, sections repliées (18.12) |
| RendezVousVide | RendezVousVideSombre | Rendez-vous, aucun |
| RendezVousFeuilleV2 | RendezVousFeuilleV2Sombre | Veille de rendez-vous |

## Contrôle

Script controle.py lancé le 22.12.2026 à 19:40 sur les 10 planches de ce paquet (résultats après) :

| Contrôle | Planches en écart | Occurrences |
|---|---|---|
| couleur hors jeton | 10 | 95 |
| espacement hors grille | 8 | 134 |
| rayon hors jeton | 10 | 102 |
| taille hors échelle | 2 | 2 |
| tiret cadratin | 0 | 0 |
| contraste | 0 | 0 |
| cible téléphone | 2 | 98 |
| sans nom lu | 0 | 0 |
| police | 0 | 0 |
| texte sous 12 px | 0 | 0 |
| débordement | 2 | 2 |
| texte sombre sur fond sombre | 0 | 0 |
| fond clair en sombre | 0 | 0 |

Détail des écarts statiques : 6 px (56), #E2E2DF (38), 32 px (36), 14 px (26), 10 px (26), 22 px (18), 26 px (16), 14.5 px (16), 28 px (12), #F0F2F9 (10), #F9F1EC (10), -30 px (8), 17 px (8), #EDEDEB (7), #F6F6F6 (6), 14 px (6), 6 px (6), #7FD3A6 (4), #3A5BD9 (3), #1F2436 (3), #2A211B (3), #D6CFC4 (3), #1F7A4D (2), #C9C5BA (2), -10 px (2), 24 px (2), #7A7268 (2), #FCEDE4 (1), #2E221B (1). Viennent de ce changement : le rayon de 32 px des cartes (même valeur que l'Accueil) et les couleurs du point 11 et du point 7, proposées comme jetons. Les autres valeurs (6, 10, 14, -30 px, 28 px de la barre du bas, etc.) étaient déjà dans le paquet du matin.
Contraste : 0 écart, en clair et en sombre, teintes comprises. Contrôle du rendu : les seuls écarts sont sur RendezVousVide et sa version sombre (feuille « Prochain rendez-vous » : capsules de date de 34 px au lieu de 44, une capsule qui déborde, une taille de texte hors échelle). Ils étaient déjà dans le paquet du matin, à la même valeur ; ce paquet ne touche pas cette feuille, voir les questions.
Contrôle à l'œil : les 10 captures relues sur des planches contact, en clair et en sombre, plus les écrans principaux en taille réelle.

## Questions

1. Jetons proposés (--pressed, --band-radius 32, --card-muted, --line-muted, --rail, --card-peach, --card-blue, --bg blanc) : je recommande de les valider tels quels.
2. Feuille « Prochain rendez-vous » (RendezVousVide) : ses capsules de date font 34 px de haut, sous la cible de 44 px. Je recommande de la corriger dans un paquet à part, avec sa planche ordinateur.
