# Paquet jobA1_maquette_2026-12-02_offres_vides (version 3)

À ranger dans docs/maquette/2026-12-02/. Ce paquet remplace les deux versions précédentes.

## Correction importante

Les versions précédentes ajoutaient un état « v = alertes » à CandidaturesVide. Cet état existait déjà, dans la planche CandidaturesVideAlertes. Il est donc retiré de CandidaturesVide, et la nouvelle structure est reportée dans CandidaturesVideAlertes.

## CandidaturesVide (aucune alerte), téléphone et ordinateur

- Titre « Pas encore d'offre » et pastille « Offres collectées chaque jour ».
- Un seul bouton principal : « Créer mes alertes ».
- Titre « Autres pistes », puis :
  - téléphone : une carte de 3 lignes, Ajouter une offre, Voir les offres sur Google Emplois ↗, Faire une candidature spontanée ;
  - ordinateur : 2 tuiles côte à côte, les deux dernières pistes. « + Ajouter » est déjà dans l'en-tête.

## CandidaturesVideAlertes (alertes créées, aucune offre encore)

- Pas de pastille. Le titre porte l'heure de la prochaine collecte : « Tes offres arrivent ce soir à 18 h ».
  - Si elle a lieu le jour même : « Tes offres arrivent à 18 h » ou « ce soir à 18 h ». N'utilise pas « aujourd'hui à … », qui fait passer le titre sur deux lignes à 390 px.
  - Si elle a lieu le lendemain : « Tes offres arrivent demain à 7 h ».
- Bouton principal : « Collecter maintenant », la même action que dans les Réglages.
- « Autres pistes » : la même carte (téléphone) ou les mêmes tuiles (ordinateur) que CandidaturesVide.
- « Voir mes alertes » est retiré. Il faisait doublon avec « Alertes » (téléphone) et « Mes alertes e-mail » (ordinateur), dans l'en-tête.

## Autres pastilles retirées (ordinateur, 31 planches)

La pastille sous le texte d'attente du panneau de droite répétait le titre. Elle est retirée sous :

- « Choisis une offre » (« Son détail s'affiche ici ») ;
- « Choisis une candidature » (« Suivi, relances et documents s'affichent ici ») ;
- « Choisis un rendez-vous » (« Préparation et feuille ORP s'affichent ici »).

Le titre seul suffit. La capture CandidaturesOrdinateurAucuneOuverte montre le résultat.

## Titre raccourci

« Pas encore de candidature envoyée » devient « Aucune candidature envoyée », pour EnvoyeesVide et EnvoyeesOrdinateurVide. Le titre tient sur une ligne sur téléphone. La pastille « Objectif ORP » reste, parce qu'elle apporte une information.

## Pastilles gardées, parce qu'elles disent autre chose que le titre

- RendezVousVide : « jobA1 prépare ta feuille la veille ».
- BilanTropTot : « Il se remplit avec tes candidatures ».
- BilanFormationsVide : « Garde-en une avec son signet ».
- BilanErreur : « Tes candidatures ne sont pas touchées ».
