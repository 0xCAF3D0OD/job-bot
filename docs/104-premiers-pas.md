# 104 — Les premiers pas d'un nouveau compte (versions 0.75.0, 0.79.0 et 0.80.0)

> Statut : **0.75.0 validée** le 2026-10-20 ; **0.79.0 validée** le 2026-10-20 (le domaine `alertes.joba1.ch`, le nom dans l'adresse, un bouton « Copier » en attendant) ; **0.80.0 validée** le 2026-10-21 (Indeed aussi, 20 offres par site) ; seul jobup se laisse lire, voir « 0.80.0 faite ».
> Origine : ta session avec le nouveau compte « eliot » du 2026-10-20, cinq captures sur téléphone, puis tes choix : un domaine à jobA1 pour l'adresse, une lecture des recherches publiques pour les premières offres, deux boutons égaux.

## Ce que montre la session

| N° | Écran | Ce qui ne va pas |
|---|---|---|
| 1 | Accueil, « C'est prêt ! » | les « Modifier » en texte flottent à droite, sans structure |
| 2 | Offres | « 0 offres » le premier jour : il faut attendre les premières alertes |
| 3 | Alertes, étape 3 | l'adresse affichée est celle de l'exploitant (`kevin.dinocera+code@gmail.com`) |
| 4 | Alertes, étape 2 | « Passer ce site › » en lien, à côté d'un bouton plein |
| 5 | Alertes, étape 1 | l'exemple « Mots (DevOps) » n'a rien à voir avec pâtissier |

## 0.75.0 — L'interface (points 1, 4, 5)

1. **Le récapitulatif de l'accueil** : chaque ligne devient une carte entière cliquable (bordure, padding 0,75 × 1 rem, hauteur commune des contrôles). Un **crayon** à droite remplace « Modifier » : gris, bleu au survol avec la bordure. Le nom accessible reste « … — modifier ». Les lignes font toutes la même largeur (24 rem au plus).
4. **Les boutons d'un site** : « J'ai créé l'alerte » (plein) et « Plus tard » (contour), **côte à côte et de même taille**. L'avancée passe sur la ligne de l'étape : « Étape 2 sur 3 · site 2 sur 5 ». Plus de flèche, plus de lien.
5. **Les exemples des champs** suivent la recherche du compte : « Mots (pâtissier) », et le lieu de la recherche s'il y en a un (sinon « Lausanne »). Sans recherche : « Mots (ton métier) ».

Le changement vaut pour l'ordinateur aussi : ce sont des mots et des boutons, pas une mise en page propre au téléphone.

## 0.79.0 — Une adresse à jobA1 (point 3)

Aujourd'hui, jobA1 lit une seule boîte, la tienne, et donne à chaque compte `ta-boîte+code@gmail.com` (docs/65 §3). Avec l'adresse d'Eliot, il faudrait lire sa boîte, ce que jobA1 s'interdit.

**Le choix** : une adresse à jobA1, du type `eliot-pw99qlm7@alertes.<domaine>`.
- **Le domaine** redirige tout ce qui arrive sur `alertes.<domaine>` (« catch-all ») vers ta boîte de collecte. Le code serveur continue de lire une seule boîte.
- **Le routage** (`mail/addresses.py`) reconnaît le code dans la partie locale (`nom-code@alertes…`) en plus de `+code`. Les adresses déjà données aux sites continuent de marcher.
- **Un réglage** `JOBBOT_ALERT_DOMAIN` : vide, rien ne change ; rempli, les nouveaux comptes reçoivent l'adresse du domaine. L'exploitant garde sa propre adresse.
- **Le nom** dans l'adresse vient du nom du compte, en minuscules et sans accents. Le code empêche de deviner l'adresse d'un autre compte.

## 0.80.0 — Des offres dès le premier jour (point 2)

**Le choix** : juste après l'accueil, jobA1 lit **une fois** les pages publiques de recherche pour le métier et les lieux du compte, sans se connecter à aucun compte (docs/01 §1 reste vrai).
- **Les sources** : jobup (sa page de recherche publique, déjà lue offre par offre depuis docs/05) et Job-Room (la recherche publique de job-room.ch). À vérifier d'abord : leurs conditions d'utilisation et leur `robots.txt`. Une source qui l'interdit est laissée de côté.
- **Combien** : 20 offres au plus par source, une requête toutes les 2 s, comme `enrich`.
- **Ensuite** : les offres passent par le filtre et la note habituels, et la page Offres dit « Premières offres trouvées sur jobup et Job-Room ; tes alertes prennent le relais dès demain ». Les alertes restent la source de tous les jours.
- **Pas en démo**, pas sans métier, et une seule fois par compte (on peut la relancer depuis Alertes).

## Points à valider (0.79.0 et 0.80.0)

1. **Le domaine** : lequel ? Il faut un domaine (ou un sous-domaine) dont tu règles les e-mails, avec une redirection « catch-all » vers ta boîte de collecte (Cloudflare Email Routing, ImprovMX…).
2. **Le format de l'adresse** : `eliot-pw99qlm7@alertes.<domaine>` te va-t-il, ou préfères-tu le code seul (`pw99qlm7@…`) ?
3. **Les sources de la première lecture** : jobup et Job-Room seulement, ou aussi Indeed (plus strict sur la lecture automatique) ?
4. **20 offres par source** : assez pour le premier jour ?

## Vérifié (0.75.0)

- Tests : le crayon sur chaque ligne du récapitulatif, sans « Modifier » écrit ; l'exemple « Mots (DevOps) » qui suit la recherche ; « site 1 sur 2 » sur la ligne de l'étape ; « J'ai créé l'alerte » et « Plus tard » (contour).
- Capture à 414 px : le récapitulatif, l'étape 1 et l'étape 2 de l'assistant.

## Complément 0.79.0 : l'adresse à jobA1, faite

Ton retour du 2026-10-20 : « l'utilisateur eliot reçoit toujours cette information qui correspond à mes informations » (l'étape 3 de l'assistant des alertes montrait `kevin.dinocera+code@gmail.com`). Tes choix : **le domaine `alertes.joba1.ch`**, et **un bouton « Copier » en attendant** que le domaine soit en place.

- **Le domaine** (`JOBBOT_ALERT_DOMAIN=alertes.joba1.ch`) : un invité reçoit à `nom-code@alertes.joba1.ch` (le nom du compte en minuscules, sans accents ; le code de 8 caractères après le dernier tiret). Le domaine redirige tout vers ta boîte Gmail ; la collecte reconnaît le code dans l'adresse de destination et range l'e-mail dans le bon compte. Les adresses `+code` déjà données aux sites continuent de marcher.
- **Ce qu'il te reste à faire** (une fois) : sur le domaine `joba1.ch`, une redirection « catch-all » de `*@alertes.joba1.ch` vers ta boîte (Cloudflare Email Routing, par exemple), puis `JOBBOT_ALERT_DOMAIN=alertes.joba1.ch` dans le `.env`. Tant que ce n'est pas fait, rien ne change.
- **En attendant** : l'adresse d'un invité qui passe par ta boîte s'affiche abrégée (`k…+fictif01@gmail.com`), avec **« Copier l'adresse »**, qui copie l'adresse entière à donner aux sites. Pour toi (l'exploitant), ton adresse reste entière.
- **Vérifié** : tests du routage (`nom-code@domaine`, majuscules, code inconnu, `+code` toujours valable), de la page Alertes d'un invité avec le domaine, du composant d'adresse (abrégée, entière, copie) ; pytest, ruff, mypy, vitest, eslint, vue-tsc.


