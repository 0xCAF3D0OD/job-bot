# Audit design et fonctionnalités de jobA1 (décembre 2026)

Audit du 14.12.2026, sans correction. Branche `audit-2026-12`, partie de main au commit 3a69a04.

## En bref

57 écarts : **4 bloquants**, 29 gênants, 24 mineurs.

| Écran | Bloquant | Gênant | Mineur |
|---|---|---|---|
| Accueil (Aujourd'hui) |  | 2 | 3 |
| Candidatures › Offres |  | 4 | 2 |
| Fiche d'une offre | 1 | 3 |  |
| Candidatures › Envoyées |  | 4 | 1 |
| Candidatures › Rendez-vous | 1 | 3 | 1 |
| Trier |  |  | 2 |
| Préparer (lettre, CV, Postuler) |  | 1 | 2 |
| Bilan › ORP | 1 | 2 | 2 |
| Bilan › Résultats |  | 1 |  |
| Bilan › Remettre |  |  | 1 |
| Compte |  | 1 | 2 |
| Réglages |  | 1 | 2 |
| Mon profil |  | 2 | 2 |
| Alertes |  | 1 | 1 |
| Connexion |  | 1 | 1 |
| Pages sans connexion | 1 |  | 1 |
| Pages système |  | 2 | 1 |
| Tous les écrans (code) |  | 1 |  |
| **Total** | **4** | **29** | **24** |

### Les 10 écarts les plus graves

1. **Fiche d'une offre, n° 12** (bloquant, comportement) : Une offre écartée n'a ni « Écartée le … » ni « Remettre dans le tri » : ni dans la fiche, ni dans le menu ⋯. Passé le bandeau de 6 s, on ne peut plus l'annuler ; la fiche propose encore « Préparer ma candidature ».
2. **Bilan › ORP, n° 31** (bloquant, comportement) : « À déclarer à l'ORP · 4 » n'affiche que 3 lignes et aucun lien vers la 4e (l'ordinateur a « Voir l'autre »).
3. **Candidatures › Rendez-vous, n° 24** (bloquant, style seul) : Panneau « Nouveau rendez-vous » : les champs Candidature, Date, Heure et Lien de la visio n'ont pas de libellé visible, seulement l'exemple grisé.
4. **Pages sans connexion, n° 52** (bloquant, style seul) : La plateforme : contraste 4,09:1 (orange sur pêche) et 4,4:1 (vert sur vert pâle) sur les tuiles de note ; textes de 10,9 et 11,3 px.
5. **Pages système, n° 55** (gênant, comportement) : Serveur injoignable pendant la navigation : une fois sur deux essais, la fenêtre « jobA1 se met à jour. Ça revient dans un instant. » s'est ouverte au lieu de « Pas de connexion » (texte relevé, fenêtre non reproduite pour la capture).
6. **Fiche d'une offre, n° 14** (gênant, comportement) : En haut de la fiche, l'icône marque-page (Garder) manque : il n'y a que ← et ⋯.
7. **Candidatures › Offres, n° 9** (gênant, style seul) : Pendant le chargement, les onglets Offres / Envoyées / Rendez-vous (et sur ordinateur « Mes alertes e-mail » et « Ajouter ») ne sont pas affichés : ils apparaissent ensuite et la page saute.
8. **Candidatures › Offres, n° 6** (gênant, style seul) : À 320 px, le titre de page devient « Candi… » (Offres, Envoyées, Rendez-vous) et l'exemple du champ « Poste, entreprise, lie » est coupé par le bouton +.
9. **Candidatures › Envoyées, n° 16** (gênant, style seul) : Les dates sont écrites « il y a 23 j », « Envoyée il y a 30 jours », « Relancée il y a 23 jours ».
10. **Mon profil, n° 44** (gênant, style seul) : Double en-tête : la ligne du logo, puis « ← Mon profil » dessous. Même défaut sur État du service, Protection des données et Relier ce navigateur (sans flèche de retour sur Protection des données).

### Ce qui marche

- Tri du jour : 3 offres, la même liste sur téléphone et sur ordinateur (`GET /api/triage`, offres 28, 29, 30 des deux côtés).
- Compteurs de l'Accueil identiques sur les deux appareils : Envoyer 2, Trier 3, Relancer 4, ORP 6 sur 10 ; « Relancer 4 » = « À relancer · 4 » dans Envoyées.
- Bandeau « Annuler » après Écarter : 6,1 à 6,5 s ; toast « Offre gardée dans tes candidatures » avec « Annuler » : 6,0 s.
- Filtres des Offres gardés au rechargement de l'onglet ; recherche du téléphone qui filtre la liste.
- Déconnexion : retour à /connexion, page protégée renvoyée vers `/connexion?suite=…`, l'autre appareil reste connecté, la reconnexion ramène à la page demandée.
- 243 liens internes ouverts : aucune page perdue, aucun lien externe sans nouvel onglet.
- Aucune requête vers un site tiers depuis l'app ; le journal de l'API ne contient ni le mot de passe, ni l'identifiant tapé, ni le texte d'une lettre (J-1, J-5) ; le navigateur ne garde que la dernière vue de Candidatures (localStorage) et le texte du filtre (sessionStorage).
- Aucun débordement horizontal à 320 px ; focus visible au clavier sur les 7 écrans testés, jamais caché sous une barre.

## Méthode et limites

- **Données** : démo locale (`make demo`, données fictives « Camille Exemple ») pour les captures ; pour les parcours qui enregistrent, une copie locale de cette base avec un compte fictif et un mot de passe de test (la démo n'enregistre rien). Aucune capture ni donnée de la production.
- **Captures** : 38 adresses × 390×844, 320×844, 1440×900 × clair et sombre, animations coupées (`captures/<écran>/<page>-<largeur>-<thème>.jpg`) ; comparaisons planche | app dans `captures/comparaisons/` (planche la plus récente de docs/maquette/, sinon docs/mobile/maquettes/) ; parcours dans `captures/parcours/`, états dans `captures/etats/`.
- **Contrôles automatiques** sur chaque capture : débordement, cibles (24 px, 44 px sur téléphone), noms des éléments cliquables, « il y a », tiret cadratin, capitales, texte sous 12 px, boutons pleins, fond blanc en sombre, axe-core (WCAG 2.2 AA). Clavier : 70 tabulations sur 7 écrans et deux tailles.
- **Pas audité** : l'Assistant (la démo n'a pas d'IA, l'adresse /assistant renvoie à l'Accueil), la fenêtre de l'extension dans le navigateur, les états « vide » et « texte long » (il faudrait un compte vide et des données longues), la CSP et les en-têtes de la production (le conteneur ne joint pas app.joba1.ch).
- Les écarts déjà connus (ligne de docs/decisions/a-appliquer.md) sont repris pour que la liste soit complète ; leur règle cite la décision.

## Écarts par écran

### Accueil (Aujourd'hui)

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 1 | ordinateur | les deux | La ligne « Trier 3 offres » a pour sous-titre « La meilleure d'abord » sur ordinateur et « Pas encore vues » sur téléphone. | « « Trier N offres · Pas encore vues » compte les offres pas encore triées de la liste du jour (§7) » (docs/regles-ecrans.md §2) | gênant | [image](captures/comparaisons/accueil-1440.jpg) | Écrire « Pas encore vues » sur ordinateur aussi (texte commun aux deux appareils). | style seul |
| 2 | ordinateur | les deux | Le bouton « Garder » de l'éventail est un bouton tonal pâle (fond bleu clair), alors que le même bouton sur Trier est plein. | « Boutons tonals pâles passés en contour : 1,5 px #2445C2, fond blanc, texte #1A3496 ; sombre #7D95FF, #221E1A, #AEBDFF (18.11). » (docs/regles-ecrans.md §1) | gênant | [image](captures/comparaisons/accueil-1440.jpg) | Passer « Garder » en bouton à contour bleu 1,5 px (ou plein, comme sur Trier). | style seul |
| 3 | téléphone | les deux | Le titre « 2 candidatures à envoyer. » finit par un point et mélange deux polices ; la planche AccueilV2 n'a pas de point final. | « Titre d'un jour de rythme sur ordinateur : une ligne manuscrite sans point final (« 1 candidature à envoyer ») (18.11). » (docs/regles-ecrans.md §2) | mineur | [image](captures/comparaisons/accueil-390.jpg) | Retirer le point final du titre manuscrit. | style seul |
| 4 | les deux | les deux | La phrase sous le titre « C'est ton rythme pour rester dans l'objectif ORP. 3 offres sont à trier. » est hors carte et répète « Trier 3 offres » juste dessous. | « Texte hors carte : un titre ou un lien, jamais une phrase d'explication ; une explication devient une pastille. » (docs/consignes-maquette.md §4) | mineur | [image](captures/comparaisons/accueil-390.jpg) | Garder une phrase de conclusion sans le nombre d'offres, ou la retirer (question 2). | style seul |
| 5 | téléphone | les deux | Dans la démo, la barre du bas n'a que 4 onglets (pas d'Assistant, la démo n'a pas d'IA). | « Toujours 5 onglets (Accueil, Candidatures, Assistant, Bilan, Compte) » (docs/consignes-maquette.md §1, BottomNav) | mineur | [image](captures/accueil/accueil-390-clair.jpg) | Dans la démo, garder l'onglet Assistant et ouvrir un message « L'assistant n'est pas disponible dans la démo ». | comportement |

### Candidatures › Offres

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 6 | téléphone | les deux | À 320 px, le titre de page devient « Candi… » (Offres, Envoyées, Rendez-vous) et l'exemple du champ « Poste, entreprise, lie » est coupé par le bouton +. | « Un libellé n'est jamais coupé » (docs/regles-ui-ergonomie.md §4, Contrôle segmenté pleine largeur ; appliqué ici par analogie au titre de page et aux libellés de ligne) | gênant | [image](captures/comparaisons/clair-320.jpg) | Sous 360 px, réduire le titre à 26 px (`--font-figure`) ou passer « Alertes » en icône, pour que « Candidatures » tienne. | style seul |
| 7 | téléphone | les deux | Les onglets en dossier (Offres, Envoyées, Rendez-vous ; ORP, Résultats, Formations ; Lettre, CV, Postuler) font 42 px de haut. | « Cible tactile : 44 px de haut au moins sur téléphone, liens texte compris (zone agrandie sans changer l'aspect). » (docs/consignes-maquette.md §5) | gênant | [image](captures/comparaisons/offres-390.jpg) | Agrandir la zone de clic des onglets à 44 px (padding ou ::after), sans changer leur dessin. | style seul |
| 8 | ordinateur | les deux | L'en-tête affiche « Mes alertes e-mail · 3 recherches suivies ». | « Alertes : aucun résumé « N recherches suivies » » (docs/consignes-maquette.md §4, décisions du 8 décembre) | gênant | [image](captures/comparaisons/offres-1440.jpg) | Retirer « N recherches suivies » ; garder le seul lien « Mes alertes e-mail ». | style seul |
| 9 | les deux | clair | Pendant le chargement, les onglets Offres / Envoyées / Rendez-vous (et sur ordinateur « Mes alertes e-mail » et « Ajouter ») ne sont pas affichés : ils apparaissent ensuite et la page saute. | « Chargement : des blocs gris à la place et à la taille exactes du contenu final, affichés tout de suite ; l'en-tête, le titre, les onglets et les têtes de carte déjà là. » (docs/consignes-maquette.md §3) | gênant | [image](captures/etats/nav-candidatures-chargement-390.jpg) | Afficher l'en-tête complet (titre, onglets, liens) dès le chargement ; seules les cartes sont des blocs gris. | style seul |
| 10 | ordinateur | clair | Une même offre a deux adresses : /candidatures/offres/26 (arrivée directe) et /candidatures/offres?offre=26 (clic sur une carte). | « Aucun état intermédiaire ne dit une chose fausse » (docs/consignes-maquette.md §3) ; « jamais une information fausse (17.11) » (CLAUDE.md §7) | mineur | [image](captures/parcours/fiche-ecartee-1440.jpg) | Une seule adresse, /candidatures/offres/26, pour le clic comme pour le lien direct (question 8). | comportement |
| 11 | ordinateur | clair | Volet Filtres : le titre « Filtres » est aligné à droite, en face de « Retour à la liste » ; les choix Statut écrivent le nombre « · 1 » sur la ligne, les autres groupes le mettent dessous. | « Filtres : […] nombre sous un choix 12 px, 500, #596070 » (docs/regles-ecrans.md §1) | mineur | [image](captures/parcours/filtres-engineer-1440.jpg) | Titre à gauche ; nombre sous le choix dans tous les groupes. | style seul |

### Fiche d'une offre

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 12 | les deux | clair | Une offre écartée n'a ni « Écartée le … » ni « Remettre dans le tri » : ni dans la fiche, ni dans le menu ⋯. Passé le bandeau de 6 s, on ne peut plus l'annuler ; la fiche propose encore « Préparer ma candidature ». | « Offre écartée : « Écartée le 12 nov. » et « Remettre dans le tri » (16.11). » (docs/regles-ecrans.md §4) ; « une action annulable a aussi un équivalent permanent ailleurs (WCAG 2.2.1) » (docs/regles-ecrans.md §1) | bloquant | [image](captures/parcours/fiche-ecartee-1440.jpg) | Dans la fiche d'une offre écartée : ligne « Écartée le 14 déc. » et bouton « Remettre dans le tri » à la place de « Préparer ». | comportement |
| 13 | les deux | clair | Après « Écarter », l'offre reste en tête de la liste avec une pastille « Écartée » (5 pastilles sur la carte). | « Une information n'apparaît qu'une fois par carte. » (docs/consignes-maquette.md §4) | gênant | [image](captures/parcours/fiche-ecartee-1440.jpg) | Retirer l'offre de la liste à la fin du bandeau (question 7). | comportement |
| 14 | téléphone | les deux | En haut de la fiche, l'icône marque-page (Garder) manque : il n'y a que ← et ⋯. | « Fiche d'offre : mêmes icônes en haut (retour, marque-page, ⋯) et même bouton « Préparer ma candidature » que l'offre soit sûre ou provisoire. » (docs/design/regles.md §6) | gênant | [image](captures/comparaisons/fiche-offre-390.jpg) | Ajouter le marque-page entre ← et ⋯, nommé « Garder pour plus tard ». | comportement |
| 15 | téléphone | les deux | La barre du bas change d'une fiche à l'autre : « Écarter » + bouton plein sur l'offre 26, « Préparer ma candidature » seul et pleine largeur sur l'offre 33. | « Fiche d'offre : mêmes icônes en haut (retour, marque-page, ⋯) et même bouton « Préparer ma candidature » que l'offre soit sûre ou provisoire. » (docs/design/regles.md §6) | gênant | [image](captures/comparaisons/fiche-offre-non-notee-390.jpg) | Même barre sur toutes les fiches : « Écarter » à contour à gauche, l'action principale à droite. | comportement |

### Candidatures › Envoyées

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 16 | les deux | les deux | Les dates sont écrites « il y a 23 j », « Envoyée il y a 30 jours », « Relancée il y a 23 jours ». | « jamais « il y a 3 h » » (docs/regles-ui-ergonomie.md §5, Dates) ; « Dates : « 12 oct. » dans une liste, « le 12 octobre » dans une phrase, jamais « il y a 3 h ». » (docs/consignes-maquette.md §4) | gênant | [image](captures/comparaisons/envoyees-390.jpg) | Écrire « Envoyée le 14 nov. », « Relancée le 21 nov. » (format de liste de frontend/src/dates.ts). | style seul |
| 17 | ordinateur | clair | Dans la frise du détail, l'étape « Déclarée ORP » a un tiret cadratin (U+2014) à la place d'une date. | « Mots : tutoiement, phrases courtes, pas de tiret cadratin, jamais « Progresser » ni jargon technique. » (docs/consignes-maquette.md §4) | gênant | [image](captures/parcours/relance-cadratin-1440.jpg) | Écrire « à faire » ou laisser la ligne vide, sans tiret cadratin. | style seul |
| 18 | les deux | les deux | À 320 px, la carte Objectif ORP passe « 6 sur 10 » sur deux lignes et la carte grandit ; les titres des cartes sont coupés à « DevOps … ». | « Jamais de retour à la ligne dans une carte de liste : titre, « entreprise · lieu » et pastilles sur une ligne, coupés par « … ». » (docs/consignes-maquette.md §4) ; consigne d'audit 2c : « aucun retour à la ligne qui agrandit une carte » | gênant | [image](captures/comparaisons/clair-320.jpg) | Garder « 6 sur 10 » sur une ligne (`white-space: nowrap`) et laisser le titre prendre la place. | style seul |
| 19 | téléphone | les deux | Dans le détail, « Préparer l'entretien » fait 21 px de haut. | « Cible tactile : 44 px de haut au moins sur téléphone, liens texte compris (zone agrandie sans changer l'aspect). » (docs/consignes-maquette.md §5) | gênant | [image](captures/comparaisons/detail-envoyee-390.jpg) | Zone de clic de 44 px autour du lien. | style seul |
| 20 | les deux | clair | Dans la démo, ouvrir une candidature à relancer écrit une erreur 403 dans la console (brouillon de relance refusé par la démo). | consigne d'audit de Kevin, 3 : « Chaque bouton, lien et menu mène où il dit, sans erreur dans la console. » | mineur | (console, voir l'annexe) | Dans la démo, ne pas demander de brouillon ; afficher le message d'exemple. | comportement |

