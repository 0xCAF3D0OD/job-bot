# Passation

État au 9.12.2026, fin de l'audit du code et du contrôle du code mort. Pour la session suivante : lire d'abord [CLAUDE.md](../CLAUDE.md), puis [decisions/a-appliquer.md](decisions/a-appliquer.md), puis cette page. Elle ne recopie rien : elle dit où trouver.

## État du projet

1. jobA1 automatise les candidatures (alertes, note des offres, lettre et CV, suivi ORP) sur téléphone et ordinateur.
2. L'audit du code est clos (8.12) : rendu, nettoyage, structure, accessibilité et règles sont faits ([AUDIT.md](AUDIT.md)).
3. La comparaison à la maquette est finie (D0a et D0b) : 265 écrans, 87 conformes, 140 écarts mineurs, 33 à refaire ([conformite-recap-d0.md](conformite-recap-d0.md)).
4. Les réponses de Kevin aux questions Q1 à Q10 sont dans [decisions/a-appliquer.md](decisions/a-appliquer.md) ; prochain chantier : corrections d'interface dans un nouveau fil, une PR par écran.
5. Contrôle du code mort dans la CI en mode bloquant (knip, vulture, css-inutilise.mjs, `make code-mort`) ; utilitaires purs de l'interface rangés dans frontend/src/lib/ (9.12).

## En cours

Aucun chantier en cours. Dernier fini (10.12) : « Corriger le générateur de lettres de motivation », règles dans [regles-lettre.md](regles-lettre.md), PR #1140, #1145 (PDF) et #1144 (écran de Préparer) fusionnées. Suite du 11.12 (lettre Auterion) : règles appliquées dès la rédaction, phrase 1 ajoutée par le code, aveux « To be transparent… » reconnus ; #1158 fusionnée. Suite (lettre et CV Auterion régénérés) : métrique réécrite retirée dès la rédaction et refusée à la traduction du CV, espace entre paragraphes fixe, accents des noms rétablis (#1159 fusionnée). 14.12 : titre du CV sans séniorité, certification une seule fois (Formation), jamais « obtenue » sans date (#1163). Le chiffre du bloc NAGRA attend le choix de Kevin (bloc du profil, rien à coder). Fini le 14.12 : « Limiter le tri du jour à 3 offres », 3 offres fixées par le serveur pour le jour de Zurich, même liste sur téléphone et ordinateur (règle dans [regles-ecrans.md](regles-ecrans.md) §7), #1161 fusionnée. Fini le 16.12 : « Corriger le défilement de la fiche offre », un seul défilement sous 1200 px (la colonne du détail en overflow: clip), #1207 fusionnée.

