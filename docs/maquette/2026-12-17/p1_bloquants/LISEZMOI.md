# jobA1 · paquet 1 · bloquants · 17.12.2026

Référence de design : docs/consignes-maquette.md. Ce paquet corrige les 6 bloquants du contrôle de conformité du 17.12. 102 planches modifiées, aucune nouvelle, aucune retirée. Les planches de ce paquet remplacent celles du paquet « jobA1_maquette_2026-12-17_tout » (13 h 32) qui portent le même nom.

## Contrôle chiffré (règle 0)

Script : `controle/controle.py` (joint). Il a tourné sur les 494 planches de la toile, avant (paquet du 17.12, 13 h 32) et après ce paquet.
- Statique, sur le HTML : couleurs hors jetons (hors illustrations SVG), espacements hors grille de 4, rayons hors jetons, tailles de texte hors échelle, tiret cadratin, dates relatives.
- Rendu dans Chrome, en 390×844 ou 1440×900, animations coupées : contrastes (texte sous un voile de feuille exclu), cibles (44 px au téléphone, 24×24 sur ordinateur), éléments interactifs sans nom lu, police, texte sous 12 px, débordement, texte sombre sur fond sombre, fond clair en mode sombre (feuilles « papier » marquées data-papier exclues).

| Contrôle | Avant : planches / occurrences | Après : planches / occurrences |
|---|---|---|
| couleur hors jeton | 427 / 7445 | 426 / 7353 |
| espacement hors grille | 494 / 24463 | 494 / 24463 |
| rayon hors jeton | 482 / 10302 | 482 / 10302 |
| taille hors échelle | 348 / 1065 | 348 / 1065 |
| tiret cadratin | 0 / 0 | 0 / 0 |
| date relative | 0 / 0 | 0 / 0 |
| contraste | 34 / 37 | 14 / 15 |
| cible téléphone | 110 / 201 | 110 / 201 |
| cible ordinateur | 144 / 144 | 144 / 144 |
| sans nom lu | 10 / 10 | 0 / 0 |
| police | 0 / 0 | 0 / 0 |
| texte sous 12 px | 20 / 116 | 20 / 116 |
| débordement | 2 / 2 | 2 / 2 |
| texte sombre sur fond sombre | 0 / 0 | 0 / 0 |
| fond clair en sombre | 13 / 13 | 0 / 0 |

Lecture :
- Contrastes : il reste 15 écarts sur 14 planches, tous prévus au paquet 2 (« NC » de l’éventail, pastille « 1 » sur orange, étapes grises de chargement, « Terminer et effacer » à 4,50 arrondi).
- Couleurs, espacements, rayons, tailles, cibles : inchangés ici, c’est le travail des paquets 2 et 3.
- Fond clair en sombre : les 13 cas d’avant étaient 2 vraies erreurs (carte sous la feuille d’actions) et 11 feuilles papier (exception du 14.12), maintenant marquées.

Contrôle à l’œil, en plus du script : 13 planches, en clair et en sombre, comparées avant | après (dossier images/) : ActionsOffreSombre, BilanAccueilSombre, Candidatures, CandidaturesSombre, Notifications (liste, appui), NotificationsSombre, MaCandidatureCVSombre, MaCandidatureCVRechercheSombre, DemandeFinancement, OnboardingOrdinateurProfil, FeuilleNom, ReglagesOrdinateur. Les 89 autres planches ne changent que par une couleur de chiffre, un attribut ou un nom lu : contrôlées par le script seulement.

## Ce qui change

