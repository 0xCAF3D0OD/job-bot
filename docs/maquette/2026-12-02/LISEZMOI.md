# Paquet jobA1_maquette_2026-12-02_lot5 : tuiles de score

À ranger dans docs/maquette/2026-12-02/.

## Échelle des tuiles

Une seule échelle, partout. C'est la règle de docs/design et de la planche Système.

| Score | Clair (fond / texte) | Sombre (fond / texte) |
|---|---|---|
| 75 et plus | #E3F3EA / #17734A | #1F3A2C / #62D497 |
| 50 à 74 | #FCEEDD / #A8540E | #3A2A1C / #F2A766 |
| moins de 50 | #ECEEF2 / #596070 | #2E2A26 / #ABA398 |

Corrigé dans les planches, 219 tuiles en tout :

- les tuiles de 50 à 74 qui étaient grises sont passées en orange ;
- les tuiles aux couleurs claires dans les planches sombres sont passées aux couleurs sombres.

Ne sont pas touchées :

- les pastilles posées sur une carte colorée de l'Aujourd'hui sur ordinateur (cartes orange, bleue ou jaune), qui suivent la couleur de leur carte ;
- les tuiles plus contrastées de l'Accueil sur téléphone (#BFE3CF et #F8D9B5), posées sur un fond teinté.

**Dans le code :** la couleur d'une tuile dépend seulement du score (75 et 50 sont les seuils) et du thème. Vérifie que la fonction commune fait bien ça, et ajoute un test aux valeurs 49, 50, 74 et 75.

## Écran final de l'onboarding sur ordinateur

OnboardingOrdinateurEtape3 et OnboardingOrdinateurEtape3Sombre (nouvelle) :

- « Proche · 92 » en vert dans la ligne devient une tuile de 48 px, avant « Écarter » et « Garder » ;
- les 3 offres sont dans une seule carte, séparées par des traits, au lieu de 3 cartes ;
- « Les suivantes arrivent chaque matin… » devient la dernière ligne de cette carte, au lieu d'un texte posé seul.

## Planches où les tuiles ont été corrigées

- AjouterEntretienOrdinateur
- AjouterEntretienOrdinateurSombre
- AjouterRechercheOrpTelSombre
- AucuneOffreOrdinateur
- Candidatures
- CandidaturesAgence
- CandidaturesAgenceSombre
- CandidaturesGlisser
- CandidaturesGlisserSombre
- CandidaturesOrdinateurAgence
- CandidaturesOrdinateurAgenceSombre
- CandidaturesOrdinateurAjouter
- CandidaturesOrdinateurAucuneOuverte
- CandidaturesOrdinateurAucuneOuverteSombre
- CandidaturesOrdinateurB
- CandidaturesOrdinateurBSombre
- CandidaturesOrdinateurEcartee
- CandidaturesOrdinateurEcarteeSombre
- CandidaturesOrdinateurEpinglee
- CandidaturesOrdinateurEpingleeSombre
- CandidaturesOrdinateurSelection
- CandidaturesOrdinateurSelectionSombre
- CandidaturesOrdinateurSpontanee
- CandidaturesOrdinateurStatut
- CandidaturesOrdinateurVide
- CandidaturesOrdinateurVideAlertes
- CandidaturesOrdinateurVideAlertesSombre
- CandidaturesOrdinateurVideSombre
- CandidaturesSelection
- CandidaturesSelectionSombre
- CandidaturesSombre
- EnvoyeesOrdinateurAucuneOuverte
- EnvoyeesOrdinateurAucuneOuverteSombre
- EnvoyeesOrdinateurVide
- EnvoyeesOrdinateurVideSombre
- EnvoyeesVide, EnvoyeesVideSombre (9.12, voir LISEZMOI_ENVOYEES_VIDE_0912.md)
- FairePointOrdinateur
- FairePointOrdinateurSombre
- Filtres
- FiltresSombre
- RelanceOrdinateurV2
- RelanceOrdinateurV2Sombre
- RendezVousOrdinateurAucunOuvert
- RendezVousOrdinateurAucunOuvertSombre
- RendezVousOrdinateurOuvert
- RendezVousOrdinateurOuvertSombre
- RendezVousOrdinateurVide
- RendezVousOrdinateurVideSombre