## 0.80.0 faite : des offres dès le premier jour

Tes réponses du 2026-10-21 : « oui pour Indeed et 20 offres par site ». Avant, ta question : « n'y a-t-il pas moyen de le faire automatiquement, sans que l'utilisateur ait besoin de faire quelque chose ? »

### Ce que disent les sites (vérifié le 2026-10-21)

| Site | Ce qu'il permet | Décision |
|---|---|---|
| **jobup** | `robots.txt` autorise la recherche `/fr/emplois/?term=…` ; la page porte la liste des offres en `JobPosting` (10 par page) | **lu** |
| **Indeed** | la recherche répond **403** à un robot (protection anti-robots) | **écarté** : jobA1 ne contourne pas une protection (docs/05) |
| **Job-Room** | `robots.txt` : `Disallow: /job-search/` pour tous les robots | **écarté** |

Indeed et Job-Room restent possibles par les alertes e-mail, comme aujourd'hui.

### Ce qui se passe

- **À la fin de l'accueil** (« C'est prêt ! »), la recherche se met en file pour le compte, une seule fois. Le worker lit jobup, puis les offres passent par le filtre, la lecture de leur page et la note, comme après une alerte.
- **Ce qui est cherché** : les recherches d'alerte du compte ; sans elles, les deux premiers mots de « Mon domaine » (le métier d'abord) dans les deux premiers lieux de « Ce que je cherche » (les cantons seuls ne sont pas des lieux de recherche).
- **Page Offres** : « Je cherche tes premières offres sur jobup… », puis « 18 premières offres trouvées sur jobup (Menuisier · Sion, Menuisier · Sierre). Tes alertes prennent le relais dès qu'elles arrivent. », avec « OK » pour la fermer ; la liste se recharge seule à l'arrivée. La ligne s'efface d'elle-même après trois jours.
- **Page Alertes** : une carte « Sans attendre tes alertes », le résultat de la dernière recherche et **« Chercher sur jobup maintenant »**.