Fini le 16.12 : « Retirer les signes d'écriture IA » ([décision](decisions/archive/2026-12-16-1121-signes-ecriture-ia.md)). Le code des signes est dans backend/src/jobbot/llm/style.py (règle 18 de [regles-lettre.md](regles-lettre.md)) ; plus de tiret cadratin dans l'interface ([regles-ecrans.md](regles-ecrans.md) §1, contrôlé par frontend/scripts/regles.py). Reste hors de ce chantier : les illustrations du §6 du LISEZMOI (session Maquette). Aucun texte entre crochets dans un texte prêt à envoyer (Kevin, 16 et 17.12, règle 19 de [regles-lettre.md](regles-lettre.md)) : lettres de certificat (#1213), exemple de relance et tests qui le vérifient. Demande de prise en charge d'une formation sans crochets aussi (17.12).

Fini le 16.12 : « Rendre les filtres conformes aux planches » (planches du 2.12), style seul, feuille du téléphone (Offres et Envoyées) et volet de l'ordinateur, #1210 fusionnée ; captures dans [captures/filtres-planches-1612](captures/filtres-planches-1612). Réponses de Kevin du 16.12 écrites dans [regles-ecrans.md](regles-ecrans.md) (Filtres).

Fini le 17.12 : « Retirer « Tout est prêt » sur téléphone » : plus de tri ni de « Tout est prêt » dans les premiers pas du téléphone (règle dans [regles-ecrans.md](regles-ecrans.md) §10, [décision](decisions/archive/2026-12-17-1038-tout-est-pret-telephone.md)) ; captures dans [captures/tout-est-pret-telephone](captures/tout-est-pret-telephone).

Fini le 17.12 : « Corriger l'en-tête en double de Ma candidature », l'en-tête de l'ordinateur s'affichait aussi sur téléphone pour tout compte hors démo (bandeau Démo placé entre les deux en-têtes, qui prenait leur v-else), #1218 ; captures dans [captures/en-tete-double-1712](captures/en-tete-double-1712). Piège : la démo a `demo: true`, une capture de compte réel demande de forcer `demo: false` sur /api/auth/me.

Fini le 18.12 : « Ajouter « ⋯ » aux notifications du téléphone » (B.1 du paquet 1 du 17.12) : « ⋯ », appui long et glisser pour archiver ou marquer comme lu, migration 0107 `notifications.archived_at` (archivée hors de la liste et de « Non lues », pas lue), ordinateur inchangé (règle dans [regles-ecrans.md](regles-ecrans.md) §13, [décision](decisions/archive/2026-12-18-1407-notifications-archiver.md)), #1254 ; captures dans [captures/notifications-menu](captures/notifications-menu). Piège : js-candidatures-selection est à 25 o de sa limite, garder le code d'une seule page hors des modules communs.

Fini le 17.12 : « Ranger a-appliquer puis cartes fines et feuilles du bas ». Lignes livrées retirées de [decisions/a-appliquer.md](decisions/a-appliquer.md) (#1216) ; cartes fines de 72 px sur la liste Offres du téléphone, une seule information à la place du lieu, badge « 99+ » et titre du jour collé (#1219, ordre dans frontend/src/lib/offers/offerNotice.ts, [décision](decisions/archive/2026-12-17-1103-cartes-fines-reponses.md), captures dans [captures/cartes-fines-1712](captures/cartes-fines-1712)) ; feuilles du bas collées aux bords (#1221, captures dans [captures/feuilles-collees-1712](captures/feuilles-collees-1712)). Règles dans [regles-ecrans.md](regles-ecrans.md) §1 et §3, reprises pour la session Maquette dans [consignes-maquette.md](consignes-maquette.md) §4. Restent de l'audit : fiche n° 10 et 13, Rendez-vous n° 21 à 25, sous-pages n° 44 (lignes dans a-appliquer.md).

Fini le 21.12 : « Masquer toute erreur technique à l'utilisateur » (CLAUDE.md §8, règle dans [regles-ui-ergonomie.md](regles-ui-ergonomie.md) §5 bis, [décision](decisions/archive/2026-12-20-1426-erreurs-techniques.md)). Le serveur ne renvoie qu'un code de backend/src/jobbot/api/erreurs.py ; les phrases sont dans frontend/src/lib/erreursPhrases.ts, chargé à la première erreur ; une clé d'IA refusée ou un crédit épuisé préviennent l'exploitant (notify/exploitant.py). Audit et suite dans [erreurs-techniques.md](erreurs-techniques.md). #1287 et #1288 (consigne de l'Assistant v24 : sans tiret cadratin, sigles, termes exacts) fusionnées. État d'erreur de l'Assistant selon les planches AssistantErreur* (bulle, « Réessayer » bleu plein, décompte selon la durée du fournisseur, 60 s au plus ; `assistant_hors_service` sans bouton) et règle Administration (texte technique caché, renvoi aux journaux) : #1292 fusionnée, [décision](decisions/archive/2026-12-21-assistant-erreur.md), captures dans [captures/assistant-erreur](captures/assistant-erreur). Piège : js-suivi-assistant est proche de sa limite ; une reprise de main peut remettre une ligne de a-appliquer déjà retirée, vérifier.

Prêt le 18.12 : « Refaire la page Compte au téléphone » (paquet [maquette/2026-12-18/compte](maquette/2026-12-18/compte)), zone sombre et feuille, style seul, ordinateur inchangé, #1259 ; captures dans [captures/compte-telephone-1812](captures/compte-telephone-1812). Le doublon « IA » / « L’IA et tes données » attend la décision de Kevin.

Fini le 18.12 : « Corriger l'encodage des titres à l'import » (T6 du contrôle des animations) : un titre UTF-8 relu en Windows-1252 (« â€“ », « Â ») est réparé à l'import, dans l'e-mail d'alerte comme sur la page de l'offre (backend/src/jobbot/core/encoding.py, règle dans [regles-ecrans.md](regles-ecrans.md) §3), #1271. Les offres déjà en base ne sont pas réparées : `jobbot reparse --appliquer` le ferait pour celles venues d'une alerte, il attend l'accord de Kevin.
Fini le 18.12 : « Corriger les animations au téléphone » ([décision](decisions/archive/2026-12-18-1918-animations-telephone.md)) : entrée des offres sur --motion-enter (#1263), Trier en mouvement réduit (#1267), feuille du bas et fiche d'une offre sur les jetons (#1275), Figtree préchargée (#1277) ; au téléphone, les onglets en pastilles à la largeur de leur texte, 4 px de marge, 13 px sous 360 px, au lieu des 8 px du 18.12 ([décision du 21.12](decisions/archive/2026-12-21-1056-onglets-largeur.md), #1291). Rapport et films dans les fichiers du projet, animations-telephone-1812/. Méthode : Playwright en émulation 390 px, recordVideo puis ffmpeg à 20 images par seconde, document.getAnimations() pour les durées. Au prochain contrôle filmé : le repli des sections et le glisser pour archiver des notifications.

Prêt le 21.12 : « Notifications du téléphone en pile » (paquet [maquette/2026-12-18/notifications](maquette/2026-12-18/notifications), réponses de Kevin du 21.12, [décision](decisions/archive/2026-12-21-1120-notifications-pile.md), règle dans [regles-ecrans.md](regles-ecrans.md) §13) : une feuille par notification, jours en onglets repliables (PileTab), groupes Relances et Nouvelles offres dans une page (NotificationsGroupView, lib/notifications/groups.ts), « Toutes » / « Non lues » en FolderTabs (filtre dans l'adresse), glisser qui archive à 40 % ; ordinateur inchangé. Captures dans [captures/notifications-pile](captures/notifications-pile). Reste : NotificationsConfirmer à redessiner par Maquette (question 3 du LISEZMOI du paquet) et le regroupement sur ordinateur (question 2, paquet ordinateur à venir).

Prêt le 21.12 (2) : « Suite des Notifications », style seul (paquet [maquette/2026-12-21/notifications-suite](maquette/2026-12-21/notifications-suite), règles dans [regles-ecrans.md](regles-ecrans.md) §13) : encart « Tout marquer comme lu ? » sous les onglets avec « Annuler » et « Tout marquer lu » plein, « Voir toutes les notifications » plein ; sur ordinateur, onglets de l'app, « Tout marquer lu », non lue au bord du haut bleu, titre 32 px. Captures dans [captures/notifications-suite](captures/notifications-suite). Attend l'accord de Kevin : page de groupe sur ordinateur, cloche au nombre exact ; questions : lignes à 2 ou 3 lignes sur ordinateur, bouton Archiver sur ordinateur.

Prêt le 22.12 : « Notifications sur ordinateur » (paquet [maquette/2026-12-21/notifications-ordinateur](maquette/2026-12-21/notifications-ordinateur/LISEZMOI.md), réponses de Maquette du 22.12, règle dans [regles-ecrans.md](regles-ecrans.md) §13) : point bleu, lignes à 2 niveaux, groupes et page de groupe (NotificationsGroupView sur ordinateur), menu « ··· » avec Archiver (NotificationRow), liste vide « Rien de nouveau ». Captures dans [captures/notifications-ordinateur](captures/notifications-ordinateur). Restent : états Chargement et Erreur (useInbox ne garde ni l'un ni l'autre) ; la ligne a-appliquer du 22.12 part après la fusion de la PR de la cloche.
Prêt le 21.12 : « Corriger les défauts du contrôle du 20.12 » (prod 19d15d5, N1 à N28 et T1 à T6). Fusionnées : #1293 (Offres sans saut au chargement, voile de page retiré, N2, T2, T4), #1294 (focus des fiches et menus, N3, N5, N18, N25), #1296 (ORP « Recherche déclarée · Annuler », un libellé, N16). Prêtes : #1297 (titres d'onglet, ?candidature=, focus après la barre du bas, ordre de lecture), #1300 (bouton de la relance, toast vérifié), #1302 (« En panne depuis » et coût en CHF sur État du service), #1303 (textes, « Aide » masquée sans contact, virgules lues avec `.sr-comma`). Captures dans captures/*-2012. Voulus, pas des défauts : N10, N15 (planches), N11 (décision du 8.12), N12. Non reproduits en local : T2, N14, N19. Restent au fil des animations : T5. Après ces fusions, refaire le contrôle en sombre et en mouvement réduit. Piège : Suivi (suivi-assistant) est proche de sa limite de poids ; OfferTextNotice.test.ts échoue dans le conteneur, pas en CI.

Fils en attente d'une réponse de Kevin :
- « Rendre la fiche offre Indeed conforme » : correction prête sur sa branche (ligne dans a-appliquer.md).
- « Finir l'alerte en pile de l'onboarding » et « Recevoir les codes d'inscription d'Indeed et LinkedIn » : bloqués depuis le 2.12.

Branches distantes : rien n'est supprimé sans l'accord de Kevin (CLAUDE.md §7).

## Où trouver quoi

| Sujet | Où |
|---|---|
| Règles de travail et ordre des sources | [CLAUDE.md](../CLAUDE.md) |
| Décisions prises, pas encore appliquées | [decisions/a-appliquer.md](decisions/a-appliquer.md) |
| Règles par écran | [regles-ecrans.md](regles-ecrans.md) |
| Règles de la lettre de motivation | [regles-lettre.md](regles-lettre.md) |
| Conformité à la maquette | [conformite-recap-d0.md](conformite-recap-d0.md), puis les rapports par zone ; table planche → écran : [maquette-map.md](maquette-map.md) |
| Consignes pour la session Maquette | [consignes-maquette.md](consignes-maquette.md) |
| Structure de dossiers cible | [structure-cible.md](structure-cible.md) |
| Pièges de l'environnement (conteneur, CI, démo) | [archive/2026-12-09-memoire-projet.md](archive/2026-12-09-memoire-projet.md) |
| Historique du projet | [HISTORIQUE.md](HISTORIQUE.md) ; audit complet : [archive/2026-12-03-audit-code.md](archive/2026-12-03-audit-code.md) |

## Questions qui attendent Kevin

- Les lignes « Attend … » de [decisions/a-appliquer.md](decisions/a-appliquer.md) (planches, paquets, activation des adresses sans « + »).
- Les fichiers du projet à retirer : liste dans les fichiers du projet, nettoyage-0912/fichiers-a-retirer.md (Kevin les retire lui-même).
