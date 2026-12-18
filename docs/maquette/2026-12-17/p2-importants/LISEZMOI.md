# jobA1 · paquet 2 · importants · 17.12.2026

Référence de design : docs/consignes-maquette.md. Ce paquet suit le paquet 1 du même jour. Planches modifiées : 185. Nouvelles : aucune. Retirées : aucune. Chaque planche remplace celle du même nom du paquet 1.

## Contrôle chiffré (règle 0)

Script `controle/controle.py` (joint), lancé sur les 494 planches avant (état du paquet 1) et après ce paquet, avec la même version du script.

| Contrôle | Avant (paquet 1) : planches / occurrences | Après : planches / occurrences |
|---|---|---|
| couleur hors jeton | 426 / 7353 | 426 / 7254 |
| espacement hors grille | 494 / 24463 | 494 / 24441 |
| rayon hors jeton | 482 / 10302 | 482 / 10298 |
| taille hors échelle | 348 / 1065 | 348 / 1065 |
| tiret cadratin | 0 / 0 | 0 / 0 |
| date relative | 0 / 0 | 0 / 0 |
| contraste | 14 / 15 | 0 / 0 |
| cible téléphone | 104 / 193 | 0 / 0 |
| cible ordinateur | 12 / 12 | 0 / 0 |
| sans nom lu | 0 / 0 | 0 / 0 |
| police | 0 / 0 | 0 / 0 |
| texte sous 12 px | 20 / 116 | 20 / 116 |
| débordement | 2 / 2 | 2 / 2 |
| texte sombre sur fond sombre | 0 / 0 | 0 / 0 |
| fond clair en sombre | 0 / 0 | 0 / 0 |

Changements du script depuis le paquet 1, appliqués avant et après :
- un champ caché (tabindex -1, invisible) n’est plus compté comme cible ; cela retire les 132 faux écarts « Rechercher dans jobA1 » de la recherche fermée ;
- une case ou une zone de texte compte la taille de son libellé ou de son cadre ;
- la zone touchable agrandie (::after) compte dans la taille de la cible.

Lecture :
- Contrastes, cibles, noms lus, fond clair en sombre : 0 écart.
- Les chiffres restants (couleurs, espacements, rayons, tailles, texte sous 12 px, débordement) relèvent du paquet 3.

Contrôle à l’œil : 15 planches. Dans le dossier images/, 13 sont comparées avant | après ; j’ai aussi regardé PreparerOrdinateurCVSombre et OnboardingOrdinateurProfilSombre en entier. Pour les 98 planches qui ne changent que par la zone touchable, j’ai comparé l’avant et l’après pixel par pixel : aucun écart visible. Les 2 seules différences, sur BilanChargement en clair et en sombre, ne dépassent pas 1 niveau de couleur et viennent de l’animation des blocs de chargement.

## Ce qui change