### Écarts

- **20 offres en quatre recherches au plus, pas en deux pages** : jobup ne montre aux robots que la première page (`page=2` renvoie à la page 1). jobA1 ne le contourne pas et fait plutôt jusqu'à quatre recherches de 10 (métier et lieux), une toutes les 2 secondes, jusqu'à 20 offres distinctes.
- **Relançable une fois par heure** depuis Alertes (le cadrage disait « une fois ») : c'est ce qui rend l'ajout utile tant que les alertes n'arrivent pas.
- **La recherche est rangée dans le journal** (« Premières offres », « Recherche publique jobup : … »), mais ce n'est pas une alerte reçue : elle ne compte **ni dans les preuves de recherche ORP** (ce n'est pas toi qui l'as faite), **ni pour dire qu'une alerte jobup marche** (page Alertes, Réglages › Sites suivis). Elle n'est jamais relue comme un e-mail ; dans l'export du compte, elle est un fichier `.json`.
- **Sans métier**, rien n'est cherché ; la carte des Alertes le dit.
- **Le code partagé** : la lecture du `JobPosting` sert maintenant à « Ajouter une offre » (docs/111) et à cette recherche (`sources/jobposting.py`).

### Vérifié

- Tests backend : la liste `JobPosting` d'une page de résultats (les liens hors jobup écartés) ; ce qui est cherché (alertes, sinon métier et lieux, sans les cantons) ; trois recherches pour 20 offres distinctes, la troisième limitée aux 2 qui manquent ; la recherche dans le journal, les liens jobup avec leur identifiant ; jobup qui refuse (rien d'enregistré, « échec ») ; sans métier ; ni preuve ORP, ni alerte jobup « reçue », ni compte d'alertes du site ; la mise en file à la fin de l'accueil, une seule fois ; la relance limitée à une fois par heure.
- Essai réel sur jobup (« développeur », Lausanne) : 10 offres lues, avec titre, entreprise et identifiant ; le lieu manque parfois dans la liste et arrive avec la lecture de la page de l'offre.
- Tests de l'interface : la recherche en cours puis le résultat (et la liste rechargée), la ligne qui s'efface après trois jours, la relance trop tôt, sans métier.
- Captures Playwright à 414 et 1280 px : la page Offres avec la ligne des premières offres, la carte des Alertes. Rien ne dépasse.

## 0.80.1 — Le rattrapage des comptes plus anciens

Ton retour du 2026-10-21 : « je ne vois pas d'offre de pâtissier chez eliot ». eliot avait fini son accueil **avant** la 0.80.0 : la recherche ne part qu'à la fin de l'accueil, elle n'était jamais partie.

