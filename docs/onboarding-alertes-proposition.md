# Inscription et alertes jobup : état des lieux et proposition

28.12.2026. Travail d'analyse demandé par Kevin : aucun code n'est modifié. Lu sur main (6c518ce4). Les chemins renvoient au code ; les règles citées sont celles de [regles-ui-ergonomie.md](regles-ui-ergonomie.md), [consignes-maquette.md](consignes-maquette.md) et des références qu'elles nomment (§9).

Contrainte de départ : les conditions d'utilisation JobCloud pour les personnes en recherche d'emploi, version de décembre 2025, [section 7](https://www.jobcloud.ch/wp-content/uploads/2025/11/Conditions_ulisations_personnes_recherche_emploi_FR_Dec2025.pdf), interdisent « des outils d'automatisation, des scripts, des bots ou d'autres outils pour automatiser des processus », « des crawlers, scrapers ou outils de data mining », l'accès « autrement que par l'interface web ou application mise à disposition publiquement par JobCloud », et l'usage du compte « pour les données ou les candidatures de tiers ». Le compte ne s'utilise « qu'à titre personnel ».

**À lire d'abord.** Trois parties du code actuel touchent déjà cette limite (détail au §2 et au §3, questions 1 à 3) :

1. Le serveur ouvre lui-même les liens « Confirmez votre alerte » de jobup et jobs.ch ([mail/confirm.py](../backend/src/jobbot/mail/confirm.py), appelé par [collect/service.py](../backend/src/jobbot/collect/service.py) l. 282-283, règle écrite dans [docs/112 §4](112-codes-des-sites.md)).
2. L'extension remplit le code sur `auth.jobs.ch` puis clique « Continuer » à la place de la personne ([extension/background.js](../extension/background.js) l. 125-140) ; sur jobup, elle remplit le champ e-mail et le champ du code sans cliquer.
3. Hors du sujet de l'inscription : le serveur relit les pages d'offres jobup toutes les 3 jours ([enrich/service.py](../backend/src/jobbot/enrich/service.py), `enrich_enabled = True` par défaut).

---

## 1. État des lieux

### 1.1 Le parcours, écran par écran

Le compte se crée par un lien d'invitation (l'inscription libre, `/inscription`, n'est ouverte que si l'exploitant l'ouvre, docs/102). Ensuite, tant que `welcome` vaut `pending`, toute page renvoie à `/bienvenue` ([router.ts](../frontend/src/router.ts) l. 382). Les premiers pas sont une seule page, [WelcomeView.vue](../frontend/src/views/WelcomeView.vue), qui a deux corps : téléphone (moins de 1 024 px) et ordinateur.

Téléphone (390 px) :

| # | Écran | Route, composant | Action demandée | Signal de fin | Passage au suivant | Problème |
|---|---|---|---|---|---|---|
| T1 | Créer mon compte | `/acces/:token`, AccessView | Identifiant, mot de passe de 15 caractères | Compteur « 8 sur 15 », barre ; bouton actif à 15 | « Créer mon compte » puis `/aujourdhui`, redirigé vers `/bienvenue` | Pendant la lecture du lien, la page n'a rien sous le logo (aucun bloc de chargement, l. 43) |
| T2 | Page bleue « Moins chercher plus vivre » | `/bienvenue`, étape 0 | Lire | Aucun | « C'est parti » | Barre « Étape 1 sur 5 » (l. 1155) : le parcours en compte 5 ici, 7 plus loin |
| T3 | Ton CV | étape 1 | Importer un PDF ou Word | « Importé et analysé » ou « Importé, mais pas pu être lu » | « Continuer » ou « Continuer sans CV » | Bouton grisé pendant l'import sans dire pourquoi ; « Étape 2 sur 5 » |
| T3b | Lecture du CV | LoadingSteps plein écran | Attendre | 4 étapes qui avancent toutes les 5 s | Automatique | Correct (environ 20 s, état visible) |
| T4 | 6 questions (Postes, Lieu, Taux, ORP, Objectif, Langues) | étape 2, WelcomeQuestions | Une réponse par écran | « Depuis ton CV » sur les valeurs reprises | « Continuer » | La numérotation repart : « Étape 1 sur 7 » après « Étape 2 sur 5 ». Sans ORP, on saute de 4 à 6 sur 7. À la question ORP, « Continuer » est gris (`aria-disabled`, l. 1385) sans phrase qui dit de choisir |
| T5 | Ton alerte jobup, carte 1 « Ouvre jobup » | étape 3, WelcomeAlertSteps | Ouvrir jobup | Aucun | « Ouvrir jobup » : nouvel onglet, l'adresse jobA1 est copiée en silence (l. 66) | La personne arrive sur jobup sans savoir que l'adresse est dans son presse-papiers ; « Étape 7 sur 7 » et « 1 sur 3 » en même temps ; lien « Créer un compte jobup » qui laisse croire qu'il faut un compte |
| T6 | Carte 2 « Colle l'adresse sur jobup » | idem | Coller l'adresse dans jobup, créer l'alerte | La bande 1 cochée | « J'ai créé l'alerte » (déclaration, rien n'est vérifié) | La consigne s'affiche dans jobA1, pendant que la personne est sur jobup : elle la voit en revenant. Le code peut arriver pendant cette carte sans que rien ne change |
| T7 | Carte 3 « Recopie le code sur jobup » | idem, useJobupCode | Copier le code, le coller sur jobup | 6 cases remplies | « J'ai validé l'alerte » (actif seulement avec un code) | Attente du code : 6 points, rien d'autre à l'écran (message pour lecteur d'écran seulement, l. 296, dessiné ainsi dans le paquet code_attente) ; après 2 min une ligne d'aide ; après 10 min la relecture s'arrête en silence (useJobupCode l. 49) et le bouton reste gris pour toujours |
| T8 | Aujourd'hui | `/aujourdhui`, FirstStepsList | Rien | « Ta première alerte est créée · jobup · chaque jour » | Fin des premiers pas | Ce texte s'affiche dès qu'un e-mail de jobup est arrivé, même si c'est seulement le code et que l'alerte n'a jamais été validée (first_steps.py `_alerts`) |
| T9 | « Passer » (en-tête, partout) | `later()` | Quitter | Aucun | Aujourd'hui, premiers pas « mis de côté » | À l'étape de l'alerte, « Passer » met de côté tout le parcours, alors que l'ordinateur a « Plus tard » qui ne saute que l'alerte |

Ordinateur (1 440 px) :

| # | Écran | Route, composant | Action demandée | Signal de fin | Passage au suivant | Problème |
|---|---|---|---|---|---|---|
| O1 | Créer mon compte | AccessView | Comme T1 | Comme T1 | Comme T1 | Comme T1 |
| O2 | « Moins chercher, plus vivre » (le CV) | `/bienvenue`, étape 1 | Glisser ou choisir le CV | Carte du fichier, « Lecture… » puis « Lu : 3 postes, 14 compétences » | « Continuer » (la lecture continue en fond) | « Étape 1 sur 4 » : téléphone et ordinateur ne comptent pas pareil |
| O3 | Quel travail cherches-tu ? | étape 2, WelcomeCriteria | Vérifier postes, lieux, taux, ORP | « Repris de ton CV » | « Continuer » | Correct ; toutes les questions sur un écran (le téléphone en a 6) |
| O4 | Crée ton alerte sur jobup | étape 3 | Choisir « Avec l'extension » ou « À la main » (Firefox seulement) puis la pile en 3 cartes | Comme T5 à T7 | « Ouvrir jobup », « J'ai créé l'alerte », « J'ai validé l'alerte » ; « Plus tard » | Mêmes défauts que T5 à T7 ; avec l'extension, le compteur passe de « 1 sur 3 » à « 1 sur 2 » puis « 2 sur 2 » ([WelcomeAlertExtension.vue](../frontend/src/components/WelcomeAlertExtension.vue) l. 67) |
| O5 | Tes premières offres | étape 4 | Garder ou écarter 3 offres | « Gardée », « Écartée » | « Voir mes offres » | À l'inscription, il n'y a presque jamais d'offre : l'écran dit « Tes premières offres arrivent demain matin ». Le téléphone n'a plus cet écran (Kevin, 17.12) |

### 1.2 Où la personne se demande « je peux continuer ? »

| Endroit | Ce qui manque | Règle touchée |
|---|---|---|
| T1, lecture du lien d'invitation | Aucune attente visible tant que le serveur répond | NN/g heuristique 1 ; consignes-maquette §3 (état Chargement) |
| T2 à T7, numéros d'étape | Trois compteurs qui se contredisent (« sur 5 », « sur 7 », « 1 sur 3 ») et un quatrième sur ordinateur (« sur 4 ») | Baymard, indicateur d'étapes d'un tunnel ; regles-ui-ergonomie §7 « Une seule étape marquée comme courante » |
| T3, « Continuer » grisé pendant l'import | Le bouton est éteint sans phrase | WCAG 3.3.2 (instructions) |
| T4, question ORP | « Continuer » gris sans dire « Choisis Oui ou Non » | WCAG 3.3.2 |
| T5, « Ouvrir jobup » | L'adresse est copiée sans que la personne le voie ; ce qu'il faut faire sur jobup n'est dit qu'à la carte suivante | NN/g heuristique 6 (reconnaître plutôt que se souvenir) |
| T6, « J'ai créé l'alerte » | Bouton actif alors que rien n'est vérifié ; le code qui arrive ne fait pas avancer | NN/g heuristique 1 |
| T7, attente du code | Rien de visible ; plus rien après 10 min ; bouton gris sans explication | NN/g heuristique 1 ; WCAG 4.1.3 (le message existe pour les lecteurs d'écran, pas à l'écran) |
| T8, « Ta première alerte est créée » | Affiché sur la seule preuve du code | NN/g heuristique 1 (un état faux est pire qu'un état absent) |
| T9, « Passer » contre « Plus tard » | Deux mots, deux effets selon l'appareil | regles-ui-ergonomie §5 « Une chose = un mot, partout » |
| Après les premiers pas | Les offres arrivent à la collecte suivante (toutes les 2 h, de 7 h à 21 h) et la première alerte jobup souvent le lendemain : rien ne le dit au moment où la personne termine | NN/g heuristique 1 |

---

## 2. Circuit d'une alerte et ses points d'échec

| # | Étape | Où dans le code | Peut échouer sans que la personne le voie |
|---|---|---|---|
| 1 | Adresse jobA1 du compte : `nom-code@joba1.ch`, ou `alertes+nom-code@joba1.ch`, ou en secours `boite+code@…` | [mail/addresses.py](../backend/src/jobbot/mail/addresses.py) | Oui : tant que `JOBBOT_ALERT_DOMAIN` n'est pas réglé en production (ligne du 2.12 dans [a-appliquer.md](decisions/a-appliquer.md)), l'adresse peut finir dans une boîte personnelle |
| 2 | Recherche proposée d'après les critères, lien jobup déjà rempli (`term`, `location`) | [alerts/service.py](../backend/src/jobbot/alerts/service.py) l. 46-63 | Le lien ne porte ni le taux ni le contrat |
| 3 | La personne ouvre jobup, touche « Créer une alerte », colle l'adresse, valide | Rien côté jobA1 (geste de la personne) | Oui : presse-papiers vidé, mauvaise adresse, recherche changée sur jobup |
| 4 | jobup envoie un code de vérification à l'adresse jobA1 | | Oui : si l'e-mail n'arrive pas, la carte 3 reste muette |
| 5 | Relevé rapide de la boîte invités toutes les 15 s, pendant 5 min après chaque demande, 240 relevés par heure pour toute la plateforme | [mail/site_codes.py](../backend/src/jobbot/mail/site_codes.py), worker `collect_fast` | Plafond atteint : le relevé s'arrête (`collect_fast_capped` au journal) ; boîte muette 3 fois : ligne « La boîte jobA1 ne répond pas » |
| 6 | Le code est affiché 10 min (valeur par défaut), puis effacé avec sa copie après 30 min | [mail/codes.py](../backend/src/jobbot/mail/codes.py) l. 85, useJobupCode | Après 10 min sans code, l'écran attend pour toujours |
| 7 | La personne colle le code sur jobup | Geste de la personne | Oui : rien ne dit à jobA1 que c'est fait ; « J'ai validé l'alerte » est une déclaration |
| 8 | Un lien « Confirmez votre alerte » arrive : **le serveur l'ouvre lui-même** | [mail/confirm.py](../backend/src/jobbot/mail/confirm.py) | **Interdit par la section 7** (voir §3 d) |
| 9 | Toutes les 2 h (7 h à 21 h), collecte de la boîte, rattachement au compte par l'adresse | [worker/tasks/collect.py](../backend/src/jobbot/worker/tasks/collect.py) l. 15-18 | La première alerte n'apparaît qu'au relevé suivant, jusqu'à 2 h, ou le lendemain matin après 21 h |
| 10 | Analyse : `parsed`, `empty`, `unrecognized`, `failed` | [db/models/collect.py](../backend/src/jobbot/db/models/collect.py) l. 40 | Oui : voir les deux lignes suivantes |
| 11 | Rattachement de l'e-mail à la recherche : tous les mots de la recherche doivent être dans le libellé ou l'objet | alerts/service.py `_matches` | Si la personne a changé les mots sur jobup, l'alerte arrive mais la recherche reste « À confirmer » puis « Rien reçu depuis la création » |
| 12 | Affichage : `/candidatures/alertes` (état par site : À créer, À confirmer, En attente du premier envoi, Reçue hier, rien depuis N jours) et `/candidatures/alertes/recues` (e-mails reçus) | [lib/alerts/alertsState.ts](../frontend/src/lib/alerts/alertsState.ts) | « N alertes e-mail n'ont pas pu être lues » n'est montré que sur la page Offres du téléphone ([useOffresListe.ts](../frontend/src/composables/useOffresListe.ts) l. 147, `if (!phone.value) return`) ; sur ordinateur, rien. « Réessayer » attend sa planche (a-appliquer, 2.12) |
| 13 | Rappel « Vérifier 1 alerte » après 24 h sans envoi | alerts/service.py `waiting` | Pendant les premiers pas, Aujourd'hui ne montre pas ce rappel (note du 18.11, à revérifier) |

Le chiffre réel « 2 alertes e-mail n'ont pas pu être lues » vient de l'étape 10 : la page compte les alertes dont le **dernier** e-mail des 7 derniers jours n'a donné aucune offre (`/api/searches/unreadable`, [api/routes/collect.py](../backend/src/jobbot/api/routes/collect.py) l. 325). La personne ne sait pas si elle doit agir, ni quoi faire.

### Ce que fait l'extension aujourd'hui (0.66.0, Firefox)

Source : [extension/README.md](../extension/README.md), [alert-selectors.js](../extension/alert-selectors.js), [background.js](../extension/background.js).

- Sur le formulaire « Créer une alerte » de jobup, jobs.ch et LinkedIn : met l'adresse jobA1 dans le champ e-mail (LinkedIn : la copie seulement, par défaut). Jamais le bouton d'envoi.
- Sur jobup (section 42) : suit l'onglet de l'alerte, attend le code, le met dans le champ du code de jobup, sans cliquer ; prévient la page jobA1 de chaque étape (`filled`, `sent`, `code-pasted`, `fallback`, `created`) et note l'alerte créée au serveur.
- Sur `auth.jobs.ch` (accès donné une fois) : remplit le code **et clique « Continuer »**.
- Ailleurs : remplit les formulaires de candidature des employeurs et Job-Room, envoie une annonce à jobA1, aide à créer le transfert Gmail.
- Ordinateur seulement ; le choix « Avec l'extension » ne s'affiche que sur Firefox ou si l'extension est détectée.

---

## 3. Pistes d'automatisation

Classement : **faisable maintenant**, **avec un accord JobCloud**, **interdite**.

| Piste | Classement | Pourquoi |
|---|---|---|
| a. Lien jobup déjà rempli | **Faisable maintenant**, en partie déjà fait | `search_url` construit `https://www.jobup.ch/fr/emplois/?term=…&location=…` (adresses vérifiées le 7.10.2026 d'après le code). Ouvrir un lien est un geste de la personne dans l'interface publique. Le taux et le contrat dans l'adresse : paramètres non vérifiés ; Kevin les relève à la main sur jobup (question 12), jamais par un script. |
| b. Adresse copiée au bon moment, confirmation dans le bouton | **Faisable maintenant** | Tout se passe dans jobA1. Aujourd'hui la copie est faite mais invisible (T5). |
| c. Passage automatique à « Reçu » | **Faisable maintenant** | jobA1 lit sa propre boîte ; rien ne touche jobup. Le code fait déjà le relevé ; il manque l'avance automatique de la carte 2 à la carte 3 et un état d'erreur. Pour la première alerte : la collecte toutes les 2 h suffit, avec une notification. |
| d. Lien de confirmation montré, jamais cliqué par jobA1 | **Faisable maintenant**, et **à faire en premier** | Aujourd'hui le serveur ouvre le lien (§2, ligne 8) : c'est un outil qui automatise un processus du compte de la personne et y accède « autrement que par l'interface web ». Il faut couper l'ouverture et montrer le lien avec un bouton « Ouvrir sur jobup » (le champ `confirm_url` est déjà gardé). |
| e. Extension qui préremplit | **Avec un accord JobCloud** (le clic sur jobs.ch : **interdite**) | La section 7 interdit « d'autres outils pour automatiser des processus » sans distinguer le préremplissage de l'envoi : écrire dans un champ de jobup par un script entre dans ce texte, même si la personne valide. La seule lecture sûre : l'extension ne touche pas aux pages JobCloud et ne fait que copier dans le presse-papiers (ce que fait déjà le repli « Copier »). Le clic « Continuer » sur `auth.jobs.ch` est un clic à la place de la personne : à retirer. |
| f1. Flux d'offres de JobCloud (programme d'affiliation) | **Avec un accord JobCloud** | Officiel : JobCloud fournit aux partenaires affiliés le flux complet ou filtré des offres de jobs.ch, jobup.ch et JobScout24, en XML ou JSON, rémunéré à l'action, sans trafic minimum ; demande à affiliates@jobcloud.ch ([page du programme](https://www.jobcloud.ch/c/en/?p=106166)). Coût et conditions d'affichage : non publiés. Couvrirait toutes les offres jobup sans aucune alerte. C'est la seule piste qui supprime l'étape manuelle pour jobup. |
| f2. API JobCloud « JSON specifications » | Ne sert pas | Elle sert à publier des annonces depuis un logiciel RH, JobCloud lit le flux du client ([spécification](https://www.jobcloud.ch/c/en/technical-solution/json-specifications)). |
| f3. Job-Room (SECO) | **Avec un accord du SECO**, rien d'ouvert | L'API connue sert à publier ; aucune API, flux ni export public de lecture trouvé (recherche du 9.11, [rapport STMP 2024](https://www.seco.admin.ch/dam/seco/fr/dokumente/Arbeit/ALV/Stellenmeldepflicht/Monitoringbericht%20STMP%20zum%20Vollzug%202024%20FR.pdf.download.pdf/Monitorage%20relatif%20%C3%A0%20l%E2%80%99ex%C3%A9cution%20de%20l%E2%80%99obligation%20d%E2%80%99annoncer%20les%20postes%20vacants%202024.pdf)). Le courrier de Kevin au SECO (novembre) attend sa réponse. Les offres soumises à l'obligation d'annonce sont réservées 5 jours aux inscrits ORP connectés : jamais par jobA1. |
| f4. Adzuna | **Avec une licence** | Une licence commerciale est exigée pour des offres « behind a login » et pour le texte complet ; logo 116 × 23 px lié ([conditions](https://developer.adzuna.com/docs/terms_of_service)). La Suisse n'y est pas nommée : à demander. |
| g. Étape facultative | **Faisable maintenant** | Rien sur jobup. Aujourd'hui « Plus tard » existe sur ordinateur ; sur téléphone seul « Passer » (tout le parcours). |
| Robot qui crée l'alerte, remplit ou valide sur jobup, navigateur sans interface | **Interdite** | Section 7, en toutes lettres. Non proposée. |

Point de vigilance hors du parcours : la lecture des pages jobup par le serveur ([enrich/service.py](../backend/src/jobbot/enrich/service.py), une requête toutes les 10 s, 30 par passage, revérification tous les 3 jours) correspond à « crawlers, scrapers ». La recherche publique jobup a déjà été coupée pour cette raison (0.82.4). Question 3.

---

## 4. Parcours proposé

### 4.1 Principes

- **Mêmes 4 étapes, mêmes mots, sur les deux appareils** : 1 Ton compte, 2 Ton CV, 3 Ce que tu cherches, 4 Ton alerte jobup. Un seul compteur « Étape N sur 4 » en haut, toujours le même ; les sous-parties s'écrivent « Question 2 sur 6 » ou « Partie 1 sur 3 », jamais un second « Étape ». (Baymard : un seul indicateur, qui dit où l'on est et ce qui reste ; regles-ui-ergonomie §7.)
- **Un état par étape, toujours visible** : À faire, En cours, En attente de jobup, Reçu, Erreur. Mot et icône, jamais la couleur seule (WCAG 1.4.1 ; regles-ui-ergonomie §7). Chaque changement d'état est annoncé par une zone `role="status"` (WCAG 4.1.3), seulement après un geste de la personne ou une arrivée attendue (règle N18).
- **Un seul bouton principal**, qui dit ce qui se passe ensuite : « Copier l'adresse et ouvrir jobup », « Copier le code », « Voir mon accueil ». « Continuer » seulement quand l'étape est finie. Un bouton qui ne peut pas servir n'est pas gris sans raison : la phrase au-dessus dit ce qui manque (WCAG 3.3.2).
- **Pas de déclaration à la place d'une preuve** : jobA1 avance tout seul quand il reçoit l'e-mail (code, puis première alerte). La seule déclaration gardée est « C'est validé sur jobup », parce que jobA1 ne peut pas le voir.
- **Toute attente dit ce qu'on attend et combien de temps**, et propose « Passer pour l'instant » (NN/g heuristique 1).
- **Une erreur dit quoi faire**, en français simple, jamais un message de serveur (CLAUDE.md §8 ; WCAG 3.3.1).
- Les écrans et états nouveaux attendent leurs planches (CLAUDE.md §1) ; ce document décrit le comportement, pas le dessin.

### 4.2 Écran par écran (téléphone et ordinateur)

Le téléphone garde une question par écran ; l'ordinateur garde un écran par étape avec la scène à droite. Les textes sont les mêmes.

**Étape 1 sur 4 · Ton compte** (`/acces/:token`)
- Chargement : blocs gris à la place du formulaire dès l'ouverture (consignes-maquette §3).
- Sous le champ du mot de passe : « 15 caractères au moins · 8 sur 15 » (déjà là). À 15 : « Créer mon compte ».
- Fin : la page suivante s'ouvre avec « Compte créé » annoncé (`role="status"`).

**Étape 2 sur 4 · Ton CV**
- La page bleue du téléphone devient l'en-tête de cette étape (une étape de moins à compter, même contenu).
- États : À faire (« Importer mon CV »), En cours (« Lecture de ton CV, environ 20 secondes » ; l'ordinateur laisse continuer, le téléphone garde l'écran de lecture), Reçu (« Lu : 14 compétences »), Erreur (« Ton CV n'a pas pu être lu. Tu complètes à l'étape suivante. »).
- Bouton : « Continuer » ou « Continuer sans CV ». Pendant l'import : « Import en cours » écrit dans le bouton, au lieu d'un gris muet.

**Étape 3 sur 4 · Ce que tu cherches**
- Téléphone : « Question 1 sur 6 » à « Question 6 sur 6 » ; sans ORP, la question 5 disparaît et le total devient 5, dit dès la réponse.
- Question ORP sans réponse : la phrase « Choisis Oui ou Non pour continuer » sous les choix, liée au bouton par `aria-describedby` (WCAG 3.3.2).
- Fin : « Continuer ».

**Étape 4 sur 4 · Ton alerte jobup**

Phrase d'ouverture : « Une alerte jobup, et tes offres arrivent toutes seules. Environ 2 minutes. Tu peux aussi la faire plus tard. » Trois parties visibles d'un coup, chacune avec son état (liste numérotée, pas une pile qui cache les suivantes : NN/g heuristique 6).

| Partie | État et ce qui s'affiche | Bouton principal | Ce qui fait passer à la suite |
|---|---|---|---|
| 1. Ouvre jobup | À faire. L'adresse jobA1 en entier (deux lignes au téléphone, jamais coupée), puis « Sur jobup : touche « Créer une alerte », colle cette adresse dans « E-mail », valide. » | « Copier l'adresse et ouvrir jobup » ; dans le bouton même, après le geste : « Adresse copiée ✓ » | Le geste de la personne : la partie 1 passe à Fait, la partie 2 à En attente de jobup |
| 2. Le code de jobup | En attente de jobup. « jobup t'envoie un code. Il s'affiche ici tout seul, d'habitude en moins d'une minute. » Rond qui tourne, temps écoulé « depuis 40 s ». | Aucun bouton principal ; « Rouvrir jobup » à contour ; « Passer pour l'instant » | L'arrivée du code : passe à Reçu, sans clic (piste c). Le code s'affiche, « Copier le code » devient le bouton principal, avec « Copié ✓ » dans le bouton |
| 3. Valide sur jobup | À faire, puis Fait. « Colle le code sur jobup, puis valide l'alerte. » | « C'est validé sur jobup » | La déclaration ; l'alerte devient « En attente du premier envoi » |

Fin de l'étape : écran « C'est prêt » avec ce qui va se passer et quand : « Ta première alerte arrive en général demain matin. On te prévient dès qu'elle est là. » Bouton : « Voir mon accueil ». Le même écran sur ordinateur remplace « Tes premières offres » (question 6).

Erreurs de l'étape 4 (une phrase, une action) :

| Cas | Délai | Phrase | Action |
|---|---|---|---|
| Pas de code | 2 min | « Toujours rien ? Vérifie sur jobup que l'adresse collée est bien celle-ci. » + l'adresse | « Copier l'adresse », « Rouvrir jobup » |
| Pas de code | 5 min (question 9) | État Erreur : « Le code de jobup n'est pas arrivé. Recommence la partie 1 : jobup renverra un code. » | « Recommencer », « Passer pour l'instant » |
| Boîte jobA1 muette | 3 relevés ratés | « La boîte jobA1 ne répond pas. On réessaie dans 1 minute. » (déjà écrit) | Aucune ; l'attente continue |
| Code périmé | 10 min après son arrivée | « Ce code a expiré. Sur jobup, demande un nouveau code : il s'affichera ici tout seul. » (déjà écrit) | « Rouvrir jobup » |
| Lien de confirmation reçu | À l'arrivée | « jobup demande de confirmer l'alerte. » | « Ouvrir sur jobup » (la personne clique ; jobA1 jamais) |
| Aucune alerte reçue | 24 h, puis 48 h | Sur Aujourd'hui : « Ton alerte jobup n'a encore rien envoyé. Vérifie qu'elle est active sur jobup. » | « Ouvrir mes alertes jobup » (lien), « Refaire l'alerte » |
| Alerte illisible | À l'analyse | Sur Offres, téléphone **et ordinateur** : « 1 alerte jobup n'a pas pu être lue. Ouvre-la pour réessayer. » | « Voir l'alerte » puis « Réessayer » (planche attendue) |

« Passer pour l'instant » (piste g) : termine les premiers pas (`done`), mène à Aujourd'hui, dont la carte « Ton alerte jobup » reprend exactement à la partie gardée, avec son état. Le même mot sur téléphone et ordinateur ; « Passer » en en-tête disparaît de l'étape 4.

### 4.3 Avec l'extension

Tant que JobCloud n'a pas répondu par écrit (question 2) : l'extension ne remplit plus rien sur les pages JobCloud ; elle montre l'adresse et le code avec « Copier ». Sur ordinateur, le choix « Avec l'extension » / « À la main » disparaît alors, les deux chemins étant les mêmes : une décision de moins pour la personne.

---

## 5. Temps actuel et temps proposé

Estimations faites en lisant le code et les délais qu'il fixe, pas mesurées sur des personnes (question 11). Personne qui a déjà son CV en PDF.

| Étape | Actuel, cas normal | Actuel, personne perdue | Proposé | D'où vient le gain |
|---|---|---|---|---|
| Compte | 1 min | 1 min | 1 min | Rien |
| Page bleue + CV (lecture 20 s) | 1 min | 1 min 30 | 50 s | Une étape de moins à compter |
| Critères (6 questions) | 1 min 30 | 2 min | 1 min 30 | Rien ; moins d'hésitation à ORP |
| Ouvrir jobup, trouver « Créer une alerte », coller | 1 min 30 | 5 min (adresse oubliée, retour dans jobA1) | 1 min | Adresse et consigne vues avant de partir |
| Attendre le code, revenir dans jobA1 | 1 min | 10 min ou abandon (écran muet, plus de relevé après 10 min) | 1 min | Avance toute seule, état visible, erreur à 5 min |
| Copier le code, le coller, valider, revenir | 1 min 30 | 5 min | 1 min | Copie confirmée dans le bouton |
| Premières offres (ordinateur) | 30 s | 30 s | 0 | Écran retiré (souvent vide) |
| **Total** | **environ 8 min** | **25 à 30 min, ou abandon** | **environ 6 min** | |

La part jobA1 seule (compte, CV, critères) passe sous 3 minutes ; la part jobup (environ 3 minutes) dépend de jobup et ne peut pas descendre plus bas sans le flux de JobCloud (f1). Avec ce flux, l'étape 4 disparaît et le parcours entier tient en 3 minutes 30, avec des offres le jour même.

---

## 6. Découpage en PR

Chaque PR part de main sur sa branche, touche des fichiers que les autres ne touchent pas, et écrit sa règle dans le document concerné (CLAUDE.md §4). Les PR d'interface attendent leurs planches et l'accord de Kevin sur le comportement (CLAUDE.md §2).

| # | PR | Fichiers | Dépend de | Attend |
|---|---|---|---|---|
| 1 | Ne plus ouvrir les liens de confirmation : garder et montrer `confirm_url` | mail/confirm.py, collect/service.py, docs/112 §4, tests | Rien | Question 1 |
| 2 | Extension : retirer le clic sur `auth.jobs.ch`, puis le remplissage sur les pages JobCloud (copie seulement), nouvelle version | extension/*, docs/142 | Rien | Question 2 |
| 3 | Serveur : état de l'étape « Ton alerte jobup » (à faire, en attente, reçu, erreur, avec les délais) dans une route à part, et preuve séparée « code reçu » / « alerte reçue » | nouveau backend/src/jobbot/alerts/etape.py, route, first_steps.py, tests ; R-1 cité | Rien | Question 5 |
| 4 | Offres sur ordinateur : l'encart « alerte illisible », comme au téléphone | composables/useOffresListe.ts, OffersView.vue | Rien | Accord (comportement) |
| 5 | Page d'invitation : état de chargement | views/AccessView.vue | Rien | Planche Acces chargement |
| 6 | Premiers pas téléphone, refaits à neuf (règle du 22.12) : 4 étapes, compteur unique, étape 4 en 3 parties | nouveaux pages/BienvenueTelephone.vue, ui/*, views/BienvenueSelonEcran.vue, router.ts (une ligne), e2e | 3 (fusionnée avant) | Planches, questions 6 à 9 |
| 7 | Premiers pas ordinateur, refaits à neuf | nouveau pages/BienvenueOrdinateur.vue, e2e ; une ligne de views/BienvenueSelonEcran.vue | 6 | Planches |
| 8 | Carte « Ton alerte jobup » d'Aujourd'hui avec son état et la reprise | components/FirstStepsList.vue, TodayView.vue | 3 | Planche AccueilAlerte* |
| 9 | Retrait de l'ancienne WelcomeView et de ses composants, une fois 6 et 7 fusionnées | suppression seule | 6, 7 | Accord de Kevin (on ne retire rien de main sans lui) |

Ordre conseillé : 1 et 2 tout de suite (conformité), puis 3, 4 et 5 en parallèle, puis 6, 7, 8, 9.

---

## 7. Questions pour Kevin

**Réponses de Kevin du 29.12.2026, 11 h 33** : oui à toutes, sauf la 4 (pas de courrier à JobCloud). Les décisions sont des lignes de [a-appliquer.md](decisions/a-appliquer.md). Conséquences : la piste f1 n'est pas suivie ; à la question 2, l'extension ne touche plus aux pages JobCloud, sans accord à demander ; la part jobup du parcours reste manuelle (environ 3 minutes, §5).

1. **Liens de confirmation ouverts par jobA1** (docs/112 §4) : on arrête maintenant et on les montre à la personne ? Recommandation : oui, PR 1 tout de suite ; c'est le point le plus clairement contraire à la section 7.
2. **Extension sur les pages JobCloud** : on retire le clic sur `auth.jobs.ch` et le remplissage des champs jobup et jobs.ch (copie seulement) jusqu'à un accord écrit de JobCloud ? Recommandation : oui pour les deux ; le remplissage pourra revenir si JobCloud l'autorise par écrit.
3. **Lecture des pages d'offres jobup par le serveur** (enrich, toutes les 3 jours) : on la coupe (`JOBBOT_ENRICH_ENABLED=false`, réglage que toi seul changes) en attendant JobCloud ? Recommandation : oui ; les alertes donnent déjà le titre, l'entreprise, le lieu et le lien.
4. **Flux JobCloud des affiliés** : j'écris le courrier à affiliates@jobcloud.ch (flux filtré Suisse romande, usage derrière une connexion, lien vers l'annonce d'origine, question sur les points 2 et 3), tu le relis et l'envoies ? Recommandation : oui ; c'est la seule voie qui supprime l'étape manuelle.
5. **Preuve d'une alerte** : aujourd'hui le seul code de jobup suffit pour « Ta première alerte est créée » (règle du 18.11). On sépare : code reçu = « En attente de ta validation », « C'est validé sur jobup » = « En attente du premier envoi », première alerte = « Active » ? Recommandation : oui.
6. **Mêmes 4 étapes sur les deux appareils** : l'ordinateur perd « Tes premières offres » (presque toujours vide à l'inscription) et le téléphone fond la page bleue dans l'étape du CV ? Recommandation : oui, les premières offres restent sur Aujourd'hui.
7. **« Passer pour l'instant »** à l'étape de l'alerte termine les premiers pas et laisse la carte sur Aujourd'hui (au lieu de mettre tout le parcours de côté au téléphone) ? Recommandation : oui, même effet sur les deux appareils.
8. **Planches** : je prépare le LISEZMOI pour la session Maquette (étape 4 en 3 parties visibles, états En attente, Reçu, Erreur, écran « C'est prêt », carte d'Aujourd'hui, chargement de l'invitation) ? Recommandation : oui, rien ne se code avant.
9. **Délai avant l'état Erreur sans code** : 5 minutes ? Recommandation : 5 minutes, à ajuster d'après le délai réel des codes en production (requête en lecture que tu lances, je l'écris).
10. **Lien « Créer un compte jobup »** de la partie 1 : tu vérifies sur jobup si l'alerte se crée sans compte, avec le seul code ? Recommandation : retirer le lien si c'est le cas ; il fait croire qu'un compte est nécessaire.
11. **Mesurer le temps réel** : garder l'heure d'arrivée à chaque étape des premiers pas (durées seules, sans contenu, dans le réglage `welcome` du compte) pour vérifier la promesse des 3 minutes ? Recommandation : oui, dans la PR 3, avec les règles R-1 citées.
12. **Taux et contrat dans le lien jobup** : tu relèves à la main sur jobup les paramètres d'adresse des filtres taux et contrat, pour qu'on les ajoute au lien ? Recommandation : oui ; jamais par un script.