1. Puce de filtre choisie : --primary-soft avec texte --primary-text (#E8ECFB et #1A3496 en clair, #232B45 et #AEBDFF en sombre). Concerne Filtres (Contrat, Statut… au téléphone) et les puces « Tout » des catalogues de formations sur ordinateur et en sombre.
2. Cibles : la zone touchable est agrandie sans changer l’aspect, à 44 px au téléphone et à 24 × 24 px sur ordinateur. La planche porte un attribut `data-cible` et une règle CSS qui pose une zone invisible centrée sur l’élément. Concerne les onglets en dossier, « Marquer comme fait », « + Ajouter », les puces de Formations, « Modifier », « En savoir plus », « Rouvrir », et toutes les autres cibles trop petites trouvées par le script (liste par planche plus bas).
3. Contrastes :
   - tuiles d’initiales de l’éventail (NC, RL, AS) en tuile beige --logo-tile, comme OfferFan dans l’app ;
   - pastille de nombre orange en --warning, chiffre blanc en clair (5,33:1), chiffre #171411 en sombre (9,17:1) ; elle était hors jeton (#A95A1A) ;
   - étapes à venir des écrans de chargement en --text-secondary ;
   - côté non visé du curseur de tri en --text-secondary ;
   - « Terminer et effacer » (Administration) en --danger, puisque c’est une action qui détruit.
4. Posés sur le fond, plus de carte dans une carte :
   - erreur de préparation du CV ou de la lettre (PreparerOrdinateurCV, PreparerOrdinateurLettreVide) : message et « Réessayer » sur le fond de la zone d’aperçu, sans feuille squelette ni carte, à la même hauteur que la feuille ;
   - formulaires Expériences et Coordonnées d’OnboardingOrdinateurProfil ;
   - plage choisie dans la fenêtre Pause des Réglages ;
   - lien « Lettre de motivation · Relire » dans l’Assistant sur ordinateur.
5. Textes :
   - OnboardingOrdinateurProfil : sous-titre et phrases sous les titres de section retirés ;
   - BilanOrdinateurFiche : phrase sous le bouton retirée ;
   - AccueilJustificatif : le bandeau tient sur une ligne (« Justificatifs d’octobre », Exporter, fermer), sans l’échéance déjà écrite dans la carte À faire.
6. « Offre expirée » : --warning sur --warning-box-bg, en clair et en sombre. Elle était en rouge hors jeton dans la sélection et en #8A4A12 / #F2B98E sur la fiche.

## Pour Code

1. Cibles : 44 px au téléphone, 24 × 24 px sur ordinateur, sans changer l’aspect (zone agrandie par padding ou pseudo-élément). Les planches marquent chaque élément concerné avec `data-cible`.
2. Puce de filtre choisie : --primary-soft et --primary-text, plus d’encre pleine.
3. Tuiles d’initiales de l’éventail : déjà beiges dans l’app (OfferFan), rien à faire.
4. Pastille de nombre orange : --warning, avec un chiffre blanc en clair et #171411 en sombre.
5. Erreur de préparation d’un document : message et « Réessayer » posés dans la zone d’aperçu, sans carte.
6. Textes retirés : voir le point 5 ci-dessus.

## Écarts signalés

1. Les autres phrases sous un titre d’écran restent ailleurs. Exemple : PremiersPas6Langues, « Non renseigné » n’écarte aucune offre. Elles seront traitées au paquet 3, écran par écran.
2. Tuiles d’initiales colorées encore présentes sur ordinateur : lettres rouges sur blanc (31 tuiles), fond bleu (17), fond orange (#E8B48A). C’est contraire à la règle « tuile beige partout ». À traiter au paquet 3 (couleurs).
3. Toasts noirs en sombre dessinés clairs (#F3EEE6), alors que le jeton --snackbar est identique en clair et en sombre. Bouton « Retour en haut » noir. À traiter au paquet 3.
4. Carrés de note de l’éventail blancs en sombre, comme dans l’app (OfferFan : « fond dans l’encre de la carte »). Je ne les change pas sans ton accord. Question n° 2.

## Planches

### APropos
- Écran : Téléphone · Compte, à propos de jobA1
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Protection des données
- Remplace APropos du paquet 1 du 17.12.2026

### AProposSombre
- Écran : Sombre · Compte, à propos de jobA1
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Protection des données
- Remplace AProposSombre du paquet 1 du 17.12.2026

### AccueilCompteChange
- Écran : Téléphone · Accueil, compte changé dans un autre onglet
- Route : / · Téléphone · clair
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Marquer comme fait, Recharger
- Remplace AccueilCompteChange du paquet 1 du 17.12.2026

### AccueilCompteChangeSombre
- Écran : Sombre · Accueil, compte changé dans un autre onglet
- Route : / · Téléphone · sombre
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Marquer comme fait, Recharger
- Remplace AccueilCompteChangeSombre du paquet 1 du 17.12.2026

### AccueilJustificatif
- Écran : Téléphone · Accueil, rappel justificatifs (1 fois par jour)
- Route : / · Téléphone · clair
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : bandeau Justificatifs sur une ligne : « Justificatifs d’octobre », Exporter, fermer ; l’échéance n’est plus répétée (elle est dans la carte À faire dessous) ; icône sans rond de fond ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Marquer comme fait
- Remplace AccueilJustificatif du paquet 1 du 17.12.2026

### AccueilJustificatifSombre
- Écran : Sombre · Accueil, rappel justificatifs
- Route : / · Téléphone · sombre
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : bandeau Justificatifs sur une ligne : « Justificatifs d’octobre », Exporter, fermer ; l’échéance n’est plus répétée (elle est dans la carte À faire dessous) ; icône sans rond de fond ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Marquer comme fait
- Remplace AccueilJustificatifSombre du paquet 1 du 17.12.2026

### AccueilPremiereCandidature
- Écran : Téléphone · Accueil (bandes, offres à trier) · Première candidature notée
- Route : / · Téléphone · clair
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Marquer comme fait
- Remplace AccueilPremiereCandidature du paquet 1 du 17.12.2026

### AccueilPremiereCandidatureSombre
- Écran : Sombre · Accueil · Première candidature notée
- Route : / · Téléphone · sombre
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Marquer comme fait
- Remplace AccueilPremiereCandidatureSombre du paquet 1 du 17.12.2026

### AccueilV2
- Écran : Téléphone · Accueil (bandes, offres à trier)
- Route : / · Téléphone · clair
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Marquer comme fait
- Remplace AccueilV2 du paquet 1 du 17.12.2026

### AccueilV2Sombre
- Écran : Sombre · Accueil
- Route : / · Téléphone · sombre
- Composants : AppHeader, Card, TaskCheck, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Marquer comme fait
- Remplace AccueilV2Sombre du paquet 1 du 17.12.2026

### AdministrationOrdinateurSuivi
- Écran : Ordinateur · Administration, suivi
- Route : /administration · Ordinateur · clair
- Composants : AppHeader, GroupedList, SettingRow
- États : ceux du titre de la planche (inchangés)
- Ce qui change : « Terminer et effacer » (action qui détruit) : bouton à contour --danger au lieu de l’orange hors jeton (contraste 4,50 arrondi)
- Remplace AdministrationOrdinateurSuivi du paquet 1 du 17.12.2026

### AdministrationOrdinateurSuiviSombre
- Écran : Sombre · Ordinateur · Administration, suivi
- Route : /administration · Ordinateur · sombre
- Composants : AppHeader, GroupedList, SettingRow
- États : ceux du titre de la planche (inchangés)
- Ce qui change : « Terminer et effacer » (action qui détruit) : bouton à contour --danger au lieu de l’orange hors jeton (contraste 4,50 arrondi)
- Remplace AdministrationOrdinateurSuiviSombre du paquet 1 du 17.12.2026

### AjouterOffreTel
- Écran : Téléphone · Ajouter une offre
- Route : /ajouter-une-offre · Téléphone · clair
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace AjouterOffreTel du paquet 1 du 17.12.2026

### AjouterRechercheOrpTel
- Écran : Téléphone · Bilan ORP, ajouter une recherche
- Route : /bilan/orp (ajouter une recherche) · Téléphone · clair
- Composants : BottomSheet, FormField, DateField
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace AjouterRechercheOrpTel du paquet 1 du 17.12.2026

### AjouterRechercheOrpTelSombre
- Écran : Sombre · Bilan ORP, ajouter une recherche
- Route : /bilan/orp (ajouter une recherche) · Téléphone · sombre
- Composants : BottomSheet, FormField, DateField
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1)
- Remplace AjouterRechercheOrpTelSombre du paquet 1 du 17.12.2026

### AlertesTelCriteres
- Écran : Téléphone · alertes, critères changés
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Mettre à jour
- Remplace AlertesTelCriteres du paquet 1 du 17.12.2026

### AlertesTelCriteresSombre
- Écran : Sombre · alertes, critères changés
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Mettre à jour
- Remplace AlertesTelCriteresSombre du paquet 1 du 17.12.2026

### AssistantDictee
- Écran : Téléphone · Assistant, accord avant la première dictée
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Annuler, Dicter
- Remplace AssistantDictee du paquet 1 du 17.12.2026

### AssistantDicteeSombre
- Écran : Sombre · Assistant, accord avant la première dictée
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Annuler, Dicter
- Remplace AssistantDicteeSombre du paquet 1 du 17.12.2026

### AssistantOrdinateur
- Écran : Ordinateur · Assistant (panneau)
- Route : à confirmer · Ordinateur · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #F1EEE7 / --logo-tile-fg #3D4250, comme OfferFan dans l’app, au lieu du voile noir à 18 % ; lien « Lettre de motivation · Relire » posé sur le fond du panneau, sans cadre (pas de carte dans une carte)
- Remplace AssistantOrdinateur du paquet 1 du 17.12.2026

### AssistantOrdinateurDictee
- Écran : Ordinateur · Assistant, accord avant la première dictée
- Route : à confirmer · Ordinateur · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #F1EEE7 / --logo-tile-fg #3D4250, comme OfferFan dans l’app, au lieu du voile noir à 18 % ; lien « Lettre de motivation · Relire » posé sur le fond du panneau, sans cadre (pas de carte dans une carte)
- Remplace AssistantOrdinateurDictee du paquet 1 du 17.12.2026

### AucuneOffre
- Écran : Téléphone · Aucune offre
- Route : à confirmer · Téléphone · clair
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Rendez-vous, Retirer le filtre 15 km, Retirer le filtre CDI, Retirer le filtre Note 75
- Remplace AucuneOffre du paquet 1 du 17.12.2026

### AujourdhuiOrdinateurCompteChange
- Écran : Ordinateur · Aujourd’hui, compte changé dans un autre onglet
- Route : /aujourdhui · Ordinateur · clair
- Composants : AppHeader, Card, OfferCard, ScoreTile, SidePanel (cloche)
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #F1EEE7 / --logo-tile-fg #3D4250, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace AujourdhuiOrdinateurCompteChange du paquet 1 du 17.12.2026

### AujourdhuiOrdinateurCompteChangeSombre
- Écran : Sombre · Ordinateur · Aujourd’hui, compte changé dans un autre onglet
- Route : /aujourdhui · Ordinateur · sombre
- Composants : AppHeader, Card, OfferCard, ScoreTile, SidePanel (cloche)
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #2C2722 / --logo-tile-fg #D9D2C7, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace AujourdhuiOrdinateurCompteChangeSombre du paquet 1 du 17.12.2026

### AujourdhuiOrdinateurNouveau
- Écran : Ordinateur · Aujourd’hui, nouveau compte, premiers pas 5 étapes + Google Emplois (v = pas, alerte, ferme, masque)
- Route : /aujourdhui · Ordinateur · clair
- Composants : AppHeader, Card, OfferCard, ScoreTile, SidePanel (cloche)
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #F1EEE7 / --logo-tile-fg #3D4250, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace AujourdhuiOrdinateurNouveau du paquet 1 du 17.12.2026

### AujourdhuiOrdinateurNouveauSombre
- Écran : Ordinateur sombre · Aujourd’hui, nouveau compte sans offre
- Route : /aujourdhui · Ordinateur · sombre
- Composants : AppHeader, Card, OfferCard, ScoreTile, SidePanel (cloche)
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #2C2722 / --logo-tile-fg #D9D2C7, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace AujourdhuiOrdinateurNouveauSombre du paquet 1 du 17.12.2026

### AujourdhuiOrdinateurPremiereCandidature
- Écran : Ordinateur · Aujourd’hui (retard d’abord, éventail à droite) · Première candidature notée
- Route : /aujourdhui · Ordinateur · clair
- Composants : AppHeader, Card, OfferCard, ScoreTile, SidePanel (cloche)
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #F1EEE7 / --logo-tile-fg #3D4250, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace AujourdhuiOrdinateurPremiereCandidature du paquet 1 du 17.12.2026

### AujourdhuiOrdinateurPremiereCandidatureSombre
- Écran : Ordinateur sombre · Aujourd’hui · Première candidature notée
- Route : /aujourdhui · Ordinateur · sombre
- Composants : AppHeader, Card, OfferCard, ScoreTile, SidePanel (cloche)
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #2C2722 / --logo-tile-fg #D9D2C7, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace AujourdhuiOrdinateurPremiereCandidatureSombre du paquet 1 du 17.12.2026

### AujourdhuiOrdinateurV2
- Écran : Ordinateur · Aujourd’hui (retard d’abord, éventail à droite)
- Route : /aujourdhui · Ordinateur · clair
- Composants : AppHeader, Card, OfferCard, ScoreTile, SidePanel (cloche)
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #F1EEE7 / --logo-tile-fg #3D4250, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace AujourdhuiOrdinateurV2 du paquet 1 du 17.12.2026

### AujourdhuiOrdinateurV2Sombre
- Écran : Ordinateur sombre · Aujourd’hui
- Route : /aujourdhui · Ordinateur · sombre
- Composants : AppHeader, Card, OfferCard, ScoreTile, SidePanel (cloche)
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #2C2722 / --logo-tile-fg #D9D2C7, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace AujourdhuiOrdinateurV2Sombre du paquet 1 du 17.12.2026

### BilanAccueil
- Écran : Téléphone · Bilan (feuilles ORP, Résultats, Formations)
- Route : /bilan · Téléphone · clair
- Composants : AppHeader, Card, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Octobre à remettre
- Remplace BilanAccueil du paquet 1 du 17.12.2026

### BilanAccueilSombre
- Écran : Sombre · Bilan (feuilles)
- Route : /bilan · Téléphone · sombre
- Composants : AppHeader, Card, OrpBar, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Octobre à remettre
- Remplace BilanAccueilSombre du paquet 1 du 17.12.2026

### BilanCatalogue
- Écran : Téléphone · Bilan, catalogue des formations
- Route : /bilan · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : AWS Solutions Architect –, Azure Fundamentals (AZ-90, Certifications, Certified Kubernetes Admi, Cours, GitLab CI/CD : pipelines, Gratuites, HashiCorp Terraform Assoc, Introduction to Kubernete, ORP, Résultats, Tout
- Remplace BilanCatalogue du paquet 1 du 17.12.2026

### BilanCatalogueSombre
- Écran : Sombre · Bilan, catalogue des formations
- Route : /bilan · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : puce de filtre choisie (« Tout ») : --primary-soft #232B45, texte --primary-text #AEBDFF ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : AWS Solutions Architect –, Azure Fundamentals (AZ-90, Certifications, Certified Kubernetes Admi, Cours, GitLab CI/CD : pipelines, Gratuites, HashiCorp Terraform Assoc, Introduction to Kubernete, ORP, Résultats, Tout
- Remplace BilanCatalogueSombre du paquet 1 du 17.12.2026

### BilanChargement
- Écran : Téléphone · Bilan, chargement
- Route : /bilan · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Formations, ORP
- Remplace BilanChargement du paquet 1 du 17.12.2026

### BilanChargementSombre
- Écran : Sombre · Bilan, chargement
- Route : /bilan · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Formations, ORP
- Remplace BilanChargementSombre du paquet 1 du 17.12.2026

### BilanErreur
- Écran : Téléphone · Bilan, indisponible
- Route : /bilan · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Formations, ORP
- Remplace BilanErreur du paquet 1 du 17.12.2026

### BilanErreurSombre
- Écran : Sombre · Bilan, indisponible
- Route : /bilan · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Formations, ORP
- Remplace BilanErreurSombre du paquet 1 du 17.12.2026

### BilanFormations
- Écran : Téléphone · Bilan, formations
- Route : /bilan · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : ORP, Résultats
- Remplace BilanFormations du paquet 1 du 17.12.2026

### BilanFormationsSombre
- Écran : Sombre · Bilan, formations
- Route : /bilan · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : ORP, Résultats
- Remplace BilanFormationsSombre du paquet 1 du 17.12.2026

### BilanFormationsVide
- Écran : Téléphone · Bilan, aucune formation
- Route : /bilan · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : ORP, Résultats
- Remplace BilanFormationsVide du paquet 1 du 17.12.2026

### BilanFormationsVideSombre
- Écran : Sombre · Bilan, aucune formation
- Route : /bilan · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : ORP, Résultats
- Remplace BilanFormationsVideSombre du paquet 1 du 17.12.2026

### BilanOrdinateurCatalogue
- Écran : Ordinateur · Bilan, catalogue des formations
- Route : /bilan · Ordinateur · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : puce de filtre choisie (« Tout ») : --primary-soft #E8ECFB, texte --primary-text #1A3496
- Remplace BilanOrdinateurCatalogue du paquet 1 du 17.12.2026

### BilanOrdinateurCatalogueSombre
- Écran : Ordinateur sombre · Bilan, catalogue des formations
- Route : /bilan · Ordinateur · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : puce de filtre choisie (« Tout ») : --primary-soft #232B45, texte --primary-text #AEBDFF
- Remplace BilanOrdinateurCatalogueSombre du paquet 1 du 17.12.2026

### BilanOrdinateurFiche
- Écran : Ordinateur · Pour l’ORP (panneau)
- Route : /bilan · Ordinateur · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : phrase « Elle passe dans « Recherches de novembre ». » sous le bouton retirée
- Remplace BilanOrdinateurFiche du paquet 1 du 17.12.2026

### BilanOrdinateurFicheSombre
- Écran : Ordinateur sombre · Bilan, fiche Pour l’ORP
- Route : /bilan · Ordinateur · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : phrase « Elle passe dans « Recherches de novembre ». » sous le bouton retirée
- Remplace BilanOrdinateurFicheSombre du paquet 1 du 17.12.2026

### BilanResultats
- Écran : Téléphone · Bilan, résultats
- Route : /bilan · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Formations, ORP
- Remplace BilanResultats du paquet 1 du 17.12.2026

### BilanTropTot
- Écran : Téléphone · Bilan, trop tôt pour conclure
- Route : /bilan · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Formations, ORP
- Remplace BilanTropTot du paquet 1 du 17.12.2026

### BilanTropTotSombre
- Écran : Sombre · Bilan, trop tôt pour conclure
- Route : /bilan · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Formations, ORP
- Remplace BilanTropTotSombre du paquet 1 du 17.12.2026

### Candidatures
- Écran : Téléphone · Candidatures, à traiter
- Route : /candidatures/offres · Téléphone · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Rendez-vous1
- Remplace Candidatures du paquet 1 du 17.12.2026

### CandidaturesAgence
- Écran : Téléphone · Candidatures, pastille Agence
- Route : /candidatures/offres · Téléphone · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Rendez-vous1
- Remplace CandidaturesAgence du paquet 1 du 17.12.2026

### CandidaturesAgenceSombre
- Écran : Sombre · Candidatures, pastille Agence
- Route : /candidatures/offres · Téléphone · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Rendez-vous1
- Remplace CandidaturesAgenceSombre du paquet 1 du 17.12.2026

### CandidaturesGlisser
- Écran : Téléphone · Offres, glisser une carte pour l’écarter
- Route : /candidatures/offres · Téléphone · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Rendez-vous1
- Remplace CandidaturesGlisser du paquet 1 du 17.12.2026

### CandidaturesGlisserSombre
- Écran : Sombre · Offres, glisser une carte pour l’écarter
- Route : /candidatures/offres · Téléphone · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Rendez-vous1
- Remplace CandidaturesGlisserSombre du paquet 1 du 17.12.2026

### CandidaturesOrdinateurAgence
- Écran : Ordinateur · Offre d’une agence de placement
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace CandidaturesOrdinateurAgence du paquet 1 du 17.12.2026

### CandidaturesOrdinateurAgenceSombre
- Écran : Ordinateur sombre · Offre d’une agence de placement
- Route : /candidatures/offres · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1)
- Remplace CandidaturesOrdinateurAgenceSombre du paquet 1 du 17.12.2026

### CandidaturesOrdinateurAjouter
- Écran : Ordinateur · Ajouter une offre (panneau)
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace CandidaturesOrdinateurAjouter du paquet 1 du 17.12.2026

### CandidaturesOrdinateurB
- Écran : Ordinateur · Candidatures (à traiter, envoyées, rendez-vous)
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace CandidaturesOrdinateurB du paquet 1 du 17.12.2026

### CandidaturesOrdinateurBSombre
- Écran : Ordinateur sombre · Candidatures (à traiter, envoyées, rendez-vous)
- Route : /candidatures/offres · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1)
- Remplace CandidaturesOrdinateurBSombre du paquet 1 du 17.12.2026

### CandidaturesOrdinateurEcartee
- Écran : Ordinateur · Offre écartée, sans note
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace CandidaturesOrdinateurEcartee du paquet 1 du 17.12.2026

### CandidaturesOrdinateurEcarteeSombre
- Écran : Ordinateur sombre · Offre écartée, sans note
- Route : /candidatures/offres · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1)
- Remplace CandidaturesOrdinateurEcarteeSombre du paquet 1 du 17.12.2026