1. Carte d’offre sous la feuille d’actions, en sombre : fond --surface (#221E1A) au lieu de #FFFFFF. ActionsOffreSombre, ActionsOffreGardeeSombre. BilanAccueilSombre avait la même valeur dans une classe qui n’est pas affichée : corrigée, sans effet visible.
2. Carré « ? » d’une offre non notée : chiffre en --text-secondary (#596070 en clair, #ABA398 en sombre). Contraste mesuré : 6,30:1 sur carte claire, 6,64:1 sur carte sombre. 63 planches. Le pointillé reste --tile-dash.
3. Notifications au téléphone (Notifications, NotificationsSombre) :
   - chaque notification a un bouton « ⋯ » à droite (MoreMenu, 44×44, couleur --text-secondary, nom lu « Plus d’actions : » suivi du titre) qui ouvre la même feuille que l’appui long : Archiver, Marquer comme lu ;
   - le « ⋯ » prend la place du chevron › sur ces lignes (voir Écarts signalés, n° 1) ;
   - le glisser et l’appui long restent ;
   - indice de l’appui long : à la première visite, après l’écart de 44 px de la 1re ligne, un anneau de 48 px (3 px, --action) apparaît deux fois au centre de la ligne, comme une pression qui se pose (0,9 s chacune, à partir de 2,2 s). Caché en mouvement réduit, où le « ⋯ » suffit.
4. Interrupteurs : chacun a pour nom lu le libellé de sa ligne (ReglagesOrdinateur et variantes : Nouvelles offres, Relances, Objectif ORP ; OnboardingOrdinateurEtape2 : Je suis inscrit à l’ORP ; AdministrationOrdinateurInvitations : Accepter les demandes de compte). Les interrupteurs du téléphone avaient déjà un nom (aria-labelledby). 12 planches.
5. Données fictives : CV_Lea_Martin.pdf et Léa Martin deviennent CV_Camille_Exemple.pdf et Camille Exemple (OnboardingOrdinateurProfil, + Sombre) ; « Bonjour Madame Rochat, » devient « Bonjour [nom du conseiller], » (DemandeFinancement, 4 planches) ; « M. Favre » devient « M. Exemple » (FeuilleNom, + Sombre). Recherche faite sur toutes les planches : il ne reste aucun prénom suivi d’un nom autre que Camille Exemple, sauf le crédit de l’auteur sur À propos (question n° 1). OnboardingProfil et OnboardingProfilSombre (hors toile) sont corrigés aussi.
6. CV en sombre au téléphone (MaCandidatureCVSombre, …Pourquoi, …Recherche) : feuille blanche, texte #1B1F2A, copie exacte de la feuille de la planche claire. Les aperçus sur ordinateur étaient déjà blancs.
7. Attribut `data-papier="1"` sur la feuille de la lettre ou du CV en sombre (11 planches, aucun changement visible) : il dit au script que ce blanc est l’exception « papier ». Code peut l’ignorer.

## Planches

- Nouvelles : aucune.
- Retirées : aucune.
- Modifiées : 102, détail ci-dessous. Chacune remplace la planche du même nom du 17.12.2026 (13 h 32).

### AccueilAlerteCreee
- Écran : Téléphone · Accueil, alerte créée (fin des premiers pas)
- Route : / · Téléphone · clair
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AccueilAlerteCreee du 17.12.2026 (13 h 32)

### AccueilAlerteCreeeSombre
- Écran : Sombre · Accueil, alerte créée
- Route : / · Téléphone · sombre
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AccueilAlerteCreeeSombre du 17.12.2026 (13 h 32)

### AccueilCompteChange
- Écran : Téléphone · Accueil, compte changé dans un autre onglet
- Route : / · Téléphone · clair
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AccueilCompteChange du 17.12.2026 (13 h 32)

### AccueilCompteChangeSombre
- Écran : Sombre · Accueil, compte changé dans un autre onglet
- Route : / · Téléphone · sombre
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AccueilCompteChangeSombre du 17.12.2026 (13 h 32)

### AccueilJustificatif
- Écran : Téléphone · Accueil, rappel justificatifs (1 fois par jour)
- Route : / · Téléphone · clair
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AccueilJustificatif du 17.12.2026 (13 h 32)

### AccueilJustificatifSombre
- Écran : Sombre · Accueil, rappel justificatifs
- Route : / · Téléphone · sombre
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AccueilJustificatifSombre du 17.12.2026 (13 h 32)

### AccueilNouveau
- Écran : Téléphone · Accueil, nouveau compte, premiers pas 5 étapes + Google Emplois (v = pas, alerte, ferme, masque)
- Route : / · Téléphone · clair
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AccueilNouveau du 17.12.2026 (13 h 32)

### AccueilNouveauSombre
- Écran : Sombre · Accueil, nouveau compte sans offre
- Route : / · Téléphone · sombre
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AccueilNouveauSombre du 17.12.2026 (13 h 32)

### AccueilPremiereCandidature
- Écran : Téléphone · Accueil (bandes, offres à trier) · Première candidature notée
- Route : / · Téléphone · clair
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AccueilPremiereCandidature du 17.12.2026 (13 h 32)

### AccueilPremiereCandidatureSombre
- Écran : Sombre · Accueil · Première candidature notée
- Route : / · Téléphone · sombre
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AccueilPremiereCandidatureSombre du 17.12.2026 (13 h 32)

### AccueilReprendreAlerte
- Écran : Téléphone · Accueil, reprendre l’alerte après « Passer »
- Route : / · Téléphone · clair
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AccueilReprendreAlerte du 17.12.2026 (13 h 32)

### AccueilReprendreAlerteSombre
- Écran : Sombre · Accueil, reprendre l’alerte
- Route : / · Téléphone · sombre
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AccueilReprendreAlerteSombre du 17.12.2026 (13 h 32)

### AccueilV2
- Écran : Téléphone · Accueil (bandes, offres à trier)
- Route : / · Téléphone · clair
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AccueilV2 du 17.12.2026 (13 h 32)

### AccueilV2Sombre
- Écran : Sombre · Accueil
- Route : / · Téléphone · sombre
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AccueilV2Sombre du 17.12.2026 (13 h 32)

### ActionsOffreGardeeSombre
- Écran : Sombre · Actions sur une offre gardée
- Route : /candidatures/offres/:id (feuille d’actions) · Téléphone · sombre
- Composants : AppHeader, Card, BottomSheet, MoreMenu
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carte d’offre sous la feuille : fond #FFFFFF remplacé par --surface (#221E1A)
- Remplace ActionsOffreGardeeSombre du 17.12.2026 (13 h 32)

### ActionsOffreSombre
- Écran : Sombre · Actions sur une offre
- Route : /candidatures/offres/:id (feuille d’actions) · Téléphone · sombre
- Composants : AppHeader, Card, BottomSheet, MoreMenu
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carte d’offre sous la feuille : fond #FFFFFF remplacé par --surface (#221E1A)
- Remplace ActionsOffreSombre du 17.12.2026 (13 h 32)

### AdministrationOrdinateurInvitations
- Écran : Ordinateur · Administration, invitations
- Route : /administration · Ordinateur · clair
- Composants : AppHeader, GroupedList, SettingRow
- États : ceux du titre de la planche (inchangés)
- Ce qui change : interrupteurs : aria-label = libellé de la ligne (Accepter les demandes de compte)
- Remplace AdministrationOrdinateurInvitations du 17.12.2026 (13 h 32)

### AdministrationOrdinateurInvitationsSombre
- Écran : Sombre · Ordinateur · Administration, invitations
- Route : /administration · Ordinateur · sombre
- Composants : AppHeader, GroupedList, SettingRow
- États : ceux du titre de la planche (inchangés)
- Ce qui change : interrupteurs : aria-label = libellé de la ligne (Accepter les demandes de compte)
- Remplace AdministrationOrdinateurInvitationsSombre du 17.12.2026 (13 h 32)

### AjouterEntretienOrdinateur
- Écran : Ordinateur · Ajouter un entretien
- Route : /candidatures/rendez-vous-orp (ajouter) · Ordinateur · clair
- Composants : SidePanel, FormField, DateTimeField
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AjouterEntretienOrdinateur du 17.12.2026 (13 h 32)

### AjouterEntretienOrdinateurSombre
- Écran : Sombre · Ordinateur · Ajouter un entretien
- Route : /candidatures/rendez-vous-orp (ajouter) · Ordinateur · sombre
- Composants : SidePanel, FormField, DateTimeField
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AjouterEntretienOrdinateurSombre du 17.12.2026 (13 h 32)

### AjouterOffreTel
- Écran : Téléphone · Ajouter une offre
- Route : /ajouter-une-offre · Téléphone · clair
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AjouterOffreTel du 17.12.2026 (13 h 32)

### AjouterRechercheOrpTel
- Écran : Téléphone · Bilan ORP, ajouter une recherche
- Route : /bilan/orp (ajouter une recherche) · Téléphone · clair
- Composants : BottomSheet, FormField, DateField
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AjouterRechercheOrpTel du 17.12.2026 (13 h 32)

### AjouterRechercheOrpTelSombre
- Écran : Sombre · Bilan ORP, ajouter une recherche
- Route : /bilan/orp (ajouter une recherche) · Téléphone · sombre
- Composants : BottomSheet, FormField, DateField
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace AjouterRechercheOrpTelSombre du 17.12.2026 (13 h 32)

### BilanAccueilSombre
- Écran : Sombre · Bilan (feuilles)
- Route : /bilan · Téléphone · sombre
- Composants : AppHeader, Card, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carte d’offre sous la feuille : fond #FFFFFF remplacé par --surface (#221E1A) ; classe présente mais pas affichée sur cette planche, aucun effet visible
- Remplace BilanAccueilSombre du 17.12.2026 (13 h 32)

### Candidatures
- Écran : Téléphone · Candidatures, à traiter
- Route : /candidatures/offres · Téléphone · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace Candidatures du 17.12.2026 (13 h 32)

### CandidaturesAgence
- Écran : Téléphone · Candidatures, pastille Agence
- Route : /candidatures/offres · Téléphone · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesAgence du 17.12.2026 (13 h 32)

### CandidaturesAgenceSombre
- Écran : Sombre · Candidatures, pastille Agence
- Route : /candidatures/offres · Téléphone · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesAgenceSombre du 17.12.2026 (13 h 32)

### CandidaturesGlisser
- Écran : Téléphone · Offres, glisser une carte pour l’écarter
- Route : /candidatures/offres · Téléphone · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesGlisser du 17.12.2026 (13 h 32)

### CandidaturesGlisserSombre
- Écran : Sombre · Offres, glisser une carte pour l’écarter
- Route : /candidatures/offres · Téléphone · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesGlisserSombre du 17.12.2026 (13 h 32)

### CandidaturesOrdinateurAgence
- Écran : Ordinateur · Offre d’une agence de placement
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesOrdinateurAgence du 17.12.2026 (13 h 32)

### CandidaturesOrdinateurAgenceSombre
- Écran : Ordinateur sombre · Offre d’une agence de placement
- Route : /candidatures/offres · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesOrdinateurAgenceSombre du 17.12.2026 (13 h 32)

### CandidaturesOrdinateurAjouter
- Écran : Ordinateur · Ajouter une offre (panneau)
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesOrdinateurAjouter du 17.12.2026 (13 h 32)

### CandidaturesOrdinateurAucuneOuverte
- Écran : Ordinateur · Offres, aucune offre ouverte
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesOrdinateurAucuneOuverte du 17.12.2026 (13 h 32)

### CandidaturesOrdinateurAucuneOuverteSombre
- Écran : Ordinateur sombre · Offres, aucune offre ouverte
- Route : /candidatures/offres · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesOrdinateurAucuneOuverteSombre du 17.12.2026 (13 h 32)

### CandidaturesOrdinateurB
- Écran : Ordinateur · Candidatures (à traiter, envoyées, rendez-vous)
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesOrdinateurB du 17.12.2026 (13 h 32)

### CandidaturesOrdinateurBSombre
- Écran : Ordinateur sombre · Candidatures (à traiter, envoyées, rendez-vous)
- Route : /candidatures/offres · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesOrdinateurBSombre du 17.12.2026 (13 h 32)

### CandidaturesOrdinateurEcartee
- Écran : Ordinateur · Offre écartée, sans note
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesOrdinateurEcartee du 17.12.2026 (13 h 32)

### CandidaturesOrdinateurEcarteeSombre
- Écran : Ordinateur sombre · Offre écartée, sans note
- Route : /candidatures/offres · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesOrdinateurEcarteeSombre du 17.12.2026 (13 h 32)

### CandidaturesOrdinateurEpinglee
- Écran : Ordinateur · Candidatures, carte choisie épinglée (liste défilée)
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesOrdinateurEpinglee du 17.12.2026 (13 h 32)

### CandidaturesOrdinateurEpingleeSombre
- Écran : Ordinateur sombre · Candidatures, carte choisie épinglée
- Route : /candidatures/offres · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesOrdinateurEpingleeSombre du 17.12.2026 (13 h 32)

### CandidaturesOrdinateurSelection
- Écran : Ordinateur · Offres : sélection multiple
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesOrdinateurSelection du 17.12.2026 (13 h 32)

### CandidaturesOrdinateurSelectionSombre
- Écran : Sombre · Ordinateur · Offres : sélection multiple
- Route : /candidatures/offres · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesOrdinateurSelectionSombre du 17.12.2026 (13 h 32)

### CandidaturesOrdinateurSpontanee
- Écran : Ordinateur · Candidature spontanée (panneau)
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesOrdinateurSpontanee du 17.12.2026 (13 h 32)

### CandidaturesSelection
- Écran : Téléphone · Offres : sélection multiple
- Route : /candidatures/offres (sélection) · Téléphone · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesSelection du 17.12.2026 (13 h 32)

### CandidaturesSelectionSombre
- Écran : Sombre · Offres : sélection multiple
- Route : /candidatures/offres (sélection) · Téléphone · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesSelectionSombre du 17.12.2026 (13 h 32)

### CandidaturesSombre
- Écran : Sombre · Candidatures
- Route : /candidatures/offres · Téléphone · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace CandidaturesSombre du 17.12.2026 (13 h 32)

### DemandeFinancement
- Écran : Téléphone · Demande de financement à l’ORP (feuille, états e = prete, nom)
- Route : /bilan/formations (demande à l’ORP) · Téléphone · clair
- Composants : BottomSheet / SidePanel, FormField, CopyButton, bouton plein, bouton à contour
- États : ceux du titre de la planche (inchangés)
- Ce qui change : données fictives : « Bonjour [nom du conseiller], »
- Remplace DemandeFinancement du 17.12.2026 (13 h 32)

### DemandeFinancementOrdinateur
- Écran : Ordinateur · Demande de financement à l’ORP (panneau, états e = prete, nom)
- Route : /bilan/formations (demande à l’ORP) · Ordinateur · clair
- Composants : BottomSheet / SidePanel, FormField, CopyButton, bouton plein, bouton à contour
- États : ceux du titre de la planche (inchangés)
- Ce qui change : données fictives : « Bonjour [nom du conseiller], »
- Remplace DemandeFinancementOrdinateur du 17.12.2026 (13 h 32)

### DemandeFinancementOrdinateurSombre
- Écran : Sombre · Ordinateur · Demande de financement à l’ORP (panneau)
- Route : /bilan/formations (demande à l’ORP) · Ordinateur · sombre
- Composants : BottomSheet / SidePanel, FormField, CopyButton, bouton plein, bouton à contour
- États : ceux du titre de la planche (inchangés)
- Ce qui change : données fictives : « Bonjour [nom du conseiller], »
- Remplace DemandeFinancementOrdinateurSombre du 17.12.2026 (13 h 32)

### DemandeFinancementSombre
- Écran : Sombre · Demande de financement à l’ORP (feuille)
- Route : /bilan/formations (demande à l’ORP) · Téléphone · sombre
- Composants : BottomSheet / SidePanel, FormField, CopyButton, bouton plein, bouton à contour
- États : ceux du titre de la planche (inchangés)
- Ce qui change : données fictives : « Bonjour [nom du conseiller], »
- Remplace DemandeFinancementSombre du 17.12.2026 (13 h 32)

### EnvoyeesOrdinateurAucuneOuverte
- Écran : Ordinateur · Envoyées, aucune candidature ouverte
- Route : /candidatures/suivi · Ordinateur · clair
- Composants : AppHeader, FolderTabs, SentCard, StatusPill, EmptyState
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace EnvoyeesOrdinateurAucuneOuverte du 17.12.2026 (13 h 32)

### EnvoyeesOrdinateurAucuneOuverteSombre
- Écran : Ordinateur sombre · Envoyées, aucune candidature ouverte
- Route : /candidatures/suivi · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, SentCard, StatusPill, EmptyState
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace EnvoyeesOrdinateurAucuneOuverteSombre du 17.12.2026 (13 h 32)

### EnvoyeesOrdinateurVide
- Écran : Ordinateur · Envoyées, aucune candidature
- Route : /candidatures/suivi · Ordinateur · clair
- Composants : AppHeader, FolderTabs, SentCard, StatusPill, EmptyState
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace EnvoyeesOrdinateurVide du 17.12.2026 (13 h 32)

### EnvoyeesOrdinateurVideSombre
- Écran : Ordinateur sombre · Envoyées, aucune candidature
- Route : /candidatures/suivi · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, SentCard, StatusPill, EmptyState
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace EnvoyeesOrdinateurVideSombre du 17.12.2026 (13 h 32)

### FairePointOrdinateur
- Écran : Ordinateur · Faire le point après l’entretien
- Route : /entretien/:id/faire-le-point · Ordinateur · clair
- Composants : SidePanel, FormField, CalendarDate
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace FairePointOrdinateur du 17.12.2026 (13 h 32)

### FairePointOrdinateurSombre
- Écran : Sombre · Ordinateur · Faire le point
- Route : /entretien/:id/faire-le-point · Ordinateur · sombre
- Composants : SidePanel, FormField, CalendarDate
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace FairePointOrdinateurSombre du 17.12.2026 (13 h 32)

### FeuilleNom
- Écran : Téléphone · Ton nom sur la feuille (enregistré)
- Route : /bilan/orp (ton nom sur la feuille) · Téléphone · clair
- Composants : AppHeader, FormField, FieldSaveStatus
- États : ceux du titre de la planche (inchangés)
- Ce qui change : données fictives : M. Exemple
- Remplace FeuilleNom du 17.12.2026 (13 h 32)

### FeuilleNomSombre
- Écran : Sombre · Ton nom sur la feuille (enregistré)
- Route : /bilan/orp (ton nom sur la feuille) · Téléphone · sombre
- Composants : AppHeader, FormField, FieldSaveStatus
- États : ceux du titre de la planche (inchangés)
- Ce qui change : données fictives : M. Exemple
- Remplace FeuilleNomSombre du 17.12.2026 (13 h 32)

### MaCandidatureCVPourquoiSombre
- Écran : Sombre · Ma candidature, CV, pourquoi (feuille)
- Route : /candidatures/offres/:id/preparer · Téléphone · sombre
- Composants : AppHeader, StepTabs, Composer, bottom-bar, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : aperçu du CV en sombre : feuille blanche, texte --text clair (#1B1F2A), copie exacte de la feuille de la planche claire
- Remplace MaCandidatureCVPourquoiSombre du 17.12.2026 (13 h 32)

### MaCandidatureCVRechercheSombre
- Écran : Sombre · Ma candidature, CV, recherche
- Route : /candidatures/offres/:id/preparer · Téléphone · sombre
- Composants : AppHeader, StepTabs, Composer, bottom-bar, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : aperçu du CV en sombre : feuille blanche, texte --text clair (#1B1F2A), copie exacte de la feuille de la planche claire
- Remplace MaCandidatureCVRechercheSombre du 17.12.2026 (13 h 32)

### MaCandidatureCVSombre
- Écran : Sombre · Ma candidature, CV, changements visibles
- Route : /candidatures/offres/:id/preparer · Téléphone · sombre
- Composants : AppHeader, StepTabs, Composer, bottom-bar, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : aperçu du CV en sombre : feuille blanche, texte --text clair (#1B1F2A), copie exacte de la feuille de la planche claire
- Remplace MaCandidatureCVSombre du 17.12.2026 (13 h 32)

### MaCandidatureV2Sombre
- Écran : Sombre · Ma candidature
- Route : /candidatures/offres/:id/preparer · Téléphone · sombre
- Composants : AppHeader, StepTabs, Composer, bottom-bar, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : attribut data-papier="1" ajouté sur la feuille de la lettre ou du CV (déjà blanche) : sert au script de contrôle, aucun changement visible
- Remplace MaCandidatureV2Sombre du 17.12.2026 (13 h 32)

### Notifications
- Écran : Téléphone · Notifications (états e = liste, indice, glisser, archivee, appui, chargement, erreur ; vide = Non lues sans rien)
- Route : /notifications · Téléphone · clair
- Composants : AppHeader, SegmentedControl (Toutes / Non lues), Card, BlockRow, MoreMenu, BottomSheet, UndoToast
- États : ceux du titre de la planche (inchangés)
- Ce qui change : chaque notification a un bouton « ⋯ » (44×44, nom lu « Plus d’actions : titre ») qui ouvre la feuille Archiver / Marquer comme lu ; chevron › retiré de ces lignes ; à la première visite, après l’écart de 44 px, un anneau --action s’affiche deux fois au centre de la 1re ligne (0,9 s, après 2,2 s) pour inviter à l’appui long ; caché en mouvement réduit
- Remplace Notifications du 17.12.2026 (13 h 32)

### NotificationsSombre
- Écran : Sombre · Notifications (mêmes états)
- Route : /notifications · Téléphone · sombre
- Composants : AppHeader, SegmentedControl (Toutes / Non lues), Card, BlockRow, MoreMenu, BottomSheet, UndoToast
- États : ceux du titre de la planche (inchangés)
- Ce qui change : chaque notification a un bouton « ⋯ » (44×44, nom lu « Plus d’actions : titre ») qui ouvre la feuille Archiver / Marquer comme lu ; chevron › retiré de ces lignes ; à la première visite, après l’écart de 44 px, un anneau --action s’affiche deux fois au centre de la 1re ligne (0,9 s, après 2,2 s) pour inviter à l’appui long ; caché en mouvement réduit
- Remplace NotificationsSombre du 17.12.2026 (13 h 32)

### OffreEcartee
- Écran : Téléphone · Offre écartée, sans note
- Route : /candidatures/offres/:id · Téléphone · clair
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace OffreEcartee du 17.12.2026 (13 h 32)

### OffreEcarteeSombre
- Écran : Sombre · Offre écartée, sans note
- Route : /candidatures/offres/:id · Téléphone · sombre
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace OffreEcarteeSombre du 17.12.2026 (13 h 32)

### OffreNonNotee
- Écran : Téléphone · Offre pas encore notée (Noter maintenant)
- Route : /candidatures/offres/:id · Téléphone · clair
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace OffreNonNotee du 17.12.2026 (13 h 32)

### OffreNonNoteeSombre
- Écran : Sombre · Offre pas encore notée (Noter maintenant)
- Route : /candidatures/offres/:id · Téléphone · sombre
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace OffreNonNoteeSombre du 17.12.2026 (13 h 32)

### OffreProvisoire
- Écran : Téléphone · Offre provisoire (lire ou coller l'annonce)
- Route : /candidatures/offres/:id · Téléphone · clair
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace OffreProvisoire du 17.12.2026 (13 h 32)

### OffreProvisoireSombre
- Écran : Téléphone · Offre, annonce illisible (sombre)
- Route : /candidatures/offres/:id · Téléphone · sombre
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace OffreProvisoireSombre du 17.12.2026 (13 h 32)

### OnboardingOrdinateurEtape2
- Écran : Ordinateur · Premiers pas, étape 2 (critères)
- Route : /bienvenue (étape 2) · Ordinateur · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : interrupteurs : aria-label = libellé de la ligne (Je suis inscrit à l’ORP)
- Remplace OnboardingOrdinateurEtape2 du 17.12.2026 (13 h 32)

### OnboardingOrdinateurEtape2OrpOui
- Écran : Ordinateur · Premiers pas, étape 2 (critères) · ORP activé
- Route : /bienvenue (étape 2) · Ordinateur · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : interrupteurs : aria-label = libellé de la ligne (Je suis inscrit à l’ORP)
- Remplace OnboardingOrdinateurEtape2OrpOui du 17.12.2026 (13 h 32)

### OnboardingOrdinateurEtape2OrpOuiSombre
- Écran : Sombre · Ordinateur · Premiers pas, étape 2 (critères) · ORP activé
- Route : /bienvenue (étape 2) · Ordinateur · sombre
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : interrupteurs : aria-label = libellé de la ligne (Je suis inscrit à l’ORP)
- Remplace OnboardingOrdinateurEtape2OrpOuiSombre du 17.12.2026 (13 h 32)

### OnboardingOrdinateurEtape2Sombre
- Écran : Sombre · Ordinateur · Premiers pas, étape 2 (critères)
- Route : /bienvenue (étape 2) · Ordinateur · sombre
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : interrupteurs : aria-label = libellé de la ligne (Je suis inscrit à l’ORP)
- Remplace OnboardingOrdinateurEtape2Sombre du 17.12.2026 (13 h 32)

### OnboardingOrdinateurProfil
- Écran : Ordinateur · Premiers pas, CV non lu : compléter le profil
- Route : /bienvenue (profil) · Ordinateur · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : données fictives : CV_Camille_Exemple.pdf, Camille Exemple
- Remplace OnboardingOrdinateurProfil du 17.12.2026 (13 h 32)

### OnboardingOrdinateurProfilSombre
- Écran : Ordinateur · Premiers pas, CV non lu (sombre)
- Route : /bienvenue (profil) · Ordinateur · sombre
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : données fictives : CV_Camille_Exemple.pdf, Camille Exemple
- Remplace OnboardingOrdinateurProfilSombre du 17.12.2026 (13 h 32)

### PreparerMiseEnPage
- Écran : Téléphone · Mise en page (feuille)
- Route : /candidatures/offres/:id/preparer (mise en page) · Téléphone · clair
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace PreparerMiseEnPage du 17.12.2026 (13 h 32)

### PreparerMiseEnPageSombre
- Écran : Sombre · Mise en page (feuille)
- Route : /candidatures/offres/:id/preparer (mise en page) · Téléphone · sombre
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace PreparerMiseEnPageSombre du 17.12.2026 (13 h 32)

### PreparerOrdinateurCVChangementsSombre
- Écran : Sombre · Préparer, CV : Adapté pour cette offre
- Route : /candidatures/offres/:id/preparer · Ordinateur · sombre
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : attribut data-papier="1" ajouté sur la feuille de la lettre ou du CV (déjà blanche) : sert au script de contrôle, aucun changement visible
- Remplace PreparerOrdinateurCVChangementsSombre du 17.12.2026 (13 h 32)

### PreparerOrdinateurCVChangementsVusSombre
- Écran : Ordinateur sombre · CV, voir les changements
- Route : /candidatures/offres/:id/preparer · Ordinateur · sombre
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : attribut data-papier="1" ajouté sur la feuille de la lettre ou du CV (déjà blanche) : sert au script de contrôle, aucun changement visible
- Remplace PreparerOrdinateurCVChangementsVusSombre du 17.12.2026 (13 h 32)

### PreparerOrdinateurCVPretSombre
- Écran : Sombre · Préparer, CV prêt
- Route : /candidatures/offres/:id/preparer · Ordinateur · sombre
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : attribut data-papier="1" ajouté sur la feuille de la lettre ou du CV (déjà blanche) : sert au script de contrôle, aucun changement visible
- Remplace PreparerOrdinateurCVPretSombre du 17.12.2026 (13 h 32)

### PreparerOrdinateurCVRechercheSombre
- Écran : Ordinateur sombre · CV, chercher dans le document
- Route : /candidatures/offres/:id/preparer · Ordinateur · sombre
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : attribut data-papier="1" ajouté sur la feuille de la lettre ou du CV (déjà blanche) : sert au script de contrôle, aucun changement visible
- Remplace PreparerOrdinateurCVRechercheSombre du 17.12.2026 (13 h 32)

### PreparerOrdinateurCVSombre
- Écran : Sombre · Préparer, le CV adapté n’a pas pu être préparé
- Route : /candidatures/offres/:id/preparer · Ordinateur · sombre
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : attribut data-papier="1" ajouté sur la feuille de la lettre ou du CV (déjà blanche) : sert au script de contrôle, aucun changement visible
- Remplace PreparerOrdinateurCVSombre du 17.12.2026 (13 h 32)

### PreparerOrdinateurCoordonneesSombre
- Écran : Sombre · Ordinateur · Coordonnées avant la lettre
- Route : /candidatures/offres/:id/preparer · Ordinateur · sombre
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : attribut data-papier="1" ajouté sur la feuille de la lettre ou du CV (déjà blanche) : sert au script de contrôle, aucun changement visible
- Remplace PreparerOrdinateurCoordonneesSombre du 17.12.2026 (13 h 32)

### PreparerOrdinateurGenerationSombre
- Écran : Sombre · Préparer, lettre et CV en cours d’écriture
- Route : /candidatures/offres/:id/preparer · Ordinateur · sombre
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : attribut data-papier="1" ajouté sur la feuille de la lettre ou du CV (déjà blanche) : sert au script de contrôle, aucun changement visible
- Remplace PreparerOrdinateurGenerationSombre du 17.12.2026 (13 h 32)

### PreparerOrdinateurLettreVideSombre
- Écran : Sombre · Préparer, la lettre n’a pas pu être écrite
- Route : /candidatures/offres/:id/preparer · Ordinateur · sombre
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : attribut data-papier="1" ajouté sur la feuille de la lettre ou du CV (déjà blanche) : sert au script de contrôle, aucun changement visible
- Remplace PreparerOrdinateurLettreVideSombre du 17.12.2026 (13 h 32)

### PreparerOrdinateurRelectureSombre
- Écran : Sombre · Préparer, détail de la relecture (panneau)
- Route : /candidatures/offres/:id/preparer · Ordinateur · sombre
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : attribut data-papier="1" ajouté sur la feuille de la lettre ou du CV (déjà blanche) : sert au script de contrôle, aucun changement visible
- Remplace PreparerOrdinateurRelectureSombre du 17.12.2026 (13 h 32)

### PreparerOrdinateurSombre
- Écran : Ordinateur sombre · Préparer, lettre
- Route : /candidatures/offres/:id/preparer · Ordinateur · sombre
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : attribut data-papier="1" ajouté sur la feuille de la lettre ou du CV (déjà blanche) : sert au script de contrôle, aucun changement visible
- Remplace PreparerOrdinateurSombre du 17.12.2026 (13 h 32)

### ReglagesOrdinateur
- Écran : Ordinateur · Réglages
- Route : /reglages · Ordinateur · clair
- Composants : AppHeader, GroupedList, SettingRow, SegmentedControl
- États : ceux du titre de la planche (inchangés)
- Ce qui change : interrupteurs : aria-label = libellé de la ligne (Nouvelles offres, Relances, Objectif ORP)
- Remplace ReglagesOrdinateur du 17.12.2026 (13 h 32)

### ReglagesOrdinateurComplet
- Écran : Ordinateur · Réglages, page complète
- Route : /reglages · Ordinateur · clair
- Composants : AppHeader, GroupedList, SettingRow, SegmentedControl
- États : ceux du titre de la planche (inchangés)
- Ce qui change : interrupteurs : aria-label = libellé de la ligne (Nouvelles offres, Relances, Objectif ORP)
- Remplace ReglagesOrdinateurComplet du 17.12.2026 (13 h 32)

### ReglagesOrdinateurCompletSombre
- Écran : Sombre · Réglages, page complète
- Route : /reglages · Ordinateur · sombre
- Composants : AppHeader, GroupedList, SettingRow, SegmentedControl
- États : ceux du titre de la planche (inchangés)
- Ce qui change : interrupteurs : aria-label = libellé de la ligne (Nouvelles offres, Relances, Objectif ORP)
- Remplace ReglagesOrdinateurCompletSombre du 17.12.2026 (13 h 32)

### ReglagesOrdinateurPause
- Écran : Ordinateur · Réglages : pause (une seule plage)
- Route : /reglages · Ordinateur · clair
- Composants : AppHeader, GroupedList, SettingRow, SegmentedControl
- États : ceux du titre de la planche (inchangés)
- Ce qui change : interrupteurs : aria-label = libellé de la ligne (Nouvelles offres, Relances, Objectif ORP)
- Remplace ReglagesOrdinateurPause du 17.12.2026 (13 h 32)

### ReglagesOrdinateurPauseSombre
- Écran : Sombre · Ordinateur · Réglages : pause (une seule plage)
- Route : /reglages · Ordinateur · sombre
- Composants : AppHeader, GroupedList, SettingRow, SegmentedControl
- États : ceux du titre de la planche (inchangés)
- Ce qui change : interrupteurs : aria-label = libellé de la ligne (Nouvelles offres, Relances, Objectif ORP)
- Remplace ReglagesOrdinateurPauseSombre du 17.12.2026 (13 h 32)

### ReglagesOrdinateurSombre
- Écran : Sombre · Réglages
- Route : /reglages · Ordinateur · sombre
- Composants : AppHeader, GroupedList, SettingRow, SegmentedControl
- États : ceux du titre de la planche (inchangés)
- Ce qui change : interrupteurs : aria-label = libellé de la ligne (Nouvelles offres, Relances, Objectif ORP)
- Remplace ReglagesOrdinateurSombre du 17.12.2026 (13 h 32)

### RelanceOrdinateurV2
- Écran : Ordinateur · Relance (volet)
- Route : /candidatures/relances · Ordinateur · clair
- Composants : AppHeader, Card, StepProgress, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace RelanceOrdinateurV2 du 17.12.2026 (13 h 32)

### RelanceOrdinateurV2Sombre
- Écran : Ordinateur sombre · Relance (volet)
- Route : /candidatures/relances · Ordinateur · sombre
- Composants : AppHeader, Card, StepProgress, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace RelanceOrdinateurV2Sombre du 17.12.2026 (13 h 32)

### RendezVousOrdinateurAucunOuvert
- Écran : Ordinateur · Rendez-vous, aucun rendez-vous ouvert
- Route : /candidatures/rendez-vous-orp · Ordinateur · clair
- Composants : AppHeader, FolderTabs, Card, CalendarDate, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace RendezVousOrdinateurAucunOuvert du 17.12.2026 (13 h 32)

### RendezVousOrdinateurAucunOuvertSombre
- Écran : Ordinateur sombre · Rendez-vous, aucun rendez-vous ouvert
- Route : /candidatures/rendez-vous-orp · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, Card, CalendarDate, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace RendezVousOrdinateurAucunOuvertSombre du 17.12.2026 (13 h 32)

### RendezVousOrdinateurOuvert
- Écran : Ordinateur · Rendez-vous ouvert
- Route : /candidatures/rendez-vous-orp · Ordinateur · clair
- Composants : AppHeader, FolderTabs, Card, CalendarDate, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace RendezVousOrdinateurOuvert du 17.12.2026 (13 h 32)

### RendezVousOrdinateurOuvertSombre
- Écran : Sombre · Ordinateur · Rendez-vous ouvert
- Route : /candidatures/rendez-vous-orp · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, Card, CalendarDate, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace RendezVousOrdinateurOuvertSombre du 17.12.2026 (13 h 32)

### RendezVousOrdinateurVide
- Écran : Ordinateur · Rendez-vous, aucun
- Route : /candidatures/rendez-vous-orp · Ordinateur · clair
- Composants : AppHeader, FolderTabs, Card, CalendarDate, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace RendezVousOrdinateurVide du 17.12.2026 (13 h 32)

### RendezVousOrdinateurVideSombre
- Écran : Ordinateur sombre · Rendez-vous, aucun
- Route : /candidatures/rendez-vous-orp · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, Card, CalendarDate, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : carré « ? » : chiffre en --text-secondary (#596070 clair, #ABA398 sombre) au lieu de #8A8F9C / #8A8278
- Remplace RendezVousOrdinateurVideSombre du 17.12.2026 (13 h 32)


## Pour Code

1. Notifications (téléphone) : ajouter le bouton « ⋯ » (MoreMenu) au bout de chaque notification, qui ouvre la feuille Archiver / Marquer comme lu déjà prévue pour l’appui long ; garder glisser et appui long. Indice : anneau qui pulse deux fois au centre de la 1re ligne, à la première visite seulement, après l’écart de 44 px ; rien en prefers-reduced-motion.
2. Carré « ? » (ScoreTile non notée) : chiffre en --text-secondary.
3. Interrupteurs : nom lu = libellé de la ligne (aria-labelledby vers le libellé, comme au téléphone).
4. Mode sombre : la carte d’offre de la fiche reste --surface quand la feuille d’actions est ouverte ; l’aperçu du CV est une feuille blanche à texte foncé, comme la lettre.
5. Données : aucune donnée réelle dans le code, les tests ni les captures ; le modèle de demande de financement commence par « Bonjour [nom du conseiller], » tant que le nom n’est pas connu.

## Écarts signalés

1. Le « ⋯ » remplace le chevron › sur les lignes de notification. La consigne « Liste en carte : la flèche › à 16 px du bord » et « MoreMenu toujours en dernier à droite » ne tiennent pas ensemble sur une même ligne sans deux signes en bout de ligne. Voir question n° 2.
2. Les lignes de groupe (Relances, Nouvelles offres) n’ont pas de « ⋯ » : elles s’ouvrent et se ferment, et un bouton dans un bouton n’est pas permis. Voir question n° 3.
3. Trouvé en passant, pour le paquet 2 : FeuilleNom pose ses champs dans des cartes (règle « pas de carte autour des champs »). PremiersPas6Langues a une phrase sous le titre (« Non renseigné » n’écarte aucune offre) et un lien « + Ajouter une langue » de 26 px de haut. Les carrés de note de l’éventail sur ordinateur sont blancs en sombre (#FFFFFF), comme la tuile « NC ».

## Questions

1. Crédit de l’auteur sur À propos (« conçu et développé par Kevin Di Nocera ») : c’est un nom réel. Recommandation : le garder, c’est le texte de l’app et pas une donnée d’utilisateur ; sinon « [nom de l’auteur] ».
2. Chevron et « ⋯ » sur une notification. Recommandation : « ⋯ » seul, la ligne entière reste cliquable ; écrire l’exception dans la règle des listes (« une ligne qui a un menu ⋯ n’a pas de › »).
3. Groupes de notifications. Recommandation : pas de « ⋯ » sur la tête de groupe ; chaque ligne du groupe déplié a son « ⋯ » au prochain paquet si tu le veux, sinon on archive ligne par ligne au glisser.
4. Sur ordinateur, l’archive se fait au survol. Recommandation : ajouter aussi le « ⋯ » sur ordinateur pour avoir une seule logique sur les deux appareils (ta règle : un changement de logique s’applique aux deux) ; je l’ajoute au paquet 2 si tu dis oui.
