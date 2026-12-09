## Compte changé dans un autre onglet (Kevin, 2.12.2026)

Décision de Kevin du 2.12.2026 (bug 7 de l'audit de l'onboarding du 1.12 ; planches AccueilCompteChange et
AujourdhuiOrdinateurCompteChange du lot 3, docs/maquette/2026-12-02/). Les quatre points de l'annonce sont validés,
avec ces ajouts.

A. Protection côté serveur. Chaque écriture de l'application envoie, dans l'en-tête `X-JobA1-Compte`, l'identifiant
   opaque du compte affiché par l'onglet (donné par /api/auth/me). S'il diffère du compte connecté, le serveur
   répond 409 « compte_change », rien n'est écrit, et l'onglet montre sa barre.
   - Une écriture sans identifiant passe encore pendant 14 jours après la mise en production, pour l'application
     web. Mise en production prévue le 3.12.2026, donc l'identifiant devient obligatoire le **17.12.2026**
     (`jobbot.auth.tabs.REQUIRED_FROM`). Si la mise en production a lieu plus tard, la date avance d'autant.
   - L'extension garde l'exception jusqu'à sa prochaine version, qui enverra aussi l'identifiant.
   - Deux totaux par jour, sans donnée personnelle : les écritures sans identifiant et les refus 409. Ils
     s'affichent dans Administration › Plateforme, sous « Sauvegardes », sur une ligne « Onglets désynchronisés »
     du même style que « Dépense du mois ». Pas de nouveau tableau.
   - La PR cite C-1, C-2 et R-1 et contient le test Léa / Antonio, plus un test « identifiant absent après la
     date de fin → 409 ».
B. Signal entre onglets : BroadcastChannel, avec l'événement « storage » en secours. Le message ne porte que le
   type d'événement (connexion, déconnexion), aucune donnée du compte. L'onglet relit /api/auth/me et compare.
C. Textes de la barre :
   - compte changé : « Ton compte a changé dans un autre onglet. » · « Recharger » ;
   - déconnexion : « Tu t'es déconnecté dans un autre onglet. » · « Se reconnecter ».
   role="alert", sans prendre le focus, atteignable au clavier. Elle reste jusqu'au rechargement, et jamais en même
   temps qu'un autre message.
D. Saisie en cours : les enregistrements sont bloqués, le texte tapé reste affiché et n'est jamais effacé.

La page Administration est en refonte dans un autre fil : la ligne est posée sur la page telle qu'elle est sur main.