### Candidatures › Rendez-vous

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 21 | téléphone | les deux | Les groupes sont « À venir » et « Derniers rendez-vous ORP » sur téléphone, « À venir » et « Passés » sur ordinateur ; l'entretien porte la pastille neutre « Entretien » sur téléphone et « À préparer » sur ordinateur. | « Pas de bouton Filtres ; groupes « À venir » et « Passés » (18.11). » (docs/regles-ecrans.md §6) | gênant | [image](captures/comparaisons/rendez-vous-390.jpg) | Mêmes groupes et même pastille « À préparer » sur les deux appareils. | style seul |
| 22 | téléphone | les deux | La carte « Rendez-vous ORP » contient un bouton ⋯, et la carte « Rendez-vous ORP du 3 novembre » contient un lien « Modifier ». | « Dans une carte cliquable, jamais de bouton ni de pastille d'action » (docs/regles-ecrans.md §1) | gênant | [image](captures/comparaisons/rendez-vous-390.jpg) | Carte cliquable en entier ; actions dans le détail du rendez-vous. | comportement |
| 23 | les deux | les deux | Le mois dans l'icône calendrier (« DÉC ») est écrit en 8,5 px. | « Jamais de texte sous 13 px, sauf l'étiquette de 12 px. » (docs/consignes-maquette.md §2, Texte) | gênant | [image](captures/rendez-vous/rendez-vous-390-clair.jpg) | Passer le mois à 12 px (`--font-caption`), quitte à agrandir l'icône à 44 px. | style seul |
| 24 | ordinateur | clair | Panneau « Nouveau rendez-vous » : les champs Candidature, Date, Heure et Lien de la visio n'ont pas de libellé visible, seulement l'exemple grisé. | « Un champ a un libellé visible ; l'exemple grisé ne remplace jamais le libellé. » (docs/consignes-maquette.md §5) | bloquant | [image](captures/parcours/rendez-vous-panneau-1440.jpg) | Libellé au-dessus de chaque champ (FormField). | style seul |
| 25 | ordinateur | clair | Panneau « Nouveau rendez-vous » : l'icône calendrier est posée sur un rond lavande. | « Icônes décoratives sans fond ni rond coloré derrière. » (docs/consignes-maquette.md §4) | mineur | [image](captures/parcours/rendez-vous-panneau-1440.jpg) | Icône sans fond. | style seul |

