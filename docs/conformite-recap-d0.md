# Conformité à la maquette : récapitulatif des lots D0a et D0b

Lot D0b de l'audit, demandé par Kevin le 9.12.2026 (10 h 24). Ce document clôt la comparaison : tableau de toutes les zones, planches qui restent, et toutes les questions de maquette avec une recommandation. Il ne corrige rien : les corrections d'interface viennent après la réponse de Kevin, dans un nouveau fil.

Classement de chaque écran (clair et sombre ensemble) : **conforme**, **écart mineur** (style seul), **à refaire** (structure différente), **question** (deux planches ou une planche et une règle qui se contredisent).

## 1. Tableau récapitulatif

| Lot | Zone | Rapport | Comparés | Conformes | Mineurs | À refaire | Questions |
|---|---|---|---|---|---|---|---|
| D0a | Candidatures | [conformite.md](conformite.md) | 22 | 2 | 18 | 2 | 0 |
| D0a | Fiche d'une offre | [conformite.md](conformite.md) | 11 | 0 | 11 | 0 | 0 |
| D0a | Accueil | [conformite.md](conformite.md) | 2 | 0 | 2 | 0 | 0 |
| **D0a** | **total** | | **35** | **2** | **31** | **2** | **0** |
| D0b | Candidatures 1 | [conformite-candidatures-d0b.md](conformite-candidatures-d0b.md) | 17 | 0 | 12 | 5 | 0 |
| D0b | Candidatures 2 | [conformite-candidatures-d0b-2.md](conformite-candidatures-d0b-2.md) | 9 | 2 | 7 | 0 | 0 |
| D0b | Préparer | [conformite-preparer-d0b.md](conformite-preparer-d0b.md) | 22 | 9 | 13 | 0 | 0 |
| D0b | Accueil | [conformite-accueil-d0b.md](conformite-accueil-d0b.md) | 10 | 4 | 6 | 0 | 0 |
| D0b | Bilan | [conformite-bilan-d0b.md](conformite-bilan-d0b.md) | 30 | 4 | 19 | 7 | 0 |
| D0b | Profil, Compte et Réglages | conformite-profil-d0b.md (PR #1118) | 33 | 12 | 10 | 11 | 0 |
| D0b | Alertes et pile d'alerte | conformite-alertes-d0b.md (PR #1119) | 18 | 13 | 4 | 1 | 0 |
| D0b | Premiers pas | conformite-premiers-pas-d0b.md (PR #1120) | 17 | 8 | 5 | 1 | 3 |
| D0b | Connexion, mot de passe, accès, adresse | conformite-connexion-d0b.md (PR #1121) | 18 | 16 | 2 | 0 | 0 |
| D0b | Notifications | conformite-notifications-d0b.md (PR #1122) | 3 | 0 | 2 | 1 | 0 |
| D0b | Assistant | conformite-assistant-d0b.md (PR #1123) | 4 | 0 | 3 | 0 | 1 |
| D0b | Tes droits | conformite-droits-d0b.md (PR #1124) | 11 | 1 | 10 | 0 | 0 |
| D0b | Extension | conformite-extension-d0b.md (PR #1125) | 10 | 8 | 2 | 0 | 0 |
| D0b | Pages système | conformite-systeme-d0b.md (PR #1126) | 7 | 3 | 4 | 0 | 0 |
| D0b | Paquets du 30.11 au 3.12 | conformite-paquets-d0b.md (PR #1127) | 8 | 4 | 3 | 0 | 1 |
| D0b | Dernières planches (section 2 ci-dessous) | ce document | 13 | 1 | 7 | 5 | 0 |
| **D0b** | **total** | | **230** | **85** | **109** | **31** | **5** |
| | **D0a + D0b** | | **265** | **87** | **140** | **33** | **5** |

Les écrans en question sont ceux des questions Q7, Q8 (Premiers pas, 3 écrans), Q9 (Assistant) et Q10 (Administration). Les questions Q1 à Q6 portent sur des écrans déjà classés « à refaire » ou « mineur ».

## 2. Dernières planches comparées

Planches de maquette-map.md qu'aucun rapport ne citait encore : huit états que D0a avait laissés « absents de la démo », et cinq planches des paquets §71, §72 et §72m. Images : [docs/maquette/2026-12-09/conformite/d0-recap/](maquette/2026-12-09/conformite/d0-recap/), planche à gauche, app à droite, clair en haut, sombre en bas. Même démo et même outil que les autres rapports D0b ; les états sont simulés dans le navigateur, rien n'est changé dans la base.

| Écran | Planche (date) | Classement | Écarts |
|---|---|---|---|
| Liste, offre d'agence | CandidaturesAgence (2.12) | mineur | La pastille « Agence » est la bonne (neutre, en tête). Restent les écarts communs de la liste déjà notés par D0a (pastilles d'état, sections). Image `cand-agence.png`. |
| Liste, carte glissée | CandidaturesGlisser (2.12) | à refaire | Le geste « glisser pour écarter » n'existe pas dans la liste d'offres (seul l'éventail de l'ordinateur se glisse). C'est un comportement : à annoncer avant de le coder (CLAUDE.md §2). |
| Liste vide, sans alerte | CandidaturesVide (2.12) | mineur | Une bande vide d'environ 50 px sous le titre (place de la barre de recherche) décale tout le bloc vers le bas. La ligne « Voir les offres sur Google Emplois » manque ici parce que la démo n'a pas de recherche Google (elle s'affiche quand il y en a une, voir CandidaturesOrdinateurVide dans #1127). Image `cand-vide.png`. |
| Liste vide, alertes créées | CandidaturesVideAlertes (2.12) | mineur | Même bande vide. Le titre dit « Tes offres arrivent à 15 h » : l'heure suit la prochaine collecte, la planche écrit « ce soir à 18 h ». Image `cand-vide-alertes.png`. |
| Envoyées, statut changé par un e-mail | EnvoyeesStatut (1.12) | à refaire | Le bandeau « Réponse de … : refus. Depuis l'e-mail du … · Voir · Annuler » n'existe pas dans l'app. Comportement à annoncer. |
| Ordinateur, statut changé par un e-mail | CandidaturesOrdinateurStatut (2.12) | à refaire | Même bandeau, absent. |
| Veille du rendez-vous ORP | RendezVousFeuilleV2 (18.11) | à refaire | L'app ouvre « Préparer le rendez-vous » (carte date, « Ton mois », questions en carte avec ⋯ et « + Ajouter une question »). La planche : bloc rose « ta feuille est prête » avec illustration, « Où tu en es », « Ce qui bloque », questions sans carte, bouton plein « Ouvrir la feuille (PDF) » en bas. Fonctions de main à garder : ajouter, modifier, retirer une question. Image `rdv-feuille.png`. |
| Ordinateur, veille du rendez-vous ORP | RendezVousFeuilleOrdinateurV2 (1.12) | à refaire | « Voir » de « Préparer le rendez-vous ORP » mène à Candidatures › Rendez-vous sans rien ouvrir ; la planche ouvre le volet « Rendez-vous ORP » par-dessus Aujourd'hui. Image `rdv-feuille-ordi.png`. |
| Adresse, recherche en cours | OffreAdresseRecherche (19.11) | mineur | « Chercher l'adresse » est un lien à droite du titre « L'entreprise » (menu à une seule action) ; la planche le met dans le ⋯ de l'en-tête. Bouton Copier sur le nom, absent de la planche (fonction gardée). Texte « Recherche de l'adresse… » en gras, normal sur la planche. Image `adr-recherche.png`. |
| Adresse pas trouvée | OffreAdresseNonTrouvee (19.11) | mineur | Mêmes écarts ; « Non renseignée », pastille « Pas trouvée au registre » et « Ajouter l'adresse › » conformes. Image `adr-nontrouvee.png`. |
| S'entraîner pour l'entretien | Entrainement (18.11) | mineur | Retour « ‹ Rendez-vous » au lieu de la flèche seule ; titre sur une ligne (deux sur la planche, plus grand) ; lignes d'aide sous « Avec qui ? » et « Langue » en plus (fonctions gardées) ; « 5 questions · environ 10 minutes » en texte avec « · tu peux en passer une », pastille grise sur la planche. Image `entrainement.png`. |
| Ordinateur, s'entraîner | EntrainementOrdinateur (18.11) | mineur | Mêmes textes ; la planche met la pastille et le bouton sur une ligne, l'app met le bouton sous le texte. Image `entrainement-ordi.png`. |
| Écran de lancement | ChargementLancement (18.11) | conforme | Logo et nom identiques, clair et sombre. Image `lancement.png`. |

Simulation : l'entraînement demande l'IA, absente de la démo ; l'écran de réglage est montré avec `can_practice` forcé à vrai. L'écran de lancement est celui de `index.html`, capturé avant le chargement du code de l'app.

## 3. Planches de maquette-map.md

Plus aucune ligne « à capturer ». La colonne « Audit » de chaque ligne donne maintenant son rapport. Une seule reste « à faire » :

| Planche | Pourquoi |
|---|---|
| OffreProvisoire (et Sombre) | Fiche d'une offre Indeed non notée : état raté par D0a, confié au fil « Rendre la fiche offre Indeed conforme » ; la décision attend dans docs/decisions/a-appliquer.md. |

Marquées « remplacée », non comparées : les onze anciennes planches de l'alerte des Premiers pas (OnboardingAlerteDebut, Code, CodeRecu, CodeExpire, OnboardingOrdinateurAlerte et ses variantes Code, CodeRecu, CodeExpire, Ext, ExtInstaller, ExtSuivi), remplacées par la pile d'alerte (LISEZMOI_lot3 et paquet alerte-pile du 2.12), comparée dans conformite-alertes-d0b.md.

Non comparés, notés dans leur rapport :

- AssistantDroits : la réponse vient de l'IA, absente de la démo (conformite-droits-d0b.md).
- États de l'extension sans planche à jour (alerte jobs.ch et LinkedIn, Gmail, réglages, formulaire employeur, codes) : listés dans conformite-extension-d0b.md.
- Paquets du 30.11 et du 3.12 : aucun zip déposé ni aucune planche dans le dépôt (conformite-paquets-d0b.md). Si un paquet existe, il reste à déposer.
- Planches Coordonnées (confirmation-adresse, acces-coordonnees du 1.12) et Connexion du 13.11 et du 18.11 : remplacées par etats-email-v2 et par le paquet du 2.12, comparé dans conformite-connexion-d0b.md.

## 4. Questions de maquette

Déjà tranchées par Kevin le 8.12 et rangées dans docs/decisions/archive/ (2026-12-08-audit-9-questions.md, 2026-12-08-onglet-offres-envoyees-agence.md, 2026-12-08-relance-tri-branches.md, 2026-12-08-preparer-etapes-langue-cv.md) : barre ORP de l'Accueil, questions 1 à 4 de Candidatures 2, questions 1 à 4 de Préparer, relance et Trier de Candidatures 1, nombre sur l'onglet Offres.

Restaient dix questions, tranchées par Kevin le 9.12 : docs/decisions/archive/2026-12-09-audit-10-questions.md. Q5 est réglée (planches Réglages corrigées le 9.12) ; les autres attendent dans docs/decisions/a-appliquer.md. Détail (planches A et B, différence) dans le rapport cité.

| # | Écran | Question | Recommandation |
|---|---|---|---|
| Q1 | Bilan › Résultats, téléphone (Bilan) | La page de l'app et la planche n'ont ni les mêmes blocs ni le même ordre. | Refaire d'après la planche et garder les blocs de l'app absents de la planche sous « Le carnet ». Demander la planche ordinateur. |
| Q2 | Fiche ORP (Bilan) | Noms en capitales sur une planche, en casse normale sur l'autre. | Capitales sur les deux formats. |
| Q3 | Mon profil (Profil) | La page de l'app ne suit pas les planches. | Refaire d'après les planches et garder les blocs de l'app sous « Mon parcours ». |
| Q4 | Objectif du mois (Profil) | La planche dessine une feuille ; l'app a une page « Objectif ORP et sites ». | Construire la feuille et garder la page. |
| Q5 | Notifications (Profil) | La planche montrait un réglage « e-mail en plus » qui n'existe pas. | Réglé le 9.12 : planches et règle corrigées, l'app ne change pas. |
| Q6 | Réglages (Profil) | Connexions et Extension : page à part sur une planche, dans Réglages sur l'autre. | Une seule page Réglages, avec Get'emAll seulement, sans Gmail ni Canva. |
| Q7 | CV illisible, téléphone (Premiers pas) | L'écran « Complétons ton profil » vient d'une planche remplacée, et la question 1 n'a pas de champ. | Suivre la planche du 2.12. |
| Q8 | Lecture du CV, ordinateur (Premiers pas) | Liste des étapes (décision du 17.11) ou barre seule (planche du 2.12). | Barre seule, comme la planche du 2.12. |
| Q9 | Panneau de l'Assistant, ordinateur (Assistant) | Le panneau s'ouvre sur une illustration ; la planche montre une bulle et des pastilles d'action. | Suivre la planche : bulle et pastilles. |
| Q10 | Administration › Suivi (Paquets) | La planche nomme les étapes autrement que l'app. | Garder les vrais noms de l'app. |

À noter pour les corrections : trois « à refaire » de la section 2 (glisser pour écarter, bandeau de statut par e-mail, sur les deux formats) ajoutent un comportement. Ils seront annoncés en cinq lignes avant d'être codés, comme le veut CLAUDE.md §2.
