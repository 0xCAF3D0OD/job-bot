# Paquet 2 (cibles de 44 px) : à lire en premier, 18.12

Ce paquet est celui du 17.12 (15 h 10), renvoyé tel quel, avec une seule correction : OnboardingOrdinateurProfil et OnboardingOrdinateurProfilSombre portaient encore une adresse « lea.martin@… » ; elles ont l'adresse fictive « camille.exemple@exemple.ch » (planches et captures refaites).

## Règle des cibles (inchangée)

- Téléphone : toute cible fait au moins 44 × 44 px ; ordinateur : 24 × 24 px. L'aspect ne change pas.
- Une planche marque chaque élément agrandi avec `data-cible` ; une règle CSS pose une zone invisible centrée :
  `[data-cible]{position:relative}[data-cible]::after{content:"";position:absolute;left:50%;top:50%;width:44px;height:44px;min-width:100%;min-height:100%;transform:translate(-50%,-50%)}` (24px sur ordinateur).
- Résultat du script de contrôle sur les 185 planches du paquet, le 17.12 : cible téléphone 104 planches / 193 écarts avant, 0 après ; cible ordinateur 12 / 12 avant, 0 après (détail : controle/avant.md, controle/apres.md).

## Ordre d'application

Appliquer ce paquet avant les paquets suivants du 17.12. 60 de ses planches ont une version plus récente dans un paquet plus tardif ; elles gardent toutes leurs cibles de 44 px (script de contrôle : cible téléphone 0 sur ces versions) :

- jobA1_maquette_2026-12-17_fiche-offre-telephone : OffreExpiree, OffreExpireeSombre.
- jobA1_maquette_2026-12-17_listes-pile (onglets en pastilles, listes en pile) : AjouterOffreTel, AjouterRechercheOrpTel, AjouterRechercheOrpTelSombre, AucuneOffre, BilanCatalogue, BilanCatalogueSombre, BilanChargement, BilanChargementSombre, BilanErreur, BilanErreurSombre, BilanFormations, BilanFormationsSombre, BilanFormationsVide, BilanFormationsVideSombre, BilanResultats, BilanTropTot, BilanTropTotSombre, Candidatures, CandidaturesAgence, CandidaturesAgenceSombre, CandidaturesGlisser, CandidaturesGlisserSombre, CandidaturesSelection, CandidaturesSelectionSombre, CandidaturesSombre, CandidaturesVide, CandidaturesVideAlertes, CandidaturesVideAlertesSombre, CandidaturesVideSombre, Envoyees, EnvoyeesSombre, EnvoyeesVide, EnvoyeesVideSombre, Filtres, FiltresEnvoyees, FiltresSombre, MaCandidatureCV, MaCandidatureCVPourquoi, MaCandidatureCVPourquoiSombre, MaCandidatureCVRecherche, MaCandidatureCVRechercheSombre, MaCandidatureCVSombre, MaCandidatureV2, MaCandidatureV2Sombre, Orp, OrpMois, OrpMoisActions, OrpMoisActionsSombre, OrpMoisAncien, OrpMoisAncienSombre, OrpMoisSombre, OrpSombre, RendezVous, RendezVousPreparer, RendezVousPreparerSombre, RendezVousSombre, RendezVousVide, RendezVousVideSombre.

Pour ces planches, la version du paquet le plus récent fait foi ; les cibles y sont déjà.
