## Notifications du téléphone en pile (Kevin, 21.12.2026, 11 h 10)

Réponses de Kevin du 21.12 sur l'écran Notifications du téléphone. La référence n'est pas la planche du 17.12 mais le paquet du 18.12 (jobA1_maquette_2026-12-18_notifications), rangé dans docs/maquette/2026-12-18/notifications/ ; ses Notifications et NotificationsSombre remplacent celles du 17.12. Une seule PR, qui applique :

1. Pile : une feuille par notification, comme les offres. Les jours (Aujourd'hui, Hier, Plus tôt) sont les onglets repliables des listes : même composant, même animation, tout déplié à l'ouverture.
2. Non lue : bord du haut de la feuille de 1,5 px, #2445C2 en clair, #7D95FF en sombre ; fond bleuté, titre en gras ; aria « Non lue » ; pas de trait à gauche, pas de point.
3. Groupes : dès 2 notifications du même type (Relances, Nouvelles offres), une seule feuille avec le nombre et un chevron ; toucher la feuille ouvre la page du groupe (planche NotificationsRelances), au lieu de la déplier sur place ; dans cette page, chaque relance ouvre Envoyées ; une notification seule reste seule.
4. « Toutes » / « Non lues » : la barre d'onglets de l'app, comme Offres / Envoyées / Rendez-vous : fond --surface-muted, onglet choisi blanc, texte foncé, zone de toucher de 44 px ; nombre de non lues en pastille bleue, qui disparaît à 0 ; pas de bleu pâle.
5. Titre et sous-titre sur une ligne, coupés par des points de suspension. Aucun retour à la ligne.
6. Glisser pour archiver, indice du geste, bandeau « Notification archivée · Annuler » et état vide : comme dans le LISEZMOI du paquet du 18.12, § 2 (seuil de 40 %, bande foncée qui n'est pas un bouton).

NotificationsConfirmer (+Sombre) n'a pas encore le nouvel en-tête : seule sa confirmation sur place fait foi, pas son décor.
Captures côte à côte avec les planches du 18.12 dans la section « Conformité maquette ».