### Trier

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 26 | téléphone | les deux | La ligne de l'entreprise répète le canton (« Genève, GE ») et passe sur deux lignes ; à 320 px, le titre et « Proche de ton profil » passent aussi sur deux lignes. | « Jamais de retour à la ligne dans une carte de liste : titre, « entreprise · lieu » et pastilles sur une ligne, coupés par « … ». » (docs/consignes-maquette.md §4) ; consigne d'audit 2c : « aucun retour à la ligne qui agrandit une carte » | mineur | [image](captures/comparaisons/trier-390.jpg) | Écrire la ville seule ; garder titre et verdict sur une ligne. | style seul |
| 27 | ordinateur | sombre | La tuile de note de la carte de devant reste blanche en mode sombre. | « Pas de texte noir sur fond sombre, pas de fond blanc en mode sombre. » (docs/consignes-maquette.md §5) | mineur | [image](captures/comparaisons/sombre-1440.jpg) | Tuile en `--surface` sombre, chiffre en couleur de note. | style seul |

### Préparer (lettre, CV, Postuler)

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 28 | téléphone | les deux | La lettre est dans un cadre beige, lui-même dans la carte « Lettre de motivation » : une carte dans une carte. | « Pas de carte dans une carte. » (docs/consignes-maquette.md §4) | gênant | [image](captures/comparaisons/preparer-390.jpg) | Poser la feuille de la lettre directement sur le fond, comme la planche MaCandidatureV2. | style seul |
| 29 | les deux | sombre | En sombre, la lettre est une feuille blanche sur ordinateur et une feuille sombre sur téléphone. | « Pas de texte noir sur fond sombre, pas de fond blanc en mode sombre. » (docs/consignes-maquette.md §5) | mineur | [image](captures/comparaisons/sombre-1440.jpg) | Même rendu sur les deux appareils (question 3). | style seul |
| 30 | téléphone | les deux | Le bandeau « Démo » passe au-dessus de l'en-tête « ← Ma candidature », alors qu'il est sous l'en-tête ailleurs. | « En-tête du téléphone : sur l'Accueil le logo et la cloche ; sur une page d'onglet le logo et le titre à 30 px (`--title-tab`) ; sur une sous-page le retour et le titre. » (docs/regles-ecrans.md §1) | mineur | [image](captures/comparaisons/preparer-390.jpg) | Même place du bandeau partout. | style seul |

