# Audit des espacements de jobA1 (17.12.2026)

Audit sans correction, sur la démo locale (données fictives), main au commit 899b28e9. Branche `audit-espacements`.

Question : pour chaque composant, l'espace est-il suffisant (rien de collé, groupes lisibles, cibles séparées), sans excès, et le même partout ?

## En bref

20 écarts : **1 bloquant**, 11 gênants, 8 mineurs.

| Écran | Bloquant | Gênant | Mineur |
|---|---|---|---|
| En-tête du téléphone (pages d'onglet) | 1 | | 1 |
| Toutes les pages du téléphone (gouttière) | | 1 | |
| Accueil | | 2 | 1 |
| Candidatures (Offres, Envoyées, fiche) | | 3 | |
| Détail d'une envoyée | | 1 | |
| Rendez-vous | | 1 | |
| Bilan › ORP, Remettre | | 2 | |
| Bilan (accueil du téléphone) | | | 1 |
| Mon profil › Mon parcours | | 1 | |
| Plusieurs pages (valeurs hors grille) | | | 3 |
| Thème sombre | | | 1 |
| Notifications, Formations | | | 1 |
| **Total** | **1** | **11** | **8** |

### Les 10 écarts les plus graves

1. **n° 1, bloquant** : avec l'espacement de texte de WCAG 1.4.12, le titre « Candidatures » devient « Candida… » dès 390 px.
2. **n° 3** : « Exporter le formulaire (PDF) » et « Ajouter une recherche » sont à 8 px l'un de l'autre, alors que design/regles §7 cite cette paire à 12 px.
3. **n° 6** : la zone de clic de « Tout voir » (Accueil, téléphone) chevauche de 6 px la première offre du Top du jour.
4. **n° 5** : sur l'Accueil du téléphone, les blocs de chargement n'ont ni la place ni la forme du contenu ; la page saute de 46 px.
5. **n° 7** : « Alertes » et l'icône Filtres se touchent (0 px) dans l'en-tête de Candidatures, sur téléphone.
6. **n° 10** : « J'ai contacté quelqu'un » et « Voir les prises de contact » se touchent (0 px).
7. **n° 14** : la ligne du CV et « Proposer à partir du CV » se touchent (0 px) dans Mon parcours.
8. **n° 2** : la gouttière du téléphone mesure 20 px sur 21 pages et 16 px sur 2, alors que la règle écrite dit 16 px.
9. **n° 8** : 10 px entre un titre de groupe et sa première carte, 18 px entre deux cartes, au lieu de 20 px (Offres, Envoyées).
10. **n° 11** : le titre « Passés » (Rendez-vous, ordinateur) est collé au bloc d'avant (0 px) et à 8 px du sien.

### Ce qui va bien

- Aucune cible n'enfreint WCAG 2.5.8 (99 pages mesurées en 390, 320 et 1440 px).
- Aucun chevauchement de texte confirmé à l'œil, à aucune des trois largeurs.
- Aucune boîte où le contenu touche le bord, une fois les lignes de liste mises à part (leurs 4 px s'ajoutent aux 12 px de la carte).
- Marges intérieures des cartes cohérentes. Beaucoup de marges CSS valent 14,5 ou 18,5 px, mais c'est voulu : elles compensent la bordure de 1,5 px, et bordure plus marge font 16 ou 20 px, sur la grille.
- Pendant le chargement, Bilan sur téléphone garde ses cinq premiers blocs à la place exacte du contenu.

## Méthode et limites

- **Mesure** : `outils/mesure.mjs` (Playwright, positions rendues et styles calculés) sur 33 adresses × 390, 320 et 1440 px, en clair, animations coupées ; contrôle des boîtes en sombre (390 et 1440). Ont été mesurés :
  - marges intérieures (rendu et CSS) ;
  - écarts entre éléments frères ;
  - proximité titre / contenu ;
  - cibles (2.5.8, 8 px entre cibles voisines sur téléphone) ;
  - règles 12 px et 24 px ;
  - gouttière ;
  - textes qui se chevauchent ;
  - barres fixes ;
  - excès ;
  - texte coupé avec la feuille de style WCAG 1.4.12.
- **Tri** : chaque écart retenu a été revu sur une capture annotée (`outils/annoter.mjs`, dans `captures/ecarts/`). 9 alertes du script n'ont pas été retenues, car elles ne se voyaient pas ou étaient voulues :
  - faux chevauchements derrière la fiche ouverte sur téléphone ;
  - éventail de Trier ;
  - Écarter et Garder de Trier, qui forment un seul composant ;
  - feuille de remise ORP pleine hauteur ;
  - marges de « Mois par mois » ;
  - marges des cartes à 320 px (texte coupé par « … » comme prévu).
- **États** : chargement mesuré sur Accueil, Candidatures, Bilan et Compte (`outils/etats.mjs`, réponses de l'API retardées de 4 s). Sur ordinateur, les données étaient déjà en mémoire : le chargement ne s'y est pas vu.
- **Pas couvert (2 heures dépassées de peu)** :
  - comparaison planche | app, valeur par valeur ;
  - états vide et erreur ;
  - feuilles et panneaux ouverts (Filtres, Ajouter, menus).
  
  C'est la suite à faire si tu la veux.

## Écarts par écran

Règles citées :

- R1 : « Espacements : --space-1 4, --space-2 8, --space-3 12, --space-4 16, --space-5 20, --space-6 24, --space-8 32, --space-12 48. » et « Grille de 4 px : une valeur hors grille (14, 18,5 px) s'arrondit sur la grille. » (consignes-maquette §2)
- R2 : « Deux boutons d'action côte à côte (pilules) : 12 px entre eux, partout. Concerne : […] Exporter le formulaire / Ajouter une recherche, Exporter le PDF / Déjà remis […] » (design/regles §7)
- R3 : « Un lien texte à côté d'un bouton : 24 px (section 4). » (design/regles §7)
- R4 : « Une colonne, gouttière de 16 px (`--space-4`), espacement entre cartes par variable (`--space-5`), jamais en dur. » (regles-ui-ergonomie, Structure téléphone)
- R5 : « Cible sur ordinateur : 24 × 24 px au moins ; deux cibles voisines ne se chevauchent pas. » (consignes-maquette §5)
- R6 : Material Design 3, cibles de 48 × 48 dp séparées de 8 dp au moins.
- R7 : Nielsen Norman Group, loi de proximité (Gestalt) : l'espace dans un groupe est plus petit que l'espace entre les groupes.
- R8 : WCAG 2.2, critère 1.4.12 « Text Spacing » : interligne 1,5, 2 fois la taille entre paragraphes, 0,12 em entre lettres, 0,16 em entre mots, sans perte de contenu.
- R9 : « Chargement : des blocs gris à la place et à la taille exactes du contenu final, affichés tout de suite ; l'en-tête, le titre, les onglets et les têtes de carte déjà là. » (consignes-maquette §3)

### En-tête du téléphone (pages d'onglet)

| N° | Composant | Appareil | Mesure | Attendu | Règle | Gravité | Capture | Correction | Fichier, sélecteur |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Titre de page d'onglet | 390 et 320 | « Candidatures » coupé en « Candida… » avec l'espacement 1.4.12 | titre entier | R8 | bloquant | [image](captures/ecarts/19-wcag-1412-candidatures-390.jpg) | Le titre passe à 26 px (`--font-figure`) ou sur deux lignes quand il ne tient pas, jamais coupé | en-tête des pages d'onglet (`style.css`, titre à `--title-tab`) |
| 4 | Titre et logo | 390 | avec 1.4.12, le titre remonte au-dessus de l'axe du logo (hauteur d'en-tête fixe) | titre centré sur le logo | R8 | mineur | [image](captures/ecarts/23-wcag-1412-bilan-390.jpg) | `min-height` au lieu de `height` sur la rangée du titre | idem |

### Toutes les pages du téléphone

| N° | Composant | Appareil | Mesure | Attendu | Règle | Gravité | Capture | Correction | Fichier, sélecteur |
|---|---|---|---|---|---|---|---|---|---|
| 2 | Gouttière (bord gauche des cartes) | 390 | 20 px sur 21 pages ; 16 px sur Tes droits et Alertes reçues ; 21 px sur Remettre | 16 px (règle) | R4, R1 | gênant | [pages](captures/pages/) | Une seule gouttière pour toutes les pages, après la question 1 | conteneur de page du téléphone (`style.css`) ; `DroitsView.vue`, `ReceivedAlertsView.vue`, feuille de Remettre |

### Accueil

| N° | Composant | Appareil | Mesure | Attendu | Règle | Gravité | Capture | Correction | Fichier, sélecteur |
|---|---|---|---|---|---|---|---|---|---|
| 5 | Chargement | 390 | 4 blocs gris encadrés et en retrait ; le contenu (illustration et titre sur le fond, feuille « À faire » pleine largeur) arrive 46 px plus bas | blocs à la place et à la taille exactes | R9 | gênant | [chargement](captures/etats/accueil-chargement-390.jpg) · [chargé](captures/etats/accueil-charge-390.jpg) | Blocs gris calqués sur HomePhone : titre sur le fond, feuille « À faire » pleine largeur avec ses 3 lignes | `components/HomePhone.vue` (état de chargement) |
| 6 | « Tout voir » et 1re offre du Top du jour | 390 | zones de clic qui se chevauchent de 6 px | 0 chevauchement, 8 px | R5, R6 | gênant | [image](captures/ecarts/10-accueil-tout-voir-390.jpg) | Zone de 44 px de « Tout voir » tournée vers le haut, ou 8 px sous la tête de la feuille | `HomePhone.vue`, `.home-offer` et lien « Tout voir » |
| 16 | « Voir le suivi » et barre du bas | 390 | 0,8 px au repos (la tête de la feuille ORP arrive juste au-dessus de la barre) | 8 px | R6 | mineur | [page](captures/pages/accueil-390.jpg) | Rien à faire si la feuille défile ; sinon 8 px sous la feuille | `HomePhone.vue` |

### Candidatures (Offres, Envoyées, fiche)

| N° | Composant | Appareil | Mesure | Attendu | Règle | Gravité | Capture | Correction | Fichier, sélecteur |
|---|---|---|---|---|---|---|---|---|---|
| 7 | « Alertes » et icône Filtres | 390 et 320 | 0 px | 8 px | R6 | gênant | [image](captures/ecarts/03-offres-alertes-filtres-390.jpg) | `gap: var(--space-2)` entre les deux | `.jobs-alerts-link`, `.offers-filter-icon` (`style.css`, `JobsView.vue`) |
| 8 | Liste de cartes (offres, envoyées) | 390, 320, 1440 | 10 px du titre de groupe à la 1re carte, 18 px entre deux cartes | 20 px (`--space-5`) | R4, R1 | gênant | [offres](captures/ecarts/12-offres-cartes-390.jpg) · [envoyées](captures/ecarts/22-envoyees-cartes-1440.jpg) | `gap: var(--space-5)`, et la tête de groupe à `--space-3` de sa liste (question 2) | `ul.offer-cards`, `ul.sent-list` (`style.css`) |
| 9 | Libellé de groupe des offres | 1440 | 7 px au-dessus, 10 px dessous | plus d'air au-dessus qu'en dessous | R7 | gênant | [image](captures/ecarts/09-offres-titre-groupe-1440.jpg) | 24 px au-dessus d'un groupe, 12 px sous son titre | `h2.offer-day-title` |

### Détail d'une envoyée

| N° | Composant | Appareil | Mesure | Attendu | Règle | Gravité | Capture | Correction | Fichier, sélecteur |
|---|---|---|---|---|---|---|---|---|---|
| 10 | « J'ai contacté quelqu'un » et « Voir les prises de contact » | 390 et 320 | 0 px | 8 px | R6 | gênant | [image](captures/ecarts/04-envoyee-deux-liens-390.jpg) | `margin-top: var(--space-2)` sur le second | `components/SentDetail.vue`, `.sdt-contacted`, `.sent-contacts-all` |

### Rendez-vous

| N° | Composant | Appareil | Mesure | Attendu | Règle | Gravité | Capture | Correction | Fichier, sélecteur |
|---|---|---|---|---|---|---|---|---|---|
| 11 | Titre « Passés » | 1440 | 0 px au-dessus, 8 px dessous | plus d'air au-dessus qu'en dessous | R7 | gênant | [image](captures/ecarts/08-rendez-vous-passes-1440.jpg) | 24 px au-dessus du titre, 12 px dessous | `components/RendezVousDesktop.vue`, `h2.rdv-list-title` |

### Bilan › ORP, Remettre

| N° | Composant | Appareil | Mesure | Attendu | Règle | Gravité | Capture | Correction | Fichier, sélecteur |
|---|---|---|---|---|---|---|---|---|---|
| 3 | « Exporter le formulaire (PDF) » et « Ajouter une recherche » | 390, 1440 (Bilan, Remettre) | 8 px | 12 px | R2 | gênant | [image](captures/ecarts/02-bilan-orp-exporter-ajouter-1440.jpg) | `gap: var(--space-3)` | `views/BilanOrpView.vue` |
| 12 | « Mois précédents » et « Autres exports » | 390, 320, 1440 | 8 px | 12 px | R2 | gênant | [image](captures/ecarts/01-bilan-orp-deux-boutons-390.jpg) | `gap: var(--space-3)` | `views/BilanOrpView.vue` |

### Bilan (accueil du téléphone)

| N° | Composant | Appareil | Mesure | Attendu | Règle | Gravité | Capture | Correction | Fichier, sélecteur |
|---|---|---|---|---|---|---|---|---|---|
| 13 | Feuille Formations | 390 et 320 | 648 px de haut, 82 % vides | pas plus de la moitié vide | consigne d'audit 3.k | mineur | [image](captures/ecarts/14-bilan-formations-vide-390.jpg) | Si la feuille remplit l'écran exprès, rien ; sinon hauteur du contenu (question 3) | `components/BilanPhoneHome.vue`, `.bilan-sheet-trainings` |

### Mon profil › Mon parcours

| N° | Composant | Appareil | Mesure | Attendu | Règle | Gravité | Capture | Correction | Fichier, sélecteur |
|---|---|---|---|---|---|---|---|---|---|
| 14 | Ligne du CV et « Proposer à partir du CV » | 390 et 320 | 0 px | 8 px | R6 | gênant | [image](captures/ecarts/06-parcours-cv-proposer-390.jpg) | `margin-top: var(--space-2)` sous la ligne | `components/ProfileParcours.vue`, `.calm-row` |
| 15 | Titre « Certificats de travail » | 390, 320, 1440 | 32 px au-dessus, 32 px dessous | moins dessous qu'au-dessus | R7 | gênant | [image](captures/ecarts/05-parcours-certificats-390.jpg) | 12 px sous le titre | `.section-title` dans `ProfileParcours.vue` |

### Plusieurs pages

| N° | Composant | Appareil | Mesure | Attendu | Règle | Gravité | Capture | Correction | Fichier, sélecteur |
|---|---|---|---|---|---|---|---|---|---|
| 17 | Écarts entre blocs | toutes | 10 px : `.orp-month-band`, `.bilan-section` (Bilan), `.home-hello` (Accueil), `.received-groups` (Alertes reçues), sections de Tes droits ; 22 px : `.settings-sections` ; 18 px : données du compte (Réglages, téléphone) | valeurs de la grille | R1 | mineur | [pages](captures/pages/) | `--space-3`, `--space-6` ou `--space-5` selon le cas | `style.css`, `BilanOrpView.vue`, `HomePhone.vue`, `ReceivedAlertsView.vue`, `SettingsView.vue`, `DroitsView.vue` |
| 18 | Marges intérieures | toutes | `.alerts-received-link` 18 px de côté ; `.received-row` et `.wp-sheet` 10 px en haut ; `.droits-ask` 5 px à droite | valeurs de la grille | R1 | mineur | [pages](captures/pages/) | `--space-4`, `--space-3`, `--space-1` | idem |
| 20 | Lien à côté d'un bouton | 1440 (Notifications), 320 (Formations) | puce « Non lues · 2 » et « Tout marquer comme lu » à 12 px ; « Noter l'avancement » et « Continuer le cours » à 12 px (mesure du script, non revue à l'œil) | 24 px | R3 | mineur | [notifications](captures/pages/notifications-1440.jpg) | `gap: var(--space-6)` | `NotificationsView`, carte de formation |

### Thème sombre

| N° | Composant | Appareil | Mesure | Attendu | Règle | Gravité | Capture | Correction | Fichier, sélecteur |
|---|---|---|---|---|---|---|---|---|---|
| 19 | Hauteur de 6 boîtes | 390 et 1440 | 1 px de plus en sombre : `.match-card`, `.training-now`, `.droits-list`, `.about-text`, `.res-month`, `.prep-file` | même hauteur | consigne d'audit 2 (aucun espace ne change avec le thème) | mineur | (mesure) | Bordure de même épaisseur dans les deux thèmes (couleur transparente en clair) | composants cités |

## Les composants

| Composant | Marge intérieure (bordure + marge) | Entre éléments | Pages qui s'en écartent |
|---|---|---|---|
| Carte d'offre (téléphone) | 16 px (1,5 + 14,5) | 18 px entre cartes | Offres, fiche : 10 px sous la tête de groupe |
| Carte d'envoyée (téléphone) | 20 px | 18 px | Envoyées |
| Carte de liste (ordinateur) | 16 × 20 px (1,5 + 14,5 / 18,5) | 18 px | Envoyées, Offres |
| Carte de détail (téléphone) | 20 px (1,5 + 18,5) | 20 px | aucune |
| Ligne de réglage | 12 px en haut et en bas, 4 px de côté dans une carte de 12 px | trait | aucune |
| Ligne de Tes droits, de Coordonnées | 4 px de côté dans une carte de 12 px | trait | aucune |
| Barre du bas (téléphone) | 12 px entre boutons | | aucune |
| Paire de boutons à contour | | 12 px | Bilan, Remettre : 8 px (n° 3, 12) |
| Gouttière du téléphone | 20 px | | 16 px : Tes droits, Alertes reçues ; 21 px : Remettre |

## Propositions de jeton

Aucune : toutes les corrections tombent sur des jetons existants. Les 14,5 et 18,5 px des cartes à bordure gagneraient à s'écrire `calc(var(--space-4) - var(--border-card))` partout, pour que la grille se lise dans le code. C'est déjà le cas dans certains fichiers, pas dans tous (à vérifier fichier par fichier dans la PR de chaque page).

## Planches à revoir (session Maquette)

- Les planches téléphone récentes de décembre ont des marges hors grille : `padding: 12px 14px 12px` (24 fois), `padding: 24px 22px 20px` (12 fois), `padding: 3px 8px` et `2px 8px` (pastilles), `6px 12px`. Elles contredisent la grille de 4 px (consignes §2).
- La gouttière n'est pas la même dans la règle (16 px) et dans l'app (20 px) : une planche doit trancher (question 1).

## Questions pour Kevin

1. **Gouttière du téléphone** : la règle écrite dit 16 px, l'app en utilise 20 sur 21 pages. Recommandation : 20 px partout (`--space-5`), qui donne plus d'air sur un écran de 390 px. Il faut alors corriger la ligne de regles-ui-ergonomie, puis aligner Tes droits, Alertes reçues et Remettre.
2. **Espace entre cartes** : 18 px aujourd'hui, 20 px dans la règle. Recommandation : 20 px (`--space-5`) entre deux cartes et 12 px (`--space-3`) entre un titre de groupe et sa première carte, ce qui règle aussi la proximité (n° 9).
3. **Feuille Formations du Bilan (téléphone)** : doit-elle remplir l'écran ? Recommandation : non, hauteur du contenu ; le fond de la page reprend dessous.

## Ordre des corrections

Une PR par page (CLAUDE.md §2), captures avant | après, bloquants d'abord.

1. **En-tête du téléphone** (n° 1, 4) : titre jamais coupé, hauteur minimale.
2. **Candidatures** (n° 7, 8, 9) : « Alertes » et Filtres, espace entre cartes après la question 2.
3. **Accueil** (n° 5, 6, 16) : blocs de chargement calqués sur le contenu, zone de « Tout voir ».
4. **Bilan › ORP et Remettre** (n° 3, 12, 17) : 12 px entre les boutons, écarts de 10 px.
5. **Détail d'une envoyée** (n° 10), **Mon parcours** (n° 14, 15), **Rendez-vous** (n° 11).
6. **Gouttière** (n° 2) après la question 1, puis les valeurs hors grille (n° 17, 18), le thème sombre (n° 19), le n° 20 et le n° 13 (question 3).

## Outils

- `outils/mesure.mjs` : mesures de toutes les pages (résultat brut : `resultats/mesures.json`).
- `outils/etats.mjs` : blocs de chargement et contenu chargé (`resultats/etats.json`).
- `outils/annoter.mjs` et `outils/annotations.json` : captures annotées des écarts.

Ils se lancent depuis `frontend/` (pour trouver Playwright), la démo ouverte (`make demo`).
