## Page « Alertes reçues » (Kevin, 02.12.2026, 16 h 30)

Accord de Kevin sur l'annonce en cinq lignes (règle « Style ou comportement », point 2), avec ses précisions.

Planches : AlertesRecues et AlertesRecuesOrdinateur, avec leur version Sombre (paquet
jobA1_maquette_2026-12-02_lot6, rangé dans docs/maquette/2026-12-02/), et la ligne d'entrée dessinée sur AlertesTel
et AlertesOrdinateur (planches AlertesTelCriteres et AlertesOrdinateurCriteres du même paquet).

1. **Nouvelle page**, ouverte depuis Mes alertes e-mail, avec le retour « ‹ Mes alertes e-mail ». Téléphone : groupes
   « Cette semaine » et « Plus tôt ». Ordinateur : tableau Site, Reçue le, Offres, Nouvelles, État.
2. **États** : « 2 sur 10 » quand l'e-mail annonce plus d'offres que jobA1 n'en a lu ; « Aucune offre lue », avec
   « Ouvrir jobup ↗ » sur ordinateur ; si le nombre annoncé est inconnu, l'affichage ne change pas.
3. **« Pas pu être lu »** avec « Réessayer », qui relance la relecture existante de Réglages
   (`POST /api/sites/reread`).
4. **Aucune donnée nouvelle** : tout vient de l'API existante (`GET /api/searches`, `announced_count` compris).
5. **Le chevron › d'une ligne** ouvre le détail de l'alerte qui existe déjà dans le journal (objet, offres trouvées).
   Ce détail n'a pas de planche : il garde son visuel, il n'est pas redessiné.
6. **Mes alertes e-mail** : le bloc des 3 dernières alertes et son « Afficher plus » sont remplacés par la ligne
   dessinée « Alertes reçues · Les e-mails d'alerte lus par jobA1 › », qui ouvre la nouvelle page. Pas d'aperçu.
7. **Journal actuel** : son détail est gardé. Ses filtres (Site, Analyse) et « Collecter maintenant » ne sont pas sur
   la planche : ils restent, listés dans la PR avec une capture ; Kevin décide à la relecture.
8. **Captures** planche | app à 390×844 et 1440×900, en clair et en sombre : la page Alertes reçues (états « 2 sur
   10 », « Aucune offre lue », « Pas pu être lu ») et Mes alertes e-mail avec la nouvelle ligne.