### Bilan › ORP

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 31 | téléphone | les deux | « À déclarer à l'ORP · 4 » n'affiche que 3 lignes et aucun lien vers la 4e (l'ordinateur a « Voir l'autre »). | consigne d'audit de Kevin, 3 : « Les compteurs disent vrai » ; « jamais une information fausse (17.11) » (CLAUDE.md §7) | bloquant | [image](captures/comparaisons/bilan-orp-390.jpg) | Ajouter « Voir l'autre » / « Voir les N autres » sous la liste, comme sur ordinateur. | comportement |
| 32 | ordinateur | les deux | Phrases d'explication hors carte sous les titres de section : « Envoyées en décembre, pas encore sur ta feuille de recherches. », « Déjà déclarées. Garde un justificatif pour chacune. ». | « Texte hors carte : un titre ou un lien, jamais une phrase d'explication ; une explication devient une pastille. » (docs/consignes-maquette.md §4) | gênant | [image](captures/comparaisons/bilan-orp-1440.jpg) | Retirer les phrases ou les passer en pastille. | style seul |
| 33 | les deux | les deux | À 320 px, la carte du mois passe « Mois ORP · décembre » et « 6 sur 10 » sur deux lignes ; la carte grandit. | « Jamais de retour à la ligne dans une carte de liste : titre, « entreprise · lieu » et pastilles sur une ligne, coupés par « … ». » (docs/consignes-maquette.md §4) ; consigne d'audit 2c : « aucun retour à la ligne qui agrandit une carte » | gênant | [image](captures/comparaisons/clair-320.jpg) | « 6 sur 10 » sur une ligne, libellé coupé par « … » au besoin. | style seul |
| 34 | téléphone | clair | Sans réseau, le téléphone écrit « Bilan indisponible pour l'instant. » et l'ordinateur « Pas de connexion. jobA1 réessaie dès que le réseau revient. ». | « Aucun état intermédiaire ne dit une chose fausse » (docs/consignes-maquette.md §3) ; « jamais une information fausse (17.11) » (CLAUDE.md §7) | mineur | [image](captures/etats/nav-bilan-erreur-390.jpg) | Même message « Pas de connexion » sur les deux appareils. | style seul |
| 35 | les deux | clair | Avertissement Vue dans la console : attribut data-test passé à SidePanel. | consigne d'audit de Kevin, 3 : « Chaque bouton, lien et menu mène où il dit, sans erreur dans la console. » | mineur | (console) | Passer data-test à l'élément racine du panneau. | style seul |