### CandidaturesOrdinateurEpinglee
- Écran : Ordinateur · Candidatures, carte choisie épinglée (liste défilée)
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace CandidaturesOrdinateurEpinglee du paquet 1 du 17.12.2026

### CandidaturesOrdinateurEpingleeSombre
- Écran : Ordinateur sombre · Candidatures, carte choisie épinglée
- Route : /candidatures/offres · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1)
- Remplace CandidaturesOrdinateurEpingleeSombre du paquet 1 du 17.12.2026

### CandidaturesOrdinateurSelection
- Écran : Ordinateur · Offres : sélection multiple
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : « Offre expirée » en --warning (#A8540E) sur --warning-box-bg (#FBF0DF)
- Remplace CandidaturesOrdinateurSelection du paquet 1 du 17.12.2026

### CandidaturesOrdinateurSelectionSombre
- Écran : Sombre · Ordinateur · Offres : sélection multiple
- Route : /candidatures/offres · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : « Offre expirée » en --warning (#F2A766) sur --warning-box-bg (#3A281E)
- Remplace CandidaturesOrdinateurSelectionSombre du paquet 1 du 17.12.2026

### CandidaturesOrdinateurSpontanee
- Écran : Ordinateur · Candidature spontanée (panneau)
- Route : /candidatures/offres · Ordinateur · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace CandidaturesOrdinateurSpontanee du paquet 1 du 17.12.2026

### CandidaturesSelection
- Écran : Téléphone · Offres : sélection multiple
- Route : /candidatures/offres (sélection) · Téléphone · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : « Offre expirée » en --warning (#A8540E) sur --warning-box-bg (#FBF0DF) ; pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Rendez-vous1
- Remplace CandidaturesSelection du paquet 1 du 17.12.2026

### CandidaturesSelectionSombre
- Écran : Sombre · Offres : sélection multiple
- Route : /candidatures/offres (sélection) · Téléphone · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : « Offre expirée » en --warning (#F2A766) sur --warning-box-bg (#3A281E) ; pastille de nombre orange (Rendez-vous) : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Rendez-vous1
- Remplace CandidaturesSelectionSombre du paquet 1 du 17.12.2026

### CandidaturesSombre
- Écran : Sombre · Candidatures
- Route : /candidatures/offres · Téléphone · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Rendez-vous1
- Remplace CandidaturesSombre du paquet 1 du 17.12.2026

### CandidaturesVide
- Écran : Téléphone · Candidatures vides, aucune alerte (premier passage)
- Route : /candidatures/offres · Téléphone · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Rendez-vous
- Remplace CandidaturesVide du paquet 1 du 17.12.2026

### CandidaturesVideAlertes
- Écran : Téléphone · Candidatures vides, alertes prêtes
- Route : /candidatures/offres · Téléphone · clair
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Rendez-vous
- Remplace CandidaturesVideAlertes du paquet 1 du 17.12.2026

### CandidaturesVideAlertesSombre
- Écran : Sombre · Candidatures vides, alertes prêtes
- Route : /candidatures/offres · Téléphone · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Rendez-vous
- Remplace CandidaturesVideAlertesSombre du paquet 1 du 17.12.2026

### CandidaturesVideSombre
- Écran : Sombre · Candidatures vides, aucune alerte
- Route : /candidatures/offres · Téléphone · sombre
- Composants : AppHeader, FolderTabs, OfferCard, ScoreTile, CompanyLogo, StatusPill, CountBadge, BottomNav
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Rendez-vous
- Remplace CandidaturesVideSombre du paquet 1 du 17.12.2026

### ChargementCV
- Écran : Téléphone · Lecture du CV en cours
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : étapes à venir de l’écran de chargement : texte --text-secondary (#596070) au lieu de #8C8478
- Remplace ChargementCV du paquet 1 du 17.12.2026

### ChargementCVSombre
- Écran : Sombre · Lecture du CV
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : étapes à venir de l’écran de chargement : texte --text-secondary (#ABA398) au lieu de #8C8478
- Remplace ChargementCVSombre du paquet 1 du 17.12.2026

### ChargementLettre
- Écran : Téléphone · Écriture de la lettre en cours
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : étapes à venir de l’écran de chargement : texte --text-secondary (#596070) au lieu de #8C8478
- Remplace ChargementLettre du paquet 1 du 17.12.2026

### ChargementLettreSombre
- Écran : Sombre · Écriture de la lettre
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : étapes à venir de l’écran de chargement : texte --text-secondary (#ABA398) au lieu de #8C8478
- Remplace ChargementLettreSombre du paquet 1 du 17.12.2026

### DroitsExport
- Écran : Téléphone · Exporter tes droits
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Masquer les montants
- Remplace DroitsExport du paquet 1 du 17.12.2026

### DroitsExportSombre
- Écran : Sombre · Exporter tes droits
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Masquer les montants
- Remplace DroitsExportSombre du paquet 1 du 17.12.2026

### Envoyees
- Écran : Téléphone · Candidatures, envoyées
- Route : /candidatures/suivi · Téléphone · clair
- Composants : AppHeader, FolderTabs, SentCard, StatusPill, EmptyState
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Offres3, Rendez-vous1
- Remplace Envoyees du paquet 1 du 17.12.2026

### EnvoyeesSombre
- Écran : Sombre · Envoyées
- Route : /candidatures/suivi · Téléphone · sombre
- Composants : AppHeader, FolderTabs, SentCard, StatusPill, EmptyState
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Offres3, Rendez-vous1
- Remplace EnvoyeesSombre du paquet 1 du 17.12.2026

### EnvoyeesVide
- Écran : Téléphone · Envoyées, aucune candidature
- Route : /candidatures/suivi · Téléphone · clair
- Composants : AppHeader, FolderTabs, SentCard, StatusPill, EmptyState
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Offres, Rendez-vous
- Remplace EnvoyeesVide du paquet 1 du 17.12.2026

### EnvoyeesVideSombre
- Écran : Sombre · Envoyées, aucune candidature
- Route : /candidatures/suivi · Téléphone · sombre
- Composants : AppHeader, FolderTabs, SentCard, StatusPill, EmptyState
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Offres, Rendez-vous
- Remplace EnvoyeesVideSombre du paquet 1 du 17.12.2026

### ExtAlerte
- Écran : Extension · Formulaire d'alerte rempli
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtAlerte du paquet 1 du 17.12.2026

### ExtAlerteCodeAttente
- Écran : Extension, alerte, code en attente
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtAlerteCodeAttente du paquet 1 du 17.12.2026

### ExtAlerteCodeAttenteSombre
- Écran : Sombre · Extension, alerte, code en attente
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtAlerteCodeAttenteSombre du paquet 1 du 17.12.2026

### ExtAlerteCodeColle
- Écran : Extension, alerte, code collé
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtAlerteCodeColle du paquet 1 du 17.12.2026

### ExtAlerteCodeColleSombre
- Écran : Sombre · Extension, alerte, code collé
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtAlerteCodeColleSombre du paquet 1 du 17.12.2026

### ExtAlerteCodeSecours
- Écran : Extension, alerte, code à coller soi-même
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Copier le code, Réglages de l’extension
- Remplace ExtAlerteCodeSecours du paquet 1 du 17.12.2026

### ExtAlerteCodeSecoursSombre
- Écran : Sombre · Extension, alerte, code à coller soi-même
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Copier le code, Réglages de l’extension
- Remplace ExtAlerteCodeSecoursSombre du paquet 1 du 17.12.2026

### ExtAlerteSombre
- Écran : Sombre · Extension, alerte, formulaire rempli
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtAlerteSombre du paquet 1 du 17.12.2026

### ExtAlerteTerminee
- Écran : Extension, alerte créée
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtAlerteTerminee du paquet 1 du 17.12.2026

### ExtAlerteTermineeSombre
- Écran : Sombre · Extension, alerte créée
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtAlerteTermineeSombre du paquet 1 du 17.12.2026

### ExtAnnonce
- Écran : Extension · Envoyer une annonce
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtAnnonce du paquet 1 du 17.12.2026

### ExtAnnonceSombre
- Écran : Sombre · Envoyer une annonce
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtAnnonceSombre du paquet 1 du 17.12.2026

### ExtAutreSite
- Écran : Extension · Autre site
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtAutreSite du paquet 1 du 17.12.2026

### ExtAutreSiteSombre
- Écran : Sombre · Autre site
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtAutreSiteSombre du paquet 1 du 17.12.2026

### ExtJobRoom
- Écran : Extension · Job-Room, remplir les recherches
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension, Voir
- Remplace ExtJobRoom du paquet 1 du 17.12.2026

### ExtJobRoomFin
- Écran : Extension · Job-Room, tout est rempli
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtJobRoomFin du paquet 1 du 17.12.2026

### ExtJobRoomFinSombre
- Écran : Sombre · Extension · Job-Room, tout est rempli
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtJobRoomFinSombre du paquet 1 du 17.12.2026

### ExtJobRoomSombre
- Écran : Sombre · Extension · Job-Room, remplir
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension, Voir
- Remplace ExtJobRoomSombre du paquet 1 du 17.12.2026

### ExtNonConnecte
- Écran : Extension · Non connectée
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtNonConnecte du paquet 1 du 17.12.2026

### ExtNonConnecteSombre
- Écran : Sombre · Non connectée
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Réglages de l’extension
- Remplace ExtNonConnecteSombre du paquet 1 du 17.12.2026

### Filtres
- Écran : Téléphone · Filtres (feuille du bas)
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1) ; puce de filtre choisie : --primary-soft #E8ECFB, texte --primary-text #1A3496 au lieu de l’encre pleine
- Remplace Filtres du paquet 1 du 17.12.2026

### FiltresEnvoyees
- Écran : Téléphone · Filtres des envoyées (feuille du bas)
- Route : à confirmer · Téléphone · clair
- Composants : AppHeader, FolderTabs, SentCard, StatusPill, EmptyState
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace FiltresEnvoyees du paquet 1 du 17.12.2026

### FiltresSombre
- Écran : Sombre · Téléphone · Filtres (feuille du bas)
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1) ; puce de filtre choisie : --primary-soft #232B45, texte --primary-text #AEBDFF au lieu de l’encre pleine
- Remplace FiltresSombre du paquet 1 du 17.12.2026

### MaCandidatureCV
- Écran : Téléphone · Ma candidature, CV, changements visibles
- Route : /candidatures/offres/:id/preparer · Téléphone · clair
- Composants : AppHeader, StepTabs, Composer, bottom-bar, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : 3Postuler, ✓Lettre
- Remplace MaCandidatureCV du paquet 1 du 17.12.2026

### MaCandidatureCVPourquoi
- Écran : Téléphone · Ma candidature, CV, pourquoi (feuille)
- Route : /candidatures/offres/:id/preparer · Téléphone · clair
- Composants : AppHeader, StepTabs, Composer, bottom-bar, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : 3Postuler, ✓Lettre
- Remplace MaCandidatureCVPourquoi du paquet 1 du 17.12.2026

### MaCandidatureCVPourquoiSombre
- Écran : Sombre · Ma candidature, CV, pourquoi (feuille)
- Route : /candidatures/offres/:id/preparer · Téléphone · sombre
- Composants : AppHeader, StepTabs, Composer, bottom-bar, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : 3Postuler, ✓Lettre
- Remplace MaCandidatureCVPourquoiSombre du paquet 1 du 17.12.2026

### MaCandidatureCVRecherche
- Écran : Téléphone · Ma candidature, CV, recherche
- Route : /candidatures/offres/:id/preparer · Téléphone · clair
- Composants : AppHeader, StepTabs, Composer, bottom-bar, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : 3Postuler, ✓Lettre
- Remplace MaCandidatureCVRecherche du paquet 1 du 17.12.2026

### MaCandidatureCVRechercheSombre
- Écran : Sombre · Ma candidature, CV, recherche
- Route : /candidatures/offres/:id/preparer · Téléphone · sombre
- Composants : AppHeader, StepTabs, Composer, bottom-bar, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : 3Postuler, ✓Lettre
- Remplace MaCandidatureCVRechercheSombre du paquet 1 du 17.12.2026

### MaCandidatureCVSombre
- Écran : Sombre · Ma candidature, CV, changements visibles
- Route : /candidatures/offres/:id/preparer · Téléphone · sombre
- Composants : AppHeader, StepTabs, Composer, bottom-bar, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : 3Postuler, ✓Lettre
- Remplace MaCandidatureCVSombre du paquet 1 du 17.12.2026

### MaCandidatureV2
- Écran : Téléphone · Ma candidature (états e = lettre, attente, email, formulaire, fin, finpreuve)
- Route : /candidatures/offres/:id/preparer · Téléphone · clair
- Composants : AppHeader, StepTabs, Composer, bottom-bar, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : 2CV, 3Postuler
- Remplace MaCandidatureV2 du paquet 1 du 17.12.2026

### MaCandidatureV2Sombre
- Écran : Sombre · Ma candidature
- Route : /candidatures/offres/:id/preparer · Téléphone · sombre
- Composants : AppHeader, StepTabs, Composer, bottom-bar, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : 2CV, 3Postuler
- Remplace MaCandidatureV2Sombre du paquet 1 du 17.12.2026

### OffreExpiree
- Écran : Téléphone · Offre signalée expirée
- Route : /candidatures/offres/:id · Téléphone · clair
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : « Offre expirée » en --warning sur --warning-box-bg
- Remplace OffreExpiree du paquet 1 du 17.12.2026

### OffreExpireeSombre
- Écran : Sombre · Offre signalée expirée
- Route : /candidatures/offres/:id · Téléphone · sombre
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : « Offre expirée » en --warning (#F2A766)
- Remplace OffreExpireeSombre du paquet 1 du 17.12.2026

### OnboardingAlertePile2
- Écran : Téléphone · Alerte en pile, 2 : coller l’adresse
- Route : /bienvenue · Téléphone · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Modifier
- Remplace OnboardingAlertePile2 du paquet 1 du 17.12.2026

### OnboardingAlertePile2Sombre
- Écran : Sombre · Alerte en pile, 2 : coller l’adresse
- Route : /bienvenue · Téléphone · sombre
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Modifier
- Remplace OnboardingAlertePile2Sombre du paquet 1 du 17.12.2026

### OnboardingAlertePile3
- Écran : Téléphone · Alerte en pile, 3 : recopier le code
- Route : /bienvenue · Téléphone · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Modifier
- Remplace OnboardingAlertePile3 du paquet 1 du 17.12.2026

### OnboardingAlertePile3Expire
- Écran : Téléphone · Alerte en pile, 3 : code expiré
- Route : /bienvenue · Téléphone · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Modifier
- Remplace OnboardingAlertePile3Expire du paquet 1 du 17.12.2026

### OnboardingAlertePile3ExpireSombre
- Écran : Sombre · Alerte en pile, 3 : code expiré
- Route : /bienvenue · Téléphone · sombre
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Modifier
- Remplace OnboardingAlertePile3ExpireSombre du paquet 1 du 17.12.2026

### OnboardingAlertePile3Sombre
- Écran : Sombre · Alerte en pile, 3 : recopier le code
- Route : /bienvenue · Téléphone · sombre
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Modifier
- Remplace OnboardingAlertePile3Sombre du paquet 1 du 17.12.2026

### OnboardingOrdinateur
- Écran : Ordinateur · Premiers pas, étape 1 (sans CV)
- Route : /bienvenue · Ordinateur · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (24 × 24 px sur ordinateur) : En savoir plus
- Remplace OnboardingOrdinateur du paquet 1 du 17.12.2026

### OnboardingOrdinateurAlerteExtPileSuivi
- Écran : Ordinateur · Alerte avec l’extension en pile, suivi
- Route : /bienvenue · Ordinateur · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (24 × 24 px sur ordinateur) : Rouvrir
- Remplace OnboardingOrdinateurAlerteExtPileSuivi du paquet 1 du 17.12.2026

### OnboardingOrdinateurAlerteExtPileSuiviSombre
- Écran : Sombre · Ordinateur · Alerte avec l’extension en pile, suivi
- Route : /bienvenue · Ordinateur · sombre
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (24 × 24 px sur ordinateur) : Rouvrir
- Remplace OnboardingOrdinateurAlerteExtPileSuiviSombre du paquet 1 du 17.12.2026

### OnboardingOrdinateurAlertePile2
- Écran : Ordinateur · Alerte en pile, 2 : coller l’adresse
- Route : /bienvenue · Ordinateur · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (24 × 24 px sur ordinateur) : Modifier
- Remplace OnboardingOrdinateurAlertePile2 du paquet 1 du 17.12.2026

### OnboardingOrdinateurAlertePile2Sombre
- Écran : Sombre · Ordinateur · Alerte en pile, 2 : coller l’adresse
- Route : /bienvenue · Ordinateur · sombre
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (24 × 24 px sur ordinateur) : Modifier
- Remplace OnboardingOrdinateurAlertePile2Sombre du paquet 1 du 17.12.2026

### OnboardingOrdinateurAlertePile3
- Écran : Ordinateur · Alerte en pile, 3 : recopier le code
- Route : /bienvenue · Ordinateur · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (24 × 24 px sur ordinateur) : Modifier
- Remplace OnboardingOrdinateurAlertePile3 du paquet 1 du 17.12.2026

### OnboardingOrdinateurAlertePile3Expire
- Écran : Ordinateur · Alerte en pile, 3 : code expiré
- Route : /bienvenue · Ordinateur · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (24 × 24 px sur ordinateur) : Modifier
- Remplace OnboardingOrdinateurAlertePile3Expire du paquet 1 du 17.12.2026

### OnboardingOrdinateurAlertePile3ExpireSombre
- Écran : Sombre · Ordinateur · Alerte en pile, 3 : code expiré
- Route : /bienvenue · Ordinateur · sombre
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (24 × 24 px sur ordinateur) : Modifier
- Remplace OnboardingOrdinateurAlertePile3ExpireSombre du paquet 1 du 17.12.2026

### OnboardingOrdinateurAlertePile3Sombre
- Écran : Sombre · Ordinateur · Alerte en pile, 3 : recopier le code
- Route : /bienvenue · Ordinateur · sombre
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (24 × 24 px sur ordinateur) : Modifier
- Remplace OnboardingOrdinateurAlertePile3Sombre du paquet 1 du 17.12.2026

### OnboardingOrdinateurCV
- Écran : Ordinateur · Premiers pas, CV lu
- Route : /bienvenue · Ordinateur · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (24 × 24 px sur ordinateur) : En savoir plus
- Remplace OnboardingOrdinateurCV du paquet 1 du 17.12.2026

### OnboardingOrdinateurCoupure
- Écran : Ordinateur · Premiers pas, connexion interrompue
- Route : /bienvenue · Ordinateur · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (24 × 24 px sur ordinateur) : En savoir plus
- Remplace OnboardingOrdinateurCoupure du paquet 1 du 17.12.2026

### OnboardingOrdinateurLecture
- Écran : Ordinateur · Premiers pas, lecture du CV
- Route : /bienvenue · Ordinateur · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (24 × 24 px sur ordinateur) : En savoir plus
- Remplace OnboardingOrdinateurLecture du paquet 1 du 17.12.2026

### OnboardingOrdinateurProfil
- Écran : Ordinateur · Premiers pas, CV non lu : compléter le profil
- Route : /bienvenue (profil) · Ordinateur · clair
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : sous-titre « jobA1 n’a pas pu lire ton CV… » et phrases sous les titres de section retirées (« Commence par la plus récente… », « Une langue non renseignée n’écarte aucun… », « Pour l’en-tête de tes lettres. Jamais en… ») ; formulaires Expériences et Coordonnées posés sur le fond (plus de carte autour des champs), étiquettes des champs découpées sur le fond de page
- Remplace OnboardingOrdinateurProfil du paquet 1 du 17.12.2026

### OnboardingOrdinateurProfilSombre
- Écran : Ordinateur · Premiers pas, CV non lu (sombre)
- Route : /bienvenue (profil) · Ordinateur · sombre
- Composants : StepProgress, FormField, Illustration
- États : ceux du titre de la planche (inchangés)
- Ce qui change : sous-titre « jobA1 n’a pas pu lire ton CV… » et phrases sous les titres de section retirées (« Commence par la plus récente… », « Une langue non renseignée n’écarte aucun… », « Pour l’en-tête de tes lettres. Jamais en… ») ; formulaires Expériences et Coordonnées posés sur le fond (plus de carte autour des champs), étiquettes des champs découpées sur le fond de page
- Remplace OnboardingOrdinateurProfilSombre du paquet 1 du 17.12.2026

### Orp
- Écran : Téléphone · Bilan, onglet ORP
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange : --warning #A8540E, chiffre blanc (contraste 5,33:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Formations, Résultats
- Remplace Orp du paquet 1 du 17.12.2026

### OrpMois
- Écran : Téléphone · Bilan ORP, mois déplié
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Formations, Résultats
- Remplace OrpMois du paquet 1 du 17.12.2026

### OrpMoisActions
- Écran : Téléphone · Bilan ORP, exporter et ajouter une recherche
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Formations, Résultats
- Remplace OrpMoisActions du paquet 1 du 17.12.2026

### OrpMoisActionsSombre
- Écran : Sombre · Bilan ORP, exporter et ajouter une recherche
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Formations, Résultats
- Remplace OrpMoisActionsSombre du paquet 1 du 17.12.2026

### OrpMoisAncien
- Écran : Téléphone · Bilan ORP, mois ancien pas encore remis
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Déjà remis, Formations, Remettre octobre, Résultats
- Remplace OrpMoisAncien du paquet 1 du 17.12.2026

### OrpMoisAncienSombre
- Écran : Sombre · Bilan ORP, mois ancien pas encore remis
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Déjà remis, Formations, Remettre octobre, Résultats
- Remplace OrpMoisAncienSombre du paquet 1 du 17.12.2026

### OrpMoisSombre
- Écran : Sombre · Bilan ORP, mois déplié
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Formations, Résultats
- Remplace OrpMoisSombre du paquet 1 du 17.12.2026

### OrpSombre
- Écran : Sombre · Bilan, onglet ORP
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Formations, Résultats
- Remplace OrpSombre du paquet 1 du 17.12.2026

### PremiersPas6Langues
- Écran : Téléphone · Premiers pas, question 6 sur 6 : langues
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : + Ajouter une langue
- Remplace PremiersPas6Langues du paquet 1 du 17.12.2026

### PremiersPas6LanguesSombre
- Écran : Sombre · Premiers pas, question 6 sur 6
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : + Ajouter une langue
- Remplace PremiersPas6LanguesSombre du paquet 1 du 17.12.2026

### PreparerOrdinateurCV
- Écran : Ordinateur · Préparer, le CV adapté n’a pas pu être préparé
- Route : /candidatures/offres/:id/preparer · Ordinateur · clair
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : erreur de préparation : message et « Réessayer » posés sur le fond de la zone d’aperçu, sans carte ni feuille squelette dessous (règle : pas de carte dans une carte) ; même hauteur que la feuille pour éviter un saut
- Remplace PreparerOrdinateurCV du paquet 1 du 17.12.2026

### PreparerOrdinateurCVSombre
- Écran : Sombre · Préparer, le CV adapté n’a pas pu être préparé
- Route : /candidatures/offres/:id/preparer · Ordinateur · sombre
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : erreur de préparation : message et « Réessayer » posés sur le fond de la zone d’aperçu, sans carte ni feuille squelette dessous (règle : pas de carte dans une carte) ; même hauteur que la feuille pour éviter un saut
- Remplace PreparerOrdinateurCVSombre du paquet 1 du 17.12.2026

### PreparerOrdinateurLettreVide
- Écran : Ordinateur · Préparer, la lettre n’a pas pu être écrite
- Route : /candidatures/offres/:id/preparer · Ordinateur · clair
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : erreur de préparation : message et « Réessayer » posés sur le fond de la zone d’aperçu, sans carte ni feuille squelette dessous (règle : pas de carte dans une carte) ; même hauteur que la feuille pour éviter un saut
- Remplace PreparerOrdinateurLettreVide du paquet 1 du 17.12.2026

### PreparerOrdinateurLettreVideSombre
- Écran : Sombre · Préparer, la lettre n’a pas pu être écrite
- Route : /candidatures/offres/:id/preparer · Ordinateur · sombre
- Composants : AppHeader, StepTabs, Composer, Card, aperçu papier
- États : ceux du titre de la planche (inchangés)
- Ce qui change : erreur de préparation : message et « Réessayer » posés sur le fond de la zone d’aperçu, sans carte ni feuille squelette dessous (règle : pas de carte dans une carte) ; même hauteur que la feuille pour éviter un saut
- Remplace PreparerOrdinateurLettreVideSombre du paquet 1 du 17.12.2026

### ProfilOrdinateurCV
- Écran : Ordinateur · Profil, CV à relire (états)
- Route : à confirmer · Ordinateur · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace ProfilOrdinateurCV du paquet 1 du 17.12.2026

### ProfilTel
- Écran : Téléphone · Mon profil, CV à relire (états)
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange : --warning #A8540E, chiffre blanc (contraste 5,33:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : + Ajouter
- Remplace ProfilTel du paquet 1 du 17.12.2026

### ProfilTelObjectif
- Écran : Téléphone · Profil, objectif du mois
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace ProfilTelObjectif du paquet 1 du 17.12.2026

### ProfilTelObjectifMax
- Écran : Téléphone · Profil, objectif au maximum
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace ProfilTelObjectifMax du paquet 1 du 17.12.2026

### ProfilTelObjectifMaxSombre
- Écran : Sombre · Profil, objectif au maximum
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1)
- Remplace ProfilTelObjectifMaxSombre du paquet 1 du 17.12.2026

### ProfilTelOrp
- Écran : Téléphone · Profil, suivi ORP inscrit
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange : --warning #A8540E, chiffre blanc (contraste 5,33:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : + Ajouter
- Remplace ProfilTelOrp du paquet 1 du 17.12.2026

### ProfilTelOrpSombre
- Écran : Sombre · Profil, suivi ORP inscrit
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : + Ajouter
- Remplace ProfilTelOrpSombre du paquet 1 du 17.12.2026

### ProfilTelRemplacerCV
- Écran : Téléphone · Remplacer le CV
- Route : à confirmer · Téléphone · clair
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace ProfilTelRemplacerCV du paquet 1 du 17.12.2026

### ProfilTelSombre
- Écran : Téléphone · Mon profil (sombre)
- Route : à confirmer · Téléphone · sombre
- Composants : voir la planche
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : + Ajouter
- Remplace ProfilTelSombre du paquet 1 du 17.12.2026

### Reglages
- Écran : Téléphone · Réglages (notifications, extension, état du service)
- Route : /reglages · Téléphone · clair
- Composants : AppHeader, GroupedList, SettingRow, SegmentedControl
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : (sans texte), Envoyer
- Remplace Reglages du paquet 1 du 17.12.2026

### ReglagesConnexions
- Écran : Get'emAll · 2. Réglages, connexions
- Route : /reglages · Téléphone · clair
- Composants : AppHeader, GroupedList, SettingRow, SegmentedControl
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : (sans texte), Envoyer
- Remplace ReglagesConnexions du paquet 1 du 17.12.2026

### ReglagesConnexionsSombre
- Écran : Get'emAll · 2. Réglages, connexions (sombre)
- Route : /reglages · Téléphone · sombre
- Composants : AppHeader, GroupedList, SettingRow, SegmentedControl
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : (sans texte), Envoyer
- Remplace ReglagesConnexionsSombre du paquet 1 du 17.12.2026

### ReglagesOrdinateurPause
- Écran : Ordinateur · Réglages : pause (une seule plage)
- Route : /reglages · Ordinateur · clair
- Composants : AppHeader, GroupedList, SettingRow, SegmentedControl
- États : ceux du titre de la planche (inchangés)
- Ce qui change : plage choisie (« 22 déc. → 4 janv. · 14 jours ») posée sur le fond de la fenêtre, sans cadre
- Remplace ReglagesOrdinateurPause du paquet 1 du 17.12.2026

### ReglagesOrdinateurPauseSombre
- Écran : Sombre · Ordinateur · Réglages : pause (une seule plage)
- Route : /reglages · Ordinateur · sombre
- Composants : AppHeader, GroupedList, SettingRow, SegmentedControl
- États : ceux du titre de la planche (inchangés)
- Ce qui change : plage choisie (« 22 déc. → 4 janv. · 14 jours ») posée sur le fond de la fenêtre, sans cadre
- Remplace ReglagesOrdinateurPauseSombre du paquet 1 du 17.12.2026

### ReglagesSombre
- Écran : Sombre · Réglages (notifications, extension, état du service)
- Route : /reglages · Téléphone · sombre
- Composants : AppHeader, GroupedList, SettingRow, SegmentedControl
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : (sans texte), Envoyer
- Remplace ReglagesSombre du paquet 1 du 17.12.2026

### RelanceOrdinateurV2
- Écran : Ordinateur · Relance (volet)
- Route : /candidatures/relances · Ordinateur · clair
- Composants : AppHeader, Card, StepProgress, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace RelanceOrdinateurV2 du paquet 1 du 17.12.2026

### RelanceOrdinateurV2Sombre
- Écran : Ordinateur sombre · Relance (volet)
- Route : /candidatures/relances · Ordinateur · sombre
- Composants : AppHeader, Card, StepProgress, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1)
- Remplace RelanceOrdinateurV2Sombre du paquet 1 du 17.12.2026

### RendezVous
- Écran : Téléphone · Candidatures, rendez-vous
- Route : /candidatures/rendez-vous-orp · Téléphone · clair
- Composants : AppHeader, FolderTabs, Card, CalendarDate, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Offres3
- Remplace RendezVous du paquet 1 du 17.12.2026

### RendezVousFeuilleOrdinateurV2
- Écran : Ordinateur · Veille de rendez-vous (volet)
- Route : /candidatures/rendez-vous-orp · Ordinateur · clair
- Composants : AppHeader, FolderTabs, Card, CalendarDate, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #F1EEE7 / --logo-tile-fg #3D4250, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace RendezVousFeuilleOrdinateurV2 du paquet 1 du 17.12.2026

### RendezVousFeuilleOrdinateurV2Sombre
- Écran : Ordinateur sombre · Veille de rendez-vous (volet)
- Route : /candidatures/rendez-vous-orp · Ordinateur · sombre
- Composants : AppHeader, FolderTabs, Card, CalendarDate, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #2C2722 / --logo-tile-fg #D9D2C7, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace RendezVousFeuilleOrdinateurV2Sombre du paquet 1 du 17.12.2026

### RendezVousPreparer
- Écran : Téléphone · Préparer le rendez-vous (feuille)
- Route : /candidatures/rendez-vous-orp · Téléphone · clair
- Composants : AppHeader, FolderTabs, Card, CalendarDate, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning #A8540E, chiffre blanc (contraste 5,33:1)
- Remplace RendezVousPreparer du paquet 1 du 17.12.2026

### RendezVousPreparerSombre
- Écran : Sombre · Préparer le rendez-vous (feuille)
- Route : /candidatures/rendez-vous-orp · Téléphone · sombre
- Composants : AppHeader, FolderTabs, Card, CalendarDate, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1)
- Remplace RendezVousPreparerSombre du paquet 1 du 17.12.2026

### RendezVousSombre
- Écran : Sombre · Rendez-vous
- Route : /candidatures/rendez-vous-orp · Téléphone · sombre
- Composants : AppHeader, FolderTabs, Card, CalendarDate, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : pastille de nombre orange (Rendez-vous) : --warning sombre #F2A766, chiffre #171411 (contraste 9,17:1) ; zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Offres3
- Remplace RendezVousSombre du paquet 1 du 17.12.2026

### RendezVousVide
- Écran : Téléphone · Rendez-vous, aucun
- Route : /candidatures/rendez-vous-orp · Téléphone · clair
- Composants : AppHeader, FolderTabs, Card, CalendarDate, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Offres
- Remplace RendezVousVide du paquet 1 du 17.12.2026

### RendezVousVideSombre
- Écran : Sombre · Rendez-vous, aucun
- Route : /candidatures/rendez-vous-orp · Téléphone · sombre
- Composants : AppHeader, FolderTabs, Card, CalendarDate, LinkedDetail
- États : ceux du titre de la planche (inchangés)
- Ce qui change : zone touchable agrandie sans changer l’aspect (44 px au téléphone) : Envoyées, Offres
- Remplace RendezVousVideSombre du paquet 1 du 17.12.2026

### TrierOffresCurseurDroite
- Écran : Téléphone · Trier, curseur glissé à droite (Garder)
- Route : /aujourdhui/tri · Téléphone · clair
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : côté non visé du curseur (« Écarter » ou « Garder » pendant le glissement) : --text-secondary au lieu de #B5AFA3 / #6E665C
- Remplace TrierOffresCurseurDroite du paquet 1 du 17.12.2026

### TrierOffresCurseurDroiteSombre
- Écran : Sombre · Trier, curseur glissé à droite (Garder)
- Route : /aujourdhui/tri · Téléphone · sombre
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : côté non visé du curseur (« Écarter » ou « Garder » pendant le glissement) : --text-secondary au lieu de #B5AFA3 / #6E665C
- Remplace TrierOffresCurseurDroiteSombre du paquet 1 du 17.12.2026

### TrierOffresCurseurGauche
- Écran : Téléphone · Trier, curseur glissé à gauche (Écarter)
- Route : /aujourdhui/tri · Téléphone · clair
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : côté non visé du curseur (« Écarter » ou « Garder » pendant le glissement) : --text-secondary au lieu de #B5AFA3 / #6E665C
- Remplace TrierOffresCurseurGauche du paquet 1 du 17.12.2026

### TrierOffresCurseurGaucheSombre
- Écran : Sombre · Trier, curseur glissé à gauche (Écarter)
- Route : /aujourdhui/tri · Téléphone · sombre
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : côté non visé du curseur (« Écarter » ou « Garder » pendant le glissement) : --text-secondary au lieu de #B5AFA3 / #6E665C
- Remplace TrierOffresCurseurGaucheSombre du paquet 1 du 17.12.2026

### TrierOffresOrdinateurV2
- Écran : Ordinateur · Trier les offres, éventail (e = ferme, etale, dos)
- Route : /aujourdhui/tri · Ordinateur · clair
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #F1EEE7 / --logo-tile-fg #3D4250, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace TrierOffresOrdinateurV2 du paquet 1 du 17.12.2026

### TrierOffresOrdinateurV2Deux
- Écran : Ordinateur · Trier, 2 offres (e = ferme, etale, dos)
- Route : /aujourdhui/tri · Ordinateur · clair
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #F1EEE7 / --logo-tile-fg #3D4250, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace TrierOffresOrdinateurV2Deux du paquet 1 du 17.12.2026

### TrierOffresOrdinateurV2DeuxSombre
- Écran : Ordinateur sombre · Trier, 2 offres
- Route : /aujourdhui/tri · Ordinateur · sombre
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #2C2722 / --logo-tile-fg #D9D2C7, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace TrierOffresOrdinateurV2DeuxSombre du paquet 1 du 17.12.2026

### TrierOffresOrdinateurV2Sombre
- Écran : Ordinateur sombre · Trier les offres, éventail
- Route : /aujourdhui/tri · Ordinateur · sombre
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #2C2722 / --logo-tile-fg #D9D2C7, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace TrierOffresOrdinateurV2Sombre du paquet 1 du 17.12.2026

### TrierOffresOrdinateurV2Une
- Écran : Ordinateur · Trier, 1 offre (e = ferme, etale, dos)
- Route : /aujourdhui/tri · Ordinateur · clair
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #F1EEE7 / --logo-tile-fg #3D4250, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace TrierOffresOrdinateurV2Une du paquet 1 du 17.12.2026

### TrierOffresOrdinateurV2UneSombre
- Écran : Ordinateur sombre · Trier, 1 offre
- Route : /aujourdhui/tri · Ordinateur · sombre
- Composants : AppHeader, Card, ScoreTile, CompanyLogo, StatusPill, bottom-bar
- États : ceux du titre de la planche (inchangés)
- Ce qui change : tuiles d’initiales de l’éventail (NC, RL, AS) : tuile beige --logo-tile-bg #2C2722 / --logo-tile-fg #D9D2C7, comme OfferFan dans l’app, au lieu du voile noir à 18 %
- Remplace TrierOffresOrdinateurV2UneSombre du paquet 1 du 17.12.2026


## Questions

1. Phrases sous les titres d’OnboardingOrdinateurProfil : « Pour l’en-tête de tes lettres. Jamais envoyées sans ton accord. » rassurait sur les données. Recommandation : la remettre sous forme d’encart doux dans la section Coordonnées (règle : une explication devient une pastille ou un encart).
2. Carrés de note blancs de l’éventail en sombre. Recommandation : garder le dessin de l’app (le blanc est l’encre de la carte bleue) et l’écrire comme exception dans les consignes.
3. Question n° 4 du paquet 1 (« ⋯ » aussi sur ordinateur) : toujours ouverte, je l’applique dès ton accord.
