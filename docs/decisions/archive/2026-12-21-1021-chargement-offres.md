## Chargement de la liste des offres : réponses au contrôle du 20.12 (Kevin, 21.12.2026, 10 h 21)

Rapport : contrôle du 20.12 sur la production (19d15d5), défauts N2, T2 et T4.

- N2, T2 et T4 dans une même PR. T5 reste au fil des animations.
- Ce que la PR fait (constaté en local à 390 px, données retardées de 1,3 s) : la pile n'est plus remplacée par une liste vide placée sous le squelette ; l'onglet « Les plus proches » arrive dans la même image que les offres ; « Sélectionner » est déjà dans l'en-tête pendant le chargement, comme sur la planche CandidaturesChargement ; plus de blocs gris d'une autre forme avant la pile. CLS de 0,87 à 0,0001.
- T4 : le voile du premier chargement (logo qui saute et nom de la page, par-dessus la page qui montre déjà son squelette après 1 s) est retiré sur toutes les pages : un seul état de chargement, le squelette, comme décidé le 18.12.
- T2 (cartes délavées) n'a pas été reproduit : l'entrée des cartes dure 320 ms et finit à opacité pleine. Les captures du contrôle ont été prises panneau du navigateur caché, ce qui fige les animations.