### Bilan › Résultats

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 36 | téléphone | les deux | L'écran ne suit pas la planche BilanResultats (blocs, ordre, cartes) ; « Sur les 3 derniers mois » et « Ta recherche avance… » sont hors carte. | décision du 9.12 pas encore appliquée : « Bilan › Résultats, téléphone et ordinateur · Refaire le téléphone d'après la planche » (docs/decisions/a-appliquer.md) | gênant | [image](captures/comparaisons/bilan-resultats-390.jpg) | Refaire l'écran d'après la planche (décision du 9.12). | style seul |

### Bilan › Remettre

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 37 | les deux | les deux | Le bouton « Exporter (PDF) » est noir, comme sur la planche OrpRemisePile ; même chose pour « C'est parti » aux premiers pas. | « Tout ce qui est cliquable est bleu : plein, à contour 1,5 px, ou lien texte. » (docs/consignes-maquette.md §4) | mineur | [image](captures/comparaisons/remettre-orp-390.jpg) | Bouton plein bleu, ou planche à corriger (question 14). | style seul |

### Compte

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 38 | téléphone | les deux | À 320 px, « Tes droits » est coupé en « Tes … » par « 312 jours restants ». | « Un libellé n'est jamais coupé » (docs/regles-ui-ergonomie.md §4, Contrôle segmenté pleine largeur ; appliqué ici par analogie au titre de page et aux libellés de ligne) | gênant | [image](captures/comparaisons/clair-320.jpg) | Valeur à droite coupée en premier, ou passée sous le libellé à 320 px. | style seul |
| 39 | téléphone | les deux | L'en-tête a le logo devant « Compte » ; les titres de section sont en capitales (« MON PARCOURS ») alors que la planche Compte les écrit en minuscules grasses. | « Compte : les lignes utilisent la flèche ronde, pas le chevron ; même en-tête « Compte » sans logo. » (docs/design/regles.md §6) | mineur | [image](captures/comparaisons/compte-390.jpg) | Suivre la planche Compte (question 4). | style seul |
| 40 | téléphone | clair | « CV et lettres · 0 » alors que le compte a des lettres préparées. | consigne d'audit de Kevin, 3 : « Les compteurs disent vrai » ; « jamais une information fausse (17.11) » (CLAUDE.md §7) | mineur | [image](captures/comparaisons/compte-390.jpg) | Compter les lettres et CV générés, ou renommer la ligne (question 11). | comportement |

### Réglages

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 41 | ordinateur | les deux | La ligne « Notification de test » manque ; à sa place, « Recevoir sur mon téléphone ». | « Réglages : même liste et même ordre des notifications partout : Nouvelles offres, M'avertir dès, Relances, Objectif ORP, puis Notification de test » (docs/design/regles.md §6) | gênant | [image](captures/comparaisons/reglages-notifications-1440.jpg) | Remettre « Notification de test » en dernier (question 5). | comportement |
| 42 | ordinateur | clair | « Relier l'extension » écrit une adresse technique (http://localhost:5200 dans la démo, l'adresse du serveur en production) dans une phrase de 20 mots. | « Interdits pour l'utilisateur : jargon technique (README, réglage d'installation, lecteur intégré, Diagnostic) » (docs/regles-ui-ergonomie.md §5) | mineur | [image](captures/comparaisons/reglages-notifications-1440.jpg) | Bouton « Relier » seul, l'adresse dans un CopyField si elle est nécessaire. | style seul |
| 43 | les deux | les deux | L'interrupteur des réglages mesure 35 × 21 px (la ligne entière est cliquable, à confirmer au lecteur d'écran). | « Cible sur ordinateur : 24 × 24 px au moins ; deux cibles voisines ne se chevauchent pas. » (docs/consignes-maquette.md §5) | mineur | [image](captures/reglages/reglages-notifications-390-clair.jpg) | Vérifier que toute la ligne est l'étiquette de l'interrupteur. | style seul |

### Mon profil

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 44 | téléphone | les deux | Double en-tête : la ligne du logo, puis « ← Mon profil » dessous. Même défaut sur État du service, Protection des données et Relier ce navigateur (sans flèche de retour sur Protection des données). | « En-tête du téléphone : sur l'Accueil le logo et la cloche ; sur une page d'onglet le logo et le titre à 30 px (`--title-tab`) ; sur une sous-page le retour et le titre. » (docs/regles-ecrans.md §1) | gênant | [image](captures/comparaisons/profil-390.jpg) | Sous-page = « ← Titre » seul, sans la ligne du logo. | style seul |
| 45 | les deux | les deux | « Ce que je cherche » commence par « Lieux » : la ligne « Postes » de la planche manque, et « Contrat » est remplacé par « Types d'offres exclus ». | décision du 9.12 pas encore appliquée : « Mon profil · Refaire d'après les planches, les blocs de l'app gardés sous « Mon parcours » (Q3). » (docs/decisions/a-appliquer.md) | gênant | [image](captures/comparaisons/profil-1440.jpg) | Refaire d'après ProfilTel et ProfilOrdinateur (question 12). | comportement |
| 46 | ordinateur | clair | Dans « Mon parcours », « Voir phrase par phrase », « Demander une correction » et « Demander un certificat intermédiaire » font 21 px de haut. | « Cible sur ordinateur : 24 × 24 px au moins ; deux cibles voisines ne se chevauchent pas. » (docs/consignes-maquette.md §5) | mineur | [image](captures/profil/profil-parcours-1440-clair.jpg) | Zone de clic de 24 px au moins (44 sur téléphone). | style seul |
| 47 | téléphone | clair | Démo : « Aucun CV déposé » et pourtant quatre « Compétences trouvées ». | « Aucun état intermédiaire ne dit une chose fausse » (docs/consignes-maquette.md §3) ; « jamais une information fausse (17.11) » (CLAUDE.md §7) | mineur | [image](captures/comparaisons/profil-390.jpg) | Données de démo cohérentes (CV fictif déposé). | comportement |

