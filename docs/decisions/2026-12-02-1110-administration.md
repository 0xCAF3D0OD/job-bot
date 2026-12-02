## Administration sur ordinateur : une page à onglets (Kevin, 02.12.2026, 11 h 10)

Paquet de référence : `docs/maquette/2026-12-02/administration/` (jobA1_maquette_2026-12-02_admin), planches
AdministrationOrdinateur, AdministrationOrdinateurInvitations, AdministrationOrdinateurSuivi,
AdministrationOrdinateurPlateforme et AdministrationOrdinateurSansConnexion, en clair et en sombre.

- Sur ordinateur, l'administration devient une page à elle, `/administration`, réservée au propriétaire, avec
  quatre onglets : Comptes, Invitations, Suivi, Plateforme (`?onglet=`). L'ancienne adresse
  `/reglages?rubrique=plateforme` y mène, et l'entrée « Administration » des Réglages reste.
- Comptes : demandes en attente en haut, recherche, filtres Tous, Essentiel, Plus, Suspendus avec leur nombre, tri par
  dernière connexion, tableau à lignes de 60 px, pages de 25. Tout se calcule dans le navigateur avec ce que renvoie
  déjà `/api/platform`.
- Formule et plafond se changent dans la ligne ; le « ⋯ » garde nouveau mot de passe, suspendre ou réactiver, supprimer,
  avec les confirmations actuelles. L'IA du mois passe en orange au-delà de 80 % du plafond ; un compte suspendu a
  une pastille neutre « Suspendu ».
- Chaque demande montre le « mot pour l'exploitant » à la place d'un e-mail : le serveur ne garde pas d'e-mail et
  aucun n'est ajouté.
- Invitations : l'interrupteur « Accepter les demandes de compte », « Inviter quelqu'un », les invitations en cours.
- Suivi : Premiers pas et Test utilisateurs ; les profils d'essai vont aussi dans Suivi.
- Plateforme : sauvegardes, IA (plafond total, dépense du mois), page « Protection des données ». Le message
  « accès à la base » est un encart orange en haut de cet onglet.
- « Connexion désactivée » : encart orange entre le titre et les onglets, visible quel que soit l'onglet.
- Téléphone : la rubrique Administration des Réglages ne change pas.
- Rien ne change côté serveur.