- **À la première visite de la page Offres ou Alertes**, un compte qui a fini son accueil sans avoir eu de recherche la reçoit : elle part toute seule, une seule fois, et la page Offres affiche « Je cherche tes premières offres sur jobup… ».
- **Pas pour l'exploitant** (il a ses alertes), **pas dans la démo**.
- **Vérifié** : test d'un accueil fini sans recherche (la recherche part une fois, pas deux) ; l'exploitant n'est pas concerné.
- **Pour que la recherche tourne**, le worker doit connaître la tâche `first_offers` : redémarrer `make dev` (ou le worker) après la mise à jour.

## 0.82.3 — L'adresse d'alerte sans « catch-all »

Ton essai du 2026-10-21 avec le compte « amy » : le code de jobup, envoyé à `amy-fictif02@joba1.ch`, n'est jamais arrivé. Chez Infomaniak, `joba1.ch` n'a qu'**une** redirection, `alertes@joba1.ch` → ta boîte Gmail ; une adresse qui n'existe pas (`amy-…@joba1.ch`) n'est pas reçue, et l'écran de la redirection ne permet pas d'en faire une « catch-all » (le nom n'est pas modifiable).

- **Le réglage accepte une adresse entière** : `JOBBOT_ALERT_DOMAIN=alertes@joba1.ch`. L'invité reçoit alors à **`alertes+amy-fictif02@joba1.ch`** : la partie après le « + » est ignorée par la plupart des hébergeurs, et la redirection de `alertes@` la fait suivre ; la collecte lit le code après le dernier tiret, comme avant.
- `JOBBOT_ALERT_DOMAIN=joba1.ch` (le domaine seul) garde le format `amy-fictif02@joba1.ch`, pour un domaine avec « catch-all ».
- **L'adresse affichée** à l'invité est entière (ce n'est pas la boîte de l'exploitant), avec « Copier l'adresse ».
- **Avant de changer le `.env`** : envoyer un e-mail à `alertes+test@joba1.ch` et vérifier qu'il arrive dans Gmail (Infomaniak accepte-t-il le « + » sur une redirection ?).
- **Une adresse déjà donnée à un site** (`amy-fictif02@joba1.ch`) ne reçoit rien tant qu'il n'y a pas de « catch-all » : la changer sur le site (l'adresse affichée dans jobA1 suit le réglage).
- **Vérifié** : tests du réglage (adresse entière ou domaine), de l'adresse fabriquée, du routage de `alertes+nom-code@`, de l'affichage entier.

## Décembre 2026 — L'adresse sans « + » (décision de Kevin du 2.12)

Indeed retire le « + » : `alertes+nom-code@joba1.ch` devient `alertes@joba1.ch`, son code n'arrive chez personne. Retour au format `nom-code@joba1.ch` (`JOBBOT_ALERT_DOMAIN=joba1.ch`), avec un catch-all Infomaniak vers `alertes@` (Service Mail, pas Starter). Les adresses `alertes+…` déjà données restent acceptées. Tout e-mail sans code connu est retiré de la boîte des invités à la collecte ; seul un compteur par jour reste. Voir `docs/decisions/archive/2026-12-02-1155-adresse-sans-plus.md`.

## 0.82.4 — La recherche publique de jobup coupée

Ta question du 2026-10-21 : « est-ce qu'on est illégal ? », puis « lis les conditions d'utilisation de jobup ».

### Ce que disent les conditions de jobup

Conditions d'utilisation pour les personnes en recherche d'emploi, JobCloud SA (Zurich), **décembre 2025**, droit suisse, tribunaux de Zurich. Le **§7 (obligations des utilisateurs)** interdit notamment :

- d'« utiliser des crawlers, scrapers ou outils de data mining » ;
- d'« extraire, reproduire, copier, vendre, exploiter ou revendre des données du site » ;
- d'« utiliser des outils d'automatisation, des scripts, des bots […] sauf via les outils officiels fournis par JobCloud » ;
- d'« accéder au site autrement que par l'interface web ou application mise à disposition publiquement ».

Aucune interface (API) n'est ouverte aux tiers. Le `robots.txt`, qui autorisait la recherche (vérifié pour la 0.80.0), n'y change rien : ce sont les conditions qui comptent. Je ne suis pas juriste ; la lecture des conditions, elle, est claire.

### Ce qui change

- **La recherche publique de jobup est coupée** : réglage `JOBBOT_PUBLIC_SEARCH_ENABLED`, **faux par défaut**. Ni à la fin de l'accueil, ni au rattrapage (0.80.1), ni par « Chercher sur jobup maintenant » : la carte « Sans attendre tes alertes » disparaît de la page Alertes, la ligne « premières offres » de la page Offres aussi. Les offres déjà trouvées restent.
- Le code reste en place : si JobCloud donne un accord (ou ouvre une interface), il suffit de rallumer le réglage.

### Ce qui reste à décider (même §7)

D'autres lectures automatiques de jobup, plus anciennes, tombent sous la même clause :

| Lecture | Cadrage | Ce qu'elle fait |
|---|---|---|
| **La page de chaque offre jobup** (`enrich`) | docs/05 | le texte complet, le lien « Postuler », l'adresse ; sert à la note, à la lettre et au CV |
| **La revérification des offres** (offre retirée) | docs/10 | la page relue pour savoir si l'offre existe encore |
| **« Ajouter une offre » par un lien jobup ou jobs.ch** | docs/111 | la page lue une fois, à la demande de la personne |

jobs.ch appartient au même groupe (JobCloud) : mêmes règles. Les alertes e-mail de jobup, elles, restent permises : c'est jobup qui les envoie.

## Premières offres par la recherche web (décision de Kevin, 2026-11-14)

Ta demande du 2026-11-14 : « il faut des offres dès son inscription », puis « fais-le avec l'outil de jobA1, je veux que ça fonctionne ».

### Ce qui change

- Réglage `JOBBOT_WEB_FIRST_OFFERS_ENABLED`, **faux par défaut**. Allumé, et la recherche de jobup restant coupée, la tâche `first_offers` passe par l'outil de recherche web de l'IA (le même que pour l'adresse d'une entreprise) : deux métiers au plus par compte, deux recherches web par métier, dix offres gardées par métier.
- L'IA ne reçoit que le métier et le lieu (règle I-1). Elle rend un titre, une entreprise et un lieu s'ils sont affichés dans le résultat, et le lien.
- **Rien n'est inventé ni reformulé** : une offre n'est gardée que si son lien figure parmi les résultats rendus par le moteur (règle I-2). L'intitulé, l'entreprise et le lieu sont des morceaux du titre rendu par le moteur, recopiés par le code. Ce que l'IA propose et qui n'y figure pas mot pour mot est rejeté : l'intitulé devient alors le titre entier du moteur, l'entreprise et le lieu restent vides. Les pages de liste, les codes à la place du titre et les doublons sont écartés.
- **Fraîcheur** : un résultat que le moteur date de plus de 14 jours est écarté. Sans date connue, il est écarté aussi (décision de Kevin du 2026-11-15, voir plus bas).
- **jobA1 n'ouvre aucune page** : ni lecture de l'annonce, ni note. Ces offres portent le lien `web` ; elles restent « pas encore notées » tant qu'aucune alerte ne ramène la même offre.
- L'écran le dit : « Pas encore notées. Les notes arrivent avec les offres de tes alertes. »
- Coût et plafond : 2 appels au plus par recherche (un par métier), 2 recherches web et 4 000 jetons de réponse au plus par appel. Estimation : 0,06 USD par appel, soit 0,12 USD au plus par inscription (à mesurer à l'essai). Une relance par jour au plus depuis la page Alertes. Chaque appel est compté dans le plafond mensuel de l'IA (objet `first_offers`, règle I-5) ; plafond atteint, la recherche ne part pas.

### Essayer sans rien enregistrer

`jobbot premieres-offres-web "infirmier" "Lausanne"` affiche les offres gardées, le nombre de résultats du moteur, combien portent une date, combien sont écartées pour leur âge, et le coût.

Essai de Kevin du 2026-11-15 en production : « infirmier » à Lausanne et « électricien de montage » en Suisse romande rendent 17 et 18 résultats, 0 offre gardée, sans dire pourquoi. Depuis, l'essai liste aussi **chaque résultat écarté**, avec son titre, sa date, son lien et son motif : non retenu par l'IA (page de liste, offre hors sujet…), daté de plus de 14 jours, lien proposé par l'IA mais absent des résultats du moteur, lien sans https ou page d'accueil, titre manquant ou réduit à un identifiant, au-delà de 10 offres. Si la réponse de l'IA n'a pas pu être lue (balise `<reponse>` absente, JSON illisible, réponse coupée par la limite de jetons), il le dit. Quand rien n'est gardé, il affiche la note de l'IA (son texte avant la balise).

Deux causes possibles d'écart silencieux sont corrigées : une réponse placée dans un bloc de code (« ```json ») est lue, et un lien recopié sans « www. » ou avec une barre finale retrouve son résultat, s'il n'y en a qu'un. Le lien gardé reste celui du moteur. Le réglage reste éteint tant que l'essai ne rend pas de bonnes offres.

### Deuxième essai et requêtes ciblées (décision de Kevin, 2026-11-15)

Résultat du deuxième essai : le tri fait ce qu'il doit. Le moteur rend surtout des pages de liste (11 résultats sur 16 pour « infirmier », 10 sur 17 pour « électricien de montage ») ; toutes les offres individuelles datées ont plus de 14 jours (70 à 550 jours) ; les 2 offres gardées n'avaient pas de date, et une offre voisine du même site avait 160 jours.

Kevin choisit un essai, un seul (prompt `first-offers-web-v2`) :

- les deux recherches visent les pages d'une offre : la première `site:jobup.ch/fr/emplois/detail OR site:jobs.ch/fr/offres-emplois/detail OR site:jobscout24.ch/fr/job`, la seconde, si besoin, les pages d'employeurs et d'agences ;
- une offre sans date connue est écartée ;
- l'essai affiche les requêtes réellement faites par l'IA.

**Seuil fixé avant le résultat** : au moins 3 offres de moins de 14 jours par métier, sur les deux métiers d'essai (« infirmier » à Lausanne, « électricien de montage » en Suisse romande). En dessous, la piste web s'arrête et `JOBBOT_WEB_FIRST_OFFERS_ENABLED` reste éteint.

**Résultat (essai de Kevin du 2026-11-15, 12 h 30, en production) : seuil non atteint, piste web arrêtée.**

- « infirmier » à Lausanne : 0 offre de moins de 14 jours. Les requêtes ciblées rendent bien des pages d'offre (9 résultats sur 19), mais 4 sont datées de 157 à 236 jours et 5 n'ont pas de date ; les 10 autres résultats sont des pages de liste ou d'agence.
- « électricien de montage » : 0 offre de moins de 14 jours. 10 pages d'offre sur 19, dont 4 hors de Suisse romande ; les seules datées ont 70 à 654 jours ; 5 résultats viennent de France ou du Québec.
- Le moteur de recherche de l'IA n'indexe pas les offres récentes, ou ne les date pas : ni le tri ni les requêtes n'y changent rien.

`JOBBOT_WEB_FIRST_OFFERS_ENABLED` reste éteint. Le code reste en place, éteint, tant que Kevin n'a pas décidé de le retirer.

### Écarts et points ouverts

- Aucune planche ne dessine cet état dans le paquet du 13 novembre : le composant existant est repris, seul le texte change. À valider ou à dessiner.
- Les liens trouvés mènent souvent à jobup et jobs.ch. jobA1 ne lit pas ces pages, mais afficher ces liens n'a pas été validé par un juriste.
- Deux offres au même titre et au même lieu, sans entreprise affichée, n'en font qu'une.
- jobA1 ne vérifie pas qu'une offre est encore ouverte : il faudrait ouvrir la page, ce que les conditions de jobup et jobs.ch interdisent à un robot.
- Non essayé contre l'IA réelle depuis l'atelier (pas de clé) : à essayer avec la commande ci-dessus avant d'allumer le réglage.