### Alertes

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 48 | téléphone | les deux | Une carte par recherche et par site (15 cartes « DevOps · Vaud, Genève » répétées), sur trois lignes. | décision du 8.12 pas encore appliquée : « Ligne d'une alerte : ligne 1 le nom de la recherche ; ligne 2 les lieux en gris […] ; à droite une case de 26 px par site » (docs/decisions/a-appliquer.md) | gênant | [image](captures/comparaisons/alertes-390.jpg) | Une ligne par recherche avec ses cases de site (planche AlertesTel attendue). | style seul |
| 49 | téléphone | les deux | À 320 px, « jobup · en attente du premier envoi » passe sur deux lignes et la carte grandit. | « Jamais de retour à la ligne dans une carte de liste : titre, « entreprise · lieu » et pastilles sur une ligne, coupés par « … ». » (docs/consignes-maquette.md §4) ; consigne d'audit 2c : « aucun retour à la ligne qui agrandit une carte » | mineur | [image](captures/comparaisons/clair-320.jpg) | Une ligne, coupée par « … ». | style seul |

### Connexion

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 50 | ordinateur | les deux | Sous « Content de te revoir. », une phrase « Tes offres, tes candidatures et tes justificatifs ORP, au même endroit. » (sous-titre). Même chose sur Mot de passe oublié : « On envoie un lien à ton adresse e-mail confirmée. ». | « Pas de sous-titre sous le titre de page ; au plus une étiquette courte au-dessus. » (docs/consignes-maquette.md §4) | mineur | [image](captures/comparaisons/connexion-1440.jpg) | Retirer le sous-titre (ou le passer en pastille). | style seul |
| 51 | téléphone | les deux | Inscription : « Se connecter » deux fois (bouton plein dans l'en-tête et lien sous le texte) ; « La plateforme » fait 27 px et « Se connecter » 17 px de haut. | consigne d'audit de Kevin, 2b : « aucune action en double » | gênant | [image](captures/comparaisons/connexion.jpg) | Garder un seul « Se connecter » ; zones de 44 px. | style seul |

### Pages sans connexion

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 52 | les deux | clair | La plateforme : contraste 4,09:1 (orange sur pêche) et 4,4:1 (vert sur vert pâle) sur les tuiles de note ; textes de 10,9 et 11,3 px. | « Texte : contraste de 4,5:1 au moins sur son fond, en clair et en sombre. » (docs/consignes-maquette.md §5) | bloquant | [image](captures/sans-connexion/la-plateforme-1440-clair.jpg) | Tuiles aux jetons --tile-mid / --tile-high (sans réduction d'échelle) ; texte de 12 px au moins. | style seul |
| 53 | téléphone | clair | Protection des données et À propos : liens de 17 à 18 px de haut (« Ouvrir Réglages, rubrique Compte », « Voir ce qui est vérifié », « Protection des données »). | « Cible tactile : 44 px de haut au moins sur téléphone, liens texte compris (zone agrandie sans changer l'aspect). » (docs/consignes-maquette.md §5) | mineur | [image](captures/sans-connexion/tes-donnees-390-clair.jpg) | Zone de clic de 44 px. | style seul |

### Pages système

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 54 | les deux | les deux | État du service : « Réglage d'installation, voir le README. » et « Un souci, voir avec l'équipe jobA1 ». | « Interdits pour l'utilisateur : jargon technique (README, réglage d'installation, lecteur intégré, Diagnostic) » (docs/regles-ui-ergonomie.md §5) | gênant | [image](captures/comparaisons/divers.jpg) | Phrase pour l'utilisateur (« L'assistant n'est pas activé sur cette plateforme ») ; le détail technique dans Administration. | style seul |
| 55 | les deux | clair | Serveur injoignable pendant la navigation : une fois sur deux essais, la fenêtre « jobA1 se met à jour. Ça revient dans un instant. » s'est ouverte au lieu de « Pas de connexion » (texte relevé, fenêtre non reproduite pour la capture). | « Aucun état intermédiaire ne dit une chose fausse » (docs/consignes-maquette.md §3) ; « jamais une information fausse (17.11) » (CLAUDE.md §7) | gênant | [image](captures/etats/nav-bilan-erreur-1440.jpg) | N'ouvrir « se met à jour » que si /api/maintenance le dit ; sinon NetworkError (question 1). | comportement |
| 56 | ordinateur | clair | Relier ce navigateur : « Annuler » fait 21 px de haut. | « Cible sur ordinateur : 24 × 24 px au moins ; deux cibles voisines ne se chevauchent pas. » (docs/consignes-maquette.md §5) | mineur | [image](captures/extension/extension-relier-1440-clair.jpg) | Zone de clic de 24 px au moins. | style seul |

### Tous les écrans (code)

| N° | Appareil | Thème | Écart | Règle enfreinte | Gravité | Capture | Correction proposée | Nature |
|---|---|---|---|---|---|---|---|---|
| 57 | les deux | les deux | 1 273 variables locales en px dans 78 fichiers (par exemple `--prep-22: 22px`, `--wc-value: 17px`, `--code-5: 5px`), dont 645 hors de la grille de 4 ; 220 lignes avec une couleur écrite en dur ; 98 durées et 157 rayons écrits en dur. | « Une planche n'utilise que les valeurs ci-dessous, en les nommant par leur jeton. » et « Grille de 4 px : une valeur hors grille (14, 18,5 px) s'arrondit sur la grille. » (docs/consignes-maquette.md §2) ; « Toute valeur passe par une variable de `frontend/src/style.css`. » (docs/regles-ui-ergonomie.md §4 bis) | gênant | (code, voir l'annexe) | Dans chaque PR de page, remplacer ces valeurs par les jetons des consignes ; une valeur sans jeton devient une proposition de jeton (question 13). | style seul |

## Questions pour Kevin

1. **Serveur injoignable** (n° 55) : la fenêtre « jobA1 se met à jour » s'est ouverte alors que seule l'API ne répondait plus. Recommandation : ne l'ouvrir que si `/api/maintenance` annonce une mise à jour ; sinon l'état NetworkError « Pas de connexion ».
2. **Phrase sous le titre de l'Accueil** (n° 4) : le gabarit (regles-ui-ergonomie §3, point 2) prévoit une conclusion d'une phrase, les consignes de maquette interdisent toute phrase hors carte. Recommandation : garder une conclusion d'une phrase sur l'Accueil seulement, sans répéter un nombre déjà affiché, et retirer les phrases sous les titres de section ailleurs (Bilan, Résultats).
3. **Lettre en mode sombre** (n° 29) : feuille blanche sur ordinateur, sombre sur téléphone. Recommandation : feuille blanche sur les deux appareils, c'est l'aperçu du PDF (exception « papier » de regles-ui-ergonomie §4 bis), et l'écrire dans les consignes.
4. **En-tête de Compte** (n° 39) : regles-ecrans §1 demande le logo devant le titre d'un onglet, design/regles §6 et la planche Compte disent « sans logo ». Recommandation : sans logo, comme la planche, et corriger la ligne de regles-ecrans.
5. **Notification de test** (n° 41) : elle n'existe plus, remplacée par « Recevoir sur mon téléphone ». Recommandation : garder « Recevoir sur mon téléphone » et afficher « Notification de test » juste dessous quand il est allumé ; mettre la règle à jour.
6. **Sous-titre de « Trier N offres »** (n° 1) : « Pas encore vues » (règle du 9.12) ou « La meilleure d'abord » (planche ordinateur) ? Recommandation : « Pas encore vues » partout.
7. **Offre écartée dans la liste** (n° 13) : elle reste en tête avec la pastille « Écartée ». Recommandation : la sortir de la liste à la fin du bandeau ; on la retrouve par le filtre Statut et par sa fiche, qui porte « Remettre dans le tri ».
8. **Adresse d'une offre** (n° 10) : `/candidatures/offres/26` ou `/candidatures/offres?offre=26` ? Recommandation : la première, partout (lien direct, partage, notification).
9. **Production** : ce matin, l'Accueil de la production comptait plus de 3 offres à trier, alors que la règle du 9.12 en fixe 3 (vu en me connectant, sans capture). Recommandation : vérifier que la production est sur le dernier main vert (`git pull` puis `make deploy`).
10. **Assistant et extension** : non audités (démo sans IA, fenêtre de l'extension hors de l'app). Recommandation : un audit séparé avec une clé d'IA de test sur la démo locale et l'extension chargée dans Firefox.
11. **« CV et lettres · 0 »** (n° 40) : la ligne compte-t-elle seulement les documents déposés ? Recommandation : compter les lettres et CV générés, sinon renommer en « Documents déposés ».
12. **Postes dans Mon profil** (n° 45) : la ligne « Postes » n'est plus dans « Ce que je cherche ». Recommandation : la remettre en tête, dans la refonte de Mon profil décidée le 9.12.
13. **Valeurs hors jetons** (n° 57) : 1 273 variables locales en px. Recommandation : les remplacer page par page, dans la PR de chaque page (CLAUDE.md §2 : une page, une PR qui applique toutes les règles), pas dans un lot à part.
14. **Boutons noirs** (n° 37) : « Exporter (PDF) » de la remise ORP et « C'est parti » des premiers pas sont noirs sur les planches et dans l'app. Recommandation : bleus, comme tout ce qui est cliquable ; corriger les deux planches.

## Planches manquantes ou qui contredisent une règle (pour la session Maquette)

Contredisent une règle :

- **Envoyees, EnvoyeeDetail** (et docs/design/regles.md §2 « Envoyée il y a 12 jours »), **Offre**, **TrierOffresV2** : dates en « il y a ». Règle : « jamais « il y a 3 h » ».
- **AujourdhuiOrdinateurV2** : « Garder » en bouton pâle. Règle : boutons tonals pâles passés en contour (18.11).
- **CandidaturesOrdinateurB, CandidaturesOrdinateurAucuneOuverte, EnvoyeesOrdinateurAucuneOuverte, RendezVousOrdinateurAucunOuvert** : « 5 recherches suivies » (décision du 8.12) ; pastilles « Gardée », « Provisoire », « Ajoutée par toi » sur les cartes (décisions du 9.12).
- **Candidatures** (téléphone) : pastille « Gardée » au lieu du signet (9.12).
- **RendezVous** (téléphone) : icône Filtres dans l'en-tête. Règle : « Pas de bouton Filtres » (regles-ecrans §6).
- **BilanResultats, ProfilTel** : barre du bas avec « Progresser », mot interdit.
- **BilanOrdinateur** : phrases d'explication sous les titres de section.
- **Connexion, ConnexionOrdinateur** : boutons Apple, Google, Microsoft et lien « Créer un compte », alors que l'entrée se fait sur invitation (regles-ecrans §12) ; sous-titre sous le titre sur ordinateur.
- **OrpRemisePile, premiers pas** : bouton noir (voir question 14).
- **240 planches HTML** des paquets de décembre portent le nom réel de Kevin, et **AlertesOrdinateurSite** son adresse d'alerte réelle. Règle : « de données réelles d'une personne » est exclu des planches (consignes-maquette §6).

Manquantes :

- **EnvoyeesOrdinateurAucuneOuverte** et **RendezVousOrdinateurAucunOuvert** : la capture PNG ne montre que l'en-tête.
- Aucune planche pour : Protection des données, Accessibilité, Conditions d'utilisation, La plateforme (page publique), État du service, Relier ce navigateur, Inscription fermée, et l'état « chargement » de Candidatures (téléphone et ordinateur).
- Fenêtre « jobA1 se met à jour » quand le serveur ne répond pas : à dessiner à côté de HorsLigneOrdinateur, une fois la question 1 tranchée.

## Ordre des corrections proposé

Une PR par page, chacune partie de main, avec les captures avant | après (CLAUDE.md §3) et ses valeurs remplacées par les jetons. D'abord les bloquants, puis les pages les plus vues.

1. **Fiche d'une offre** (n° 12 à 15) : « Écartée le … » et « Remettre dans le tri », sortie de la liste, marque-page, même barre du bas. Comportement : annonce en 5 lignes avant de coder.
2. **Bilan › ORP** (n° 31 à 35) : lien « Voir l'autre » sur téléphone, phrases hors carte, carte du mois à 320 px, message sans réseau.
3. **Candidatures › Rendez-vous** (n° 21 à 25) : libellés du panneau « Nouveau rendez-vous », groupes et pastille, carte sans bouton, mois en 12 px.
4. **La plateforme** (n° 52) : contrastes et tailles de texte.
5. **Connexion perdue** (n° 55) : après la réponse à la question 1.
6. **Candidatures › Offres** (n° 6 à 11) : titre à 320 px, onglets de 44 px, chargement avec l'en-tête, « N recherches suivies », volet Filtres.
7. **Candidatures › Envoyées** (n° 16 à 20) : dates, tiret de la frise, carte ORP à 320 px, cibles.
8. **Accueil** (n° 1 à 5).
9. **Préparer** (n° 28 à 30).
10. **Sous-pages du téléphone** (n° 44, 53, 54, 56) : un seul en-tête « ← Titre » (Mon profil, État du service, Protection des données, Relier ce navigateur), jargon, cibles.
11. **Mon profil** (n° 45 à 47) avec la refonte décidée le 9.12.
12. **Compte** (n° 38 à 40) et **Réglages** (n° 41 à 43).
13. **Alertes** (n° 48, 49) avec le paquet AlertesTel attendu.
14. **Bilan › Résultats** (n° 36), **Trier** (n° 26, 27), **Remettre** (n° 37), **Connexion** (n° 50, 51).

## Annexe : détail des contrôles

- Résultats bruts : `results/` n'est pas versé ; les chiffres ci-dessus en sont tirés. Scripts d'audit : hors dépôt (Playwright 1.63 et axe-core 4.10.3 du frontend).
- Erreurs de console relevées : avertissement Vue `data-test` sur SidePanel (Bilan, 4 fois) ; dans la démo, 403 sur `/api/applications/{id}/follow-up/draft` à l'ouverture d'une candidature à relancer (3 liens). Aucune autre erreur sur 243 liens.
- Cibles sous 44 px sur téléphone : onglets en dossier (42 px) sur Candidatures, Bilan et Préparer ; « Préparer l'entretien » (21 px) ; liens de l'inscription, de Protection des données et d'À propos.
- Valeurs hors jetons (frontend/src, hors tests) : couleurs en dur surtout dans style.css (60 lignes), PreparationView.vue (12), SocialSignIn.vue (11) ; hors grille surtout dans style.css (152), PreparationView.vue (32), WelcomeView.vue (25), SettingsView.vue (19), JobupCodeBox.vue (17).

## Annexe : signes d'écriture IA (16.12.2026)

Contrôle des signes décrits par Wikipédia (« Artificial intelligence content detection » et sa liste « Signs of AI writing », lue à travers ses résumés de presse). Corpus : consignes envoyées à l'IA, règles codées, textes de l'interface et de l'extension, messages du serveur, 239 textes de la démo, 79 illustrations. Aucune lettre réelle lue.

Textes que la personne envoie à un employeur :

1. **Relance, message de contact, réponse de formulaire** (relance-v1, contact-v1, form-answer-v1) : aucune consigne contre le tiret cadratin, les connecteurs de dissertation, les participes en traîne (« , permettant… »), les énumérations par trois, les « non seulement… mais » ou les conclusions creuses, et aucun garde-fou dans le code (seule la lettre en a un, `llm/letter.py`, `_DASH`). Le texte d'entrée contient lui-même « — » (`followups/service.py:187`, `contacts/message.py:80`, `extension/service.py:178`).
2. **Lettre** : tiret cadratin retiré par le code et formules creuses interdites, mais rien sur les autres signes ; la relecture (letter-review-v3) n'a pas de critère « sonne naturel ».
3. **Réponse de formulaire** : la consigne demande des repères « [date de disponibilité] » ; rien n'empêche l'extension de remplir un champ qui en contient encore.
4. **Lettre de la démo**, vitrine publique : « Votre annonce pour un poste de Ingénieur·e DevOps chez Exemple SA a retenu toute mon attention : construire et faire vivre une plateforme fiable est exactement ce que je fais depuis cinq ans. » Ouverture toute faite, « exactement ce que je fais » (le schéma de la lettre Pictet), règle 3 de regles-lettre.md non suivie, « de Ingénieur·e ».

Interface :

5. Tiret cadratin affiché : valeurs vides (`InterviewForm.vue`, `ApplicationOrp.vue`, `FilterOutcome.vue`, `sentDetail.ts`), notifications et e-mails (`notify/service.py:194` et `:409`), nom de l'extension (`extension/manifest.json`) et sa liste d'offres (`popup.js:793`).
6. Énumération par trois répétée : « Tes alertes triées, tes candidatures préparées, tes justificatifs ORP prêts. » sur 6 pages ; « jobA1 trie les offres, prépare tes lettres et tient ton suivi ORP. » deux fois dans les premiers pas, plus le slogan « Moins chercher, plus vivre. ».
7. Rien trouvé ailleurs : ni « il est important de noter », ni « en résumé », ni langage promotionnel, ni markdown ou émoji visibles.

Images :

8. Aucune métadonnée de générateur ni C2PA dans les 169 images (webp converties, métadonnées retirées) ; un filigrane SynthID ne se vérifie qu'avec l'outil de Google. À l'œil, les 30 illustrations de personnes suivent le style plat générique des banques d'images et des générateurs, avec des scènes peu logiques (« accueil-reseau » : un adulte tend une carte de visite à un enfant ; « messager » : arroser une plante à côté d'une boîte aux lettres). Les personnages de la troupe sont cohérents entre eux.
