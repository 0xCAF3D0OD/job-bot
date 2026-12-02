# Paquet jobA1_maquette_2026-12-02_lot3

À ranger dans docs/maquette/2026-12-02/. Toutes les planches existent en clair et en sombre.

## Bugs 7, 8, 9 et 21

- **Bug 8, « Remplacer ton CV ? » :**
  - Téléphone (ProfilTelRemplacerCV) : une feuille monte du bas, sans croix. Elle dit ce qui change et ce qui ne change pas, et affiche le nom du nouveau fichier. « Remplacer » en plein, puis « Annuler » à contour, en bas sur toute la largeur.
  - Ordinateur (ProfilOrdinateurRemplacerCV) : une fenêtre centrée de 480 px, avec les boutons à droite : « Annuler » à contour, « Remplacer » plein.
- **Bug 9, critères changés :** un encart orange, parce que l'information dure tant que les alertes ne sont pas mises à jour. Texte : « Tes critères ont changé, pas encore tes alertes. »
  - Téléphone (AlertesTelCriteres) : bouton « Mettre à jour ».
  - Ordinateur (AlertesOrdinateurCriteres) : bouton « Mettre à jour les alertes ».
- **Bug 7, compte changé dans un autre onglet :** une barre noire « Ton compte a changé dans un autre onglet. » avec « Recharger ». Elle reste affichée jusqu'à ce qu'on recharge, et jamais en même temps qu'un autre message.
  - Téléphone (AccueilCompteChange) : au-dessus des onglets.
  - Ordinateur (AujourdhuiOrdinateurCompteChange) : centrée, en bas de l'écran.
- **Bug 21, inscrit à l'ORP :** pas de nouvelle ligne dans Compte. La ligne « Suivi ORP » du profil existe déjà, et une deuxième ligne ferait doublon. Elle affiche « Inscrit · 10 recherches par mois », ou « Pas inscrit ». Planches : ProfilTelOrp, ProfilOrdinateurOrp.

## Bilan › ORP (suite de la PR 1009)

- **#4, OrpMoisActions (téléphone) :** sous la carte du mois, les boutons « Exporter » et « + Ajouter une recherche », tous deux à contour et de la largeur de leur texte. C'est la même paire que sur ordinateur.
- **#3, OrpMoisAncien (mois ancien pas encore remis) :**
  - La carte du mois affiche « Échéance passée le 5 novembre ».
  - En dessous, un encart orange « Pas encore remis à l'ORP », avec « Déjà remis » à contour et « Exporter (PDF) » plein. Ce sont les mêmes libellés que la bannière de l'ordinateur.
  - Puis « + Ajouter une recherche », qui remplace l'ancien « Compléter ».
  - « Annuler la remise » reste le compte à rebours de OrpRemisV2.
- **#5, AjouterRechercheOrpTel :** c'est le formulaire existant, titré « Ajouter une recherche » quand on l'ouvre depuis le Bilan. Un encart doux remplace la pastille : « Garde un justificatif pour chacune : une capture de l'annonce suffit. Capture ou PDF : compte dans ta formule. »

## Planches retirées de la maquette

La maquette est limitée à 512 fichiers. Ces planches remplacées sont retirées. Elles restent dans l'historique des versions et dans le zip du 1er décembre.

- **OnboardingAlerteDebut, OnboardingAlerteCode et OnboardingAlerteCodeRecu :** remplacées par OnboardingAlertePile.
- **OnboardingOrdinateurAlerte, OnboardingOrdinateurAlerteCode, OnboardingOrdinateurAlerteCodeRecu, OnboardingOrdinateurAlerteExt, OnboardingOrdinateurAlerteExtInstaller et OnboardingOrdinateurAlerteExtSuivi :** remplacées par les planches Pile et ExtPile.
- **OnboardingAlerteCompte* et OnboardingOrdinateurAlerteCompte* :** remplacées par le bouton « Créer un compte jobup » à l'étape 1.
- **OnboardingAlerteCodeExpire et OnboardingOrdinateurAlerteCodeExpire :** gardées, en attendant leur version en pile.
