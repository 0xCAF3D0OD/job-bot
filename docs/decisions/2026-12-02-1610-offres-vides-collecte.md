## Offres vides : titre de CandidaturesVideAlertes et retour de « Collecter maintenant » (Kevin, 2.12.2026, 16 h 10)

- L'écran « alertes créées, aucune offre » est la planche CandidaturesVideAlertes (paquet du 2.12, version 3), pas un état de CandidaturesVide.
- Titre sans pastille, avec l'heure de la prochaine collecte : « Tes offres arrivent ce soir à 18 h » ou « à 18 h » le jour même, jamais « aujourd'hui à … » (deux lignes à 390 px) ; « demain à 7 h » le lendemain. Heure inconnue : « Tes offres arrivent bientôt », jamais d'heure inventée. Le titre tient sur une ligne à 390 px (« bientôt », « ce soir à 18 h », « demain à 23 h »).
- « Voir mes alertes » est retiré de cet écran : doublon avec l'en-tête.
- « Collecter maintenant » : pendant la collecte, le bouton dit « Collecte en cours… » et il est désactivé (aria-busy, annonce aux lecteurs d'écran) ; si des offres arrivent, la liste se remplit, sans message ; aucune offre : barre noire « Aucune nouvelle offre pour l'instant » ; échec : barre noire « La collecte n'a pas abouti » avec « Réessayer ». Même composant que les autres barres noires.
