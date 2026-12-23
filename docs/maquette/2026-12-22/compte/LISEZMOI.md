# Téléphone : la page Compte, une carte par groupe avec entête (22.12.2026, 19:45)

Remplace les planches téléphone Compte et CompteSombre de la toile, et le paquet cartes-entete_compte de 19:20. Ordinateur non concerné.

Ce qui change : la décision de Kevin du 22.12 (fichier `decisions/2026-12-22-1526-cartes-entete-telephone.md`, à copier tel quel dans docs/decisions/), appliquée à Compte à sa demande (18:34). Les groupes et les lignes sont ceux de l'app (frontend/src/views/AccountView.vue sur main du 22.12) : Ton parcours, Préférences, Recherche et outils, Confidentialité et aide, puis Se déconnecter. La zone du haut (logo, titre, image de profil, nom, lien vers le profil) reste celle de la toile ; elle est allongée de 28 px pour que la première carte la recouvre sans couper l'image de profil. `avant-apres.png` compare la toile et la nouvelle page.

- Écran : Compte, téléphone ; route : `/compte`.

## Pour Code

- Construire la page à neuf dans frontend/src/pages/ d'après ces planches (méthode « construire à neuf, puis remplacer » du 22.12), puis remplacer l'ancienne. Ne pas corriger l'ancienne page.
- Entête collé : `position: sticky; top: 0` sur chaque carte de groupe, dans la zone qui défile (`main`). La dernière carte prend la hauteur restante (`flex: 1 0 auto`) pour que le fond de carte aille jusqu'en bas.
- Replier : le bouton de l'entête garde `aria-expanded` et `aria-controls` ; le corps replié est `hidden`. Les planches contiennent un petit script de démonstration (`data-bandes`), à remplacer par le code de l'app.
- Appui : sur iPhone, Safari n'applique l'état d'appui que si un écouteur `touchstart` est posé sur la ligne ou un parent. Afficher le voile après 80 ms et l'annuler si le doigt bouge (défilement). Respecter « réduire les animations » : rien d'autre que le voile.
- Valeurs nouvelles proposées comme jetons (Kevin à valider) : --pressed (rgba(36,69,194,.08) / rgba(125,149,255,.14)), --band-radius 32 (déjà utilisé par l'Accueil, hors jetons), --card-muted #F6F6F6 (cartes en clair), --line-muted #E2E2DF, --rail #EDEDEB, --card-peach #F9F1EC / #2A211B, --card-blue #F0F2F9 / #1F2436, et --bg #FFFFFF en clair.
- Captures de conformité : 390×844, clair et sombre, comme d'habitude ; aucune donnée réelle dans le code, les tests ou les captures.

## Fonctions de l'app gardées

- Toutes les lignes de main, dans le même ordre, avec leur valeur à droite (jours restants, formations en cours, nombre de CV et lettres, Apparence, Formule) et leur icône de couleur.
- Collecter maintenant : une action, pas une page, donc sans chevron (« En cours… » à droite pendant la relève, comme dans l'app).
- Se déconnecter : dernière ligne de la dernière carte, en --danger, après un trait, sans chevron.
- Administration (réservée aux administrateurs) et le choix du profil d'essai ne sont pas dessinés : les garder tels quels, au même style que les autres lignes.
- Aucune fonction retirée.

## Libellés (règle du 21.12 : jamais « Mon, Ma, Mes »)

- « Mon parcours » devient « Ton parcours ».
- « Mon profil et mon CV » devient « Ton profil et ton CV ».
- « Mes données » devient « Tes données ».

## Planches

Nouvelles (4), remplacent Compte et CompteSombre de la toile :

| Clair | Sombre | Ce que la planche montre |
|---|---|---|
| Compte | CompteSombre | Haut de la page : zone du profil, puis Ton parcours et Préférences |
| CompteDefilee | CompteDefileeSombre | Page défilée : l'entête « Recherche et outils » reste collé en haut |

## Contrôle

Script controle.py lancé le 22.12.2026 à 19:10 sur les 4 planches :

| Contrôle | Planches en écart | Occurrences |
|---|---|---|
| couleur hors jeton | 2 | 18 |
| espacement hors grille | 4 | 24 |
| rayon hors jeton | 4 | 52 |
| taille hors échelle | 0 | 0 |
| tiret cadratin | 0 | 0 |
| contraste | 0 | 0 |
| cible téléphone | 0 | 0 |
| sans nom lu | 0 | 0 |
| police | 0 | 0 |
| texte sous 12 px | 0 | 0 |
| débordement | 0 | 0 |
| texte sombre sur fond sombre | 0 | 0 |
| fond clair en sombre | 0 | 0 |

Détail des écarts statiques : 32 px (32), 10 px (12), #E2E2DF (8), 22 px (8), #CFCBC1 (4), #EFECE5 (4), 18.5 px (4), 17 px (4), -30 px (4), 26 px (4), 6 px (4), 28 px (4), #F6F6F6 (2). Viennent de ce changement : le rayon de 32 px des cartes et les couleurs du point 11, proposés comme jetons. #CFCBC1 et #EFECE5 (barre du bas en clair), 22, 26 et 6 px, 10, 17, 18,5 et -30 px viennent de la zone du haut et de la barre du bas reprises de la toile. Contraste, cibles, noms lus, débordement : 0 écart.
Contrôle à l'œil : les 4 captures relues en taille réelle, plus le placement mesuré (titres des lignes à x 58, trait en retrait à partir de x 58, valeur et chevron alignés à droite).

## Questions

1. Icônes de couleur devant les lignes : la règle du 22.12 retire les icônes décoratives devant les lignes ; je les ai gardées ici parce que dans une liste de réglages elles servent à retrouver une ligne d'un coup d'œil (c'est le modèle des Réglages d'Apple), et qu'elles sont dans l'app. Je recommande de les garder sur Compte seulement.
2. Replier un groupe : je n'ai pas mis de chevron pour replier les groupes de Compte, il n'y a rien à cacher dans une page de réglages. Je recommande de rester ainsi.
3. Barre du bas en clair : elle garde les couleurs beiges de la toile (#CFCBC1, #EFECE5). Je recommande de la passer aux neutres dans le paquet à part prévu pour l'Accueil et l'ordinateur.
