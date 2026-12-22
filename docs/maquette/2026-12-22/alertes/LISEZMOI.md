# Téléphone : Alertes e-mail redessinée au nouveau style (22.12.2026, 19:45)

Version de 19:45 : remplace les zips de 19:20, 18:50, 18:40, 18:15 (entête aligné sur Notifications : 64 px, retour 48 px, titre 22 px, point 13 de la décision), 17:25, 17:15, 17:05 et de 16:20 (cartes gris plus clair #F6F6F6 à 19:45 ; fond blanc et cartes gris clair, teinte « À faire » plus légère, points 7 et 11 de la décision), qui remplaçait ceux de 15:40 et 15:50 (icônes décoratives retirées ; étiquette « LINUX » retirée de Créer une alerte ; phrases d'aide évidentes retirées, voir le point 9 de la décision).

Remplace les planches téléphone AlertesTel, AlertesTelCriteres, AlertesTelNePlusSuivre, AlertesVide, AlertesConfirmer et AlertesRecues (et leurs versions sombres) de la toile. Ordinateur non concerné.

Décisions appliquées : une carte par groupe avec entête collé en haut (fichier `decisions/2026-12-22-1526-cartes-entete-telephone.md`), une ligne par recherche sur la page principale, le détail des sites sur une page à part (divulgation progressive, Nielsen Norman Group ; navigation hiérarchique, Apple), « À faire » en teinte pêche très légère, fond blanc et cartes gris clair. `avant-apres.png` compare l'ancienne page et la nouvelle.

- Écran : Alertes e-mail, téléphone ; routes : `/candidatures/alertes` et `/candidatures/alertes/recues`. Détail d'une recherche : nouvelle page (voir question 1).
- Planches en HTML simple (`planches/*.html`), une par état, qui s'ouvrent seules dans un navigateur ; `captures/` a le rendu à 390×844.

## Pour Code

- Construire la page à neuf dans frontend/src/pages/ d'après ces planches (méthode « construire à neuf, puis remplacer » du 22.12), puis remplacer l'ancienne. Ne pas corriger l'ancienne page.
- Entête collé : `position: sticky; top: 0` sur chaque carte de groupe, dans la zone qui défile (`main`). La dernière carte prend la hauteur restante (`flex: 1 0 auto`) pour que le fond de carte aille jusqu'en bas.
- Replier : le bouton de l'entête garde `aria-expanded` et `aria-controls` ; le corps replié est `hidden`. Les planches contiennent un petit script de démonstration (`data-bandes`), à remplacer par le code de l'app.
- Appui : sur iPhone, Safari n'applique l'état d'appui que si un écouteur `touchstart` est posé sur la ligne ou un parent. Afficher le voile après 80 ms et l'annuler si le doigt bouge (défilement). Respecter « réduire les animations » : rien d'autre que le voile.
- Valeurs nouvelles proposées comme jetons (Kevin à valider) : --pressed (rgba(36,69,194,.08) / rgba(125,149,255,.14)), --band-radius 32 (déjà utilisé par l'Accueil, hors jetons), --card-muted #F6F6F6 (cartes en clair), --line-muted #E2E2DF, --rail #EDEDEB, --card-peach #F9F1EC / #2A211B, --card-blue #F0F2F9 / #1F2436, et --bg #FFFFFF en clair.
- Captures de conformité : 390×844, clair et sombre, comme d'habitude ; aucune donnée réelle dans le code, les tests ou les captures.

## Fonctions de l'app gardées (comparées au code de main du 22.12)

- Groupes À confirmer, À vérifier, Actives, À créer : regroupés en une ligne par recherche, avec un seul état (« À confirmer », « Rien depuis 21 jours », « À créer », « Reçue hier ») ; le détail par site est sur la page de la recherche.
- « Tes critères ont changé », Mettre à jour : carte dans « À faire » (AlertesCriteres).
- Ajouter une recherche : bouton « + » de l'en-tête ; mots, lieu, case « Toute la Suisse », taux d'activité (AlertesAjouter).
- Créer une alerte guidée site par site (liens par lieu, adresse copiée, « J'ai créé l'alerte », « Plus tard ») et « C'est prêt » (AlertesCreer, AlertesPret).
- Ne plus suivre (en pause, Mises de côté, Reprendre, Annuler) et Supprimer avec confirmation (AlertesRechercheMenu, AlertesNePlusSuivre, AlertesSupprimer).
- Par site : voir les offres de l'alerte, modifier sur le site, états « Pas encore créée », « En attente du premier envoi », « Rien depuis » (AlertesRecherche, AlertesSite).
- Ton adresse, Copier ; Transférer tes alertes existantes (Gmail, Outlook) : entrée gardée, le parcours de transfert reste celui de l'app (pas redessiné).
- Codes de vérification, lien de confirmation, alertes reçues, « Pas pu être lu » (AlertesRecues).
- Aucune fonction retirée.

## Planches

Nouvelles (34) :

| Clair | Sombre | Ce que la planche montre |
|---|---|---|
| Alertes | AlertesSombre | Page chargée : à faire, adresse, recherches |
| AlertesDefilee | AlertesDefileeSombre | Page défilée jusqu’en bas : mises de côté, reçu par jobA1 |
| AlertesCriteres | AlertesCriteresSombre | Critères du profil changés : à mettre à jour |
| AlertesSansAFaire | AlertesSansAFaireSombre | Tout est à jour : pas de groupe À faire |
| AlertesTexteLong | AlertesTexteLongSombre | Textes longs : coupés sur une ligne, les cartes ne grandissent pas |
| AlertesChargement | AlertesChargementSombre | Chargement : piles en attente, aucune donnée affichée |
| AlertesErreur | AlertesErreurSombre | Erreur de chargement : encadré avec Réessayer |
| AlertesVide | AlertesVideSombre | Aucune recherche suivie |
| AlertesNePlusSuivre | AlertesNePlusSuivreSombre | Après « Ne plus suivre » : Linux passe dans Mises de côté, Annuler possible |
| AlertesRecherche | AlertesRechercheSombre | Détail d’une recherche : un site par carte |
| AlertesRechercheMenu | AlertesRechercheMenuSombre | Menu « ··· » de la recherche |
| AlertesSupprimer | AlertesSupprimerSombre | Confirmation avant de supprimer |
| AlertesSite | AlertesSiteSombre | Un site touché dans le détail |
| AlertesAjouter | AlertesAjouterSombre | Ajouter une recherche |
| AlertesCreer | AlertesCreerSombre | Créer une alerte, guidé site par site |
| AlertesPret | AlertesPretSombre | Alertes créées sur tous les sites |
| AlertesRecues | AlertesRecuesSombre | E-mails reçus par jobA1, codes et liens à ouvrir |

## Contrôle

Script controle.py lancé le 22.12.2026 à 19:40 sur les 34 planches :

| Contrôle | Planches en écart | Occurrences |
|---|---|---|
| couleur hors jeton | 21 | 130 |
| espacement hors grille | 32 | 56 |
| rayon hors jeton | 32 | 198 |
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

Détail des écarts statiques : 32 px (176), #E2E2DF (53), #F6F6F6 (41), -30 px (22), 10 px (22), 28 px (22), #EDEDEB (22), -6 px (12), #F9F1EC (7), #2A211B (7). Le rayon de 32 px des cartes (valeur de l'Accueil) et les couleurs des points 7 et 11 sont proposés comme jetons ; -30 px, 10 px et 28 px viennent de la barre du bas reprise telle quelle. Contrôle du rendu (contrastes, cibles, noms lus, police, débordement, sombre) : 0 écart.
Contrôle à l'œil : les 34 captures relues sur des planches contact, plus les écrans principaux en taille réelle.

## Questions

1. Détail d'une recherche : c'est une nouvelle page, donc un changement de parcours (route `/candidatures/alertes/:recherche`), que Code annonce avant de coder. Je recommande la page plutôt qu'une feuille du bas : elle contient 4 sites et leurs actions.
2. Transfert des alertes existantes : je recommande de garder le parcours actuel de l'app et de le redessiner dans un second temps.
3. Jetons proposés (--pressed, --band-radius 32, --card-muted, --line-muted, --rail, --card-peach, --card-blue, --bg blanc) : à valider tels quels.
