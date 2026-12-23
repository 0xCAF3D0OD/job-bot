# Décisions données après la maquette du 13 novembre

Une décision de Kevin donnée dans la conversation après le 13 novembre passe avant le paquet (LISEZMOI §2, CLAUDE.md).

**Ce fichier est assemblé : ne le modifie pas.** C'est l'historique : pour travailler, on lit CLAUDE.md et
les règles qu'il cite. Une décision appliquée a son fichier dans `docs/decisions/archive/` (l'heure est
facultative dans le nom), qui commence par un titre `## …` (docs/decisions/README.md). `scripts/decisions.py` assemble ce fichier hors de git (`make decisions`,
branche « assemblage »), trié par date puis par heure, la plus récente en bas.

## Décisions du 2 novembre 2026 : la nouvelle identité mobile (docs/139)

Prises par Kevin le 2026-11-02, point par point, sur le tableau des conflits entre ce document et les maquettes de
`docs/mobile/` (exception datée dans `CLAUDE.md`). Une décision « suivre la règle » garde la règle ; une décision
« suivre la maquette » la remplace.

| # | Décision | Sections |
|---|---|---|
| D1 | Suivre la maquette sur téléphone : 5 onglets. L'ordinateur garde ses 3 entrées. | §2 |
| D2 | Suivre la règle : l'onglet s'appelle « Bilan » partout (sous-onglets ORP, Bilan, Formations) ; « Progresser » reste interdit. L'accueil s'appelle « Accueil » sur téléphone, adresse `/aujourdhui` inchangée. | §2, §5 |
| D3 | (Revue par D12 le 2026-11-05.) Suivre la règle : 4 mots, seuils 85 / 70 / 50, `scoreWord` inchangé. L'anneau gradué sert de jauge, coloré selon le mot, le mot en premier plan, pas de chiffre au centre. Même composant partout. | §4 |
| D4 | Exception pour la barre du bas seulement : rond bleu plein dans le creux. Ailleurs, pastille teintée. **Révisée le 2026-11-03 (Kevin)** : le segment choisi est une carte sur un rail gris (où je suis), la puce teintée sert aux filtres et aux choix (ce que j'ai filtré), bord des puces non choisies en `--field-border` ; soulignement de 3 px seulement au second niveau. | §4 |
| D5 | Suivre la règle : l'orange reste à ce qui demande d'agir ; « À creuser » en gris chaud. `docs/mobile/tokens.css` et la lecture des maquettes sont corrigés en conséquence. | §4 |
| D6 | Suivre la maquette : cercle liquide, avec « x sur y » toujours écrit. | §4 |
| D7 | Échelle nommée : `--radius-sm` 8, `--radius-card` 18, `--radius-block` 34, `--radius-pill` ; `--title-tab` 30 entre dans l'échelle du texte. | §4 bis |
| D8 | Un seul seuil à 820 px, la nouvelle identité en dessous, avec les pièces de structure CFF. | §4 |
| D9 | Téléphone : feston d'attente seul pour le chargement ; ordinateur : visage transformé joué une fois. Les micro-animations d'`Animations.dc.html` s'ajoutent pour les gestes clés. | §6 |
| D10 | Visages d'humeur dans les écrans vides, les erreurs et le chargement ; la série d'illustrations reste pour les premiers pas et les grandes réussites. | §4 (Illustrations) |
| D11 | Suivre strictement la maquette pour l'en-tête du téléphone : sur l'Accueil, le logo et la cloche ; sur une page d'onglet, le logo et le titre à 30 px (`--title-tab`) ; sur une sous-page, le retour et le titre. Ni loupe ni menu du compte : la recherche va dans Candidatures, le compte est l'onglet Compte. | §4 (Recherche globale), §6 |

Questions du plan, même date : ordinateur, seules les couleurs changent (Q2) ; même anneau partout (Q3) ; adresses
gardées, `/notifications` et `/assistant` en plus (Q4) ; Candidatures en À traiter · Envoyées · Rendez-vous sur les
deux tailles, renommage prévu sur ordinateur (Q5) ; fond crème sur ordinateur aussi (Q6) ; apparence gardée dans le
navigateur pour l'instant (Q7).

*Déplacé de docs/regles-ui-ergonomie.md au lot F1 de l'audit (4.12.2026), texte inchangé.*

## Décisions du 5 novembre 2026 : des interactions plus agréables (Kevin)

| N° | Décision | Remplace |
|---|---|---|
| D12 | La note : « Proche » dès 75 (seuils 85 / 75 / 50) et le chiffre toujours au centre de l'anneau, pour qu'on lise d'emblée une note ; le mot reste dessous. | D3 (seuil 70, pas de chiffre) |
| D13 | Le mouvement : appui animé sur tout ce qui se touche, pas de fond bleu au toucher, fondu court à l'ouverture d'une page et à l'arrivée du contenu chargé. Barre du bas : bords du creux arrondis, ombre plus forte sous le rond, le creux glisse vers l'onglet choisi. | §6 « jamais d'animation entre deux pages » |
| D14 | Une ligne de liste qui mène ailleurs a une seule hauteur : jamais de phrase grise sous le titre, l'aperçu va dans une pastille à droite. La phrase reste pour un réglage ou une action qui s'explique. | §4 (listes groupées) |
| D15 | Un trait sur un seul côté (onglet souligné, séparateur) reste droit, sans coin arrondi qui le fait remonter (contrôlé par `regles.py`). Le bouton bleu sous un champ ajoute aussi ce qui y est tapé. | — |
| D16 | Sur téléphone, la liste des Candidatures suit la maquette : pas de phrase « n offres à traiter » au-dessus (le nombre est sur la pastille de « À traiter ») et pas de « Il te manque » sur la carte (il est dans la fiche). Kevin, 2026-11-05. | §3.2 (phrase de conclusion), sur téléphone seulement |

*Déplacé de docs/regles-ui-ergonomie.md au lot F1 de l'audit (4.12.2026), texte inchangé.*

## Décision du 6 novembre 2026 : le personnage (Kevin, docs/141)

| N° | Décision | Remplace |
|---|---|---|
| D17 | Trois figures, une seule par écran : le logo transformé (où l'on est : transitions, en-têtes), le personnage (moments et écrans pleins, liste fermée de docs/141 §3), les petites mascottes d'humeur (chargement, erreur dans la page, notifications). Jamais le personnage sur un écran de travail. Contrôlé par `personnage.test.ts`. | §4 Illustrations (1.6.73), D10 en partie |

*Déplacé de docs/regles-ui-ergonomie.md au lot F1 de l'audit (4.12.2026), texte inchangé.*

## Décisions du 8 novembre 2026 : la maquette ordinateur et les éléments partagés (Kevin, docs/143)

Validées par Kevin le 2026-11-08 (consigne `docs/mobile/PROMPT_CLAUDE_CODE.md`, `docs/mobile/LISEZMOI.md`). La
maquette du 8 novembre fait foi pour le téléphone et pour l'ordinateur (exception datée dans `CLAUDE.md`).

| N° | Décision | Remplace |
|---|---|---|
| D18 | **Seuil unique 820 px (D8 reste).** Les mentions « < 600 px » et « >= 1024 px » de l'ancien LISEZMOI sont fausses. Téléphone : largeur <= 820 px. Ordinateur : > 820 px. Entre 821 et 1327 px, les conteneurs de 1280 et 880 px prennent `max-width` avec 24 px de marge de chaque côté. | — |
| D19 | **Rayons D7 (8, 18, 34, 999) restent.** Traduction des rayons de la maquette dans le §4 de la consigne. | — |
| D20 | **Couleurs** : traduction obligatoire par le tableau du §3 de la consigne, avec 3 jetons nouveaux (`--line-strong`, `--field-border`, `--text-disabled`) et 4 ombres nouvelles (`--shadow-panel`, `--shadow-menu`, `--shadow-band-card`, `--shadow-composer`). | — |
| D21 | **Barre du bas du téléphone** : elle s'appelle « Bilan », pas « Progresser » (D2 reste), et « Accueil » (D1 reste). Les maquettes affichent encore « Progresser » : ignorer ce mot. | — |
| D22 | **Carte = cliquable.** Une carte (fond `--surface` + bordure) est toujours entièrement cliquable. Une information seule n'a pas de cadre : lignes séparées par `--line-soft`. Dans une carte cliquable, jamais de bouton ni de pastille d'action : un libellé coloré (couleur du ton, 15 px, 700) suivi de « › ». | §4 (cartes), en partie |
| D23 | **Icônes sans fond.** Aucune pastille ou rond coloré derrière une icône décorative, sur téléphone et sur ordinateur. Exception : l'icône Assistant de la barre du bas du téléphone garde son cercle. | — |
| D24 | **Panneaux latéraux non modaux** (cloche, compte, Assistant) sur ordinateur : 420 px (Assistant 480 px), sans voile. Un clic à l'extérieur ferme tout. Les filtres de Candidatures **remplacent la colonne liste** au lieu de s'ouvrir en popover. Le panneau du compte porte Mon compte, Affichage, Aide et Se déconnecter. | docs/32 §2.2 (voile), maquette CandidaturesOrdinateur état `f`, docs/89 (contenu du menu du compte) |
| D25 | **Zone de saisie unique (Composer)** pour tout message libre envoyé tel quel. Les champs de formulaire restent des champs de formulaire. | — |
| D26 | **Date et heure** : déclencheurs en pilule, sélecteur qui prend la place du formulaire (plein écran sur téléphone), icône calendrier qui contient la date (CalendarDate) au lieu des carrés colorés. Remplace les `<input type="date">` et `<input type="time">` natifs (`OrpMeetingForm.vue`, `OrpOutcomeSheet.vue`). | docs/22 en partie |
| D27 | **Personnage sur ordinateur** : 240 px de haut sur les pages d'état, 360 px aux premiers pas. La note « 290 px sur ordinateur » de docs/141 §4 est remplacée. Liste fermée de docs/141 §3 inchangée. | docs/141 §4 |

D12, D13, D14, D15, D16 et D17 restent valables.

*Déplacé de docs/regles-ui-ergonomie.md au lot F1 de l'audit (4.12.2026), texte inchangé.*

## Décisions du 8 novembre 2026 au soir : le style « blocs » (Kevin, D28 à D34)

Validées par Kevin le 2026-11-08 (`docs/mobile/MODIFICATIONS_8_NOVEMBRE_SOIR.md` §2, version finale). Elles valent
pour les lots 11 à 18 (docs/143) et partout où ce fichier ne dit pas autre chose.

| N° | Décision | Remplace |
|---|---|---|
| D28 | **Un bloc est une section, jamais cliquable en entier.** Une page de lecture est une pile de blocs `--surface`, sans bordure ni ombre, rayon `--radius-card`, sur le fond `--page-blocks`. Écart entre blocs : 8 px (téléphone), 16 px (ordinateur). Marge intérieure : 22 px en haut et en bas, 20 px sur les côtés (téléphone) ; 24 px (ordinateur). Sur-titre 13 px 700 en capitales ; titre 18/24 700 ; phrase d'aide 14/21 `--text-secondary`. | D22 « carte = cliquable » |
| D29 | **Une ligne à flèche est cliquable en entier.** Fond `--row-blocks`, rayon `--radius-sm`, 72 px (56 px sur une ligne), `padding: 14px 12px 14px 16px`, 10 px entre deux lignes. À droite, un cercle à contour de 40 px (36 px dans les réglages sur ordinateur), flèche → `--primary-text`, décoratif. Un seul arrêt de tabulation. | D22, en partie |
| D30 | **Hiérarchie des actions.** Tout ce qui est cliquable est bleu, d'autant plus intense que l'action compte : niveau 1 plein (`--action`, texte `--on-action`), niveau 2 à contour (`--surface`, contour 1,5 px `--primary-graphic`, texte `--primary-text`), niveau 3 cercle (lignes D29), lien texte (`--primary-text`, 15 px, 700). Plus aucun contour gris sur un bouton. L'orange n'est jamais une couleur d'action. | — |
| D31 | **Statut = un mot coloré après le titre** (14 px, 700, 8 px après, couleur de ton). Plus de pastille de statut à droite sur téléphone ; sur ordinateur, dans les listes à traits, le statut reste à droite en texte coloré, suivi du cercle D29. | — |
| D32 | **Champs à recopier** : libellé 13 px au-dessus de la valeur 16 px 700, bouton copier de 44 px (niveau 2) nommé « Copier <libellé> », annonce « Copié ». Case à cocher externe : étiquette grise « ☐ case à cocher dans Job-Room ». Valeur absente : « Non renseigné ». | — |
| D33 | **Mode sombre** : ce qui est devant est plus clair. Fond des écrans en blocs `--bg`, blocs `--surface`, lignes `--surface-muted` ; éléments pleins interactifs en `--action` / `--on-action`. Les logos, points non lus, barres de progression, miniatures, pastilles de compte et bulle de l'utilisateur gardent `--primary`. | — |
| D34 | **Au plus un bouton plein visible par écran**, en plus du bouton central de la barre du bas et du bouton Envoyer du Composer. Un second bouton plein passe au niveau 2. | — |

Jetons ajoutés (§2.6) : `--action`, `--on-action`, `--page-blocks`, `--row-blocks`, dans `docs/mobile/tokens.css` et
`frontend/src/style.css`. Les numéros D33 et D34 suivent l'ordre du §2 (le texte de Kevin nomme D28 à D34 sans
numéroter le mode sombre).

*Déplacé de docs/regles-ui-ergonomie.md au lot F1 de l'audit (4.12.2026), texte inchangé.*

## Décisions du 9 novembre 2026 : sections et cartes, grille, cascade (Kevin, D28 et D29 revus, D35)

Validées par Kevin le 2026-11-09 pour le **téléphone** (`docs/mobile/MODIFICATIONS_8_NOVEMBRE_SOIR.md` §2.1, §2.9,
§2.10, paquet du 9 novembre ; `docs/mobile/PROMPT_TELEPHONE_9_NOVEMBRE.md`). Sur ordinateur, D28 et D29 du 8 novembre
restent en place jusqu'à la série ordinateur (§10.5).

Règle de Kevin : **une carte est l'élément avec lequel on interagit, ou une information importante à mettre en
évidence. Il n'y a jamais de carte dans une carte.**

| N° | Décision | Remplace |
|---|---|---|
| D28 (revu) | **Une section n'est pas une carte.** Posée directement sur le fond `--bg` (le même partout : en-tête, page, barre du bas), sans fond, cadre ni ombre. Deux sections sont séparées par un trait `--line` et 24 px au-dessus et en dessous ; pas de trait au-dessus de la première (12 px). Sur-titre 13 px 700 en capitales, 8 px dessous ; titre 18/24 700 ; phrase d'aide 14/21, 4 px sous le titre. | D28 du 8 novembre (blocs blancs sur `--page-blocks`), sur téléphone |
| D29 (revu) | **Une carte est cliquable en entier.** Sur la page : `--surface` et trait 1,5 px `--line-strong` ; sur un fond blanc : `--bg` sans trait (sombre : `--surface-muted`). Rayon `--radius-sm`, 72 px (56 px sur une ligne), 20 px de marge intérieure trait compris, 16 px avant le cercle, 8 px entre deux cartes. Cercle à contour de 40 px, décoratif. | D29 du 8 novembre (fond `--row-blocks`), sur téléphone |
| D35 | **Une information importante est aussi dans une carte** : résumé du mois ORP (Suivi ORP, onglet ORP de Bilan), en-tête d'une offre et note d'une offre (détail d'une offre sur téléphone). Rien d'autre sans l'accord de Kevin. Même couleur qu'une carte, rayon `--radius-card`, 20 px de marge intérieure, 12 px au-dessus, **pas de cercle à flèche** ; la section qui suit n'a pas de trait (20 px). Jamais de carte cliquable dedans. | — |

Grille et alignement (§2.9) : espaces en multiples de 4 px (un trait de 1 ou 1,5 px compte dans la marge) ; marge
de l'écran **20 px** sur téléphone ; ligne simple 56 px, ligne à deux niveaux 72 px ; icône de liste 24 px ; image,
logo ou anneau 56 px, 16 px avant le texte ; icône de fin à 20 px du bord ; cible tactile de 44 × 44 px (un lien dans
une phrase en est exempté ; un lien seul agrandit sa zone sans changer l'affichage) ; on ne réduit jamais le texte
(16, 14, 13 px au minimum). Les valeurs « Choix jobA1 » (axe de la note, cascade, espaces verticaux 8 / 4 / 8 et 12 px)
sont voulues et ne se remplacent pas par celles de Material 3.

Cascade (§2.10, choix jobA1) : au plus 2 niveaux sur téléphone ; niveau 1 : l'icône dans la colonne de l'élément de
tête, calée contre son bord droit, le texte sur la ligne du texte du parent ; niveau 2 : l'icône sous le texte du
parent ; 12 px au-dessus et en dessous de chaque ligne, 16 px entre icône et texte.

Contrôle : `docs/mobile/outils/audit-grille.js`, lancé par `frontend/scripts/grille.py` (`make audit-grille`, CI
« Audit téléphone ») sur les écrans téléphone du lot 18, en clair et en sombre : 0 écart exigé.

*Déplacé de docs/regles-ui-ergonomie.md au lot F1 de l'audit (4.12.2026), texte inchangé.*

## Décisions du 13 novembre

| Date | Décision | Remplace |
|---|---|---|
| 2026-11-13 | Texte en #8C8478 dans la maquette : erreur de contraste (3,69:1). En texte, utiliser le gris secondaire. La maquette sera corrigée. | Le #8C8478 des planches, pour du texte. |
| 2026-11-13 | Le point 6 du LISEZMOI (planches Get'emAll gardées) passe avant le point 1 : les quatre planches Get'emAll et `maquettes/canvas.json` restent dans le dépôt. | La suppression de toute planche absente du paquet. |
| 2026-11-13 | Raccourcis de la préparation de candidature (lettre et CV lancés ensemble, bouton unique "J'ai relu, continuer", "Tout télécharger") : déjà dans main (PR #597, #600), conservés. | La ligne « raccourcis 1, 2 et 4 » du §6 du LISEZMOI, retirée (erreur du paquet). |
| 2026-11-13 | Téléphone, Ma candidature : la ligne "modèle · langue · Changer" de PreparerMiseEnPage est conservée. MaCandidatureV2 sera complétée. | L'absence de cette ligne sur MaCandidatureV2. |
| 2026-11-13 | Téléphone, échec de l'écriture de la lettre ou du CV : même carte et même texte que PreparerOrdinateurLettreVide (« La lettre n'a pas pu être écrite », l'explication, « Réessayer »). Pas de nouveau dessin. | L'état d'échec, dessiné nulle part sur téléphone. |
| 2026-11-13 | Ordinateur, étape Postuler : la ligne du certificat dans « À joindre » est conservée. PreparerOrdinateurPostuler sera complétée. | L'absence de cette ligne sur PreparerOrdinateurPostuler. |
| 2026-11-13 | Chaque PR d'interface est vérifiée contre le paquet du 13 novembre et porte une section « Conformité maquette du 13.11 » (règle dans CLAUDE.md). | — |
| 2026-11-13 | Attente de l'Assistant, cloche sans notification, espacement de l'en-tête : version de #574 conservée, la maquette sera alignée dessus. | Les deux premières lignes des « États pas encore dessinés » du §6 du LISEZMOI. |
| 2026-11-13 | Largeur des volets (code gardé tel quel). 420 px : petit volet ancré à un bouton, avec pastille, sans voile (Nouveau rendez-vous, Ajouter, Pour les formulaires, Compte, Notifications). 440 px : volet standard sur toute la hauteur ; c'est le cas par défaut pour tout nouveau volet. 480 px : réservé à l'Assistant, Pour l'ORP et Compléter le profil ; pas de nouveau volet à 480 sans l'accord de Kevin. | Les largeurs des planches quand elles diffèrent. |
| 2026-11-13 | Panneau des Alertes sur ordinateur (fiche d'un site, Ajouter une recherche) : 440 px. La planche AlertesOrdinateurSite dit 480, c'est une erreur de la maquette, elle sera corrigée. | Les 480 px de AlertesOrdinateurSite. |
| 2026-11-13 | Rendez-vous ORP, « Ce qui a été convenu » : le champ « Mesures décidées » grandit avec le texte au lieu de le couper, dans le volet et dans la fiche (ordinateur, à partir de 1024 px). | Le champ d'une ligne des planches. |
| 2026-11-13 | La planche RendezVous dessine l'ancien champ (48 px, libellé au-dessus) : le champ commun de 56 px à libellé flottant fait foi. La planche sera corrigée. | Le champ de 48 px à libellé au-dessus de la planche RendezVous. |
| 2026-11-13 | Lot de corrections du 13.11 au soir (LISEZMOI_CORRECTIONS.md), §1 Premiers pas : nouvelle étape « Alerte ». Ordre : CV, critères, alerte, premières offres. Téléphone (OnboardingC, étape 3) : barre de 5 segments, « Chercher » barré et « Recevoir. » à la main ; phrase « Crée une alerte sur jobup : ses offres arrivent ici chaque matin, déjà triées. Environ 2 minutes. », rappel de la recherche et les trois étapes numérotées du panneau Alertes ; étape 2 : « Copie-la, puis colle-la dans le champ e-mail de l’alerte. ». Pied : « J’ai créé l’alerte », puis « Plus tard » en bouton texte de 44 px ; les deux mènent à l'étape suivante. Le bouton de l'étape des critères devient « Continuer ». Ordinateur (OnboardingOrdinateurAlerte) : « Étape 3 sur 4 », surtitre « Tes prochaines offres », titre « Une alerte, et elles arrivent seules », trois étapes dans une carte, Orange à droite (260 px) ; pied « Retour » à gauche, « Plus tard » et « J’ai créé l’alerte » à droite. Les huit autres planches OnboardingOrdinateur* passent à « sur 4 », avec 4 points. Un seul site : jobup. Après « Plus tard », la carte « Premiers pas » d'Aujourd'hui garde l'étape ouverte. Compteur « Recherches par mois » : 1 à 99. | Les premiers pas en 3 étapes (4 segments sur téléphone), « Voir mes offres » à l'étape des critères. |
| 2026-11-13 | Lot de corrections du 13.11 au soir (LISEZMOI_CORRECTIONS.md), §2 Alertes sur ordinateur : AlertesOrdinateurVide sans l'illustration de l'ancienne série ; Orange (112 px de haut) à gauche du titre, puis 24 px, puis la carte « Ta recherche ». AlertesOrdinateurSite : même page derrière, panneau à 440 px. Bouton « Copier l’adresse » : 44 × 44 px. | L'illustration de l'ancienne série des Alertes vides. |
| 2026-11-13 | Lot de corrections du 13.11 au soir (LISEZMOI_CORRECTIONS.md), §3 Gris #8C8478 interdit en texte : « Pas encore notée » et le mois de la petite icône de calendrier en #596070 (clair) et #ABA398 (sombre). #8C8478 reste permis pour les bordures et les traits d'icônes. | Le #8C8478 en texte des planches. |
| 2026-11-13 | Lot de corrections du 13.11 au soir (LISEZMOI_CORRECTIONS.md), §4 Ma candidature sur téléphone, état « lettre » : ligne « Moderne · Français » et lien « Changer » entre les onglets et la légende (la ligne déjà codée). | L'absence de cette ligne sur MaCandidatureV2. |
| 2026-11-13 | Lot de corrections du 13.11 au soir (LISEZMOI_CORRECTIONS.md), §5 Rendez-vous, feuille « Ce qui a été convenu » (RendezVous et RendezVousSombre, état noter) : les deux champs suivent le champ commun (56 px, rayon 12 px, bordure 1,5 px, libellé flottant de 12 px gras), avec une aide de 13 px : « Ex. : cours, stage, programme » et « Ex. : ce que ton conseiller t’a demandé ». Un filet, le titre centré « Prochain rendez-vous », puis « Date » et « Heure » ; « jobA1 le met dans tes Rendez-vous. » centré. Alignement de la maquette sur le code. | Le champ de 48 px à libellé au-dessus. |
| 2026-11-13 | Lot de corrections du 13.11 au soir (LISEZMOI_CORRECTIONS.md), §6 Objectif du mois atteint (état « atteint » de AccueilV2, AujourdhuiOrdinateurV2 et leurs versions sombres) : plus de carte à part avec une image de l'ancienne série. Titre manuscrit « Objectif du mois atteint, » en vert (#17734A, #62D497 en sombre), « la suite est en plus » en bleu, puis « Tes 10 recherches de novembre sont faites. Ce que tu envoies maintenant compte en plus. » ; barre ORP « 10 sur 10 », pleine et verte, « Objectif atteint » (BarreOrpEtats) ; « À faire » sans « Envoyer N candidatures ». L'écran plein « C’est fait ! » (ObjectifAtteint) reste, au moment où l'objectif est atteint. | La carte à part de l'objectif atteint. |
| 2026-11-13 | Lot de corrections du 13.11 au soir (LISEZMOI_CORRECTIONS.md), §7 Notifications, « Tout est lu » : le personnage de l'ancien kit est remplacé par le Sourire (140 px de haut) ; en sombre, liseré clair `drop-shadow(0 0 1px #F3EEE6)` deux fois. | Le personnage de l'ancien kit. |
| 2026-11-13 | Lot de corrections du 13.11 au soir (LISEZMOI_CORRECTIONS.md), §8 Adresse de l'entreprise manquante sur l'écran de fin (état finadresse de MaCandidatureV2 et sombre, état adr de CandidatureEnvoyeeOrdinateur) : sous « Relance prévue », icône d'épingle brune, « Il manque l’adresse de l’entreprise », « Il la faut pour ton suivi ORP », lien « Ajouter » à droite (zone de 44 px). Seulement si l'adresse manque ; « Ajouter » ouvre le champ d'adresse existant de la fiche entreprise ; jamais bloquant. | — |
| 2026-11-13 | Lot de corrections du 13.11 au soir (LISEZMOI_CORRECTIONS.md), §9 Surlignage en sombre : le texte surligné hérite de la couleur du texte (`color: inherit`) sur le fond #5C4A14 (sinon noir, 2,4:1). | La planche de surlignage sombre précédente. |
| 2026-11-13 | Trier les offres, ordinateur : les flèches des deux touches sous le compteur sont des caractères (← →) dans `kbd`, lus « flèche gauche » et « flèche droite » par un lecteur d'écran. | La règle « une icône à la place de tout caractère » (docs/101), pour ces deux touches seulement. |
| 2026-11-13 | Trier les offres, ordinateur : marges du livre autour des pages à 8 px en haut et 16 px en bas, retrait droit du message « Annuler » à 8 px (grille de 4 px). Les planches seront alignées. | Les 6 et 14 px du livre et les 6 px du message sur TrierOffresOrdinateurV2. |
| 2026-11-13 | Panneau « Alerte <site> » sur ordinateur (AlertesOrdinateurSite) : même composant que les autres volets latéraux, pas de nouveau composant ; le focus entre dans le panneau et y reste, Échap ferme et rend le focus au bouton du site, le titre est annoncé ; le bouton de copie confirme « Adresse copiée », visible et annoncé (état non dessiné, demandé par Kevin) ; la page derrière ne change pas (sa planche corrigée viendra) ; rien ne change sur téléphone. | L'absence de l'état « adresse copiée » sur la planche. |
| 2026-11-13 | Panneau « Alerte <site> », plusieurs recherches pour un même site : un bouton « Ouvrir <site> : <recherche> » par recherche, et le rappel « Recherche : » les liste toutes (comportement actuel gardé). | L'absence de cet état sur AlertesOrdinateurSite. |
| 2026-11-13 | Panneau « Alerte LinkedIn » : le second bouton « Ouvrir LinkedIn en télétravail » reste sous le premier. | L'absence de cet état sur AlertesOrdinateurSite. |
| 2026-11-13 | Panneau « Alerte <site> » : bouton « Copier l'adresse » de 44 × 44 px dans le champ de 48 px. | Les 40 px de AlertesOrdinateurSite. |
| 2026-11-13 | Première alerte pendant les premiers pas (accueil) : accord sur le principe. Planche livrée le 13 novembre au soir (OnboardingC étape 3, OnboardingOrdinateurAlerte ; LISEZMOI_CORRECTIONS §1). « J'ai créé l'alerte » est le bouton principal, « Plus tard » le bouton secondaire. | — |
| 2026-11-13 | Première alerte pendant les premiers pas : un seul site dans l'étape, jobup. Les autres sites se créent ensuite depuis Mes alertes. | Les quatre sites enchaînés de l'assistant des alertes, pour cette étape. |
| 2026-11-13 | Première alerte pendant les premiers pas : après « Plus tard », la carte « Premiers pas » d'Aujourd'hui garde l'étape ouverte et ramène au même écran. | — |
| 2026-11-13 | « Des offres dès maintenant » reste affiché jusqu'à la première offre reçue. | — |

`tokens.css` reste la source des couleurs et des tailles : il n'est pas dans le paquet du 13 novembre et n'est pas remplacé.

## Décisions du 14 novembre

| Date | Décision | Remplace |
|---|---|---|
| 2026-11-14 | Style ou comportement (règle dans CLAUDE.md) : un changement de style seul dessiné sur une planche se code directement, la section « Conformité maquette » de la PR sert d'inventaire ; un changement de comportement, de données ou de parcours s'annonce d'abord en cinq lignes au plus et attend l'accord de Kevin ; si la planche ferait retirer ou modifier une fonction qui marche dans main, s'arrêter et demander, ne rien retirer. Application au lot du 13.11 au soir : §2, 3, 6, 7, 8, 9 = style ; §4 et 5 = vérification seule ; §1 = parcours, annoncé d'abord. | Les demandes « donne-moi la liste sans coder » du 13.11 pour des points de style. |
| 2026-11-14 | Premières offres trouvées sur le web (sans planche) : le composant « premières offres » existant est repris, avec le texte « Pas encore notées. Les notes arrivent avec les offres de tes alertes. » Ces offres ne sont pas notées ; seules celles de moins de 14 jours sont gardées quand la date est connue ; titre, entreprise et lieu sont repris tels quels du résultat de recherche. | — |
| 2026-11-14 | Jour de repos : la planche `AujourdhuiOrdinateurReposD` est retirée. Le jour de repos suit le gabarit commun, état « repos » des planches `AccueilV2`, `AccueilV2Sombre`, `AujourdhuiOrdinateurV2` et `AujourdhuiOrdinateurV2Sombre` : « Jour de repos. » à la main, « Ta semaine est faite. Si tu veux avancer, N choses t'attendent. », la liste « Si tu veux avancer », la barre ORP avec « Cette semaine : 3 sur 3, faite » (plus de ronds par jour), « Offres à trier » s'il y en a. Sur téléphone, en attendant le tour du téléphone, seuls les textes vont sur la page Accueil actuelle. | `AujourdhuiOrdinateurReposD` |
| 2026-11-14 | Alertes sur ordinateur, rien en place (AlertesOrdinateurVide) : l'assistant en trois étapes est gardé sous l'en-tête (Orange, titre, phrase de la planche). La planche sera alignée dessus. | La carte « Ta recherche » et la liste « À créer » de la planche, quand rien n'est en place. |
| 2026-11-14 | Écran de fin, adresse de l'entreprise manquante (§8) : la ligne « Il manque l'adresse de l'entreprise », sous la relance, dans la carte « Mois ORP » de la planche (corrigé le 14.11 par Kevin : cette ligne visait la ligne d'adresse, pas la carte ; la carte est ajoutée, sans la ligne « Preuve pour l'ORP gardée »). « Ajouter » ouvre « Modifier la candidature » envoyée, le curseur dans l'adresse, parce que le suivi ORP lit l'adresse de la candidature, pas celle de l'offre. | « Ajouter » qui ouvre le champ d'adresse de la fiche entreprise. |
| 2026-11-14 | Étape « Alerte » des premiers pas (§1) : le rappel montre la recherche enregistrée de la personne (pas « Lausanne et 30 km » écrit en dur) ; une seule recherche, la première, les autres se créent depuis Mes alertes ; rouverte depuis Aujourd'hui, « Retour » et « Plus tard » ramènent à Aujourd'hui ; l'écran téléphone « Des offres dès maintenant » est inchangé. | Le texte des planches OnboardingC (étape 3) et OnboardingOrdinateurAlerte sur ces points. |
| 2026-11-14 | Bilan sur ordinateur : « Mois précédents » et « Autres exports », sous les rendez-vous ORP, sont gardés (ajoutés le 11.11, PR 33). | Leur absence sur BilanOrdinateur. |
| 2026-11-14 | Bilan sur ordinateur, « Prochain rendez-vous » déjà fixé : sa date dans le calendrier bleu, comme les autres dates à venir. Pas encore fixé : le calendrier vide en pointillés de la planche. | L'état « fixé », dessiné nulle part. |
| 2026-11-14 | Panneau « Pour l'ORP » sur ordinateur, « Compléter » à côté d'une adresse manquante : même mécanisme que « Ajouter » de l'écran de fin (§8 : modification de la candidature envoyée, champ adresse prêt). La déclaration n'est jamais bloquée. | Le lien sans destination de BilanOrdinateurFiche. |
| 2026-11-14 | Bilan › Formations sur ordinateur : d'abord la carte « L'ORP peut financer une formation », « En cours » et « Gardées » ; le catalogue et ses filtres, inchangés, derrière « Chercher d'autres formations ». Téléphone inchangé. | Le code ouvrait le catalogue ; la planche BilanOrdinateur (état Formations) montre la vue d'ensemble. |
| 2026-11-14 | Bilan › Résultats, « Ce que jobA1 conseille » : codé sans IA ni migration, bloc caché s'il n'y a rien. Seuil : un conseil sur un site ou une façon de postuler demande au moins 5 candidatures concernées ; une compétence manquante doit apparaître dans au moins 5 offres. En dessous, pas de conseil. Chaque conseil affiche sa base (« d'après 8 offres »). Le texte exact des deux types de conseil est montré à Kevin avant la fusion. | Le bloc de la planche BilanOrdinateur, absent du code. |
| 2026-11-14 | « Ce que jobA1 conseille », textes validés par Kevin (PR #694). Formulaires en ligne : « Les formulaires en ligne ne répondent pas » / « Essaie l'e-mail direct au service RH quand l'annonce en donne un. » E-mails directs : « Les e-mails directs ne reçoivent pas de réponse » / « Essaie le formulaire en ligne de l'annonce quand il y en a un. » Lettres : « Les lettres par la poste ne reçoivent pas de réponse » / « Essaie le formulaire en ligne ou l'e-mail quand l'annonce en donne un. » Site : « Les offres de {site} ne répondent pas » / « Garde plus de temps pour les sites qui te répondent. » Compétence : « {Compétence} revient dans {n} offres sur {total} » / « Une formation peut compter pour l'ORP : à voir avec ton conseiller. », lien vers Formations gardé. Une candidature compte 14 jours après son envoi ; aucun conseil quand rien n'a répondu. | La seconde ligne du conseil de compétence de la planche (« La formation peut être financée par l'ORP. ») est remplacée. |
| 2026-11-14 | Écran qui a sa planche : son visuel est refait à partir de zéro d'après la planche (gabarit, styles, mise en page), au lieu de corriger l'existant ; la logique ne change pas (stores, services, routes, types, textes non dessinés, tests). La PR montre l'avant et l'après, Kevin décide alors ; les fonctions de main absentes de la planche sont listées et gardées sans son accord. Règle 4 de CLAUDE.md, section maquette. | La correction de l'écran existant, point par point. |
| 2026-11-14 | Écran de fin sur ordinateur (CandidatureEnvoyeeOrdinateur) : la carte « Mois ORP » de la planche est affichée (titre et mois, « 8 sur 10 », barre, « Encore 2 d'ici le 5 décembre », relance prévue, adresse manquante), sans la ligne « Preuve pour l'ORP gardée », dont la donnée n'existe pas (voir « Fonctions manquantes »). « Je n'ai pas postulé » reste en lien sous les boutons. | L'écran sans carte. |
| 2026-11-14 | Relance (RelanceOrdinateurV2) : le message s'écrit à la première ouverture, puis il est gardé ; rouvrir le panneau ne refait pas d'appel à l'IA, un lien « Réécrire » en demande un nouveau. Objet et message restent visibles en lecture ; « Modifier le message » les rend modifiables ; rien ne part sans que la personne ait pu le lire. « Relancer par e-mail » : bouton principal, avec l'illustration. « Marquer comme relancée » : lien sous le bouton. Si l'écriture échoue : la carte « Réessayer » de la lettre. | « Rédiger la relance » à cliquer, champs ouverts, « Marquer comme relancée » en bouton plein. |

## Fonctions manquantes

Fonctions dessinées sur une planche que jobA1 ne sait pas encore faire. Rien n'est codé : chaque entrée dit ce qu'il faudrait pour l'avoir, et Kevin décide. Une entrée par fonction, la plus récente en bas.

| Date | Fonction (planche) | Ce qu'il faudrait |
|---|---|---|
| 2026-11-14 | « Preuve pour l'ORP gardée — Ton e-mail du 11 nov. à 11 h 52 » (écran de fin, carte « Mois ORP », CandidatureEnvoyeeOrdinateur) | Une preuve rattachée à la candidature, qui n'existe pas aujourd'hui. Trois sources possibles : 1) l'e-mail de candidature que la personne a envoyé, retrouvé dans son dossier « Envoyés » (lecture seule, comme la lecture des alertes), rapproché par l'adresse du destinataire ou le domaine de l'entreprise ; 2) l'accusé de réception de l'employeur ou du site, reçu dans sa boîte et rapproché de la même façon ; 3) une capture ou un PDF de la page de confirmation, déposé par la personne. Dans tous les cas : une migration (date, expéditeur ou destinataire, objet, pas le corps), l'accord de la personne pour lire ses envois, et les règles de docs/regles-securite-donnees.md (conservation, effacement, journal). La 1) est la seule qui correspond au texte de la planche (« Ton e-mail »). |
| 2026-11-14 | Bouton micro dans la zone de demande (Préparer, PreparerOrdinateur ; PR #695) | La dictée vocale. Soit l'API du navigateur (Web Speech) : sans serveur, mais absente de Firefox, et Chrome envoie la voix à Google ; soit un enregistrement envoyé à un service de transcription : un coût par minute, la voix devient une donnée de la personne (règles de sécurité des données, conservation nulle). Il faut choisir la voie avant de coder. |
| 2026-11-14 | Surlignage « Repris de l'annonce : 3 points » dans la lettre (PreparerOrdinateur ; PR #695) | Que l'écriture de la lettre par l'IA rende aussi les passages repris de l'annonce (leur position dans chaque paragraphe), dans le même appel, sans coût en plus, comme les citations de la note du tri ; les garder avec chaque version de la lettre (champ ajouté aux paragraphes, donc migration ou format JSON étendu) ; les recalculer à chaque retouche par l'IA, et les retirer d'un paragraphe modifié à la main. |
| 2026-11-14 | Bouton d'envoi bleu même quand la zone de demande est vide (PreparerOrdinateur ; PR #695) | Aucune donnée : un choix de comportement. Aujourd'hui le bouton reste grisé tant que rien n'est écrit, ce qui dit qu'il n'y a rien à envoyer. Bleu en permanence, un clic à vide devrait mettre le curseur dans la zone. Changement du seul écran, une fois choisi. |

## Maquette finale du 14 novembre (docs/maquette/2026-11-14)

Décisions de Kevin du 14.11.2026 (20 h 05) sur les questions posées avant l'étape 2. Elles passent avant les planches du paquet et avant `docs/design/regles.md`.

| Date | Décision | Remplace |
|---|---|---|
| 2026-11-14 | Le paquet du 14 novembre compte 89 planches modifiées : les fichiers font foi, pas la phrase « 63 planches » du LISEZMOI (écrite avant les sections 6 à 9). | La phrase d'ouverture du LISEZMOI. |
| 2026-11-14 | Envoyées, tri : le tri passe dans le volet Filtres, comme les puces de statut. Choix « À relancer d'abord » (par défaut) / « Plus récentes d'abord ». Les groupes « À relancer » / « Cette semaine » de la liste restent. | Le tri retiré sans remplacement (§3, §6). |
| 2026-11-14 | Carte Relance : le libellé du bouton principal suit le canal de la candidature. E-mail → « Relancer par e-mail » (PR #699). LinkedIn → « Copier et ouvrir LinkedIn » (la planche montre une candidature LinkedIn). Même bouton, même place, texte selon le canal. | « Copier et ouvrir LinkedIn » pour toutes (§8). |
| 2026-11-14 | Champ de recherche sur téléphone : « Poste, entreprise, lieu » est le texte visible (placeholder) ; « Rechercher une offre » / « une candidature » / « un rendez-vous » est le nom pour les lecteurs d'écran (aria-label). Le champ est aussi sur Rendez-vous, à la même place. | Le texte « Rechercher une… » visible des planches. |
| 2026-11-14 | « Partager l'annonce » reste dans le menu ⋯ de l'offre (la planche ne montre pas le menu ouvert). Seule l'icône Partager de la barre du haut de l'offre provisoire disparaît. | L'absence de « Partager » sur ActionsOffre. |
| 2026-11-14 | Réglages, notifications : pas d'interrupteur pour un envoi qui n'existe pas. Quatre interrupteurs, téléphone et ordinateur : Nouvelles offres, Relances, Objectif ORP, E-mail en plus des notifications. La planche sera corrigée. | « Actualités et formations » de ReglagesOrdinateur et de §6. |
| 2026-11-14 | Cercle liquide : remplacé par la barre dans la PR de chaque page concernée (accueil du téléphone, Bilan), sans attendre la PR 48 du lot Tri. Une page refaite d'après sa planche ne garde pas un élément retiré. | Le cercle ORP de l'accueil réservé à la PR 48. |
| 2026-11-14 | Planches retirées par Kevin (Animations, AujourdhuiOrdinateurReposD, RelierFermee, RelierLienInvalide, RelierPasTesteur) : supprimées du dépôt. Seule `Animations` y était encore. | — |
| 2026-11-14 | Réglages, notifications : trois interrupteurs pour l'instant (Nouvelles offres, Relances, Objectif ORP). « E-mail en plus des notifications » attend qu'un envoi d'e-mail existe : jobA1 n'en envoie aucun aujourd'hui. Remplace le quatrième interrupteur de la ligne précédente. | « E-mail en plus des notifications » de Reglages et ReglagesOrdinateur. |

## Candidatures sur téléphone, réponses du 15 novembre

Décisions de Kevin du 15.11.2026 sur les questions du fil « Candidatures sur téléphone ». Elles passent avant les planches.

| Date | Décision | Remplace |
|---|---|---|
| 2026-11-15 | Lien vers le détail de la note : « Voir la compatibilité » sur téléphone comme sur ordinateur, le même libellé partout, note provisoire ou non. | « Le détail de la note » (prompt du 10 novembre, PR 15 ; planche OffreProvisoire). |
| 2026-11-15 | Envoyées, feuille Filtres du téléphone : alignée sur la planche FiltresEnvoyees (§10) : titre « Filtres des envoyées », statut choisi coché, tri en contrôle segmenté. | La feuille « Filtres » à pastilles de #711. |
| 2026-11-15 | Rendez-vous sur téléphone : pas d'icône Filtres sur cet onglet ; la recherche reste. | — |
| 2026-11-15 | Offres sur téléphone : « + Ajouter » est gardé à côté de la recherche, place définitive : bouton rond 48 × 48 px (hauteur du champ), contour 1,5 px bleu (#2445C2, sombre #7D95FF), fond carte, icône « + » de 22 px, nommé « Ajouter une offre », 8 px entre le champ et le bouton. Le titre garde 30 px, « Alertes » ne bouge pas. Sur un écran vide où la recherche est masquée, le « + » l'est aussi (le bouton « Ajouter une offre » de l'écran vide le remplace). Sa planche arrive avec le prochain lot. | « Ajouter » compact à côté de la recherche (C10). |
| 2026-11-15 | Offre provisoire sur téléphone : « L'entreprise » reste, sous « Le poste », dans le même style de section (titre 16/700, texte 15 px), masquée si on n'a aucune information sur l'entreprise ; pas de carte en plus. | L'absence de « L'entreprise » sur OffreProvisoire. |

## Code jobup dans l'étape Alertes (Kevin, 14 et 15.11.2026)

- 14.11 : le code de vérification de jobup s'affiche dans l'étape Alertes des Premiers pas (choix « Code dans l'étape Alertes »).
- 14.11 : format d'adresse avec sous-adressage, `JOBBOT_ALERT_DOMAIN=alertes@joba1.ch` → `alertes+nom-code@joba1.ch` ; Kevin règle le serveur.
- 15.11 : la relecture toutes les 5 s ne tourne que pendant l'attente et quand l'écran est visible ; elle s'arrête dès que le code arrive ou au bout de 10 minutes sans code (état expiré, « Renvoyer »).
- 15.11 : la route ne renvoie que le dernier code du compte connecté, sans contenu de l'e-mail ; le code n'est pas journalisé.
- 15.11 : durée de validité lue dans l'e-mail de jobup, 10 minutes par défaut ; l'étape du code seulement pour jobup.
- 15.11 : l'état expiré réutilise les jetons existants `--peach-soft` / `--peach-text` (valeurs claires de la planche).
- 15.11 (réponses de Kevin sur #725) : l'état expiré garde `--peach-soft` / `--peach-text` aussi en sombre (#3A281E / #F2B98E, contraste 8,1:1) ; le libellé reste « Renvoyer », aria-label « Renvoyer le code depuis jobup » (la capture sombre du téléphone était périmée). Poids : l'allègement est fusionné d'abord, puis #723 et #725, sans toucher à la limite.

## Liaison carte → détail (ordinateur), réponses du 15 novembre

| Date | Décision | Source |
|---|---|---|
| 2026-11-15 | Liaison carte → détail (§11) : deux jetons propres à la liaison, `--linked-line` (#D5D1C7, sombre #4E473E) pour le trait de la zone et de l'encoche, `--linked-selected-bg` (#EEF1FC, sombre #232B45) pour la carte choisie de la liste reliée. La sélection ailleurs garde `--selected-bg`. | Kevin, réponse 3 du 15.11 |
| 2026-11-15 | Pastilles d'information : une valeur absente ou inconnue ne donne pas de pastille (règle dans le composant de carte, téléphone et ordinateur), au lieu d'une liste de libellés interdits. | Kevin, réponse 4 du 15.11 |
| 2026-11-15 | Sombre : « À creuser » garde #B39A82 (la planche BSombre avec #6B6157 est périmée sur ce point). | Kevin, réponse 2 du 15.11 |

## Liaison rail (§18, paquet jobA1_maquette_2026-11-15_rail)

| Date | Décision | Remplace |
|---|---|---|
| 2026-11-15 | La section 18 remplace la liaison de §11 et §14 : colonne de 504 px, cartes de 480, plus de prolongement de 28 px, flèche 22 × 60 au contact de la pointe du rail (1,5 px, 9 px après la colonne), détail entièrement en cartes, carte compacte épinglée (CandidaturesOrdinateurEpinglee) sur les trois onglets. | Liaison de #722 (§11, §14). |
| 2026-11-15 | Pointe du rail : la formule du LISEZMOI fait foi (centre de la flèche − haut de la zone − 30, contact exact) ; le dessin de la planche (1,5 px plus haut) est une imprécision. | Kevin, réponse 1 sur #731 |
| 2026-11-15 | Carte épinglée de Rendez-vous : la date dans le carré de 40 px du logo (même rayon, fond neutre), jour en gras, mois abrégé dessous ; « <Entreprise> · Sélection affichée » (l'ORP pour ses rendez-vous) ; nom du bouton « Revenir au rendez-vous du 12 novembre, <Entreprise>, dans la liste ». | Kevin, réponse 2 sur #731 |
| 2026-11-15 | La barre de recherche et de filtres sort de ce qui défile : seules les cartes défilent, la barre de défilement commence sous les filtres ; la carte épinglée reste à 12 px sous la barre de recherche. | Kevin, réponse 3 sur #731 |

## États vides, Offres (Kevin, 15.11.2026, 10 h 25 et 10 h 34)

- a) Dès qu'au moins une recherche est suivie : titre « Tes alertes sont prêtes », bouton principal « Ajouter une offre », secondaire « Voir mes alertes ». « Créer mes alertes » n'apparaît que si aucune recherche n'est suivie (l'en-tête dit alors « Aucune recherche suivie »). Heure de la prochaine collecte inconnue : pastille « Offres collectées chaque jour », jamais une heure inventée.
- b) Vide parce qu'il n'y a encore rien : pas de recherche ni de filtres (ordinateur et téléphone, bouton « + » compris). Vide à cause des filtres : la barre de filtres reste, avec les filtres actifs en pastilles retirables. Dans les deux cas, la scène est centrée sur toute la largeur, sans rail ni colonne de détail.
- Poids : limite CSS relevée une seule fois de 0,5 Ko (total 117,5 Ko, Candidatures 69,5 Ko) pour les états vides et la liaison rail (section 18).

## Aujourd'hui ordinateur, l'éventail remplace le livre (Kevin, 15.11.2026, 11 h 03)

- Deux PR à la suite : la première fait Aujourd'hui (§20) et le composant éventail réutilisable (OfferFan) ; la seconde refait Trier ordinateur (§12) avec ce composant, puis retire le dernier livre (composant, CSS, images, signet, pages) et renomme l'état is_livre en is_ferme. Entre les deux, le livre reste sur Trier ordinateur.
- Couleurs des cartes : bleu = `--primary` (existant) ; deux jetons nouveaux, `--fan-orange` (#F2853A) et `--fan-yellow` (#FFE07A), les mêmes en clair et en sombre (aucun jeton existant n'avait ces valeurs).
- Police manuscrite : sous-ensemble élargi à toutes les majuscules, « · », les lettres accentuées et l'apostrophe ’, sans ligatures (Kevin, 15.11, 12 h 00 : 16 Ko au lieu de 39 Ko ; sans ligature, les deux « f » se touchent par la barre comme dans le « ff » lié). « ↗ » n'existe pas dans Caveat Brush : le lien du dos des cartes de Trier le dessine en icône SVG (Kevin, 15.11, 11 h 46).
- « livreu » (détection du métier de livreur, formulaire de profil) reste, avec un commentaire qui le protège du nettoyage.

## Pied de page et changement de page (Kevin, 15.11.2026, 11 h 09)

- Pied de page « sticky footer » sur le gabarit commun, pas page par page : `#app` en colonne, `min-height: 100dvh` (repli `100vh`), `main` en `flex: 1 0 auto`, pied de page en `flex-shrink: 0`. Page longue : le pied de page suit le contenu ; page courte : il touche le bas de l'écran. Jamais fixe ni collant : il ne recouvre pas le contenu.
- Avec des barres de défilement classiques (Windows, Linux, Mac avec souris), leur place reste réservée, vide (`scrollbar-gutter: stable`, classe `scrollbars-classic` posée par main.ts) : le logo et l'en-tête ne bougent plus entre une page courte et une page longue, ni pendant le chargement d'une page. Pas de `overflow-y: scroll`, qui laisserait une barre vide en permanence (Kevin, 11 h 31).
- Bouton « Assistant » : au moins 12 px entre lui et les liens du pied de page ; la marge du bas du pied de page (hauteur du bouton + 16 px, règle existante) suffit.
- Carte de formation : l'avancement s'écrit « Module 6 sur 12 », comme sur la planche BilanOrdinateur, y compris quand il a été noté en texte libre « module 6/12 » (affichage seulement).

## Trier ordinateur, l'éventail remplace le livre (Kevin, 15.11.2026, 11 h 44)

- Chaque carte est un bouton (`aria-pressed` faux à l'endroit, vrai au dos), nommé « poste, entreprise. notes entières. Retourner pour voir l'extrait ». Focus : contour de 2 px `--primary-graphic`, décalé de 3 px, qui suit l'arrondi de la carte.
- Clavier : ← Écarter et → Garder inchangés ; Tab et Maj+Tab passent d'une carte à l'autre ; Entrée ou Espace retourne la carte ; Entrée sur « Voir l'annonce complète » ouvre l'annonce sans retourner la carte (le lien est à côté du bouton, pas dedans).
- Mouvement réduit : ni étalement animé ni rotation 3D, un fondu de 150 ms au plus.
- « Écarter » affiche « Offre écartée » et « Annuler », le même bandeau et la même durée que « Garder ».
- Badge « Gardée » : le style de la puce de la liste Candidatures, icône signet orange #F2853A ; fond et texte `--peach-soft` / `--peach-text`.
- Signet : gardé sur la carte du téléphone ; fichier, composant et classes renommés « signet » (SignetMark). L'écran « Rien à trier » est refait à part (#735).
- La ligne des touches ← → sous le compteur est retirée (Kevin, 15.11, 12 h 40) : les boutons portent `aria-keyshortcuts` et le titre « Écarter (←) » / « Garder (→) ».

## Carte Google Emplois, nouveau compte sans offre (Kevin, 15.11.2026, 11 h 46, 12 h 17 et 12 h 27)

- Tant qu'aucune offre n'est arrivée et qu'un métier (ou une alerte) donne une recherche : carte « Des offres pour toi, en attendant » sur Aujourd'hui, ordinateur et téléphone (planches AujourdhuiOrdinateurNouveau et AccueilNouveau, §22). Sous les premiers pas s'ils sont visibles, en premier s'ils sont fermés, jamais au-dessus. Sans métier, pas de carte ; elle part à la première offre.
- Sous-titre « Métier · Lieu » seulement : ni « 4 derniers jours » ni « récemment », la recherche ne filtre pas par date. Bouton « Voir sur Google Emplois », aria-label « Voir les offres sur Google Emplois (nouvel onglet) ».
- La requête garde le mot « emploi », qui ouvre le panneau Google Emplois ; il n'est pas affiché.
- « Masquer » : message « Carte masquée » + « Annuler » 6 s, puis retenu pour le compte, sans réglage pour la réafficher. Il ne cache que la carte d'Aujourd'hui.
- Candidatures vide, avec ou sans alerte : lien « Voir les offres sur Google Emplois » au-dessus de « Faire une candidature spontanée », jamais caché par « Masquer ».

## Contour des boutons secondaires (Kevin, 15.11.2026, 11 h 57)

- `--line-strong` (#D8D4CA) ne change pas : contours de champs, barre de recherche, séparateurs.
- Nouveau jeton `--button-outline` : #C9C5BA, sombre #4E473E, pour tous les boutons secondaires à contour gris (« Plus de filtres », « Retirer l’accès », « Annuler », pastilles, boutons ronds, « + Ajouter » en pointillé).
- « Plus de filtres » : le demi-pixel restant (espace 8 au lieu de 6, icône 16,5 au lieu de 18) est accepté.

## Jour de repos et tri (Kevin, 15.11.2026, 12 h 24)

- Le jour de repos ne bloque jamais une action choisie par l'utilisateur (planche AujourdhuiOrdinateurV2, état is_repos). Il change seulement le ton d'Aujourd'hui (« Jour de repos. Ta semaine est faite. Si tu veux avancer, N choses t'attendent. ») et coupe les rappels et les notifications de ce jour-là.
- Trier n'a pas d'écran « Jour de repos ». Aujourd'hui, Trier et l'assistant comptent les offres à trier avec la même règle (useDailyDose : pickDose, isTriagePending).
- Rappels d'échéance obligatoire (remise des preuves ORP, veille d'un rendez-vous ORP) : jamais coupés par le jour de repos. Un jour de repos, ils partent si l'échéance tombe au plus tard le prochain jour normal ; sinon ils sont décalés au prochain jour normal, à la même heure (Kevin, 15.11.2026, 12 h 45).
- Trier à 0 offre : « Rien à trier pour l'instant » sur l'état vide commun (§13) : mascotte de FinDuTriAucune, titre manuscrit, pastille « Offres collectées chaque jour », boutons « Voir mes candidatures » (principal) et « Gérer mes alertes » (contour) ; ni éventail vide ni Écarter / Garder (Kevin, 15.11.2026, 12 h 45).

## Formations ordinateur, plus de « Module terminé » (Kevin, 15.11.2026, 16 h 33)

- Dans « En cours » de la vue d'ensemble Formations sur ordinateur, « Module terminé » et ses boutons − et + sont retirés : « Module N sur 12 » avec la barre suffit, comme sur la planche BilanOrdinateur.
- « Marquer comme terminée » (au dernier module) et « Noter l'avancement » restent. Le téléphone (Suivies) garde le compteur jusqu'à sa propre page.
- Le compte se note dans le panneau « Noter l'avancement » : champ « Modules faits » (nombre, de 0 au nombre de modules, libellé visible), sous « Nombre de modules ». Au-delà du total, rien n'est enregistré et « Pas plus de N modules » s'affiche sous le champ. La carte montre ensuite « Module N sur 12 » (Kevin, 15.11.2026, 18 h 01).

## Offre ajoutée à la main, notée comme les autres (Kevin, 15.11.2026, 16 h 33 et 16 h 39)

- Une offre ajoutée à la main est notée comme les autres, quel que soit son statut (écartée par les critères, gardée, en préparation, envoyée). La note part dès l'ajout.
- Pendant la notation, la carte de la liste ordinateur montre le cercle vide en pointillés et la pastille « Pas encore notée » (§21, paquet jobA1_maquette_2026-11-15_reglages), puis la note s'affiche sans recharger la page.
- Les offres ajoutées à la main avant le 16 novembre et jamais notées ne sont pas reprises au passage automatique : une commande ponctuelle, idempotente, donne d'abord leur nombre et le coût estimé, puis les note sur accord.
- Téléphone (Kevin, 15.11.2026, 17 h 25) : même traitement que l'ordinateur. Cercle vide en pointillés de 48 px à la place de l'anneau (aria-label « Pas encore notée ») et pastille neutre « Pas encore notée » en première position. Les pastilles qui ne tiennent pas sur la ligne passent dans « +N » (planche Candidatures), jamais coupées.
- « Donner l'annonce pour la noter › » (§18) : plus tard, pas dans la PR de la notation manuelle.

## Carte épinglée de Rendez-vous, date en icône calendrier (Kevin, 15.11.2026, 16 h 42)

- Remplace la décision « la date dans le carré de 40 px du logo » (Liaison rail) : la carte épinglée de Rendez-vous montre la même icône calendrier que les cartes de la liste et la carte d'en-tête (mois abrégé en capitales en haut, jour dessous), à 40 px comme le logo de la carte épinglée d'Offres.
- Même ton que la carte représentée, comme dans la liste : orange pour un rendez-vous ORP, bleu pour un entretien, gris pour un rendez-vous passé déjà noté.
- Le nom du bouton garde la date complète ; variante du bas à 12 px du bas de la zone de liste, comme les 12 px sous les filtres en haut.

## Modèles de la lettre et du CV (Kevin, 15.11.2026, 17 h 33 et 19 h 07)

- Classique : la police Georgia est gardée ; c'est la police du document, pas celle de l'interface (la planche indique Fraunces, non chargée).
- Bandeau : pêche partout (#F3B08A, la teinte du PDF et de la planche PreparerMiseEnPage). La vignette « Bandeau » de la carte Mise en page sur ordinateur passe du bandeau foncé des planches PreparerOrdinateur (et du bandeau clair de PreparerOrdinateurSombre) au pêche, avec le trait du nom en #1B1F2A. En sombre, le bandeau reste pêche : c'est la couleur du document.

## Premiers pas d'Aujourd'hui en cinq lignes (Kevin, 15.11.2026, 17 h 39)

- Option B pour la section 22 (planche AujourdhuiOrdinateurNouveau) : cinq lignes dans le style de la planche, compteur « N sur 5 », au lieu des trois lignes « 2 sur 3 » dessinées. Un seul composant de ligne pour les cinq étapes ; l'ancienne carte « 2 sur 5 » à une seule action est supprimée.
- Étapes : 1 « Ton CV est lu » (« N compétences reprises ») ; 2 « Tes critères sont réglés » (« Métier · Lieu · taux ») ; 3 « Créer ta première alerte » (« jobup : 2 minutes », bouton « Créer mon alerte ») ; 4 garder des offres ; 5 préparer et envoyer.
- Avant la première offre, les étapes 4 et 5 sont grisées, sous-titre « Dès ta première offre », sans bouton, aria-disabled="true".
- Trois étapes faites sans offre : « 3 sur 5 », l'étape 4 dit « Ta première offre arrive après la prochaine collecte », sans bouton.
- L'écran « C'est fait ! » reste à la fin des cinq étapes.
- Serveur : CV et critères séparés ; /api/today renvoie compétences, métier, lieu et taux. Les étapes gardées pour le compte, l'équipe et les applications partenaires ne changent pas.
- Poids : pas de relèvement de limite ; fusion seulement après le retrait du livre de Trier.
- Téléphone : plus tard, avec la nouvelle page d'accueil. La mise en page attend la planche mise à jour.

## Préparer, carte « Ce CV » (Kevin, 15.11.2026, 17 h 57)

- « N changements, à vérifier » prend l'orange d'alerte `--warning` (clair #A8540E, sombre #F2A766) : c'est une action à faire, pas une réussite. Remplace le vert de la planche PreparerOrdinateurCVPret.
- Les lignes de « Ce CV » (et de « Ta candidature », qui partage les mêmes lignes) tiennent dans la carte : largeur 100 %, sans marge négative ; la carte n'a pas de marge sur les côtés, le titre et les lignes portent les 18,5 px. Un texte long est coupé sur une ligne avec points de suspension ; dans « Ce CV », le texte complet est dans l'aria-label de la ligne.

## Code jobup : relevé partagé de la boîte tant qu'une page attend (Kevin, 15.11.2026, 18 h 24 et 18 h 49)

- L'étape « Recopie le code de jobup » signale son attente dès son affichage, puis chaque minute tant qu'elle attend et que l'onglet est visible, 10 minutes au plus ; l'attente finit 75 s après la dernière relance, ou dès que le code du compte est arrivé. « J'attends un code » et l'extension attendent 5 minutes.
- Un seul relevé partagé lit la boîte toutes les 15 s tant qu'au moins une attente est en cours, et range chaque code selon son adresse. Plafond : 240 relevés rapides par heure, un toutes les 15 s, quel que soit le nombre d'attentes ; pas de plafond par compte.
- La boîte des invités est lue même si la boîte Gmail de l'exploitant échoue, et inversement ; l'erreur est relancée après.
- Ligne d'état de l'étape : « on vérifie toutes les 15 s » (la vraie fréquence du serveur).
- Retiré : le message « Déjà six relevés rapides cette heure-ci », qui ne pouvait plus s'afficher (Kevin, 19 h 02).
- La boîte jobA1 ne répond pas (Kevin, 19 h 02) : après 3 lectures ratées de suite de la boîte des invités (Infomaniak indisponible, erreur IMAP), la ligne d'état de l'étape 3 devient « La boîte jobA1 ne répond pas. On réessaie dans 1 minute. », même style, icône d'alerte orange. Le relevé ne relit plus la boîte qu'une fois par minute tant qu'elle ne répond pas. La ligne revient à l'attente dès qu'une lecture réussit. Aucun détail technique affiché ; dans les journaux, le type d'erreur seulement, ni adresse ni code.

## Premiers pas : compléments du §23 (Kevin, 15.11.2026, 18 h 24)

- Croix « Masquer les premiers pas » gardée : 44 × 44 px à droite du compteur, bandeau « Premiers pas masqués » + « Annuler ».
- Téléphone : la liste dans une carte, en attendant la nouvelle page d'accueil.
- Sous-titre du bloc d'accueil : « Crée ta première alerte : jobA1 s'occupe du reste. » avant l'alerte ; « Ton alerte est créée. La prochaine collecte t'apporte tes premières offres. » après.
- ORP : la phrase commune (« Encore N d'ici le <date> »), pas celle de la planche.
- Un seul bouton, sur l'étape en cours : 3 « Créer mon alerte », 4 « Trier mes offres », 5 « Préparer une candidature ». Étapes faites : « Fait », sans bouton ; à venir : grisées, sans bouton. Pas les mots de l'ancienne carte.
- Bandeau à trait de compte à rebours partout où il y a « Annuler » (Gardée, Écartée, Carte masquée, Premiers pas masqués, Navigateur retiré) : un seul composant, dans la feuille commune ; coût à mesurer.

## Offres sur téléphone, réponses du 16 novembre (Kevin, 16.11.2026)

- « Voir la compatibilité » est bleu (`--primary-text`) partout, offre provisoire comprise : un lien garde la même couleur sur tous les écrans (Nielsen, heuristique 4). La planche OffreProvisoire, qui le dessinait foncé, avait tort ; Kevin la corrige.
- La flèche d'envoi grise quand le champ est vide est voulue sur tous les champs à flèche (Ajouter, assistant) : même état désactivé partout, flèche toujours visible et annoncée avec `aria-disabled`.

## Offres jamais notées, A2 : écartée et note impossible (Kevin, 16.11.2026, 8 h 18)

- Une offre écartée par les critères et sans note n'a pas d'anneau et n'affiche jamais « Pas encore notée » : pastille neutre « Écartée » dans la rangée de pastilles, à la place. Une offre ajoutée à la main reste notée même écartée (décision du 15.11) et garde le cercle d'attente.
- Note impossible (trois échecs de l'IA, ou annonce sans texte) : sur la carte, le même cercle gris en pointillés sans chiffre et une pastille neutre « Pas de note ».
- Dans la fiche, une ligne selon la cause : annonce sans texte → « L’annonce est trop courte pour être notée. » ; échec de l'IA → « La note n’a pas pu être calculée. » avec un bouton « Réessayer », parce que le serveur ne réessaie plus après le 3e échec (« Nouvel essai demain » écarté).

## Étape 3, trajet du code en 3 points et scène de la boîte aux lettres (Kevin, 16.11.2026, 9 h 16)

- Sections 24 et 25 du paquet du 15.11 appliquées à l'étape « Alerte » des premiers pas, ordinateur et téléphone ; la scène de la boîte aux lettres sur ordinateur seulement.
- 10 minutes sans code : pas d'état « code expiré ». L'étape reste en attente (point 1 sans coche, point 2 « on écoute », aide « Toujours rien ? » visible) et la relecture s'arrête. « Code expiré » seulement pour un code reçu puis périmé.
- Boîte qui ne répond pas : point 2 en orange, « ne répond pas », même icône que « expiré » ; la ligne d'état dit « La boîte jobA1 ne répond pas. On réessaie dans 1 minute. » et « Toujours rien ? » est masqué.
- Le trajet est aussi dans le panneau « Alerte jobup » de la page Alertes (même boîte, variante ordinateur), sans planche propre.
- Écarts acceptés : bordure `--card-line` (#CFCBC1) au lieu de #C9C5BA ; fonds sombres des coches et de l'icône « expiré » repris des jetons existants. Les images orange-salut, devenues inutiles, seront retirées dans une PR de nettoyage à part.

## Bilan ordinateur, menus ouverts, mois déplié et fiche sombre (Kevin, 16.11.2026, 9 h 00 et 9 h 25)

- Les planches du paquet jobA1_maquette_2026-11-16_bilan (§29, recopié dans docs/maquette/2026-11-16/) font foi pour le Bilan sur ordinateur. Elles remplacent la règle provisoire de 9 h 00 (« sans planche, style du menu ⋯ »).
- Menus « Mois précédents » et « Autres exports » (planches BilanOrdinateurMoisPrecedents et Exports) : 300 px, rayon 16, lignes de 44 px, ouverts vers le haut, chevron du bouton qui se retourne ; « À remettre » en orange sur le mois dont les justificatifs restent à remettre.
- Mois déplié (planche BilanOrdinateurMois) : « Voir les N autres » devient « Replier le mois » une fois toutes les recherches affichées ; la carte du mois montre un chevron vers le haut et replie aussi.
- Fiche « Pour l'ORP » (planches BilanOrdinateurFiche et FicheSombre) : lignes de 64 px au lieu de 56 ; palette sombre commune.

## Tâche « Envoyer N candidatures » d'Aujourd'hui, fonction manquante (Kevin, 16.11.2026, 9 h 41)

| Date | Fonction (planche) | Ce qu'il faudrait |
|---|---|---|
| 2026-11-16 | Tâche « Envoyer N candidatures · Lettres et CV déjà prêts » dans « À faire » d'Aujourd'hui (AujourdhuiOrdinateurV2 et AccueilV2, états « accueil » et « repos ») | Savoir quelles candidatures ont leur lettre et leur CV prêts, offre par offre, et en tirer N. Ce calcul n'existe pas : jobA1 montre seulement « Préparer N candidatures » (offres gardées sans lettre). Rien n'est codé : la marge de poids JS est presque épuisée. La tâche reste sur la planche comme objectif, marquée « à venir » par Kevin. |

## Bilan ordinateur, Résultats : chargement par les blocs gris existants (Kevin, 16.11.2026, 10 h 15)

- Le chargement de Résultats reprend LoadingBlocks tel quel (trois blocs gris avec reflet), sans la forme dessinée sur la planche BilanOrdinateurChargement : la limite de CSS n'est pas relevée. Erreur et Trop tôt suivent la planche.

## Bilan ordinateur, Formations : « Noter l'avancement » sur toutes les formations en cours (Kevin, 16.11.2026, 10 h 15)

- « Noter l'avancement » reste sur toutes les cartes « En cours », avec ou sans nombre de modules. La planche BilanOrdinateurFormEtats, qui ne le montre que sur la carte sans modules, sera corrigée dans ce sens.

## Coordonnées trouvées dans le CV : dans la relecture du CV (Kevin, 16.11.2026, 10 h 33)

- Bloc « Tes coordonnées » en tête du panneau « Repris de … » (relecture du CV, Profil › Mon CV › « Choisir les éléments »), au style des cartes existantes du panneau. Pas de planche à attendre : Kevin la dessine d'après la capture de la PR.
- Seulement les champs encore vides du profil (nom, rue, NPA, localité, téléphone, e-mail), déjà remplis et modifiables ; un champ déjà rempli n'est jamais proposé ni écrasé.
- Enregistrés avec « Ajouter N éléments » (le bloc compte pour un élément), jamais avant ; « Annuler » ou le bloc décoché n'enregistre rien. La règle « Rien n'est enregistré avant » reste.
- Rien ne part à l'IA : les coordonnées sont repérées sur le serveur, sans IA.
- Pas dans les premiers pas (ils sont déjà longs).

## Agences de placement, détection (Kevin, 16.11.2026, 10 h 34)

- Section 35 du paquet du 16.11 : plan validé. Détection sans IA, avec la liste des agences connues (titre « Agence de placement ») et les phrases de l'annonce comme « pour notre client » (titre « Probablement une agence de placement »).
- « Ce n'est pas une agence » : la correction est gardée par compte, pour l'entreprise, et passe avant la détection.
- Alerte doublon : si une candidature a été envoyée ces 90 derniers jours à un poste proche (titre proche, même ville), chez l'employeur ou via une autre agence, la ligne de la fiche le dit.
- Le répertoire SECO des entreprises autorisées n'est pas utilisé tant que le SECO n'a pas donné son accord écrit. Lui écrire est une bonne idée, mais ça ne bloque pas le reste.

## Taille des cibles dans les filtres (Kevin, 16.11.2026, 11 h 50)

- Ordinateur : les pastilles du panneau Filtres gardent 36 px de haut, comme sur la planche. WCAG 2.2 AA (2.5.8)
  demande 24 px ; les 44 px valent pour le tactile.
- Téléphone : 44 px au moins.
- Pas de règle CSS en plus pour ça.

## Agences de placement, fiche et « Annuler » (Kevin, 16.11.2026, 12 h 10)

- Pour une agence, la fiche ne montre plus le doute « Employeur caché : annonce d'agence » : la ligne « Agence de placement » suffit.
- Après « Ce n'est pas une agence », le bandeau commun « Correction enregistrée. Annuler » s'affiche, avec le trait du compte à rebours, comme « Offre écartée ».
- Les 2 octets de CSS de trop ne sont pas regagnés dans cette PR : une PR « Allègement CSS » à part regroupe les règles en double de toute l'app, pour les PR #764, #770 et #771 ensemble.

## Voile derrière les panneaux : noir à 60 % en sombre (Kevin, 16.11.2026, 12 h 10)

- En sombre, le voile derrière les panneaux latéraux, les feuilles ouvertes en panneau sur ordinateur et la confirmation Get'emAll devient rgb(0 0 0 / 60%), comme sur la planche BilanOrdinateurFicheSombre (paquet du 16.11). En clair, il reste rgb(27 31 42 / 45%). Une variable commune, --voile, porte les deux valeurs.

## Cartes « À venir » de Rendez-vous sur deux lignes (Kevin, 16.11.2026)

- Ordinateur et téléphone : deux lignes au plus, comme la planche RendezVous. Ligne 1 : le titre (« Rendez-vous ORP » ou l’intitulé du poste) et sa pastille sur la même ligne ; « Ta feuille est prête » devient « Feuille prête » (vert). Ligne 2 : l’heure et le délai (« 9 h · dans 3 jours »), puis le lieu s’il existe, coupée par « … ».
- L’icône calendrier garde la date. Le surtitre (« Dans 3 jours », « Entretien d’embauche ») disparaît : le délai est en ligne 2.
- Même hauteur que les cartes Offres sur ordinateur (104 px).
- Sur téléphone, toute la carte ORP ouvre la feuille de préparation, comme la planche (lien vers RendezVousPreparer) et comme la carte entretien ; le bouton « Préparer le rendez-vous » sort de la carte, le « ⋯ » reste.
- Le détail de droite sur ordinateur garde « Ta feuille est prête » à côté des boutons.

## Réponses des entreprises transférées (Kevin, 16.11.2026, 12 h 36)

- Option retenue : la personne transfère à la main la réponse d'une entreprise vers son adresse d'alertes habituelle (docs/146). Pas de connexion à sa boîte, pas de filtre automatique pour l'instant.
- Le serveur garde ce transfert, retrouve la candidature d'après l'expéditeur puis le nom de l'entreprise, et range la réponse en entretien, refus ou autre avec des mots-clés, sans IA.
- Rien ne change tout seul : une notification « Ivy Partners t'a répondu : entretien ? » ouvre la candidature et la personne confirme. « Il faut une vraie transparence sur ce que fait l'IA. »

## « Avant ta lettre » préremplie depuis le CV (Kevin, 16.11.2026, 12 h 51)

- La feuille « Avant ta lettre › Coordonnées » (Préparer) remplit ses champs vides avec les coordonnées lues dans le CV, sans IA, sans rien demander.
- Un champ n'est rempli que si la lecture est sûre : NPA = quatre chiffres suivis d'une localité ; un seul téléphone ; un seul e-mail en tête du CV. Sinon il reste vide. La règle vaut aussi pour Profil › Coordonnées et la relecture du CV (même lecture côté serveur).
- Marque « Du CV » à côté du libellé, qui disparaît dès que l'utilisateur modifie le champ ; le champ est décrit par « Repris de ton CV, vérifie-le. » (aria-describedby).
- Jamais d'écrasement d'un champ déjà rempli dans le profil.
- « Enregistrer » met aussi à jour Profil › Coordonnées, comme la relecture du CV (#769) ; rien n'est enregistré avant.

## Réponses des entreprises : le téléphone pour les invitations seulement (Kevin, 16.11.2026, 13 h 08)

- Exception au jour de repos pour les invitations à un entretien uniquement : une notification sur le téléphone, une seule fois, sans rappel.
- Refus, accusés de réception et autres réponses restent dans la cloche (jamais sur le téléphone).
- Précise docs/decisions/2026-11-16-1236-reponses-employeurs.md (docs/146 §2.6).

## Roue d'attente sur « Refaire la note » (Kevin, 16.11.2026, 13 h 20)

- Fenêtre « Coller le texte de l’annonce » : pendant que jobA1 enregistre le texte et refait la note, une roue tourne
  devant « Refaire la note », pour qu’on voie que la plateforme traite l’annonce. La planche OffreProvisoire ne dessine
  pas cet état ; c’est la roue de lecture de l’annonce (18 px), dans la couleur du texte du bouton, et le bouton
  garde sa couleur pleine pendant l’attente (gris seulement tant que le texte est trop court).

## Ligne « Pourquoi » du CV, partie serveur et IA (Kevin, 16.11.2026, 13 h 37)

- Le prompt cv-v2 (une raison par changement) ne sert qu'à `make mesure-pourquoi` ; cv-v1 reste en service. La bascule se fera dans une petite PR après la mesure de Kevin.
- La vérification des citations compare des mots ou expressions entiers (frontières de mot), sans accents ni majuscules, pas des sous-chaînes : « Go » ne valide pas « Google », « Java » ne valide pas « JavaScript ».
- Les mots cités restent dans la langue de l'annonce, entre guillemets, même si la raison est en français.
- Un changement demandé par l'utilisateur via « Demander une modification du CV » n'a pas de raison de l'IA : l'API renvoie `origin: "user"` et l'interface affiche « Demandé par toi ».
- `make mesure-pourquoi` utilise 5 CV fictifs (aucune donnée de compte réel) et n'affiche que des chiffres : jetons et prix par CV, total, différence v1/v2.

Précisions de Kevin (16.11.2026, 13 h 52) :

- Un bloc ajouté a lui aussi une raison, même règle (mots de l'annonce, vérifiés). Son contenu vient toujours des blocs existants de l'utilisateur, jamais inventé.
- « Demandé par toi » suit le changement : gardé si la nouvelle version contient encore la demande. Sinon, l'interface affiche une fois « N de tes demandes ne sont pas reprises dans cette version » avec un bouton « Les réappliquer » (PR d'affichage). Le serveur garde la liste des demandes de l'utilisateur pour pouvoir les réappliquer.

## Offre renotée hors des filtres (Kevin, 16.11.2026, 13 h 39)

- Après « Refaire la note » (texte collé, lien donné ou lecture de l’annonce), une offre dont la nouvelle note sort des
  filtres de la liste ne disparaît plus : elle reste ouverte et en tête de liste, avec la pastille neutre « Hors de tes
  filtres », jusqu’au prochain changement de filtre ou au départ de la page.
- Dans la fiche, sous la note : « Nouvelle note : {n}. Elle sort de ton filtre « {seuil} ». », avec le libellé du filtre
  de note en vigueur ; la phrase est annoncée (aria-live="polite").
- Si on change ensuite le statut de l’offre (écarter, garder…), la règle commune revient.

## Bilan sur téléphone : trop tôt, erreur, aucune formation (Kevin, 16.11.2026, 13 h 50)

- Les trois états du Bilan sur téléphone suivent les planches BilanTropTot, BilanErreur et BilanFormationsVide (§37 du paquet du 16.11) : scène, titre, pastille et bouton, avec l'état vide commun, à la place des paragraphes simples.
- Pastilles raccourcies : « Il se remplit avec tes candidatures », « Tes candidatures ne sont pas touchées », « Garde-en une avec son signet ». Titre de l'erreur : « Bilan indisponible ».
- Chargement : trois blocs de 96, 160 et 256 px.
- L'ordinateur ne change pas (§29).

## Réglages « Objectif ORP et sites » (Kevin, 16.11.2026, 13 h 51)

Pas de planche pour cette page : la référence est le message de Kevin. Ordinateur et téléphone, clair et sombre.

1. En-tête : « ← Retour aux réglages » passe au-dessus du titre, pas à côté. Le lien, le titre et les cartes commencent au même bord gauche. Même en-tête sur toutes les sous-pages de Réglages.
2. Les champs chiffrés forment une colonne fixe, alignée d'une carte à l'autre. Grille de la carte : texte 1fr, champ 72 px, unité de largeur fixe (assez pour « du mois suivant »), écart 12 px. Le « le » devant le jour est retiré : « [5] du mois suivant ».
3. Les champs prennent le rayon standard des champs de saisie de l'app (12 px, celui du champ à libellé flottant), pas la pilule. Hauteur 44 px, chiffre centré.
4. Description de « Date limite des justificatifs » : « À rendre chaque mois avant ce jour. » « Objectif mensuel de l'ORP » garde « Les candidatures demandées chaque mois. »

## Colonne de droite sans élément ouvert, sur ordinateur (§36, Kevin, 16.11.2026, 13 h 52)

- Offres, Envoyées et Rendez-vous sur ordinateur : rien d'ouvert à l'arrivée ; la colonne de droite montre la scène
  « Choisis une offre », « Choisis une candidature » ou « Choisis un rendez-vous » (scènes choisis-* du paquet du 16.11).
  La première carte ne s'ouvre plus d'elle-même.
- `?offre=`, `?candidature=` et `?rdv=` ouvrent toujours l'élément.
- Après « Écarter » : l'offre quitte la liste, aucune autre ne s'ouvre, la scène « Choisis une offre » s'affiche avec
  la confirmation commune « Offre écartée · Annuler » (bandeau à trait). « Annuler » remet l'offre à sa place,
  choisie, son détail ouvert.

Précisions de Kevin (16.11.2026, 15 h 10), sur les écarts de la #798 :

- Pastille en sombre : #AEBDFF (`--primary-text`), comme les autres états vides, et non le #C9D3FF de la planche.
- Pastille : la grille de 4 l'emporte ; marges de 8 px (6 sur la planche).
- Bandeau « Offre écartée · Annuler » en bas à droite, comme partout dans l'application ; la planche sera corrigée.
- Nouvelle scène d'erreur du Bilan (§36) : dans une PR à part.

## Formations : catalogue vide pour « Mon domaine » (Kevin, 16.11.2026, 13 h 53)

- Quand le catalogue vérifié n'a rien pour « Mon domaine », avant tout filtre : titre « Rien dans le catalogue pour {domaine} », pastille « Le catalogue couvre surtout l'informatique pour l'instant », bouton principal « Chercher des formations en {domaine} » (la recherche web existante). {domaine} est le premier mot-clé de « Mon domaine ».
- « Aucune formation avec ces filtres » reste seulement quand ce sont les filtres qui vident la liste.
- Le catalogue des soins viendra d'une liste sourcée fournie par Kevin : aucune formation inventée.

## Offre écartée sans note : la date de mise à l'écart, « Remettre dans le tri » (Kevin, 16.11.2026, 13 h 53)

- §30 du paquet du 16.11 : dans la fiche, « Écartée le 12 nov. » à la place de « Écartée » seul ; lien « Remettre dans le tri » (téléphone : dernière ligne de la carte de note ; ordinateur : à droite de la ligne de note) ; plus de bouton « Écarter » sur une offre déjà écartée (téléphone : « Préparer ma candidature » prend toute la largeur).
- Option A : une colonne `offers.set_aside_at`, posée à chaque mise à l'écart (la personne, Trier, l'assistant, les critères). Pas de rattrapage : une offre écartée avant la colonne affiche « Écartée » seul.
- « Remettre dans le tri » vide la date ; une nouvelle mise à l'écart pose la nouvelle date.
- Format de date habituel : « 12 nov. », l'année seulement si ce n'est pas l'année en cours.

## Bilan › Formations sur téléphone (Kevin, 16.11.2026, 14 h 06)

- « Mes formations » d'abord (carte de l'ORP, En cours, Gardées), le catalogue derrière « Voir le catalogue » et « Chercher d'autres formations », comme sur ordinateur. Les onglets Catalogue / Suivies disparaissent ; « ← Mes formations » ramène depuis le catalogue (planches BilanFormations et BilanCatalogue, §37).
- Le compteur « − N + » quitte la carte « En cours » : « Noter l'avancement » ouvre une feuille du bas qui le contient. Même chose sur ordinateur. Sans nombre de modules, « Noter l'avancement » ouvre le panneau de la formation, comme avant.
- Le titre de la carte « En cours » ouvre le panneau de la formation (notes, financement, profil), pour que ces fonctions restent accessibles.
- Catalogue sur téléphone : lignes sur deux lignes (titre ; « organisme · format » et le prix), sans icône, signet rond de 44 px. L'avancement et le financement restent dans le panneau.

## Bilan › ORP sur téléphone (Kevin, 16.11.2026, 14 h 06)

- La carte « Mois ORP · novembre · 7 sur 10 », avec sa barre et son chevron, remplace l'anneau ; elle déplie et replie le mois.
- Cartes de recherche sur 2 lignes : entreprise + pastille d'état, puis poste · date.
- Replié : les trois premières à déclarer. Déplié : toutes, puis les recherches du mois, puis « Replier le mois ». Plus de « Afficher l'autre ».
- En bas, deux pilules « Mois précédents » et « Autres exports », chacune ouvre sa feuille du bas ; « Exporter le formulaire (PDF) » passe dans « Autres exports ».
- Règle : hors d'une carte, seulement un titre ou un lien. Une phrase vraiment utile devient une pastille. Les phrases sous les intertitres sont retirées.

## Ma candidature › CV sur téléphone (Kevin, 16.11.2026, 14 h 06)

- Kevin : « pas besoin de proposition, code-le selon les planches MaCandidatureCV, MaCandidatureCVPourquoi, MaCandidatureCVRecherche, dans une PR à part » (§37 du paquet du 16.11).
- Sous les étapes : « Changements · N » (pilule, surligne les passages changés), la loupe ronde de 44 px, le lien « Modèle » (la feuille Mise en page et langue). La recherche remplace la rangée.
- Le CV entier s'affiche tout de suite, sans aperçu à toucher ; la page suit le thème clair ou sombre.
- Toucher un passage surligné ouvre « Changement N sur M » : Avant, Maintenant, Pourquoi (la raison du serveur, mots de l'annonce surlignés ; « Demandé par toi » pour une demande de l'utilisateur), « Annuler ce changement », précédent et suivant.
- La retouche est le champ « Demander une modification du CV » ; le bouton du bas devient « J'ai relu, continuer » (note la relecture, puis Postuler), comme sur ordinateur.
- Retirés du téléphone parce qu'absents des planches : l'aperçu à toucher, les mots mis en avant sous l'aperçu (ils restent en gras dans le CV), la case « J'ai relu le CV » (remplacée par le bouton du bas), « Modifier le texte avec l'Assistant » (remplacé par le champ).
- Kevin, 16.11 à 15 h 51 : les quatre fonctions retirées du téléphone (l'aperçu à toucher, les mots sous l'aperçu, la case « J'ai relu le CV », « Modifier le texte avec l'Assistant ») sont enlevées pour de bon ; les planches les remplacent.
- Kevin, 16.11 à 15 h 51 : le surlignage de « Pourquoi » ne dépend pas des guillemets. Avec chaque raison, l'IA donne à part la liste des mots tirés de l'annonce (`words`, prompt cv-v2) ; le serveur les vérifie dans le texte de l'offre et les renvoie dans `quotes` ; le téléphone les surligne avec la même fonction que « Mon domaine » (`highlight`, sans majuscules, mots entiers).

## Un seul relèvement du CSS pour #764, #770 et #771 (Kevin, 16.11.2026, 14 h 08)

- Avant ces trois PR, un allègement à part (#777) : 47 groupes de règles identiques de `style.css` réunis, −189 octets gzip, 138 captures sans un pixel d'écart. L'objectif de 470 octets n'est pas atteignable par regroupement (plafond mesuré ≈ 390 octets).
- Mesures sur main du 16.11 : #764 ajoute 413 octets de CSS, #770 397, #771 168. Les trois avec #777 : css-total 119 403 octets.
- Décision : css-total passe de 118 780 à 119 450 octets, une seule fois, dans #777, pour les trois PR ensemble. Pas de relèvement PR par PR.
- #770 garde le contour du résultat courant (sans lui, seule la couleur distingue le résultat courant, WCAG 1.4.1).
- JS : pas de relèvement de js-total sans que Kevin ait vu les chiffres. Avant de fusionner la troisième PR, mesurer l'apport JS de chacune et proposer un découpage (chargement à la demande des parties absentes du premier écran).

## Cartes de rendez-vous en 2 lignes : réponses de Kevin (16.11.2026)

- Le délai figure aussi sur la carte entretien, en ligne 2, jamais sur une 3e ligne.
- La pastille de l’entretien reste « À préparer » (orange), sur ordinateur comme sur téléphone ; pas de « Entretien » neutre, le titre le dit déjà.
- À 320 et 360 px, le titre peut être coupé par « … », à trois conditions : le titre complet est dans le nom accessible et dans le détail ; l’heure et le délai ne sont jamais coupés (ils passent en tête de la ligne 2, seuls l’entreprise et le lieu se coupent) ; la zone du « ⋯ » fait au moins 24 × 24 px (elle fait 44 × 44).

## Formations en soins : diplômes acceptés et vérification des liens (Kevin, 16.11.2026, 14 h 11)

- 14 formations de Suisse romande entrent au catalogue vérifié, d'après la liste sourcée de Kevin ; aucune n'est inventée. Un lien mort = la fiche n'entre pas.
- Chaque fiche porte la liste des diplômes acceptés (vide = sans diplôme) : soins infirmiers, Bachelor HES santé, Bachelor HES travail social. La fiche HE-Arc accepte les deux Bachelor.
- Le diplôme de la personne vient de ses blocs : Bachelor, diplôme ES ou HES en soins infirmiers, « Diplôme d'État infirmier », ou « infirmier·ère » dans le titre d'une expérience. « J'ai ce diplôme » corrige la détection.
- Vérificateur de liens : 404, 410 ou page « 404 / page non trouvée » = mort ; erreur 5xx, délai, page « Cookie not accepted » = à revérifier dans 24 h, jamais mort. Une fiche du catalogue ne s'affiche qu'une fois son lien vérifié. Les fiches orientation.ch (1, 2, 3) attendent ainsi la fin de la panne du site.
- Remplacements : 6, 7 et 8 par les pages officielles de La Source (la brochure PDF de la 7 renvoie vers une page 404) ; 14 par la fiche du CHUV.

## Notes de l'éventail sur une ligne (Kevin, 16.11.2026, 8 h 56 et 14 h 19)

- Chaque carte garde ses 3 notes, sur 1 ligne chacune avec « … », qu'elle ait une forme courte (score-v9) ou non
  (PR #755).
- Entre la dernière note et le poste : 24 px au moins (`--space-6`), le même écart qu'entre l'en-tête et les notes.
- Les notes restent centrées. Une note coupée garde une marge de chaque côté, comme une note courte : Kevin avait
  demandé « environ 88 % de la largeur de la carte ».
- Écart retenu, validé par Kevin à 14 h 19 : 16 px de chaque côté (`--space-4`), soit une ligne de 240 px sur les
  272 px de la zone de texte (88 %). Raisons :
  - 88 % de la carte entière (282 px) dépasserait la zone de texte, qui fait 272 px à cause du padding de 24 px ;
  - `max-width: 88%` donnait des marges de 16,3 px, hors de la grille de 4 (l'audit grille relevait 48 écarts).

## Un seul relèvement du JS pour #764, #770 et #771, puis l'issue « Budget JS » (Kevin, 16.11.2026, 14 h 19)

- Mesures sur main du 16.11 (js-total 428 054 octets gzip, limite 428 780) : #764 ajoute 715 octets (AlertSiteSteps, code jobup), #770 1 544 (PreparationView, recherche dans le CV), #771 916 (OffersView, agences de placement). Les trois ensemble : 431 252 octets.
- Le chargement à la demande des trois composants a été mesuré : js-total + 1 840 octets, js-candidatures − 250 seulement. Il n'est pas retenu.
- Décision : js-total passe de 428 780 à 431 500 octets, une seule fois, dans une petite PR à part, pour les trois PR ensemble. Pas de découpage.
- Après la fusion de #764, #770 et #771 : ouvrir une issue « Budget JS » qui (1) mesure le JS chargé au premier écran de chaque page (gzip), (2) propose une limite par page en plus de js-total, (3) liste les 5 plus gros modules avec des pistes d'allègement chiffrées.
- Plus aucun relèvement de css-total ou de js-total sans passer par cette issue.

## Audit de poids quand main dépasse déjà (Kevin, 16.11.2026, 14 h 25)

- Quand main dépasse déjà une limite de poids (JS ou CSS), une PR dont la mesure baisse ou reste égale passe en vert ; seule une PR qui ajoute du poids à cette mesure reste bloquée.
- Mise en œuvre : `frontend/scripts/poids-ci.sh` (CI et `make audits-ci`) mesure la branche ; si une mesure dépasse, il construit la base (HEAD^1 dans la CI, le main sur lequel la PR est fusionnée ; origin/main en local) et compare avec `poids.mjs --base`.
- Les limites ne changent pas, et la règle des illustrations en WebP reste bloquante.
- Suite : issue « Budget JS et CSS » (JS et CSS du premier écran par page, limite par page, 5 plus gros modules avec des pistes chiffrées, écarts expliqués). Plus aucun relèvement de css-total ou de js-total sans passer par cette issue.

## Préparer, bouton « ↑ » du champ de demande (Kevin, 16.11.2026, 14 h 48)

- Champ de 56 px. Bouton visible de 40 × 40 px, à 8 px du bord du champ en haut, à droite et en bas : sur la grille de 4, sans exception dans l'audit.
- Zone tactile de 48 × 48 px par un pseudo-élément qui déborde de 4 px dans le retrait (modèle des boutons-icônes de Material 3).
- Rayon du champ = rayon du bouton + retrait = 20 + 8 = 28 px, pour des arrondis concentriques. Icône « ↑ » de 20 px.
- Le texte saisi s'arrête à 12 px du bouton, il ne passe jamais dessous.
- Vaut pour « Que changer ? » (téléphone) et « Demander une modification de la lettre / du CV » (ordinateur).
- Remplace la première demande du même jour (14 h 18 : bouton de 44, retrait de 6), qui sortait de la grille de 4.

## Limites de poids par page (Kevin, 16.11.2026, 15 h 10 et 15 h 18, issue #797)

- Règle : le JS et le CSS ont des limites **par page**, fixées une seule fois et jamais relevées. Une PR qui dépasse compense sur sa propre page ou attend. Seule exception : une décision écrite dans docs/decisions/ avec l'accord de Kevin.
- Valeur : pour chaque page, la plus basse entre (a) une référence publique de budget pour un téléphone moyen en 4G et (b) la mesure de main du 16.11 + 5 %, arrondie à la centaine d'octets inférieure.
- Référence (a) : Alex Russell, « The Performance Inequality Gap, 2024 » (https://infrequently.org/2024/01/performance-inequality-gap-2024/). Pour un téléphone de milieu de gamme (Galaxy A51, Pixel 4a) sur un réseau P75 (7,2 Mbit/s, 94 ms), interactif en 3 secondes : environ 730 Kio compressés par page, dont 365 Kio de JS au plus, soit 373 760 o de JS et 373 760 o pour le reste (HTML, CSS, images, polices). Aujourd'hui (b) est plus basse partout : la page la plus lourde, Candidatures › Suivi, charge 168 Ko de JS et 70 Ko de CSS.
- Pages : les 30 vues de router.ts (avec leur page parente), plus Aujourd'hui avec le bloc qu'elle charge à part sur téléphone (HomePhone) et sur ordinateur (TriageMini) : 32 pages. Une vue ou un bloc chargé à part sans limite fait échouer le budget : une nouvelle page reçoit ses limites dans la PR qui la crée.
- js-total et css-total sont affichés dans chaque PR mais ne bloquent plus. css-premier et js-premier disparaissent : c'est la page Aujourd'hui (accueil).
- Chaque PR affiche le poids avant/après des pages qu'elle touche : résumé de l'exécution de la CI et note sur la PR (scripts/poids-ci.sh).
- Voie 1 retenue : la voie 3 (couper du contenu utile pour gagner du poids) est exclue, la voie 2 seule (relever css-total) ne réglait rien.
- Suite, une PR chacun, captures identiques au pixel près, gain mesuré par page : (a) sortir de style.css le CSS propre aux pages ; (b) premiers pas, une étape par fichier chargée à son tour ; (c) Préparer, panneaux secondaires à la demande.

## Pastilles neutres sur le fond beige (Kevin, 16.11.2026)

- La pastille « Case à cocher dans Job-Room » de « Pour l'ORP » garde son fond aligné sur le bord gauche du texte au-dessus, comme sur la planche BilanOrdinateurFiche.
- Une pastille neutre posée sur le fond beige (volets, feuilles) se distingue de ce fond : fond blanc #FFFFFF et trait de 1 px #CFCBC1 (`--card-line`) ; en sombre, fond #2C2722 et trait #4E473E. Jeton `--pill-on-bg`. Le trait est dessiné à l'intérieur : la pastille garde sa taille et son alignement.
- Relevé du 16.11 sur toutes les pages des audits et leurs volets et feuilles, à 1440 et 390 px : seule cette pastille était concernée (volet du Bilan sur ordinateur, fiche « Pour l'ORP » sur téléphone). Posée sur une carte blanche (volet d'une candidature), elle ne change pas.

## Coche après le téléchargement de la lettre et du CV (Kevin, 16.11.2026, 16 h 44)

- Dans « 3. Postuler », la pastille Lettre.pdf (et CV.pdf) remplace son icône de téléchargement par une coche verte (icône `done`, couleur `--ok-text`, celle de la coche passagère des téléchargements) une fois le fichier téléchargé. « Tout télécharger » coche les deux. Sur téléphone, où la pastille n'a pas d'icône, la coche s'ajoute de la même façon.
- La pastille reste un lien cliquable pour retélécharger. Son nom accessible devient « Lettre.pdf, téléchargée » (« CV.pdf, téléchargé »), pas l'icône seule.
- La coche est posée quand le fichier est bien arrivé : les liens de téléchargement passent déjà par `useFileDownloads`, qui récupère le fichier lui-même et montre une coche 2 secondes ; il prévient maintenant la page (`file-done`). Un échec ne coche rien. Elle est gardée dans ce navigateur (`localStorage`, clé `jobA1.telecharges`, 100 entrées au plus), par version du document : une lettre ou un CV refait repart sans coche. Rien n'est envoyé au serveur. La clé est effacée à la déconnexion (règle A-7).
- Aucune planche ne dessine cet état : cette décision en tient lieu. Les certificats joints et les liens « Partager » du téléphone ne sont pas concernés.

## Filtres des Offres gardés jusqu'à la fermeture de l'onglet (Kevin, 16.11.2026, 16 h 44)

- Constat : le filtre choisi (par exemple « Nouvelles ») retombait sur « Toutes » après une candidature, parce que les filtres vivent dans l'adresse (`?statut=to_review`) et que « Retour aux offres » (écran « C'est fait ! »), l'onglet Offres et les autres liens pointent sur `/candidatures/offres` sans filtre.
- Les filtres des Offres (statut, tri, note, taux, sites, cantons, télétravail, agences, écartées, expirées, recherche) sont gardés pour l'onglet du navigateur (`sessionStorage`, clé `jobA1.offres-filtres`) et remis quand on revient sur Offres par un lien qui n'en porte aucun. Ils durent jusqu'à la fermeture de l'onglet et sont effacés à la déconnexion (règle A-7).
- Un lien qui porte un filtre précis (par exemple « Tout voir » de Top du jour → note 75 et plus) l'emporte sur les filtres gardés.
- Le statut choisi devient une pastille, « Statut : Nouvelles » (Gardées, En préparation), comptée dans le nombre du bouton Filtres ; « Tout effacer » apparaît dès qu'un filtre est actif et retire aussi le statut (avant, il le gardait). Le tri n'a pas de pastille et reste en place, sauf « Dernière action », propre à En préparation.
- Complément (Kevin, 17.11.2026, 0 h 29 et 0 h 33) : « Tout effacer » retire aussi le statut, à condition que le statut soit dans le panneau Filtres et compté dans le nombre de filtres actifs ; après « Tout effacer », le nombre affiché est 0. Sur téléphone, la feuille Filtres reçoit en tête un groupe « Statut » (fieldset et légende, `role="radiogroup"`, un seul choix) : Toutes · n, Nouvelles · n, Gardées · n, En préparation · n, avec les nombres de l'ordinateur et le style de « Type de note » (puces de 44 px, coche sur le choix actif). Le statut est le même des deux côtés. La planche Filtres ne le dessine pas : cette décision en tient lieu.

## Offres déjà postulées et doublons (Kevin, 16.11.2026, 16 h 45)

Une offre déjà postulée ne doit plus encombrer le fil Offres, sans jamais cacher en silence une vraie nouvelle offre
(Nielsen n° 1). On distingue le sûr du probable.

- **Même lien = doublon sûr.** Même site (sans www), même chemin, même identifiant d'annonce dans l'adresse (Indeed :
  `jk`). L'offre est rattachée à l'offre envoyée et sort de la liste. Une candidature saisie dans Envoyées avec ce
  lien reçoit l'offre comme fiche.
- **Même titre chez la même entreprise = doublon probable.** L'offre reste visible avec la pastille neutre
  « Déjà postulé le … », et c'est toi qui décides. Une entreprise peut republier le même poste des mois plus tard, ou
  ouvrir deux postes au même titre. Titre comparé sans taux ni genre ; entreprise sans SA, Sàrl, AG, GmbH, casse,
  accents ni ponctuation, comme pour « Autres offres chez X ».
- **Agences** : le même titre via deux agences différentes reste un cas probable : la pastille seulement, jamais de
  fusion automatique.
- Spontanées et candidatures saisies dans Envoyées comprises.
- Ajout d'une offre (à la main, par l'extension, en spontanée) : la fiche existante s'ouvre avec les nouveaux liens ;
  « Créer quand même » reste visible à côté, pas dans un menu (seconde PR).
- Conséquence acceptée : les offres déjà cachées derrière une offre envoyée seulement par leur titre reviennent dans
  le fil avec la pastille (3 sur le compte de Kevin le 16.11).

## Fenêtre de l'extension sur « Créer une alerte » de jobup (Kevin, 16.11.2026, 21 h 25)

Section 42 de la maquette (planches ExtAlerte, ExtAlerteCodeAttente, ExtAlerteCodeColle, ExtAlerteTerminee,
ExtAlerteCodeSecours, et leurs versions Sombre). Quatre règles strictes :

1. L'extension remplit des champs mais ne clique jamais sur un bouton de jobup (ni créer, ni confirmer). Cela
   remplace, pour jobup seulement, le clic sur « Continuer » de la page du code (docs/112 §3, validé le 21.10) :
   le code est rempli, la personne clique. jobs.ch garde le clic.
2. Elle n'agit que sur la page d'alerte ouverte par la personne : l'onglet où la fenêtre a été ouverte sur le
   formulaire, et lui seul, jusqu'à l'alerte créée.
3. Le code n'est jamais écrit dans les logs, ni dans l'extension ni sur le serveur. Il passe du serveur à l'extension
   par la requête authentifiée existante (`GET /api/extension/codes?site=jobup`) et n'est pas gardé après usage
   (ni stockage du navigateur, ni message à la page jobA1).
4. Si le formulaire jobup change (sélecteurs introuvables), la fenêtre passe à l'état secours (code affiché et
   « Copier le code ») au lieu d'échouer.

Le contrat avec la page jobA1 (détection et suivi en direct) est dans
`2026-11-16-2130-extension-contrat-page.md` (PR du choix « Avec l'extension / À la main »).

Précisions de Kevin (16.11.2026, 23 h 05, sur #805) :
- Le résumé « Formulaire rempli » n'affiche que ce qui est stocké (mots et lieu, sans rayon).
- « Copier l'adresse jobA1 » seulement si le champ e-mail est resté vide, avec le libellé
  « Le champ e-mail est vide ? » + lien « Copier l'adresse jobA1 ».
- Plus tard, dans une PR à part : quand la fenêtre jobs.ch passera à la liste en 4 étapes, retirer aussi le clic
  automatique sur « Continuer » pour jobs.ch. LinkedIn garde sa fenêtre actuelle avec « J'ai créé l'alerte »
  jusqu'à nouvel ordre.

## Extension et page jobA1 : détection et suivi de l'alerte (Kevin, 16.11.2026, 21 h 30)

Section 42 de la maquette : à l'étape « Crée ton alerte sur jobup » des premiers pas, sur ordinateur seulement, le
choix « Avec l'extension · environ 1 minute » / « À la main · environ 2 minutes ». Le contrat entre l'extension
(`extension/page-joba1.js`) et la page (`useJobA1Extension`), sans requête au serveur pour la détection :

1. **Détection.** Sur l'adresse de la plateforme reliée, au chargement (`document_start`), l'extension pose
   `data-joba1-extension="x.y.z"` sur `<html>` et envoie
   `postMessage({ source: "joba1-extension", type: "ready", version }, location.origin)`. La page lit d'abord
   l'attribut, puis écoute `ready` (extension installée pendant que la page est ouverte). Par défaut, le choix est
   « Avec l'extension » si l'extension est détectée (« installée · environ 1 minute »), sinon « À la main ».
2. **Suivi.** L'extension envoie
   `postMessage({ source: "joba1-extension", type: "alert-progress", site: "jobup", step })`, avec `step` parmi
   `filled`, `sent`, `code-pasted`, `fallback`, `created`. Jamais le code, jamais l'adresse.
3. **Demande.** La page peut demander l'étape courante :
   `postMessage({ source: "joba1-page", type: "alert-progress?" }, location.origin)`. Des deux côtés, un message ne
   compte que si `event.source === window`, la même origine et le bon `source`.
4. **Alerte créée.** À `created`, l'extension appelle `PUT /api/extension/alerts/jobup` (route existante
   `mark_created`). La page passe d'elle-même à l'étape suivante, sans bouton « J'ai créé l'alerte ». En secours,
   quand on revient sur l'onglet, la page relit `/api/alert-searches` et avance si jobup est noté créé.
5. **Ouvrir jobup.** Le bouton « Ouvrir jobup avec ma recherche » garde l'adresse `cells[].url` de
   `/api/alert-searches`.
6. **Secours.** `fallback` (champ du code introuvable sur jobup) : la ligne « Code collé dans jobup » devient
   « Le code est dans la fenêtre de l'extension ».

Le suivi en direct affiche : Formulaire rempli, Alerte envoyée à jobup, Code collé dans jobup, En attente de ta
confirmation sur jobup. Changer d'option garde l'avancée de chaque parcours. Téléphone : pas de choix, parcours à la
main seul. Ordinateur (Kevin, 16.11, 23 h 29) : l'extension n'existe que pour Firefox, donc le choix ne s'affiche que sur
Firefox, ou sur tout navigateur où l'extension est détectée ; ailleurs, parcours à la main seul. Texte : « Gratuite,
pour Firefox. ». Les règles de l'extension elle-même sont dans `2026-11-16-2125-extension-alerte-jobup.md`.

## « C'est une agence de placement » (Kevin, 16.11.2026, 23 h 33)

- Pour marquer à la main une offre que la détection n'a pas repérée : un choix « C'est une agence de placement » dans le menu de la fiche (« … »), à côté de « Signaler une erreur dans l'offre ». Pas de bouton visible sur la fiche.
- Effet immédiat : la pastille « Agence » sur la carte et la ligne « Agence de placement » sur la fiche (texte de la section 35), sans recharger la page.
- La correction est gardée pour cette entreprise, dans ce compte, et vaut pour ses autres offres, comme « Ce n'est pas une agence » dans l'autre sens. La dernière correction de la personne l'emporte sur la détection automatique.
- « Ce n'est pas une agence » reste un lien visible, affiché seulement quand la ligne Agence est là.
- Rien n'est envoyé au répertoire SECO, qui n'est pas lu automatiquement sans son accord écrit.

## Ajouter une offre déjà là (Kevin, 17.11.2026, 0 h 29)

Retour de Kevin sur la #818. On ne crée plus directement une offre déjà présente.

1. Pas d'encadré. Le message va sous le champ « Lien ou texte de l'annonce » (icône et texte, `role="alert"`), puis
   ses boutons. Tant qu'il est affiché, ces boutons remplacent « Ajouter l'offre » du bas.
2. Doublon sûr (même lien) : « Cette offre est déjà dans tes candidatures (ajoutée le {date}). » Un seul bouton plein,
   « Ouvrir l'offre ». Pas d'« Ajouter quand même » : le serveur ouvre l'offre déjà là même si on le lui demande.
3. Doublon probable (même titre et même entreprise, lien différent) : « Une offre très proche est déjà là : {titre}
   chez {entreprise}, ajoutée le {date}. » Bouton plein « Ouvrir l'offre », bouton contour « Ajouter quand même ».
   L'offre ajoutée quand même porte la pastille « Déjà postulé le … » si une candidature a été envoyée, comme dans le
   fil (#810).
4. Changer le lien ou le texte du champ fait disparaître le message et revenir « Ajouter l'offre ».

## Préparer : l'étape CV chargée à son ouverture (Kevin, 17.11.2026, 0 h 29)

- L'étape CV de Préparer se charge à son ouverture. Elle est préchargée au survol ou au focus de l'onglet « CV », sinon quand le navigateur est au repos (`requestIdleCallback`).
- Si le chargement dépasse 300 ms, un squelette de l'onglet s'affiche (les blocs de chargement communs), jamais un écran vide.
- Le gain réel est mesuré et donné dans la PR.
- Candidatures prend 1,4 Ko de JS depuis la #816 (les panneaux de Préparer y deviennent des blocs séparés) : on le laisse, sans PR de compensation, puisque la page reste 7,8 Ko sous sa limite.

## Ajouter une offre déjà là : icône info et « Annuler » (Kevin, 17.11.2026, 8 h 31)

Deux retours de Kevin sur la #818.

1. Icône : une icône « info » rejoint le jeu d'icônes. C'est un cercle de rayon 9, avec un trait vertical de y = 11 à
   y = 16 et un point à y = 8, de la même épaisseur que les autres icônes. Elle prend la couleur du texte secondaire, le jeton `--text-secondary` (#596070, et #ABA398 en sombre : précision
   de Kevin du 17.11 à 10 h 09, à la place du #A39C90 d'abord écrit).
   Le cercle « ! » reste réservé aux alertes, par exemple un code expiré.
2. Champs complétés : la phrase « Ouvrir l'offre complète aussi les informations qui lui manquent. » revient dans le
   message sous le champ, avant les boutons. Elle s'affiche seulement si l'ajout apporte au moins un champ vide à
   remplir. Après l'ouverture, si au moins un champ a été complété, un message bref s'affiche en bas :
   « {n} information(s) ajoutée(s) à l'offre », avec « Annuler ». C'est le même composant que le message d'Écarter
   (6 s). « Annuler » remet les champs comme avant.

## Extension : « Toute la Suisse » quand l'alerte jobup n'a pas de lieu (Kevin, 17.11.2026, 9 h 09)

- Lieu, option B : jamais de pastille sur Lieu, « Toute la Suisse » si le lieu est vide, la recherche s'écrit
  « {mots} · {lieu} ».
- Dans la fenêtre de l'extension sur jobup « Créer une alerte », la recherche lue dans l'adresse jobup s'affiche donc
  « {mots} · Toute la Suisse » quand l'adresse n'a pas de lieu (`searchSummary`, extension/popup.js).

## « Logitech · 12 nov. » sur la carte « Première candidature notée » (Kevin, 17.11.2026, 10 h 07)

- « Logitech · 12 nov. » va sur la carte « Première candidature notée » (section 44, planches AccueilPremiereCandidature et AujourdhuiOrdinateurPremiereCandidature), en ligne « {Entreprise} · {date courte} » entre le titre et la barre du mois ORP.
- Rien sur l'écran « C'est fait ! ».
- (17.11, 12 h 02) La carte ne se ferme jamais seule : elle reste ouverte jusqu'à « Fermer » ou jusqu'à ce que la personne quitte la page, sans minuteur caché, parce qu'elle contient une action (« Voir ») (WCAG 2.2.1 Timing Adjustable ; Material 3, snackbars avec action).

## Journal d'accès de Caddy sans identifiant (Kevin, 17.11.2026, 11 h 07)

- Le journal d'accès de Caddy masque les identifiants dans toutes les adresses : `/api/<ressource>/<nombre>` devient
  `/api/<ressource>/:id`.
- La query string n'est jamais journalisée, pour qu'aucun code ni jeton ne s'y retrouve.
- La durée de conservation reste de 7 jours.
- Test : `GET /api/interviews/123?x=1` apparaît dans le journal comme `/api/interviews/:id`, sans paramètre
  (`make test-journal-caddy`). Kevin vérifie lui-même en production après le déploiement.
- Mise en œuvre : le champ `request>uri` est retiré et un champ `path` (le chemin seul) le remplace, avec le filtre
  `regexp`. Le filtre `query` ne peut retirer que des paramètres nommés un à un, et Caddy n'enchaîne pas deux filtres
  sur un même champ. Le Referer est retiré aussi, car il peut contenir une adresse avec ses paramètres.

## Tableau des retours d'entretien, données (Kevin, 17.11.2026, 11 h 10)

- Une PR serveur seule, sans écran. L'écran attend la planche de Kevin : volet à droite sur ordinateur, page entière
  sur téléphone. Accès provisoire : une ligne « Retours d'entretien » dans Bilan › Résultats.
- Deux états par ligne :
  - `point` : `a_venir` | `a_faire` | `fait` (le retour « Faire le point ») ;
  - `issue` : `en_attente` | `retenu` | `pas_retenu` (la réponse de l'entreprise).
- La liste donne : entreprise, poste, date, type, ressenti, stress, suite, prochaine étape, remerciement envoyé
  (oui/non), point, issue et le nombre de questions notées. Aucun texte libre dans la liste : notes et questions
  seulement dans le détail.
- Lecture seule : aucune écriture en base, rien envoyé à l'IA, rien journalisé (ni contenu, ni identifiant
  d'entretien dans les journaux).
- Seulement les entretiens de la personne connectée : un autre compte reçoit 404 (test).
- Tri du plus récent au plus ancien, pages de 20.
- Une ligne ouvre le retour complet ; pour le modifier, on repasse par « Faire le point ».
- Le bloc « Entretiens » retiré de Bilan › Résultats sur ordinateur est voulu (point 3 du récapitulatif du
  11 novembre, #651) : pas de régression, pas d'issue.

## Barre du bas : icône Assistant et disque actif à l'encre (Kevin, 17.11.2026, 11 h 51)

- Kevin lance la PR « barre du bas » (§50 + §55 du LISEZMOI_CORRECTIONS du 17.11), petite et à faire vite, en parallèle des feuilles du bas.
- §50 : l'onglet Assistant inactif est une bulle au trait (24 px, même trait que les 4 autres icônes) avec une étincelle pêche #E8B48A (`--spark`) au centre ; icône `assistant` de icons.ts.
- §55 : le disque de l'onglet actif passe à l'encre #1B1F2A, icône blanche, ombre 0 4px 12px rgba(27,31,42,.25) ; en sombre, crème #F3EEE6, icône #171411, ombre rgba(0,0,0,.4) (jeton `--nav-dot-shadow`). Libellé actif à l'encre (#F3EEE6 en sombre), gras. Le bleu plein reste aux actions.
- Onglet Assistant actif (Kevin, 17.11.2026, 12 h 41) : pas de mascotte ni de rond couleur surface ; même règle que les 4 autres onglets : dans le disque, la bulle de la barre en 26 px, trait 2,2 px, currentColor, étincelle #E8B48A ; clair disque #1B1F2A, icône #FFFFFF ; sombre disque #F3EEE6, icône #171411, ombre 0 4px 12px rgba(0,0,0,.4). Planches Assistant et AssistantSombre.

## Écrans de chargement, LISEZMOI §53 (Kevin, 17.11.2026, 12 h 03)

- Lecture du CV : écran plein de la planche ChargementCV seulement dans les premiers pas, juste après l'envoi du CV (la personne n'a rien d'autre à faire). Sur téléphone, « Continuer » était déjà grisé pendant la lecture : rien de ce qui marchait ne disparaît. Sur ordinateur, les premiers pas laissaient continuer pendant la lecture : ce parcours reste, avec le style seul.
- Partout ailleurs (relire le CV depuis Profil, changer de CV) : le parcours actuel, qui ne bloque pas, avec seulement le style (titre manuscrit, barre de progression, étapes cochées) dans la carte existante.
- Lancement : un ajout, affiché seulement pendant le vrai chargement à froid. Jamais de délai artificiel, environ 1,2 s d'animation au plus (la planche en dessine 1,4 s : les étapes sont resserrées). Avec prefers-reduced-motion, le logo est fixe.
- Écriture de la lettre : écran plein seulement si l'attente bloque déjà l'écran. Elle ne le bloque pas (elle occupe la zone de la lettre dans Préparer) : style seul, dans cette zone.
- Complément (Kevin, 17.11.2026, 14 h 43, point 6) : l'avancement estimé est validé. À la réponse, la barre et les étapes finissent en moins de 0,5 s (ici 0,3 s, puis le bloc laisse la place 0,4 s après). Au-delà de la durée habituelle + 50 %, la barre est remplacée par « Ça prend un peu plus de temps que d'habitude » (role="status"), jamais une barre figée.

## « M’avertir dès » : seuils de main gardés (Kevin, 17.11.2026)

- Le LISEZMOI §56 dessine Très proche « 90 et plus », Proche « 75 et plus », À creuser « 60 et plus ». Kevin garde les seuils de main, alignés le 16.11 sur « Note minimale » des filtres : 85, 75 et 50. Les valeurs enregistrées ne changent pas.
- Seuls la forme et les libellés suivent le §56 : les mots (Très proche, Proche, À creuser) en libellé, « 85 et plus », « 75 et plus », « 50 et plus » en précision, dans la feuille à boutons radio (téléphone) et le menu (ordinateur).

## Rappel des justificatifs en haut de l'Accueil (Kevin, 17.11.2026, 13 h 21)

- §57 du LISEZMOI_CORRECTIONS du 17.11, planches AccueilJustificatif et AccueilJustificatifSombre : une PR à part.
- Îlot avec les jetons des feuilles en îlot de la #828, sans nouveau CSS d'îlot : 8 px des bords, rayon 24 px, ombre 0 12px 32px rgba(27,31,42,.2) ; en sombre, fond #221E1A et trait #38322B (la planche sombre n'a pas de trait : la décision de Kevin passe avant).
- role="status", pas de prise de focus. Bouton « Exporter », qui ouvre la page ORP du mois, et croix « Fermer pour aujourd'hui ».
- Au plus une fois par jour, seulement quand des justificatifs sont à remettre ou en retard ; disparaît dès que le mois est marqué remis (case cochée §58/§61 ou « Déjà remis »). Lecture retenue : le rappel se montre à la première ouverture de l'Accueil du jour, puis plus avant le lendemain ; la date est gardée dans le navigateur (`jobA1.rappel-orp`), rien sur le serveur.
- Téléphone seulement : aucune planche ordinateur ne le dessine ; Kevin (17.11.2026, 14 h 07) : rien sur ordinateur.
- Texte non dessiné : avant l'échéance, « À remettre avant le 5 décembre » (« À remettre aujourd'hui » le jour même), la phrase de la tâche n° 1. Le rond de l'icône prend --peach-soft (#FDEDE3 ; #3A281E en sombre) au lieu du #FDF0E2 de la planche, qui garde ce fond clair en sombre.
- Précision (Kevin, 17.11.2026, 13 h 43) : avant l'échéance, le rappel ne s'affiche que pendant les 5 derniers jours (« À remettre avant le 5 décembre »), comme la tâche en tête de « À faire » ; après l'échéance, chaque jour à la première ouverture.
- Poids (Kevin, 17.11.2026, 14 h 07) : pas de compensation pour les +464 o de CSS les jours de rappel, la page reste sous sa limite.

## Filtres et bouton retour (Kevin, 17.11.2026, 13 h 27)

Bug : sur téléphone, un choix fait dans la feuille Filtres (Statut, Note minimale…) était annulé à la fermeture. La
feuille ajoute une entrée d'historique à l'ouverture et revenait en arrière en se fermant, ce qui ramenait l'adresse
d'avant, donc les filtres d'avant.

Option choisie : garder l'entrée d'historique quand un filtre a changé. Règles précisées par Kevin (13 h 27), pour tous
les filtres (Offres, Envoyées), sur téléphone et sur ordinateur :

1. Une seule entrée d'historique par application (« Afficher N offres » ou une fermeture qui applique), avec les
   filtres dans l'adresse. Pas une entrée par case cochée. Retour ramène les filtres d'avant.
2. Feuille ouverte + retour (bouton retour Android ou du navigateur) : la feuille se ferme sans appliquer, la liste
   revient à l'état d'avant, aucune nouvelle entrée.
3. « Tout effacer » suit la règle 1 : une entrée quand on applique.

Précision de Kevin (17.11, 13 h 43), qui remplace la règle 2 : toute fermeture applique (croix, glisser, voile, bouton
retour ; sur ordinateur aussi Échap et le clic à l'extérieur), avec le même effet que « Afficher N offres » et une seule
entrée d'historique par application. Annuler = « Tout effacer », ou retour après la fermeture, qui ramène aux filtres
d'avant. Les pastilles sous la barre et « Effacer les filtres » des listes vides appliquent tout de suite : une entrée
chacun.

Réponses de Kevin (17.11, 14 h 07) :

- Le tri d'Envoyées est une préférence du compte : il n'entre pas dans l'historique (replaceState, jamais pushState).
  Retour = page précédente. L'adresse et la liste montrent toujours le même tri : revenir à une entrée d'avant
  remet aussitôt le tri choisi dans l'adresse. Les filtres de statut gardent la règle : une entrée par application.
- Pas de clignotement : la liste affichée reste jusqu'à ce que la liste filtrée soit prête, puis elle est remplacée
  d'un coup. Retour pendant l'ouverture : l'entrée choisie est remise avant que le routeur ne lise l'adresse, la liste
  ne repasse jamais par les filtres d'avant.

## Accueil : la scène des 4 personnages (Kevin, 17.11.2026, 13 h 21 et 13 h 27)

- §59 du LISEZMOI_CORRECTIONS du 17.11 : la scène des 4 personnages du logo remplace le rond orange de l'accroche.
- Image définitive (13 h 27), à la place de l'image provisoire choisis-candidature : accueil-orp, clair et sombre. Fichier de 840 px des planches AccueilV2 et AccueilV2Sombre, tel quel (les fichiers de 480 px ne sont pas dans le zip ; avec eux, les images dépassaient leur limite).
- Téléphone : centrée au-dessus du titre, 110 px de haut. Ordinateur : à droite du texte dans le bandeau pêche, 340 px de large, hauteur auto (au lieu de 150 px de haut). alt="".
- Une seule constante, `HOME_SCENE` (frontend/src/troupe.ts) : remplacer l'image tient en une ligne (plus le fichier dans public/troupe/).
- Un seul des trois par écran (docs/141) : le petit visage du 1 à côté de « Rien à trier » sur l'Accueil du téléphone est retiré, la scène le remplace (« Il n'y a plus d'autre personnage dans l'app », §59). L'image orange-liste.webp, qui ne servait qu'à l'accroche, est retirée.
- Retrait du petit visage à côté de « Rien à trier » validé par Kevin (17.11.2026, 14 h 07).

## jobA1 en sept langues : plan validé (Kevin, 17.11.2026, 13 h 30)

- Langues : français (par défaut), allemand, italien, anglais, albanais, portugais, espagnol. Cadrage : docs/147-langues-plateforme.md.
- Plan accepté sur le principe : fonction maison `t()`, pas de vue-i18n ; catalogues chargés par page ; français inchangé (texte du code) ; une PR par écran ; une langue reste grisée « Bientôt » tant qu'une personne dont c'est la langue maternelle ne l'a pas relue.
- Ordre : l'outil et le sélecteur (PR 1) après #833 et le fil Compte et Réglages ; les écrans sur lesquels un autre fil travaille passent en dernier.
- Ajouts obligatoires avant le premier jet :
  1. Glossaire figé par langue, versionné dans le dépôt (docs/i18n/), utilisé pour tous les écrans : ORP / RAV / URC, justificatifs, recherches d'emploi, gain intermédiaire, formulaire de preuves de recherches, conseiller. Termes officiels du SECO et des cantons. Le contrôle automatique vérifie que le glossaire est respecté.
  2. Dates, nombres et montants par Intl, jamais traduits à la main, avec la variante suisse (de-CH, fr-CH, it-CH ; « 1'000 » en allemand).
  3. Pluriels et accords par Intl.PluralRules, pas par phrases concaténées.
  4. Deux réglages séparés : langue de l'interface et langue des documents (lettre, CV). Changer l'interface ne change jamais la langue des documents.
  5. Notifications et réponses de l'IA dans la langue de l'interface, dans la PR de l'écran concerné, pas dans une PR à part plus tard.
  6. Captures en allemand avant fusion sur les écrans où le texte s'allonge : onglets dossier, boutons pleine largeur, pastilles des offres, titre manuscrit de l'Accueil, feuilles du bas. Jamais de « … » dans un onglet ou un bouton.
- Réponses aux questions du plan :
  1. Premier lancement : langue du navigateur si elle fait partie des sept, sinon le français ; un choix enregistré passe toujours avant. Texte dans une autre langue que l'interface (annonces, lettres affichées) : attribut `lang` sur le bloc (WCAG 3.1.2). Pages légales : traduction relue et mention « la version française fait foi ».
  2. La langue est enregistrée sur le compte (S1), pour les notifications.
  3. Poids : voir 2026-11-17-1330-poids-catalogues-langues.md.
  4. Kevin redessine la planche ReglagesLangue avec les sept langues (nom dans sa propre langue, grisées « Bientôt » tant qu'elles ne sont pas relues). La PR 1 l'attend.
  5. Variantes : fr-CH, de-CH (sans ß), it-CH, en-GB, pt-PT, es-ES, sq.
  6. Relecture : qui relit, à compléter par Kevin. Une langue n'est activée qu'après relecture ; l'allemand et l'italien d'abord.
  7. Italien dans les lettres : pas maintenant.

## Poids des catalogues de langue (Kevin, 17.11.2026, 13 h 30)

- La limite de chaque page reste celle d'aujourd'hui, mesurée en français (docs/decisions/2026-11-16-1518-limites-par-page.md). Elle ne change pas avec les traductions.
- Chaque catalogue (une page × une langue) reçoit sa propre limite dans la PR qui le crée : sa mesure gzip + 5 %, arrondie à la centaine d'octets inférieure, jamais relevée ensuite, comme les autres limites.
- Le code d'une page et son catalogue le plus lourd restent ensemble sous le budget public de 365 Kio gzip (téléphone moyen en 4G, The Performance Inequality Gap 2024).
- `poids.mjs` mesure les catalogues à partir de la PR 1 ; chaque PR d'écran affiche le poids avant et après de la page et de ses catalogues.

## Tâches à cocher et bandeau des justificatifs du Bilan (Kevin, 17.11.2026, 13 h 39)

- Bilan sur ordinateur (§63, nouveau, remplace « ordinateur inchangé » du §58) : la carte « Justificatifs d’octobre à remettre » devient un bandeau pêche sans bordure, « Exporter le PDF » en bouton plein, « Déjà remis » en lien.
- Jamais de texte barré pour une tâche finie, nulle part (§61 remplace ce que disait le §58) : cercle vert, sous-titre « Remis / Déclarée le … » et « Annuler ».
- Accueil et Aujourd’hui : seule la tâche « Remettre les justificatifs » a un cercle à cocher ; les autres gardent leur numéro.
- En attente de sa décision, pas codé : l’icône de « À déclarer à l’ORP » sur le Bilan ordinateur (calendrier actuel ou cercle à cocher).

## « Ta recherche » des Alertes : l'écran de la planche, une seule source, les critères du Profil (Kevin, 17.11.2026, 13 h 39 à 13 h 43)

- Option A (13 h 39) : sur ordinateur, Alertes vides avec au moins une recherche = l'écran des planches AlertesOrdinateurVide et AlertesOrdinateurSite. Carte « Ta recherche » (postes · lieux), puis « À créer » avec une ligne par site (jobup, LinkedIn, jobs.ch, Indeed, Job-Room), chaque ligne ouvre le volet du site.
- Texte de la carte : les 3 premiers postes puis « +n », les 2 premiers lieux puis « +n », « Toute la Suisse » sans lieu ; le texte complet pour les lecteurs d'écran. La ligne « Recherche : … » du volet d'un site reprend exactement ce texte.
- « Modifier » ouvre un volet à droite, « Ta recherche » : postes (pastilles à choix multiple, 3 au plus, « + Autre poste »), lieux (champ « Ville ou région » et pastilles), taux (pastilles, choix unique), « Enregistrer » et « Annuler ».
- Une seule source (13 h 41) : les critères du Profil (postes, lieux, taux). Enregistrer met à jour les critères, puis recalcule les recherches : chaque poste × lieu qui manque est créé, chaque recherche dont le poste ou le lieu a été retiré est supprimée. Aucun lieu = une recherche par poste, sans lieu.
- Plus de 8 recherches : « Enregistrer » désactivé, message « 8 recherches au maximum. Retire un poste ou un lieu. » relié par aria-describedby. Encadré d'information (style §62) : « Ces critères servent aussi à trier tes offres. »
- Recherche supprimée alors qu'elle était créée sur un site : toast « Pense à supprimer aussi l'alerte sur {site}, sinon il continuera de t'écrire » avec « Ouvrir {site} ». Ignorer les e-mails d'une recherche supprimée : PR serveur séparée, juste après.
- Réponses du 13 h 43 : pastilles cochées = postes recherchés ; cantons comptés comme lieux, écrits en entier (« Vaud ») ; « + Ajouter une recherche » ajoute son poste et son lieu aux critères ; taux = 7 valeurs (Tous, Dès 50 %, Dès 60 %, Dès 70 %, Dès 80 %, Dès 90 %, 100 %), mêmes pastilles dans premiers pas, Profil et volet, le filtre de liste garde ses 4 valeurs ; volet construit avec les éléments des premiers pas en attendant sa planche ; téléphone inchangé.
- Profil (ligne « Postes » en tête de « Ce que je cherche », recalcul à l'enregistrement avec la même limite) et libellés « Dès … % » des premiers pas : PR séparée, ouverte quand la planche Profil arrive.

### Réponses aux écarts de la PR (Kevin, 17.11.2026, 14 h 27)

- « Ne plus suivre » ne touche pas au Profil : l'exclusion de la combinaison poste × lieu est enregistrée (la recherche reste en base, en pause) et un recalcul ne la recrée pas. Les critères du Profil ne changent pas. Toast « Tu ne suis plus {poste}. Tes critères du Profil ne changent pas. » avec « Annuler » (le même que dans Envoyées). Retirer un poste ou un lieu partout passe par « Ta recherche ».
- Démo réduite à 3 postes × 2 lieux = 6 recherches. Aucun volet ne s'ouvre avec « Enregistrer » désactivé sans que la personne ait agi.
- Au-delà de 8 : pastille orange (fond #FDF0E2, texte #8A4A16) « {n} recherches · 8 au maximum : retire un poste ou un lieu », bouton désactivé.
- Calcul : une ville comprise dans un canton coché ne compte pas en plus (Lausanne avec Vaud = 1 lieu) ; « Toute la Suisse » remplace tous les autres lieux.

## Feuille « Actions sur une offre » : les lignes en plus de la planche (Kevin, 17.11.2026, 13 h 43)
- On garde les 3 lignes absentes de la première planche ActionsOffre ; la planche est mise à jour.
- « Remettre dans Nouvelles » : seulement si l'offre est gardée ou écartée (plus pour une offre en préparation).
- « C'est une agence de placement » et « Demander à l'assistant » : toujours (quand l'action a un sens : entreprise connue
  et pas déjà marquée agence ; assistant disponible).

## Poids des premiers pas pour les écrans de chargement (Kevin, 17.11.2026, 13 h 54)

- Exception écrite à la règle des limites de poids (issue #797) : la limite `js-bienvenue-etapes` (premiers pas, toutes
  étapes) passe de 119 200 à 119 400 octets (gzip). Montant exact : +200 o, pas plus.
- Raison : les écrans de chargement du §53, validés par Kevin. À la réponse, la barre et les étapes finissent tout de
  suite (0,3 s) et le bloc est retiré à 0,4 s ; au-delà du temps prévu + 50 %, une phrase remplace la barre. L'écart
  restait après compensation dans la PR (marques en CSS, « : fait » en CSS, lancement sans JavaScript).
- Pour la suite : tout autre dépassement de cette limite, ou de n'importe quelle autre, demande une nouvelle décision
  écrite de Kevin. Pas de nouvelle hausse silencieuse.

Précision du 17.11, 16 h : l'exception n'a pas servi. Entre-temps, l'allègement des premiers pas fusionné sur main
(un fichier par étape, page téléphone à part) a ramené la page à environ 108 Ko : avec les écrans de chargement, elle
reste sous 119 200 o. La limite n'a donc pas été relevée et reste à 119 200 o. La règle pour la suite s'applique
toujours.

## Assistant chargé à la demande (Kevin, 17.11.2026, 14 h 01)

- Pour compenser le poids de la PR 1 des langues (docs/147, environ +240 o par page), Kevin choisit une PR à part, avant elle : le bouton flottant de l'Assistant reste dans le socle et s'affiche tout de suite ; le panneau (AssistantPanel) ne se télécharge qu'à la première ouverture (bouton, question posée d'ailleurs, page Assistant du téléphone).
- Poids : environ −10 Ko gzip sur chaque page. Nouvelle page mesurée « assistant » (page Assistant du téléphone, mesure + 5 %) et pire cas « suivi-assistant » (Suivi avec le panneau ouvert), qui garde les limites de Suivi d'avant l'allègement.

## Poids des pages traduites : la page avec son catalogue le plus lourd (Kevin, 17.11.2026, 14 h 17)

Remplace 2026-11-17-1330-poids-catalogues-langues.md (limite propre à chaque catalogue et budget public de 365 Kio).

- Pour chaque page : sa taille, plus ce qu'elle charge hors du français (i18n.ts, son catalogue et le catalogue `commun`), dans la langue la plus lourde. Toutes les langues sont mesurées et on prend le maximum ; la langue n'est jamais fixée en dur, elle peut changer d'une page à l'autre.
- On compare aux limites actuelles des pages. Pas de nouvelle limite.
- En CI, un échec indique la page, la langue et l'écart en octets.
- La description de chaque PR de traduction contient un tableau page / langue la plus lourde / taille / limite / marge (`poids.mjs` l'imprime).
- Une page qui dépasse dans une langue suit la règle d'aujourd'hui : une décision écrite dans docs/decisions/, jamais une hausse silencieuse.

## Premiers pas sur téléphone : taux et lieu (Kevin, 17.11.2026, 14 h 43)

- Taux (question 3 du §60) : un seul choix parmi les 7 valeurs déjà enregistrées, sans migration : « Tous, Dès 50 %,
  Dès 60 %, Dès 70 %, Dès 80 %, Dès 90 %, 100 % ». Le minimum choisi est enregistré tel quel (« Tous » = peu importe).
  Plus de fourchettes « 60 à 80 % ». Mêmes pastilles dans le Profil et le volet « Ta recherche » ; le filtre « Taux
  d'activité » de la liste garde ses 4 valeurs. Remplace la réponse « Tous, Dès 60 %, Dès 80 %, 100 % » donnée juste avant.
- Lieu (question 2) : une ville tapée devient une pastille cochée sous le champ et « Toute la Suisse » se décoche ;
  toucher « Toute la Suisse » efface les villes. Lieu vide = « Toute la Suisse », jamais tiré du CV (§43).

## Premiers pas sur téléphone : CV pas lu et aide du taux (Kevin, 17.11.2026, 15 h 07)

- Question 1 : si le CV n'a pas été lu, la pastille orange « Ton CV n'a pas pu être lu » remplace « Depuis ton CV », même
  forme et même place. Pas de phrase hors pastille. Planche à venir : PremiersPas1PostesSansCV (+ Sombre).
- Question 3 (§64, planche PremiersPas3Taux à jour) : sous-titre « Le taux minimum que tu acceptes. Les offres au-dessus
  restent affichées. » à la place de « Choisis-en un. ».

## E-mails d'une recherche retirée : garder une trace et filtrer (Kevin, 17.11.2026, 15 h 25)

- Une recherche d'alerte supprimée garde sa ligne, marquée retirée (`alert_searches.removed_at`, migration 0091), en pause et cachée de la page. Recréer la même recherche (mêmes mots, même lieu) reprend la ligne.
- À la collecte, une alerte dont le libellé ou l'objet contient les mots d'une recherche retirée ou en pause (« Ne plus suivre »), et ceux d'aucune recherche suivie, reste au journal mais ne donne aucune offre ; elle ne compte ni comme alerte reçue ni comme preuve ORP.
- Un e-mail qu'on ne peut rattacher à aucune recherche est gardé, par prudence.
- Option écartée : ignorer tout e-mail qui ne correspond à aucune recherche active, sans migration (risque d'ignorer à tort un libellé flou).

## Échelle de note unique 50 / 75 / 85 (Kevin, 17.11.2026, 16 h 36)

- Couleur de la note : vert (#17734A) dès 75, « Proche », et 85 et + « Très proche » ; orange (#A8540E, sombre
  #F2A766) de 50 à 74, « À creuser » ; gris en dessous de 50, « Loin » (LISEZMOI §65, planche Système).
- Une seule constante de seuils (`SCORE_SCALE`, frontend/src/format.ts), partagée par le cercle de score, les mots,
  Réglages « M'avertir dès » et le filtre Note. Test aux limites : 49, 50, 74, 75, 84, 85.
- Remplace D5 pour la note : « À creuser » n'est plus en gris chaud. L'orange reste aussi à ce qui demande d'agir.

Précision de Kevin (17.11.2026, 16 h 46) :
- Migration ciblée de « M'avertir dès » (0092) : 50, 75 et 85 ne bougent pas ; toute autre valeur va au niveau le
  plus proche, le plus haut à égalité (70 → 75, 55 → 50, 80 → 85). Nouveau défaut : 75. Pas de message à la
  personne. Compter les valeurs enregistrées avant la migration.
- Bilan › Résultats : tranches « Proches » dès 75, « À creuser » de 50 à 74, « Loin » en dessous de 50, même
  constante (`jobbot.scoring.scale`).
- La recherche employeurs (70) reste hors périmètre : ce seuil n'est affiché qu'en chiffre, jamais avec un mot.

## Réglages : retour sur la ligne d'origine, retour aux réglages, Formule sans limite (Kevin, 17.11.2026, 21 h 05)

Réponses de Kevin aux changements de comportement de l'audit du 17.11 (lot 2, Réglages) :

- Ordinateur : « Retour au compte » (État du service) devient « Retour aux réglages » et mène à la page Réglages (K43).
- Réglages : en quittant une rubrique, on revient sur la ligne d'origine ; le focus clavier est posé sur cette ligne et la position de défilement est restaurée (K39).
- Formule sans limite : afficher « Sans limite » et l'utilisation du mois (ex. « 42 utilisés ce mois »), sans barre de progression (K38, N2).

## Retour d'une candidature et bouton rond flottant (Kevin, 17.11.2026, 21 h 05)

- Téléphone : une candidature ouverte a sa propre adresse (`?candidature=ID`). Le retour du navigateur et le retour de l'app ferment la fiche et ramènent à la liste, à la même position de défilement (audit du 17.11, N25).
- Bouton rond flottant (Candidatures sur téléphone, Assistant sur ordinateur) : il ne se masque pas au défilement. La page a un `scroll-padding-bottom` égal à la hauteur du bouton plus sa marge : un élément qui reçoit le focus ne passe jamais dessous (WCAG 2.4.11), et le dernier élément de la page reste entièrement visible au-dessus du bouton.

## Choix Permis, Disponibilité et Préavis : motif « Radio Group » (Kevin, 17.11.2026, 21 h 47)

- Les choix des feuilles Coordonnées sont dans un `role="radiogroup"` : chaque choix a `role="radio"` et
  `aria-checked`, jamais `aria-pressed` (ARIA APG, motif « Radio Group »). Le `aria-pressed` de la maquette §66 était
  une erreur ; Kevin corrige les deux planches Coordonnées (claire et sombre).
- Clavier : Tab entre dans le groupe sur le choix actif (ou le premier) puis en sort ; les flèches passent d'un choix à
  l'autre et le cochent, Début et Fin vont aux extrémités (FormAnswerSheet.vue, test FormAnswerSheet.test.ts).
- Inchangé : la coche sur le choix actif, et un second appui qui retire le choix (la réponse peut redevenir vide).

## Une offre qui change d'état reste à sa place (Kevin, 17.11.2026, 21 h 50)

- Réponse à Q4 de l'audit du 17.11 (K5) : quand une offre de la liste Offres change d'état (gardée, écartée, remise dans Nouvelles), elle reste à sa place avec son nouvel état (pastille « Gardée » ou « Écartée ») jusqu'à ce qu'on quitte la liste : changement de filtre ou de statut, ou départ de la page.
- Un toast l'accompagne : « Déplacée dans Gardées », avec « Voir » (ouvre la liste Gardées) et « Annuler » (choix de Kevin du 17.11 au soir, carte de décision : « Annuler » est gardé). « Remise dans Nouvelles » a aussi « Voir ». Une offre écartée garde son message actuel, sans « Voir » : elle n'a pas de liste dans Offres.
- Le détail se referme comme avant (§36 du 16.11 sur ordinateur).

## Adresse du registre copiée seulement dans un champ vide (Kevin, 17.11.2026, 22 h 05)

- Quand le registre IDE connaît déjà l'entreprise (cache), « Chercher l'adresse » copie son adresse dans l'offre, seulement si le champ adresse est vide.
- Une adresse saisie par l'utilisateur, ou trouvée ailleurs, n'est jamais écrasée.
- Un test couvre les deux cas : champ vide, adresse copiée ; champ rempli, adresse inchangée.
- Origine : audit du 17.11, K6 (la fiche disait « Adresse trouvée » et restait « Non renseignée »).

## Fichier dans « Refaire la note » et titres d'offres lisibles (Kevin, 17.11.2026, 22 h 49)

- Q1 : « Refaire la note » accepte un fichier : un PDF, un PNG ou un JPG, un seul à la fois. L'usage compte dans la formule.
  - Le PDF est lu par le serveur, sans IA. La capture PNG ou JPG est recopiée par l'IA. L'image n'est pas gardée.
  - Le texte arrive dans le champ. La personne le relit, puis « Refaire la note » enregistre et renote, comme un texte collé.
  - La planche OffreProvisoire dit « PDF ou Word, 10 Mo » : Kevin a choisi PDF, PNG ou JPG. La limite reste 5 Mo, celle du PDF de « Ajouter une offre ».
- Q2 : « Noter maintenant » sur une offre « Pas encore notée » est accepté, mais attend sa planche.
- Q3 : à l'affichage seulement, un titre tout en majuscules passe en casse normale, « | » devient « · », et les sigles connus restent intacts (AWS, DevOps, SRE, CI/CD…). Aucune donnée n'est modifiée.

## Filtre Distance : numéros postaux GeoNames au lieu de swisstopo (Kevin, 18.11.2026)

Remplace la source de la partie « Distance » de 2026-11-18-0847-filtre-contrat-distance.md (swisstopo) :
- Source : les numéros postaux suisses avec coordonnées du dépôt GitHub zauberware/postal-codes-json-xml-csv (données
  GeoNames, licence CC BY 4.0). Une seule copie, commitée dans le dépôt, avec un README : source (URL du dépôt et
  commit exact), date, licence et l'attribution « Données : GeoNames (geonames.org), CC BY 4.0 ».
- L'attribution figure aussi dans « À propos ».
- Aucun appel externe depuis l'application, ni au démarrage ni plus tard. Mise à jour : une commande manuelle
  documentée (`make geonames-maj COMMIT=…`).
- La demande d'accès à swisstopo est annulée (aucun réglage d'environnement n'avait été changé).

Les autres règles de Distance restent : vol d'oiseau, libellé « Distance depuis Renens », choix 15, 30 et 50 km,
« Lieu non précisé » avec son nombre, jamais d'offre exclue en silence, nombre sous chaque choix.

Mise en œuvre (à valider par Kevin dans la PR) :
- La copie vit dans `backend/src/jobbot/data/geonames/` : le dossier `data/` de la racine est ignoré par git (données
  des personnes).
- « Renens » vient des coordonnées de la personne (numéro postal, sinon commune) : le libellé suit la commune saisie.
  Sans commune reconnue, le groupe ne s'affiche pas.
- Un lieu d'annonce n'a un point que s'il est sans ambiguïté : numéro postal connu, ou nom de localité dans un seul
  endroit (le canton cité tranche). « Buchs » sans canton, « Neuchâtel / Berne » ou « Suisse romande » vont dans
  « Lieu non précisé ».
- Choix par défaut « Toutes » (la planche s'ouvre sur 30 km et « Tout effacer » y revient à 50 km) : un défaut en km
  retirerait des offres de la liste de main.

## Nombres des filtres : graisse, ordinateur, choix à 0, Contrat et Distance (Kevin, 18.11.2026, 8 h 32)

Réponses aux trois questions de #851 :

- Le nombre sous un choix est en 12 px, graisse 500, #596070. Figtree est chargée en variable, donc le 500 existe
  (jeton `--weight-medium`). Si ce n'était pas le cas, il faudrait prendre 400. On n'ajoute pas de fichier de police.
- Le panneau Filtres de l'ordinateur montre aussi les nombres, avec le même calcul que le téléphone : les autres
  filtres actifs sont pris en compte, et le choix actif égale « Afficher n offres ». Au-delà de 99 999 : « 100 k+ ».
- Un choix à 0 offre reste visible et sélectionnable. Il est grisé (#596070, fond inchangé), jamais masqué.
- Contrat (plusieurs choix) s'affichera « CDI · 120 », comme Statut. Distance (un seul choix) aura son nombre sous le
  choix, comme Note et Taux.

Ordre choisi le 18.11 à 8 h 42 (issue #468) : le serveur de Contrat d'abord, puis celui de Distance, dans deux PR
séparées.

Précision de Kevin (18.11.2026, 9 h 31, choix a) : sur téléphone, les nombres sous les choix excluent les offres
« Loin » tant que la liste les cache, comme « Afficher n offres ». Règle : le nombre du choix actif égale toujours
celui de « Afficher n offres ». Un test compare les deux, avec et sans offres « Loin ».

Contrôle avec la planche (règle de Kevin du 18.11.2026, 9 h 25 : planche à gauche, app à droite, écarts entourés) :
la feuille Filtres du téléphone s'écartait de la planche sans décision écrite. Elle la reprend dans cette PR : titres
de groupe en capitales 13 px gris (docs/design/regles.md §4), aide en pastille et plus courte (« À quel point l'offre
correspond à ton profil », « Provisoire : notée sur l'extrait de l'alerte »), contour des puces à 1,5 px
`--button-outline`. Le panneau de l'ordinateur garde l'aide longue, comme sa planche.

## Planches de la fiche d'une offre du 18.11 (Kevin, 18.11.2026, 8 h 05)

- Le paquet jobA1_maquettes_2026-11-18.zip remplace celui du 17.11. Son §70 dessine les écrans de la section 6 de l'audit du 17.11.
- K2, planche OffreNonNotee : une offre « Pas encore notée » montre l'anneau pointillé, « Noter maintenant » et la pastille « Environ 10 secondes · compte dans ta formule ». Elle n'apparaît ni sur une offre écartée, ni sur une note impossible, ni quand le profil est vide. La note compte dans la formule ; le coût de l'appel n'est visible que pour Kevin (Q2 du 17.11).
- K6, planches OffreAdresseRecherche, OffreAdresseTrouvee et OffreAdresseNonTrouvee : la recherche d'adresse s'affiche à la place de l'adresse, l'adresse trouvée tient sur deux lignes avec « Trouvée au registre du commerce », une recherche vaine garde « Non renseignée » avec « Pas trouvée au registre ». « Modifier l'adresse » ou « Ajouter l'adresse » est une ligne sous l'adresse.
- K9, planche OffreExpiree : attend la réponse de Kevin sur « Voir des offres proches ».
- Restent sans planche, à ne pas inventer : Alertes reçues (K20, K21), Préparer le rendez-vous (K26, K30), Faire le point (K27), la page Aide.

## « Ton nom sur la feuille » (Kevin, 18.11.2026, 8 h 39 et 8 h 50)

- Une page à part, « Ton nom sur la feuille » (planches FeuilleNom et FeuilleNomSombre, §70), avec trois champs enregistrés dans le compte : le nom ; le conseiller ORP, pré-rempli depuis le rendez-vous s'il est connu ; l'office régional, nouvelle donnée.
- Sous chaque champ : « Enregistrement… » (role="status"), puis « Enregistré » quand on le quitte ; si l'enregistrement échoue, « Pas enregistré · Réessayer », et la saisie reste dans le champ.
- Entrée : la ligne « Ton nom sur la feuille › » dans la carte « La feuille » de « Préparer le rendez-vous » (planche PreparerRendezVous, §71).
- Ordinateur : la case actuelle reste, avec le même retour.
- L'office régional peut être vidé ; ces champs partent avec l'export et la suppression du compte, comme les autres données.

## Accueil téléphone d'après AccueilV2 (Kevin, 17.11.2026 et 18.11.2026, 8 h 44)

- 17.11 : l'Accueil du téléphone est refait d'après AccueilV2 dans une seule PR : §40 (titre écrit à la main, ordre À faire → ORP → Top du jour → offres à trier, barre « Mois ORP », feuille « Top du jour », « N offres à trier »), §54 (feuilles empilées au défilement) et §61 (cercle orange sur « Remettre les justificatifs », les autres tâches gardent leur numéro). La colonne « offre ouverte » suit dans une PR serveur à part.
- 18.11, 8 h 44 : visuels validés sur les captures côte à côte, à l'exception des notes mal alignées (corrigé : la règle globale `.close` décalait de 8 px les notes « Proche »).
- Écarts gardés et montrés à Kevin : « Préparer 2 candidatures · 2 offres gardées attendent leur lettre » (texte de l'ordinateur) au lieu de « Envoyer · Lettres et CV déjà prêts » ; les relances restent dans « À faire » (fonction de main gardée) ; l'anneau de note garde ses graduations (composant commun) ; un jour sans retard reprend le titre de l'ordinateur (« 1 candidature à envoyer. ») ; « Pas encore vues » = pas encore triées jusqu'à la colonne « offre ouverte ».
- « Top du jour » : jusqu'à 3 offres notées 75 et plus parmi les offres à trier, gardées ou en préparation (jamais envoyées) ; ces offres ne sont jamais dans « N offres à trier ».
- Après le tri du jour, la feuille « N offres à trier » disparaît (aucune offre n'est plus « à trier ») ; les meilleures restent visibles dans « Top du jour ». Avant, les cartes « Offres » restaient après le tri : à Kevin de dire s'il veut une feuille pour ce cas, aucune planche ne le dessine.
- « Relire ton CV » devient une ligne numérotée comme les autres (verbe « Relire », « ton CV ») ; l'ancienne icône document disparaît, la planche n'en dessine pas.

## Filtres Contrat et Distance : les règles (Kevin, 18.11.2026, 8 h 47)

Issue #468, choix A : Contrat d'abord, puis Distance, une PR chacun. La limite de 4 PR ouvertes s'applique.

Contrat :
- Une catégorie par offre : CDI, CDD, Stage, Temporaire ou Non précisé. Ni Apprentissage ni Autre.
- Pas de devinette : si l'annonce ne le dit pas clairement, l'offre est « Non précisé ».
- Une migration ajoute la catégorie et classe les offres existantes.
- Une facette donne les nombres, comme Statut : « CDI · 120 ». « Non précisé » apparaît aussi, avec son nombre.
- Un choix à 0 reste visible, grisé et sélectionnable.

Distance :
- Une table des communes tirée de la liste officielle des localités de swisstopo (open data, avec coordonnées). On
  l'importe une seule fois, sans appel à un service externe.
- La distance se mesure à vol d'oiseau depuis la commune de Kevin (Renens), avec `max_km`. Libellé : « Distance
  depuis Renens », comme la maquette.
- Une offre sans lieu reconnu va dans le choix « Lieu non précisé », avec son nombre. Elle n'est jamais exclue en
  silence.
- Un nombre sous chaque choix, comme Note et Taux.

Tests : un filtre sur une valeur inconnue ne doit jamais faire disparaître d'offres sans le dire.

## Contrôle visuel avant toute PR d'interface (Kevin, 18.11.2026, 9 h 25)

Trop de bugs d'affichage arrivaient jusqu'à Kevin (dernier en date : les pastilles qui débordent dans Envoyées). Une PR qui touche l'interface n'est prête que si ces quatre points sont faits.

1. Règle permanente (CLAUDE.md, section Interface) : partir de la planche de la maquette (dossier maquettes/ du zip), jamais d'un composant existant qui « ressemble » ; ne jamais livrer un écran sans l'avoir vu en capture ; une information n'apparaît qu'une fois par carte.
2. Captures obligatoires avant d'ouvrir la PR : Playwright, chaque écran touché, en 390×844 et 1440×900, en clair et en sombre ; pour chaque écran, une image côte à côte, planche à gauche, app à droite, dans la description de la PR, écarts entourés en rouge ; un écart volontaire dit pourquoi.
3. Test automatique de l'affichage, qui fait échouer la CI : toHaveScreenshot sur Accueil, Candidatures (Offres, Envoyées, Rendez-vous), fiche d'une offre, Bilan, Réglages, Profil, téléphone et ordinateur, clair et sombre ; et un script de contrôle sur ces écrans qui échoue si : (a) un élément dépasse de sa carte ou de l'écran, ou un texte est coupé sans « … » ; (b) une pastille fait plus de 32 px de haut, ou un élément s'étire (align-self: stretch non voulu) ; (c) le même texte d'état apparaît deux fois dans une carte ; (d) une police autre que Figtree apparaît ; (e) un contraste de texte est sous 4,5:1 (3:1 dès 18 px) ; (f) une zone cliquable fait moins de 24×24 px ; (g) un bouton ou un lien n'a pas d'action, ou une icône cliquable n'a pas de nom ; (h) un texte noir sur fond sombre, ou un fond blanc en mode sombre. Ce test arrive dans une PR à part, avant toute autre PR d'interface.
4. Avant d'écrire « prêt à relire », relire ses captures et répondre dans la PR : « J'ai comparé chaque écran à sa planche : oui / non, écarts : … ».

## Détail d'une candidature envoyée sur téléphone (Kevin, 18.11.2026, 9 h 26)

Suivre la planche EnvoyeeDetail (+Sombre) :

- Plus de carte « Pour l'ORP » (titre « Pour l'ORP » et lien « Pour l'ORP › » : le même texte deux fois). L'état ORP va dans la carte du haut, sur la ligne d'état : déclarée, « ✓ Déclarée à l'ORP » en vert #17734A ; pas encore déclarée, « À déclarer à l'ORP › », lien vers la déclaration du mois, en bleu #1A3496.
- Historique : titre en casse normale « Historique » (§67), ligne repliable avec résumé (« 3 étapes · dernière le 31 oct., déclarée à l'ORP ») et chevron ; le détail des étapes s'ouvre au toucher (aria-expanded).
- « Ce que tu as envoyé / Trouver un contact » : une seule carte, lignes séparées par un trait 1 px #EFECE5, pas de bloc arrondi à l'intérieur (jamais de carte dans une carte).

## Réglages, Rythme et pause (§70, Kevin, 18.11.2026, 9 h 39)

- « Dès qu'elles arrivent » est le premier choix de la feuille « Heure du message » ; quand il est choisi, il s'affiche comme valeur de la ligne.
- Sur ordinateur, les champs Du / Jusqu'au restent en attendant la planche ordinateur, qui reprendra le même calendrier à plage unique dans une fenêtre accrochée à la ligne.
- La pause n'est enregistrée qu'au toucher d'« Enregistrer », sur téléphone comme sur ordinateur.
- La section « Extension du navigateur » de la planche Reglages viendra plus tard, dans une autre PR.

## Accueil téléphone : une tâche bloquante ou en retard a un rond orange, pas de numéro (Kevin, 18.11.2026, 10 h 15)

- Écart 1 de la #858 : la version de la PR est gardée. Après le tri du jour, seulement « Top du jour » (75 et plus), en liste, comme AccueilV2. Le carrousel « Offres » de main disparaît.
- Écart 2 de la #858 : une tâche bloquante ou en retard n'a pas de numéro. Elle a un rond orange vide (#B4631F, en sombre la couleur pêche), comme « Remettre les justificatifs » dans AccueilV2. « Relire ton CV » a donc ce rond, puis 2, 3, 4… pour les autres tâches. Son sous-titre reste en orange, « · 30 secondes » inclus.
- Ordinateur (même règle, planche AujourdhuiOrdinateurV2, qui dessine le rond pour les justificatifs) : « Relire ton CV » perd son « 1 » sur fond orange et prend le même rond vide de 26 px, aligné au pixel avec le cercle à cocher des justificatifs.

## Offres : pas de compteur au-dessus de la liste ; bandeau « Annuler » au-dessus du bouton central (Kevin, 18.11.2026, 10 h 48)

- Point 6 : « 8 offres » au-dessus de la liste (ordinateur) est retiré. Remplace la décision du 15.11 sur ce compteur. Les nombres restent sur les groupes et dans « Afficher n offres ».
- Point 7 : sur téléphone, le bandeau « Annuler » se place au-dessus de la barre du bas et du bouton central, 8 px au-dessus du bouton, sans jamais le couvrir. Précise §10.8 (12 px au-dessus de la barre), qui faisait recouvrir le haut du bouton.
- Ordinateur (planche CandidaturesOrdinateurEcartee, appliquée dans la même PR) : le bandeau en bas à gauche, aligné sur le contenu, 400 × 56, couleurs inversées en sombre.

## Conformité de Candidatures à la maquette, réponses à l'audit (Kevin, 18.11.2026, 10 h 48)

Réponses de Kevin au rapport `docs/conformite.md` (PR #867) :

- Les quatre écrans « à refaire » de Candidatures (liste des Envoyées, filtres des Envoyées, détail d'une candidature, liste des Rendez-vous) sont refaits d'après leur planche, une PR par écran, avec les captures planche | app.
- « J'ai contacté quelqu'un » : « Rôle » et « Comment » gardent les listes de choix de l'app, avec un choix « Autre » qui ouvre un champ libre. Kevin met la planche à jour.
- Ordinateur : la candidature ouverte reste épinglée en bas de la liste, comme sur la planche CandidaturesOrdinateurEpinglee.
- Rendez-vous sur ordinateur avec un rendez-vous ouvert : la planche arrive. Cet état ne s'invente pas en attendant.
- Écarts communs du téléphone : suivre la planche. Pas de pastille de nombre sur l'onglet Candidatures, icône en courbe montante pour Bilan, rien de visible à travers l'encoche de la barre du bas.
- Captures : animations désactivées (prefers-reduced-motion ou animation: none). Dans les PR, les captures peuvent être en liens.

## Fiche d'une offre : les quatre écrans à refaire d'après les planches (Kevin, 18.11.2026, 10 h 48)

- Feu vert pour refaire les quatre écrans « à refaire » de l'audit de conformité du 18.11 (n° 23 Offre, 26 OffreNonNotee, 28 OffreExpiree, 29 OffreAdresseTrouvee), en partant des planches Offre et OffreSombre : grille Taux · Contrat · Télétravail, passages surlignés, « Autres offres chez … ».
- Une PR par écran quand ce n'est pas lié à une autre PR ; ici deux PR, parce que les quatre écrans touchent le même fichier : les planches du 18.11 (n° 26, 28, 29, avec la carte « L'entreprise » et « Site de l'entreprise »), puis l'écran Offre (n° 23).
- Les passages surlignés sont les compétences des points forts de la note (« Kubernetes : … ») trouvées dans le résumé. « Autres offres chez … » lit les offres de la même entreprise avec la recherche existante ; rien de nouveau côté serveur.
- Les captures restent en liens dans la PR ; Kevin les glisse dans le texte s'il veut les voir.

## Ligne d'état ORP à trois états dans le détail d'une envoyée (Kevin, 18.11.2026, 10 h 48)

Le bandeau « Il manque … / Compléter » quitte le détail d'une envoyée. La ligne ORP de la carte du haut (la ligne d'état de l'en-tête) a trois états :

- « ✓ Déclarée à l'ORP » en vert, si la déclaration est faite et complète ;
- « À déclarer à l'ORP › » en bleu, avec un lien vers la fiche ORP de la candidature ;
- « À compléter pour l'ORP › » en orange, si la déclaration manque d'informations, avec un lien vers la même fiche.

L'orange est celui de la maquette : #B4631F en clair, #F2B98E en sombre, le même orange partout (Kevin, 18.11.2026, 14 h 38, après qu'on lui a proposé #8A4A16). En clair, #B4631F n'atteint que 4,43:1 sur la carte blanche (mesuré par le script de contrôle), sous le minimum de 4,5:1 de la règle e du test d'affichage : c'est un écart connu et voulu, noté dans frontend/e2e/ecarts-connus.json avec cette décision comme raison.

Même correction sur ordinateur : la carte « Pour l'ORP » disparaît, et la ligne d'état ORP va dans l'en-tête du détail.

## Pause sur ordinateur : fenêtre centrée (§71, Kevin, 18.11.2026)

- La planche ReglagesOrdinateurPause (§71, zip du 18.11) remplace les champs Du / Jusqu'au de la carte « Une pause » : un bouton ouvre une fenêtre centrée de 760 px avec le même calendrier de plage que le téléphone, deux mois côte à côte.
- Rien n'est enregistré avant « Enregistrer » ; « Effacer » puis « Enregistrer » retire la pause. « Terminer la pause » reste sur la carte.
- Ceci remplace le point « les champs Du / Jusqu'au restent » de la décision de 9 h 39.

## Aujourd'hui ordinateur : « 1 candidature à envoyer » écrit à la main, sans point final (Kevin, 18.11.2026, 10 h 48)

- Sur ordinateur, le titre d'un jour de rythme s'écrit comme ses variantes (« tes offres arrivent bientôt », « la suite est en plus ») : une seule ligne manuscrite, même style, sans point final. Pluriel : « 2 candidatures à envoyer ».
- Le téléphone ne change pas.

## Poids de la fiche d'une offre : blocs chargés à part, mesurés un à un (Kevin, 18.11.2026, 13 h 37)

- « Autres offres chez … » (planche Offre) et la feuille de la compatibilité se chargent à part de Candidatures.
- Chaque bloc est mesuré avec la page, sous les limites de Candidatures (175 500 o en JS, 72 500 o en CSS) : pages candidatures-autres-offres et candidatures-compatibilite de frontend/scripts/poids.mjs. Aucune limite n'est relevée.
- Les deux blocs ouverts ensemble dépassent la limite de la page (176 727 o mesurés le 18.11) : accepté, parce que la page s'ouvre plus légère et que le surplus ne se charge qu'après un geste sur la fiche.

## Statuts des Envoyées et statut « Réponse reçue » (Kevin, 18.11.2026, 13 h 38 et 13 h 39)

- Les filtres des Envoyées sont : Toutes, À relancer, Envoyée, Réponse reçue, Entretien, Refusée.
- « Envoyée » regroupe les candidatures restées sans réponse de l'employeur (en attente, relancées, sans réponse).
- « Réponse reçue » est un nouveau statut de candidature (`reponse`) : l'employeur a répondu, sans entretien ni refus. Il se choisit à la main dans le menu de statut. Migration 0095.
- Pas de filtre « Vue » : l'app ne sait pas si l'employeur a ouvert la candidature, et un suivi d'ouverture n'est pas voulu.
- Onglet Rendez-vous : pas de bouton Filtres, seulement les groupes « À venir » et « Passés ». Kevin retire le bouton de la planche.

## Texte d'une offre sur téléphone : « Coller » d'abord, puis « Importer une capture ou un PDF », pas de raccourci iPhone (Kevin, 18.11.2026, 14 h 13)

Fil « Simplifier l'ajout du texte d'une offre ». Options proposées : A (captures lues par l'IA), B (raccourci iPhone
depuis Safari), C (bouton « Coller »). Kevin choisit **C puis A, pas B**.

- **« Coller » en premier** : le bouton qui ouvre le collage (« Coller le texte de l'annonce » sur téléphone,
  « Pas de lien ? Colle le texte » sur ordinateur) lit le presse-papiers (`navigator.clipboard.readText`), avec la
  demande d'autorisation du système. Le texte copié arrive dans la fenêtre de collage existante, à vérifier avant
  « Refaire la note ». Si l'accès est refusé (ou le presse-papiers vide, ou un simple lien) : la fenêtre s'ouvre vide,
  et on colle à la main. Un texte déjà commencé n'est jamais remplacé. Aucun élément ajouté : les libellés et la
  fenêtre restent ceux de la planche OffreProvisoire (paquet du 16.11).
- **Ensuite « Importer une capture ou un PDF »** : PNG, JPG ou PDF, un fichier à la fois, compté dans la formule
  (comme Q1). Le menu « + » de la planche OffreProvisoire (« Importer le PDF de l'annonce », « Importer une capture
  d'écran ») sert de dessin. PR à part.
- **Pas de raccourci iPhone.**

## Alertes : « J'ai créé l'alerte » ne suffit plus, il faut un e-mail du site (Kevin, 18.11.2026, 15 h 13)

- Constat de Kevin (compte factice d'infirmier, 18.11) : l'alerte jobup s'affichait « Active · en attente du premier envoi » et l'étape « Ta première alerte est créée » était cochée, alors que l'alerte n'avait jamais été créée sur jobup. Le bouton « J'ai créé l'alerte » suffisait à tout cocher.
- Règle : une alerte n'est active qu'avec un e-mail du site arrivé dans la boîte jobA1 du compte (code de vérification, message ou alerte), au plus un jour avant la déclaration. Sinon, elle est « À confirmer », dans la famille « À confirmer » de la planche AlertesTel (et AlertesOrdinateur), avec « Coller le code » pour jobup, qui ouvre le panneau du site où le code s'affiche.
- Premiers pas : l'étape 3 n'est faite qu'avec cette preuve, ou une alerte reçue. Remplace la règle du 14.11 (« J'ai créé l'alerte » ou reçue). La fonction de l'exploitant `first_steps_progress` suit (migration 0094).
- Rappel : 24 h après la déclaration sans alerte reçue, « Vérifier 1 alerte » sur Aujourd'hui, que l'alerte soit à confirmer ou non.
- Le reste du plan de Kevin du 18.11 (bouton unique « Créer ma première alerte », parcours en 3 étapes hors des premiers pas, valeurs à copier, une action par état, bandeau au premier e-mail, rappel « Vérifier mon filtre Gmail ») vient dans une PR à part.

## « Ajouter une offre » : « Coller » et « Capture ou PDF » dans la barre du champ, téléphone et ordinateur (Kevin, 18.11.2026, 14 h 38, corrigé à 15 h 21)

§72 du LISEZMOI (paquet jobA1_maquettes_2026-11-18), planche AjouterOffreTel, corrigée par §72d (15 h 20) et la
réponse de 15 h 21 :

- Pas de boutons tonals au-dessus du champ. « Coller » et « Capture ou PDF » vont dans la barre du bas du champ, à
  gauche de la flèche d'envoi : boutons texte bleus (#1A3496), 44 px de haut, sans fond, icône + texte. Le + est retiré.
- Indication du champ : « Lien ou texte de l'annonce ». Pas de phrase d'intro. Pastille « Capture ou PDF : compte
  dans ta formule ».
- Ordinateur : « Capture ou PDF » remplace « Importer le PDF », même libellé et même place que sur téléphone. Même
  contenu partout, seule la taille change.
- « Coller » lit le presse-papiers sur ce toucher, avec la demande d'autorisation du système ; refusé : le curseur va
  dans le champ, où l'on colle à la main (décision du 18.11, 14 h 13).
- « Capture ou PDF » suit la règle de « Refaire la note » (Q1 du 17.11, #873) : PDF lu sans IA, capture PNG ou JPG
  recopiée par l'IA, un fichier, 5 Mo au plus, 20 par heure, formule épuisée = capture refusée avant tout appel.
  Route `POST /api/offers/manual/file`.

## « J'ai contacté quelqu'un » : Rôle et Comment en pastilles (Kevin, 18.11.2026, 14 h 38, §72)

- « Son rôle · facultatif » : Recrutement, Responsable du poste, Équipe, Autre. « Comment » : LinkedIn, E-mail, Téléphone, En personne, Autre.
- Ce sont des pastilles `role="radio"` dans un `role="radiogroup"`, avec `aria-checked` et une hauteur d'au moins 44 px. Cliquer de nouveau sur la pastille choisie la désélectionne.
- « Autre » ouvre un champ « Précise ». Son texte est gardé dans la note du contact (« Rôle : … », « Moyen : … »).
- « En personne » est un nouveau moyen de contact (`in_person`). La colonne n'a pas de contrainte : aucune migration n'est nécessaire.
- Cette décision remplace le point 2 du 18.11 à 10 h 48 (listes de choix de l'app, avec « Autre » et un champ libre).
- 16 h 20 : « Ancien de ton école » est retiré des choix, validé par Kevin ; ce cas passe par « Autre ». La phrase sous le titre de la fenêtre (« jobA1 le note dans l'historique… ») est retirée (§72g).

## « Faire le point » en page entière sur téléphone (Kevin, 18.11.2026, 14 h 38)

- La planche FairePoint (et FairePointSombre) devient une page : `/entretien/<candidature>/faire-le-point`, avec une nouvelle route serveur et une migration (0096).
- Trois réponses, liées à l'entretien : « Comment ça s'est passé ? » (Bien, Moyen, Pas bien, obligatoire), « La suite » (J'attends une réponse, Un 2e entretien est prévu, On m'a dit non) et « Tes notes ».
- La date de relance est calculée, pas saisie : le jour de l'entretien plus 7 jours (planche : entretien le 12 nov., relance le 19). Elle ne s'affiche qu'avec « J'attends une réponse » et va dans l'agenda comme les autres suites.
- Données privées : rangées dans `interviews`, cloisonnées par compte, comprises dans l'export et effacées avec le compte.
- La note sur 5 du formulaire complet devient facultative : on n'en invente pas une à partir du ressenti. Le formulaire complet reste pour « Voir le retour » et « Ajouter un autre entretien », et sur ordinateur, qui n'a pas de planche.

## Pause sur ordinateur : flèches de mois (Kevin, 18.11.2026, 14 h 38)

- Sur ordinateur, la fenêtre de la pause montre deux mois et des flèches « < » et « > » de 44 × 44 px (« Mois précédent » / « Mois suivant ») de chaque côté des deux noms de mois, sans défilement.
- Sur téléphone, les mois défilent verticalement, comme sur la planche ReglagesRythmePause.
- La planche ReglagesOrdinateurPause sera mise à jour en ce sens.

## Rendez-vous sur téléphone sans bouton Filtres (Kevin, 18.11.2026, 14 h 38, §72)

- L'onglet Rendez-vous n'a pas de bouton Filtres. Les rendez-vous sont seulement regroupés en « À venir » et « Passés ».
- La place du bouton (44 px) reste à droite de l'en-tête pour l'alignement du titre. « Alertes » est ainsi au même endroit sur les trois onglets (planches RendezVous et RendezVousPreparer, clair et sombre).

## Filtre Distance : « Toutes » par défaut (Kevin, 18.11.2026, 14 h 39)

Le groupe « Distance depuis Renens » s'ouvre sur « Toutes », et « Tout effacer » y revient. La planche, qui s'ouvre
sur 30 km et revient à 50 km, sera corrigée. Raison : un défaut en km retirerait des offres de la liste de main.

## « Noter maintenant » en ligne lien (Kevin, 18.11.2026, 15 h 20, §72e)

- Un seul bouton plein par écran. Sur OffreNonNotee, « Noter maintenant » devient une ligne lien avec chevron, comme « Voir la compatibilité » : pleine largeur sous un trait, texte bleu gras, chevron à droite, en bas de la carte de la note.
- La pastille « Environ 10 secondes · compte dans ta formule » reste dans la carte, au-dessus de la ligne.
- Même ligne sur ordinateur, dans le panneau de droite.
- Règle générale du même message : on comprend l'écran en 3 secondes, aucune phrase qui répète le titre ou l'image, aucun texte que la planche n'a pas.

## Un seul bouton plein par écran : tonals pâles en contour (§72f, Kevin, 18.11.2026)

- Les boutons tonals pâles (#E8ECFB) passent en contour : 1,5 px #2445C2, fond blanc, texte #1A3496 ; en sombre #7D95FF, #221E1A, #AEBDFF. Concerne « Lancer » (ReglagesOutils) et « Copier le code » (OnboardingAlerteCodeRecu).
- Les boutons à contour existants (CandidaturesVide, CandidaturesVideAlertes, BilanFormations, OrpFiche) restent tels quels.

## Filtres : plus de phrase d'aide sous la note ni sous le type de note (Kevin, 18.11.2026, 16 h 20, §72g)

Sur téléphone et sur ordinateur, en clair et en sombre, on retire « À quel point l'offre correspond à ton profil »
(sous « Note minimale, sur 100 ») et « Provisoire : notée sur l'extrait de l'alerte » (sous « Type de note »).
Règle générale du même message : on comprend l'écran en 3 secondes, un seul bouton plein, aucune phrase qui répète
le titre ou l'image ; un texte que la planche n'a pas se retire. Le switch « Télétravail possible » reste en place
(filtres en direct, pas de bouton « Appliquer »).

## Textes retirés partout, §72g (Kevin, 18.11.2026, 16 h 20)

Règle pour toutes les PR : on comprend l'écran en 3 secondes, il n'y a qu'un seul bouton plein, et aucune phrase ne répète le titre ou l'image. Un texte que la planche n'a pas est retiré.

Ces textes sont retirés au téléphone et à l'ordinateur, en clair comme en sombre :
- Alertes : les pastilles « Ouvre l'alerte pour la confirmer sur Indeed », « Les offres arrivent dans « Nouvelles » » et « Pas encore créée sur le site ».
- Filtres : « À quel point l'offre correspond à ton profil » et « Provisoire : notée sur l'extrait de l'alerte ».
- Alertes reçues : « Les plus récentes d'abord ».
- FeuilleNom : « Tout est enregistré dès que tu quittes un champ ».
- OrpFiche : « Elle passe dans « Recherches du mois » ».
- CandidaturesVideAlertes : la phrase « jobA1 récupère les nouvelles offres… ».
- « J'ai contacté quelqu'un » : la phrase sous le titre.
- Onboarding alerte : le paragraphe devient « Une alerte jobup, et tes offres arrivent toutes seules. Environ 2 minutes. »

## Un seul lien vers l'annonce sur l'écran Offre, option B (Kevin, 19.11.2026, 10 h 57, §72l)

- « Voir l'annonce complète » déplie le texte complet sur place, avec un chevron bas à la place de ↗. Une fois le texte déplié, le lien devient « Masquer l'annonce », avec un chevron haut.
- Menu ⋯ (planches ActionsOffre et ActionsOffreGardee) : une nouvelle ligne « Ouvrir l'annonce sur le site », icône ↗, juste avant « Partager ». Elle ouvre le site d'origine dans un nouvel onglet.
- « Voir l'annonce sur jobs.ch » (ou une autre source) disparaît de la fiche.
- Exception : l'offre provisoire dont le texte n'est pas lu (planche OffreProvisoire, Indeed illisible) garde « Voir l'annonce sur Indeed ».
- Raison : une action = un lien. Deux liens dans « Le poste » font hésiter.
- Planches mises à jour (§72l) : Offre, OffreAgence, OffreEcartee, OffreCompatibilite, ActionsOffre, ActionsOffreGardee, en clair et en sombre.

## Mouvement des éléments : entrées et sorties douces dans toute l'app (Kevin, 19.11.2026, 11 h 15)

- Changer de page reste instantané, sans transition entre les routes. Seuls les éléments à l'intérieur d'une page s'animent (illustration, titre, cartes, boutons, pastilles, feuilles, menus ⋯, toasts, panneaux ordinateur, cartes de tri).
- Entrée : opacité 0 → 1 et translateY 8 px → 0, 320 ms, cubic-bezier(0.05, 0.7, 0.1, 1). Cascade de 40 ms entre deux éléments, sur les 5 premiers éléments visibles au plus ; les suivants entrent avec le 5e.
- Sortie : opacité 1 → 0 et translateY 0 → 4 px, 180 ms, cubic-bezier(0.3, 0, 0.8, 0.15).
- Feuilles et îlots : translateY 24 px → 0 et opacité, 300 ms, courbe d'entrée ; fond assombri en fondu de 200 ms ; sortie en 200 ms, courbe de sortie.
- Changement d'étape dans une page : la barre glisse en 300 ms, cubic-bezier(0.2, 0, 0, 1) ; l'ancien contenu sort en 150 ms, puis le nouveau entre en 320 ms, jamais les deux à la fois.
- Chargement : un élément qui attend ses données entre quand elles sont là ; avant, un squelette à sa taille finale, sans décalage de mise en page.
- Technique : seulement opacity et transform ; variables partagées --motion-enter, --motion-exit, --motion-stagger (frontend/src/motion.css) ; rien ne bloque un clic.
- Mouvement réduit (prefers-reduced-motion) : fondu d'opacité seul, 150 ms, sans déplacement ni cascade (WCAG 2.3.3). Remplace, pour ces entrées et sorties, « tout mouvement s'arrête » de docs/regles-ui-ergonomie.md §6.
- Ne s'animent pas : le texte tapé, les champs, les listes longues.
- Ordre de travail : une PR « motion tokens », puis une PR par zone, en commençant par les premiers pas (CV, Ce que tu cherches, Alerte et ses états de code, Trier), téléphone et ordinateur.

## Écriture de la lettre sur téléphone : sous-ligne et étapes vraies (Kevin, 19.11.2026)

- Planche ChargementLettre (+ Sombre) : pas de carte, pas d'en-tête « Lettre de motivation · Moderne · Changer »
  pendant l'écriture (le modèle se change une fois la lettre prête), tout posé sur le fond de la page à 36 px du bord ;
  logo, titre manuscrit sur deux lignes, barre, étapes.
- Sous l'étape « Lettre » en cours : « D'après ton CV et l'annonce ». On n'affiche jamais un texte qu'on ne connaît pas
  encore (« Ton exemple Nagra en avant » de la planche n'est connu qu'une fois la lettre écrite).
- « CV adapté » n'apparaît que si le CV s'adapte dans le même passage, et n'est coché que lorsque le CV est prêt.
- 19.11, 13 h 07 : pendant l'écriture, la tête de page (retour, « Ma candidature », l'offre, les onglets) et le bouton
  « Rédaction… » disparaissent aussi, comme sur la planche ; ils reviennent quand la lettre est prête.

## Faire le point sur ordinateur (Kevin, 19.11.2026, 12 h 32)

Planches FairePointOrdinateur et FairePointOrdinateurSombre (§72m et §72n du 19.11). Plan annoncé dans le fil « Corriger l'affichage du retour d'entretien » et accepté, avec ces précisions :

- Rendez-vous sur ordinateur, « À noter » : aussi les entretiens passés dont le point n'est pas fait, avec la tuile orange.
- Un clic ouvre « Faire le point » dans le panneau de droite (ressenti, suite, pastille de relance, notes, « Enregistrer »). Même enregistrement que le téléphone : pas de migration, pas d'IA. Adresse : `?rdv=point-<candidature>`.
- Sur ordinateur, tous les « Faire le point » (panneau Envoyées, tâche d'Aujourd'hui, lien de la notification) mènent là, plus à la fenêtre centrée.
- « Voir le retour » ouvre le même panneau, prérempli et modifiable ; « Enregistrer » met à jour (`?rdv=retour-<retour>`). « Ajouter un autre entretien » garde la fenêtre complète en attendant sa planche.
- Une fois enregistré, l'entretien passe dans « Passés » (et reste dans Envoyées) : tuile grise comme les autres rendez-vous passés, sous-titre « Point fait · Bien », « Moyen » ou « Pas bien », un clic rouvre le panneau prérempli. Raison : l'onglet Rendez-vous garde tout l'historique, on retrouve un entretien au même endroit avant et après le point.

## Ajouter un entretien (§72p) : panneau ordinateur, deux entretiens séparés (Kevin, 19.11.2026, 12 h 58)

- Planche AjouterEntretienOrdinateur (+Sombre) : la fenêtre centrée disparaît sur ordinateur ; « Ajouter un entretien » s'ouvre dans le panneau de droite de Rendez-vous, comme Faire le point. Champs : « Quel entretien ? » (1er, 2e, Final), Date, Heure, « Lieu ou lien visio », bouton « Ajouter ».
- Plan et migration acceptés : nouvelle colonne « tour » (1er / 2e / Final), facultative ; aucune donnée existante modifiée. Les champs masqués restent en base, sans affichage.
- « Ajouter un autre entretien » : toujours visible, pas seulement après le point.
- Les deux entretiens sont deux éléments séparés. Ajouter le 2e ne retire jamais le 1er de « À noter » ; le 1er quitte « À noter » seulement quand son point est fait. Le nouvel entretien va dans « À venir », puis dans « À noter » quand sa date est passée.
- Raison : on ajoute souvent le 2e entretien au téléphone, avant d'avoir fait le point du 1er.
- Téléphone (Kevin, 30.11.2026, 16 h 21) : pas besoin de planche. Le contenu du panneau d'ordinateur va dans une feuille îlot (8 px des bords, rayon 28, X rond) : Quel entretien ? (1er / 2e / Final), Date + Heure, Lieu ou lien visio, « Ajouter » en plein. Le bouton « Ajouter un autre entretien » reste toujours visible.

## Barre du bas du téléphone, la même partout (Kevin, 19.11.2026, 12 h 58)

D'après la barre de la planche Offre, pour toutes les barres du bas d'action du téléphone (composant `BottomBar`) :
- Une seule ligne, padding 12 px 16 px, plus la zone de sécurité du bas.
- Fond = couleur de la page (#F7F5F0, sombre #171411), trait de 1 px en haut (#E5E2D9, sombre #3A342D).
- À gauche, au plus une action secondaire : bouton à contour, 48 px de haut, largeur au texte.
- À droite, l'action principale : bouton plein, 48 px de haut, qui prend le reste de la largeur (flex: 1), écart de 10 px.
- Précision du 19.11, 13 h 54 : l'écart passe à 12 px, comme la planche Offre (10 px sortait de la grille de 4 et
  audit-grille le refusait).
- Plus de lien texte centré sous le bouton principal, ni d'espace vide en dessous.
- Premier écran : Ma candidature › Postuler (« J'ai déjà postulé » + « Ouvrir l'annonce ↗ »).

## Rendez-vous sur téléphone : les entretiens dans « À noter », le badge compte tout (Kevin, 19.11.2026, 12 h 58)

- Planche RendezVous (+Sombre), §72u du 19.11 : « À noter » contient les rendez-vous ORP passés sans rien de noté et les entretiens passés sans point fait. Tuile orange, pastille « À noter », « Entretien · {entreprise} · {date} » ; toute la carte ouvre la page Faire le point.
- Le badge de l'onglet Rendez-vous compte tout ce qui est dans « À noter » (ORP et entretiens), même règle sur téléphone et sur ordinateur.
- Un entretien est à noter s'il a eu lieu un jour passé, depuis 14 jours au plus, et que son point n'est pas fait.

## Panneau « Adapté pour cette offre » : annuler le Profil, titre d'une expérience (Kevin, 19.11.2026, 12 h 59)

- « Annuler ce changement » existe aussi sur Profil. Le brouillon du CV garde le résumé de la version de départ (`origin_summary`, sans migration) : « Avant » cite l'ancien texte, « Annuler » le remet. Sans résumé de départ (première version), « Annuler » retire le résumé du CV adapté.
- Une expérience déplacée a pour titre « Expérience chez <entreprise> », l'entreprise tirée du titre du bloc ; « Expériences » si on ne la trouve pas.

## Tes droits (§72r, §72t, §72v) : décisions de Kevin du 19.11.2026

- Page « Tes droits » dans Compte › Mon parcours (première ligne, balance orange, « {n} jours restants ») et dans le
  menu du compte sur ordinateur. Puce « Mes droits au chômage » dans l'Assistant.
- Le contenu juridique vit seulement dans docs/droits/regles.md, avec une source et une date de vérification par
  règle. Un chiffre qui manque s'affiche « À compléter » et mène à Ta situation ; jamais de chiffre deviné.
- Ta situation est gardée dans le compte, jamais envoyée à l'IA : l'Assistant écrit `{{clé}}`, le serveur met le
  chiffre à l'affichage. Taux de 80 % avec enfants à charge ou un gain assuré jusqu'à 3 797 francs, sinon 70 %.
  Vacances : disponibles = acquises moins prises ; sans les jours pris, « {n} jours acquis ».
- 55 ans et plus : signaler un droit possible à plus d'indemnités près de l'âge AVS et renvoyer à l'ORP, sans calcul.
  Rente AI de 40 % et plus : seulement dans les règles de l'Assistant.
- « Jusqu'au » devient « Fin estimée » partout ; aide « La date exacte est sur la décision de ta caisse ». Vacances
  annoncées « 14 jours avant » partout. Opposition : « Par écrit et signée, dans les 30 jours ».
- Ordinateur (13 h 07) : Ta situation et les détails s'ouvrent dans l'îlot à droite, la page reste derrière.
- Actions des détails (13 h 13), sans nouvelle planche : vacances, formation et arrêt ouvrent la feuille « Message
  prêt » (destinataire : le conseiller du profil, sinon « ta conseillère ou ton conseiller » ; champs à compléter
  surlignés ; « Copier » plein). « Préparer ma lettre » : brouillon d'opposition, « Copier », « Télécharger en PDF »
  créé sur l'appareil, pastille « À signer, dans les 30 jours ». « Déclarer un gain » : le formulaire IPA sur Job-Room,
  vérifié dans docs/droits avec sa source (art. 29 al. 2 OACI). « Ajouter un justificatif » : rangé dans Documents,
  privé, jamais envoyé à l'IA. « Une question » ouvre l'Assistant avec la question à compléter.

## Sélection multiple des offres (Kevin, 19.11.2026, 13 h 29)

Planches §72q (planches_72l_72q.zip) : CandidaturesSelection, CandidaturesOrdinateurSelection (+Sombre), Candidatures et CandidaturesOrdinateurAucuneOuverte (+Sombre) pour l'entrée.

- Entrée : lien « Sélectionner » (14 px gras bleu, zone de 44 px) à droite du premier titre de section de la liste Offres. Pas de bouton de plus dans l'en-tête.
- En-tête : croix ronde « Quitter la sélection » + « N sélectionnées » ; dessous, la pastille-bouton « Toutes les expirées · N » (aria-pressed) qui coche ou décoche d'un coup les offres expirées ou retirées, masquée s'il n'y en a aucune.
- Cartes : la case à cocher (24 px, zone de 44) remplace le logo ; toute la carte est cliquable (role="checkbox", aria-checked) ; cochée : bordure bleue 2 px et fond #F3F5FD (sombre #232B45 et #7D95FF) ; les offres expirées ont la pastille orange « Offre expirée ».
- Actions : téléphone, la barre du bas remplace la navigation, « Annuler » (contour) + « Écarter N offres » (plein, flex 1), désactivé si N = 0 ; ordinateur, les deux boutons sur la ligne d'en-tête de la liste.
- Après « Écarter » : un seul appel serveur, même date d'écart qu'une offre seule ; bandeau « N offres écartées · Annuler » pendant 5 s, puis retour au mode normal.
- Rien ne change hors du mode sélection. Échap ou la croix quitte le mode sans rien écarter.
- Précision du 19.11 (K5 amendée) : les N cartes sortent ensemble, avec un seul bandeau.
- Précision du 19.11 : tous les bandeaux avec « Annuler » ont la même durée, une seule constante (UNDO_MS) ; « N offres écartées » la suit au lieu des 5 s.

## K5 amendée : « Écarter » fait exception (Kevin, 19.11.2026, 13 h 35)

Amende [la décision K5 du 17.11](2026-11-17-2150-offre-reste-en-place.md) (une offre qui change d'état reste à sa place jusqu'au changement de liste).

1. « Écarter » retire tout de suite l'offre de la liste, dans Nouvelles, Gardées et En préparation (et Toutes). Les cartes du dessous remontent avec la sortie du mouvement des éléments (`--motion-exit`, 180 ms).
2. Le message « Offre écartée · Annuler » ne change pas. « Annuler » remet l'offre à sa place exacte.
3. K5 reste valable pour les autres changements d'état qui gardent l'offre dans la liste : Garder, statut, note refaite.
4. Même comportement pour « Écarter N offres » de la sélection multiple : les N cartes sortent ensemble, avec un seul message.
5. Rien ne change côté serveur.

## Le poids des PR contrôlé avant la fusion, pas après sur main

Kevin, 19.11.2026, 14 h 36, après que #928 puis #930, vertes chacune, ont fait dépasser Préparer sur main (main rouge,
`make deploy` bloqué) : « ajoute à la CI de chaque PR un contrôle de poids par page, qui échoue avant la fusion et pas
après sur main ». Workflow `poids-prs.yml` : à chaque changement de main, chaque PR ouverte est fusionnée à blanc avec
le nouveau main et mesurée (mêmes limites, mêmes tolérances) ; statut « Poids avec le main actuel » sur son dernier
commit. Les limites ne bougent pas.

## Retirer « Adapté pour cette offre » (#930) le temps qu'il compense son poids

Kevin, 19.11.2026, 14 h 36 : main était rouge au budget de poids (preparer-panneaux 157 722 o pour 157 400 o : +41 o
de #928, ~340 o de #930), ce qui bloquait `make deploy` sur #920. Choix : retirer pour l'instant le code d'interface
de #930 (#939, avec l'allègement de #936), plutôt que de chercher 322 o à retirer ailleurs. #930 revient dans une
nouvelle PR qui compense son poids. Les limites ne bougent pas.

## Une seule durée pour les bandeaux « Annuler » (Kevin, 19.11.2026, 14 h 07)

- Le bandeau « Offre écartée · Annuler » garde 6 s.
- Tous les bandeaux avec « Annuler » de l'app ont cette même durée, portée par une seule constante (`UNDO_MS`, useUndo.ts), sans exception par écran.
- Remplace la durée de 5 s de « Question retirée » (Kevin, 18.11).

## Le CV traduit en entier dans sa langue (Kevin, 30.11.2026, 13 h 27)

- Un CV en anglais ou en allemand est dans cette langue partout : titres de rubrique, intitulés, descriptions, compétences, niveaux de langue et dates (« Nov 2026 »). Avant, seuls le titre et le résumé l'étaient ; les blocs restaient dans leur langue d'origine.
- Restent tels quels : les noms propres, les noms d'entreprises et d'écoles, les technologies et les intitulés officiels de diplômes.
- Les blocs écrits dans une autre langue que le CV sont traduits par l'IA (prompt cv-translate-v1), une fois. La traduction est gardée dans la version et reprise par les suivantes tant que le bloc ne change pas. L'appel est compté dans le budget de l'IA ; il ne compte pas un CV de plus dans la formule.
- Le profil ne change pas : la traduction ne vaut que pour ce CV.
- Un test échoue s'il reste une phrase dans l'autre langue (tests/test_cvs.py, `foreign_sentences`). Le serveur journalise aussi le nombre de phrases restantes (`cv_translation_incomplete`), sans leur texte.
- Le choix de langue s'appelle « Langue du CV », comme sur les planches.

## Demande vide sur le CV : refusée, sans version ni décompte (Kevin, 30.11.2026, 13 h 27)

- Une demande qui ne demande rien (« hello », « merci », « ? ») est refusée avant l'IA. Aucune version n'est créée et rien n'est décompté de la formule.
- jobA1 répond en ligne, au-dessus du champ : « Dis-moi ce que tu veux changer dans ton CV. », avec trois puces d'exemple : « Raccourcir le résumé », « Mettre Kubernetes en avant », « Passer en anglais ». Une puce lance la demande ; « Passer en anglais » prépare le CV en anglais.
- Sur ordinateur, ces trois puces prennent la place des retouches proposées, le temps de la réponse.
- Une version n'est créée que si la demande contient un vrai changement. Est vide une demande sans aucun mot, faite seulement de salutations, de politesses ou de mots de remplissage, ou d'un seul mot de deux lettres au plus.

## Réglages de l'ordinateur rangés comme ReglagesOutils (Kevin, 30.11.2026)

Sur la page Réglages de l'ordinateur, l'ancien bloc « Recherche et outils » est remplacé par le rangement de la planche
ReglagesOutils : un groupe Recherche (Objectif ORP, Sites suivis, Collecter maintenant avec « Lancer » à contour) et un
groupe Outils (IA, Agenda, Formule, Administration), icônes bleues. Rien n'est retiré : Rythme reste dans Recherche, le
choix du profil d'essai reste sous Outils. Administration et État du service ne s'affichent que pour un compte
administrateur (exploitant).

## Coordonnées avant la lettre : seulement s'il en manque une (Kevin, 30.11.2026, 14 h 27)

- Comme la planche PreparerOrdinateurCoordonnees (§72o) : la feuille « Tes coordonnées » ne s'ouvre que s'il manque une coordonnée (nom, rue, NPA, localité, téléphone), après avoir repris le CV pour les champs vides du profil.
- Elle ne montre que les champs encore vides, plus l'e-mail du compte. Pas de carte, pas de pastille « Du CV ».
- Si le CV a tout, pas de feuille : les coordonnées sont enregistrées et la lettre s'écrit directement. Elles restent modifiables dans Profil › Coordonnées.

## Titre d'une expérience déplacée : l'entreprise, sinon « Expériences » (Kevin, 30.11.2026, 14 h 27)

- Dans « Adapté pour cette offre » (planche PreparerOrdinateurCVChangements, et la feuille « Changement N sur M » du téléphone), une expérience déplacée s'intitule « Expérience chez <entreprise> ».
- L'entreprise est prise dans le titre du bloc, après le dernier « — », « · », « | » ou « , ». Elle ne sert que si elle ressemble à un nom d'entreprise : chaque mot commence par une majuscule ou un chiffre, sauf les petits mots de liaison (de, du, la, et, of…).
- Sinon, ou si le titre n'a pas de séparateur : « Expériences ». Jamais un morceau de phrase en titre (capture du 20.11 : « Expérience chez plateforme en production »).

## Zone de saisie : un seul contour, comme l'Assistant (Kevin, 30.11.2026, 15 h 14)

- Le champ « Demander une modification » (CV et lettre) a le même contour que le champ de l'Assistant : un seul contour.
- Au repos : 1,5 px #8C8478 (sombre #4E473E). Champ actif : 2 px bleu #2445C2 (sombre #7D95FF), comme partout.
- Le double contour de la planche (anneau bleu de 2 px autour du contour gris) n'est pas repris : écart voulu, pour la cohérence avec l'Assistant et parce que le bleu est réservé à l'état actif.

## Barres du bas du téléphone : réponses aux questions du 19.11 (Kevin, 30.11.2026, 16 h 21)

Suite de 2026-11-19-1258-barre-du-bas-telephone.md (barre commune, `bottom-bar.css`).

1. Relances : « Passer » à contour à gauche, « Relancer » en plein, « Classer sans réponse » dans le menu ⋯.
2. Tri des offres : « Écarter » à contour, « Garder » en plein ; le compteur « 1 sur 3 » au-dessus de la barre (13 px, gris, aligné à gauche).
3. Autoriser Get'emAll : la phrase au-dessus de la barre, « Refuser » à contour, « Autoriser » en plein.
4. Premiers pas (onboarding) : le bouton noir pleine largeur de 56 px avec › reste ; parcours à part, une seule action par étape. Seuls ses marges, la hauteur de sa barre et son trait du haut s'alignent sur la barre commune. Noir à toutes les étapes, sans couleur propre à une étape.
5. Trait du haut en sombre : le token `--line` (#38322B), jamais une valeur en dur ; #3A342D (écrit le 19.11) est remplacé partout.
6. La barre commune s'applique aussi à la fiche d'une offre, Faire le point, la fiche ORP, Entraînement et Complétons ton profil : une PR par écran, avec captures planche | app en clair et en sombre.

## Plus de page vide au changement d'onglet (Kevin, 30.11.2026, 17 h 26)

Choix de l'option « garder la page vue + squelette direct », avec les précisions de Kevin :

- Un onglet déjà vu (Aujourd'hui, Candidatures et ses onglets Offres, Envoyées, Alertes, Rendez-vous ; Bilan et ses
  onglets ORP, Résultats, Formations) reste en mémoire. Au retour, il s'affiche tout de suite, tel qu'on l'a quitté.
- Mise à jour silencieuse : les nouvelles données remplacent les anciennes sans déplacer la page ni remonter en haut.
  Chaque onglet garde sa position de défilement.
- Le squelette s'affiche tout de suite (la règle des 300 ms de vide de docs/43 et de docs/regles-ui-ergonomie.md est
  remplacée) et a exactement la taille du contenu final : pas de saut à l'arrivée des données.

## Menu du compte sur ordinateur : « Tes droits » seul (Kevin, 1.12.2026, 9 h 59)

Dans le menu du compte sur ordinateur, la ligne « Tes droits » n'a pas de sous-texte. Elle prend « {n} jours restants » à droite seulement si les autres entrées du menu ont une valeur à droite, comme le Compte sur téléphone ; ce n'est pas le cas aujourd'hui, donc le titre reste seul.

## Langues : niveau « Intermédiaire (B1-B2) » et langues lues dans le CV (Kevin, 1.12.2026, 10 h 40)

Kevin, en réponse à l'audit de l'onboarding du 1.12 (bug 5) :

- Un niveau « Intermédiaire (B1-B2) » s'ajoute entre « Notions » et « Courant », partout où l'on choisit un niveau de langue.
- Filtrage : il satisfait une offre qui demande B1-B2 ou « bonnes connaissances », pas une offre qui demande « courant » ou C1 (ni C2, « parfait », « langue maternelle », « fliessend », « verhandlungssicher », « sehr gute »). « Requis », « indispensable » ou « obligatoire » seuls ne l'écartent pas : « anglais B2 requis » lui convient.
- La lecture du CV reprend toutes les langues citées, le français compris, chacune à son niveau (langue maternelle, courant, intermédiaire, notions) ; une langue hors de la liste de base (portugais) est ajoutée.
- « Depuis ton CV » ne s'affiche que si le CV a réellement rempli une ligne.

Précision de Kevin (1.12, 17 h) : la planche des langues sera mise à jour avec ce niveau ; l'option n'entre pas dans l'écran avant. D'ici là, le serveur connaît le niveau (filtre et lecture du CV), et une langue que le CV donne en B1-B2 reste « Non renseigné » à l'écran, ce qui n'écarte aucune offre.

## Recherche préparée : le 1er poste tel qu'écrit, recalculée tant qu'aucune alerte n'existe (Kevin, 1.12.2026, 10 h 40 et 10 h 45)

Amende docs/121 §A et §B. La recherche préparée (alerte jobup et autres sites, Google Emplois, « Ta recherche » sur Alertes) reprend les postes choisis, tels que la personne les a écrits, le premier d'abord, avec chacun de ses lieux. C'est ce texte qui est copié dans le site : la personne doit y reconnaître ses mots. Sans poste, le métier de l'accueil tel qu'écrit. Les recherches de référence du métier (la liste de docs/121, ou celles demandées à l'IA pour un métier hors liste) restent internes (note, filtres, regroupement) : jamais montrées ni copiées.

Tant qu'aucune alerte n'existe (aucun « J'ai créé l'alerte », aucun e-mail d'alerte reçu), les recherches proposées sont recalculées à chaque changement de postes ou de lieux. Une recherche que la personne a ajoutée ou modifiée reste. Une fois une alerte créée, rien ne change en silence : un bandeau « Tes critères ont changé · Mettre à jour l'alerte › » est prévu (il attend sa planche).

## Premiers pas : l'ORP n'est jamais choisi d'avance (Kevin, 1.12.2026, 10 h 40 et 11 h 44)

Téléphone (PremiersPas4Orp) : la question devient « Suivi par un ORP ? ». Ni Oui ni Non n'est présélectionné, et « Continuer » reste désactivé tant qu'il n'y a pas de choix.

Ordinateur (OnboardingOrdinateurEtape2) : l'interrupteur « Je suis inscrit à l'ORP » part éteint, et la ligne « Recherches à faire par mois » est cachée. Quand on l'allume (OnboardingOrdinateurEtape2OrpOui), la ligne apparaît avec l'objectif 10 par défaut.

Raison : protection des données par défaut (nLPD art. 7), et même règle sur le téléphone et l'ordinateur. Planches : maquette 1796125263-5894 (docs/maquette/2026-12-01/).

## Ordre des chantiers du parcours et « Mot de passe oublié » (Kevin, 1.12.2026, 12 h 10)

Suite de l'audit de l'onboarding du 1.12 (profil de 56 ans bloqué faute de récupération du mot de passe).

1. Ordre des chantiers : 2, puis 1, puis 3. Un chantier à la fois ; pas de chantier « 4 ».
2. Chantier 2 : « Mot de passe oublié » par un lien envoyé par e-mail. On garde le mot de passe ; pas de connexion par lien sans mot de passe pour l'instant.
   - C'est un changement de comportement : il est annoncé en 5 lignes au plus et attend l'accord de Kevin avant le code.
   - Sécurité (docs/regles-securite-donnees.md, citée dans la PR) :
     - jeton aléatoire à usage unique, valable 30 minutes, enregistré haché ;
     - même message que le compte existe ou non ;
     - limite de demandes par adresse e-mail et par adresse IP ;
     - toutes les sessions ouvertes sont fermées après le changement de mot de passe ;
     - jamais de jeton ni d'adresse e-mail dans les journaux.
   - Interface : pas encore de planche (lien sur Connexion, écran « e-mail envoyé », écran du nouveau mot de passe, lien expiré). La partie serveur peut se préparer après l'accord ; aucun écran avant les planches.
3. Postes (premiers pas) : la décision du 1.12 au matin s'applique. « + Autre poste » disparaît au 3e poste coché. La planche est corrigée (maquette version 1796123428-0bc5, PremiersPas1Postes et PremiersPas1PostesSombre) : pas d'écart à signaler. Le sous-titre reste « 3 postes au plus. ».

### Précisions de Kevin sur « Mot de passe oublié » (1.12.2026, 12 h 28)

Le plan annoncé est accepté avec ces changements.

1. Adresse d'envoi : jamais l'e-mail lu dans le CV tant qu'il n'est pas confirmé (risque de prise de compte, OWASP « Forgot Password Cheat Sheet »).
   - Confirmation de l'adresse du profil : lien « Confirme ton adresse », à usage unique, valable 24 heures, jeton enregistré haché, envoyé quand l'adresse est enregistrée ou modifiée dans Coordonnées.
   - Le lien de réinitialisation ne part qu'à une adresse confirmée. Adresse non confirmée : rien ne part, et le message affiché est le même.
   - Champ de la demande : « Identifiant ou e-mail ». On cherche l'identifiant, ou une adresse confirmée.
   - C'est un ajout de comportement : il est annoncé en 5 lignes avant d'être codé.
2. Mot de passe (NIST SP 800-63B) : 15 caractères au moins, 64 au plus au minimum, collage autorisé, aucune règle de composition, refus des mots de passe connus comme fuités (liste locale ou API k-anonyme de Have I Been Pwned). Les mots de passe existants restent valables jusqu'au prochain changement.
3. Reste du plan validé : message identique, lien de 30 minutes à usage unique, jeton haché, 3 demandes par heure par adresse et 10 par adresse IP, sessions fermées après le changement, ni jeton ni adresse dans les journaux, lien de 24 heures de l'exploitant inchangé.
4. E-mail : Kevin crée noreply@joba1.ch chez Infomaniak (SPF, DKIM, DMARC) et met le mot de passe SMTP dans jobbot.env, jamais dans le dépôt. L'envoi est derrière une variable de configuration. Tant que SMTP n'est pas configuré : aucune erreur visible, le même message, et une ligne de journal sans adresse ni jeton.
5. Planches : maquette version 1796124216-a267, rangée dans docs/maquette/2026-12-01/mot-de-passe/. Les planches HTML de maquettes/ font foi pour les valeurs ; les captures servent seulement à comparer.
   - Téléphone : Connexion, MotDePasseOublie, MotDePasseEnvoye, MotDePasseNouveau, MotDePasseExpire, chacune avec sa version Sombre.
   - Ordinateur : ConnexionOrdinateur, ConnexionOrdinateurSombre (nouvelle), MotDePasseOublieOrdinateur, MotDePasseEnvoyeOrdinateur, MotDePasseNouveauOrdinateur, MotDePasseExpireOrdinateur, chacune avec sa version Sombre.
   - Lien « Mot de passe oublié ? » sous le champ Mot de passe, aligné à droite, cible de 44 px.
   - Nouveau mot de passe : compteur « 10 sur 15 » avec barre, « Enregistrer » désactivé avant 15 caractères, mention « Tes autres appareils seront déconnectés. ».
   - E-mail envoyé : bouton plein « Retour à la connexion », lien « Renvoyer le lien » (soumis à la limite de demandes).
   - Lien expiré : bouton plein « Recevoir un nouveau lien », lien « Retour à la connexion ».
   - Pas de planche pour l'écran « Confirme ton adresse » dans Coordonnées : s'arrêter et la demander avant de coder cet écran.

### Confirmation de l'adresse e-mail (Kevin, 1.12.2026, 12 h 35)

Plan accepté : un e-mail « Confirme ton adresse » part quand l'adresse est enregistrée ou modifiée dans Coordonnées ; lien à usage unique de 24 heures, jeton enregistré haché ; l'adresse redevient non confirmée si elle change ; migration 0100 avec l'adresse confirmée et sa date sur le compte ; aucune adresse confirmée d'office. En plus :

1. Pas de commande d'envoi groupé. Les adresses viennent des CV et peuvent être fausses : un e-mail de jobA1 envoyé à un inconnu révèle une recherche d'emploi et un suivi ORP (nLPD art. 5, données sensibles). À la place :
   - une notification dans l'app « Confirme ton adresse e-mail » pour les comptes qui ont une adresse non confirmée ; elle ouvre Coordonnées ;
   - l'envoi part seulement quand la personne touche « Envoyer le lien ».
   La notification reprend le modèle de ligne de la planche Notifications existante : aucun nouvel élément.
2. Quand une adresse confirmée est remplacée, un e-mail part à l'ancienne adresse : « Ton adresse jobA1 a été changée », sans lien d'action (OWASP).
3. « Envoyer le lien » : 3 envois par heure et par compte au plus. Jeton enregistré haché. Ni l'adresse ni le jeton dans les journaux.
4. Planches : maquette version 1796124827-1375, rangée dans docs/maquette/2026-12-01/confirmation-adresse/.
   - CoordonneesTelAConfirmer, CoordonneesTelConfirmee, CoordonneesOrdinateurAConfirmer, CoordonneesOrdinateurConfirmee, chacune avec sa version Sombre. Sous le champ E-mail : « Pas encore confirmée » (orange) avec le lien « Envoyer le lien », ou « Confirmée » (vert). Sur ordinateur, la ligne est sous la colonne E-mail. Le reste de la page ne change pas.
   - AdresseConfirmee et AdresseLienExpire, en téléphone et ordinateur, clair et sombre.
5. L'envoi SMTP et la règle du mot de passe peuvent se préparer tout de suite.

## Confirmation de l'adresse e-mail : envoi seulement sur « Envoyer le lien » (Kevin, 1.12.2026, 13 h 20)

Remplace, sur ce point, la décision de 12 h 35 (docs/decisions/2026-12-01-1210-ordre-chantiers-parcours.md, qui se contredisait) :

- L'e-mail « Confirme ton adresse » ne part que quand la personne touche « Envoyer le lien » dans Coordonnées. Il ne part jamais à l'enregistrement ni à la modification de l'adresse, même quand l'adresse vient du CV ou de l'assistant.
- À l'enregistrement d'une adresse différente : la confirmation tombe, l'ancienne adresse confirmée reçoit « Ton adresse jobA1 a été changée » (sans lien d'action), et la notification « Confirme ton adresse e-mail » le rappelle.

Autres réponses du même message :

- Mot de passe de 15 caractères partout (invitation, demande de compte, réinitialisation) : oui, dans une PR à part, avec les textes mis à jour sur Accès, Demande de compte et Connexion. Les mots de passe existants restent valables jusqu'au prochain changement. Aucun texte nouveau qui ne soit sur une planche : un texte de ces écrans dessiné nulle part se demande d'abord.
- E-mails en français seulement : accepté pour l'instant (les autres langues sont « Bientôt »), noté dans les « Écarts connus » (docs/regles-securite-donnees.md §14). La langue enregistrée sur le compte pourra servir plus tard.

## Premiers pas sur téléphone : en-tête et barre du bas comme les planches du 1.12 (Kevin, 1.12.2026, 13 h 19)

« Passer » prend la couleur du texte (noir en clair, crème en sombre), en 15 px gras, et non plus le bleu des liens. La flèche de retour mesure 24 px, avec un trait de 2,2 px. La barre du bas des premiers pas n'a plus de trait en haut : sur ce point, cette décision remplace le point 4 du 30.11. Le reste de cette barre ne change pas (marges, bouton noir de 56 px). Référence : planches du paquet jobA1_maquette_2026-12-01_onboarding (version 1796125263-5894).

## Premiers pas sur téléphone : logo à gauche, juste après la flèche de retour (Kevin, 1.12.2026)

Sur les premiers pas (PremiersPas1 à 6, avec SansCV et les versions sombres), le logo jobA1 reste à gauche partout, comme dans l'onboarding de l'alerte : la flèche de retour est alignée sur le bord de la colonne, le logo suit 16 px après le dessin de la flèche, « Passer » est à droite. L'en-tête fait 56 px de haut, « jobA1 » est en 18 px, graisse 800. Référence : paquet jobA1_maquette_2026-12-01_logo_fuite (version 1796130324-8310), déposé dans docs/maquette/2026-12-01/logo-fuite/ ; ses planches PremiersPas remplacent celles du paquet « onboarding » du même jour.

## Règle des messages (Kevin, 1.12.2026)

Décision de Kevin du 1.12.2026, avec le paquet jobA1_maquette_2026-12-01_etats_email_v2 (version 1796131736-970b,
docs/maquette/2026-12-01/etats-email-v2/). Elle remplace la règle de 14 h 20.

1. Dans le champ : l'état ou l'action va à droite dans le champ, seulement si la valeur et l'action tiennent sans être coupées.
2. Encart doux (fond beige #EDE6D6, texte #5E5341, icône info dedans ; sombre #2C2722 / #CFC6B8) : une information neutre qui reste.
3. Encart orange (fond #FBF0DF, bordure #EBCB9A, texte #8A4B0F ; sombre #3A281E / #6B4526 / #FFB08A) : un avertissement qui reste tant que la situation dure.
4. Toast noir : la confirmation courte d'une action qu'on vient de faire, role="status", 4 s. Jamais pour une information qu'il faut lire pour continuer.

Pas de ligne « icône + phrase » posée seule sous un champ.

Coordonnées (téléphone et ordinateur, clair et sombre, tous les états) :
- en haut, la pastille « Repris de ton CV · vérifie puis enregistre » devient l'encart doux « Pré-rempli depuis ton CV · Vérifie avant d'enregistrer. » ;
- sur ordinateur, « Prénom et nom » et « E-mail » prennent toute la largeur ;
- e-mail à confirmer : « Confirmer » dans le champ ;
- lien envoyé : « Renvoyer » dans le champ, et le toast « Lien envoyé · Regarde tes e-mails » ;
- limite atteinte : plus de bouton dans le champ, encart orange sous le champ « Limite d'envoi atteinte. Nouvel essai possible dans 1 heure. » (role="status") ;
- confirmée : « ✓ Confirmée » en vert dans le champ.

Acces et MotDePasseNouveau : pastilles inchangées par rapport au paquet précédent.

## Score sobre (Kevin, 01.12.2026, 15 h 15)

Paquet : `docs/maquette/2026-12-01/score-sobre/` (jobA1_maquette_2026-12-01_score_sobre, version 1796134395-ea01, 130 planches).

1. Score : un composant unique, `ScoreTile`, remplace tous les anneaux (listes, Aujourd'hui, détail, tri, préparer).
   - Carré plein, même taille que l'ancien anneau, rayon = 28 % du côté, chiffre à 42 % du côté, Figtree 800, chiffres tabulaires.
   - Fond pâle et chiffre foncé de la même couleur : 85 et + vert, 50 à 84 orange, moins de 50 gris.
   - aria-label « Note : N sur 100 ».
2. Pas encore notée : carré pointillé « ? » à la même place (aria-label « Pas encore notée »), et la pastille « Pas encore notée » est retirée de la carte.
3. Une seule couleur par carte, le score. Les pastilles « Top du jour », « Gardée », « Provisoire », « Ajoutée par toi » et « Agence » deviennent neutres (clair #F1EFE9 / #3D4250, sombre #2C2722 / #D6CFC4, rayon 8) ; seule leur icône garde sa couleur.
4. Logos d'entreprise sans cadre ni fond. Les initiales sans logo : texte gris 17 px, 800, sans fond.
5. Cartes de liste téléphone : bordure #ECE9E1, rayon 20, ombre 0 1px 2px rgba(27,31,42,.04), 0 4px 12px rgba(27,31,42,.04) (clair seulement). Compteur à côté de « Aujourd'hui » : 16 px, poids normal.
6. Jamais de retour à la ligne dans une carte de liste : titre, « entreprise · lieu » et rangée de pastilles sur une ligne (white-space: nowrap; overflow: hidden; text-overflow: ellipsis). La rangée de pastilles ne passe jamais à la ligne : ce qui ne tient pas est coupé.
   - Test d'affichage bloquant en CI : une carte avec un titre de 80 caractères, une entreprise de 60 caractères et 6 pastilles a la hauteur d'une carte courte, en 390 et en 1440.

Une PR par page touchée, avec les captures planche | app en 390×844 et 1440×900, clair et sombre.

Le texte de la décision prime sur le dessin des planches (règle des maquettes, CLAUDE.md) : certaines planches nomment encore le carré « Proche : 92 sur 100 » ; on suit le nom « Note : N sur 100 ». Les seuils : voir les précisions ci-dessous.

### Précisions de Kevin, 01.12.2026 (fin d'après-midi)

1. Échelle : 75 et + vert (85 et + = « Très proche »), 50 à 74 orange, moins de 50 gris. Le « 85 / 84 » du point 1 était faux ; la planche Système est corrigée (version 1796139581-7580). Une planche qui montre un 50 à 74 en gris est une erreur de planche : on suit l'échelle, sans écart à signaler.
2. Pastilles : « Offre expirée » et « Retirée » gardent l'orange (avertissement : elles changent ce qu'on peut faire). « À vérifier » passe en neutre, comme « Top du jour », « Gardée », « Provisoire », « Ajoutée par toi » et « Agence ».
3. « ? » des offres non notées : texte #596070 (4,5:1), bordure pointillée #D5D1C7 (décorative). Sombre : texte #ABA398, bordure #4A443C.
4. Logos : aucun cadre ni fond, sur téléphone et sur ordinateur. Les initiales sans logo deviennent du texte gris (#596070, 17 px, 800 ; sombre #ABA398), sans carré coloré, sur les deux formats. Cette décision passe avant les planches ordinateur qui gardent encore le carré.

## Premiers pas sur téléphone : marges de la barre du bas comme la planche (Kevin, 1.12.2026, 15 h 54)

Le bouton du bas des premiers pas garde la décision du 30.11 : 56 px de haut, rayon 28 px. Ses marges suivent maintenant la planche : 16 px en haut, 20 px sur les côtés, 28 px en bas (plus la zone de sécurité). Sur ce point, cette décision remplace « marges comme la barre commune » du point 4 du 30.11. Les planches sont alignées (maquette version 1796136822-fd32) : PremiersPas1 à 6 (+SansCV) et OnboardingAlerte* téléphone, clair et sombre ; pas d'écart à signaler.

## Justificatifs remis : « Annuler · 10 s », puis « Mois précédents » (Kevin, 01.12.2026, 16 h 46)

Planches OrpRemisV2 et OrpRemisV2Sombre (maquette 1796139499-715e) ; accord de Kevin sur l'annonce en 5 lignes.

- « Déjà remis » (ordinateur) ou le cercle de la tâche (téléphone) enregistre la remise tout de suite, comme avant.
- Le bandeau « <mois> est remis ! » montre « Annuler · N s », de 10 à 1 (le « 8 s » de la planche est une image prise
  pendant le décompte), et une barre de 4 px en bas qui se vide en 10 s (#1F7A4D à 55 % ; sombre #62D497).
- Le compte à rebours se met en pause pendant le survol ou le focus (WCAG 2.2.1).
- Une seule annonce, à l'apparition (role="status") : « <Mois> remis. Annuler disponible 10 secondes. »
- À 0, le bandeau se replie (sans animation si prefers-reduced-motion) et le mois passe dans « Mois précédents »,
  marqué « Remis le <date> ». Un mois remis ne revient plus en tête de Bilan › ORP.
- L'annulation reste possible ensuite : « Mois précédents › <mois> › Annuler la remise », le même appel qu'« Annuler ».

## Notifications « relances à faire » remplacées (Kevin, 01.12.2026, 16 h 46)

Partie D, point 4, du message « Réponses de Kevin, 01.12 (fin d'après-midi) », accord sur le plan en cinq lignes avec
deux précisions.

- Une nouvelle notification « relances à faire » remplace la précédente du même type encore non lue : celle-ci est
  effacée. Une notification déjà lue reste dans l'historique.
- La nouvelle notification compte seulement les relances encore à faire : les nouvelles candidatures sans réponse
  depuis 10 jours, plus celles déjà annoncées qui sont toujours en attente. Les candidatures déjà relancées et celles
  qui ont reçu une réponse ne comptent pas.
- Titre « N relances à faire », sous-titre « Sans réponse depuis 10 jours · date » (deux lignes, partie D, point 1).
- Le téléphone (ntfy) reçoit un seul envoi par nouveau lot et respecte l'interrupteur « Relances » des Réglages.
- Pas de migration : seule la table des notifications du compte est touchée, sous la RLS (C-1, C-6).

## Extension, remplissage de Job-Room (Kevin, 01.12.2026, 17 h)

- Planches ExtJobRoom et ExtJobRoomFin (+Sombre), maquette version 1796139266-253a, avec ces précisions :
- Sous-titre de la ligne en cours, avec le libellé réel de Job-Room : « Remplie. Vérifie puis clique « Sauvegarder » sur Job-Room. »
- « Remplir la suivante » marque la ligne comme « remplie », pas « déclarée ». Le replié dit « ✓ N remplies ». Toucher une ligne remplie la rouvre et la remplit de nouveau.
- Plusieurs mois avec des recherches à remplir : le plus ancien d'abord ; le compteur affiche ce mois (« Octobre · N sur M »).
- L'écran de fin rappelle : « Il reste à sauvegarder et envoyer dans Job-Room. »

## Notifications sur deux lignes, précisions (Kevin, 01.12.2026, 17 h)

- Sur ordinateur, le libellé de l'action (« Compléter › », « Relancer › ») passe à droite de la ligne, centré : la
  notification garde exactement deux lignes.
- Justificatifs ORP : la veille de l'échéance, le sous-titre commence par « Demain, 7 déc. » (« Demain, 7 déc. · 5 lignes
  à compléter ») ; le jour même, par « Aujourd'hui » ; sinon « Avant le 7 déc. ».

## Bilan › ORP : les fonctions de l'ancien « Suivi ORP » (Kevin, 01.12.2026, 17 h 20)

Une seule page ORP : Bilan › ORP (#799). `/bilan/orp` y redirige (PR #1009). Pour les fonctions de « Suivi ORP »
absentes de Bilan › ORP :

| # | Fonction | Décision |
|---|---|---|
| 1 | Flèches ‹ › entre les mois | Retirées : la feuille « Mois précédents » suffit. |
| 2 | Rond « 10/10 » | Retiré : carte « Mois ORP » de la planche Orp. |
| 3 | « Compléter », « Marquer comme remis », « Annuler la remise » sur un mois plus ancien | Gardées. Planche à venir (OrpMois, état « mois non remis ») ; rien n'est retiré d'ApplicationsView en attendant. |
| 4 | « + Ajouter une recherche » sur téléphone | Gardée, à la même place que sur ordinateur. Planche à venir. |
| 5 | Phrase « Garde un justificatif pour chacune. » | Retirée de la page, déplacée dans le formulaire « Ajouter une recherche » (planche à venir avec #4). |
| 6 | Candidature ouverte dans Envoyées | Comportement actuel gardé. |
| 7, 8 | Exports (PDF avec le journal, CSV, formulaire PDF) | Rien à faire : tout est dans « Autres exports ». |

#3, #4 et #5 viendront dans une PR séparée quand les planches seront dans docs/maquette/2026-12-01/.

« Objectif atteint » partout (texte commun `orpLeftLine` : Accueil et Bilan › ORP), au lieu de « Objectif du mois
atteint ».

## Liens légaux sur téléphone (Kevin, 02.12.2026, 10 h 15)

- Téléphone : plus de pied de page, nulle part.
- Téléphone, Compte › « Confidentialité et aide », dans cet ordre : Mes données, L'IA et tes données, Protection des données (nouvelle), À propos de jobA1 (nouvelle), Aide. Même style de ligne que les autres (icône 22 px, chevron).
- Nouvelle page « À propos de jobA1 » (planche APropos) : Conditions d'utilisation ›, Accessibilité ›, Version (sans chevron).
- Pages sans connexion sur téléphone : seul le lien « Protection des données » reste en bas. Cette page renvoie vers Conditions d'utilisation, Accessibilité et À propos.
- « Données personnelles » devient « Protection des données » partout, téléphone et ordinateur (même lien, même page).
- Ordinateur : le pied de page ne change pas, sauf ce libellé.
- Si la création de compte vaut acceptation des Conditions d'utilisation, la page de création de compte garde un lien direct vers elles.
- Planches : docs/maquette/2026-12-02/ (Compte, CompteSombre, CompteImage, APropos, AProposSombre, Connexion, ConnexionSombre, ConnexionOrdinateur, ConnexionOrdinateurSombre).

## À propos, dictée, Apparence, Administration (Kevin, 02.12.2026, 10 h 50)

Paquet : docs/maquette/2026-12-02/ (jobA1_maquette_2026-12-02_lot2, LISEZMOI_LOT2.md).

1. /a-propos (planches APropos, AProposSombre) : en haut, Conditions d'utilisation ›, Accessibilité ›, Version. Ensuite le texte actuel, chaque section dans sa carte. Mention GeoNames et CC BY 4.0 en encart doux tout en bas (obligatoire). Lien « Données personnelles » renommé « Protection des données ». Pas de case « J'accepte » à l'inscription : le signaler dans la PR.
2. Accord avant la première dictée (planches AssistantDictee, AssistantDicteeSombre, AssistantOrdinateurDictee), style seul : encart doux dans la zone de saisie, pas de carte imbriquée ; boutons arrondis à 20 px, largeur du texte, « Annuler » (contour) puis « Dicter » (plein), même ordre que la demande du navigateur ; affiché seulement avant la première dictée. L'ordinateur en sombre n'a pas de planche : reprendre les couleurs de AssistantDicteeSombre et le signaler dans la PR.
3. Apparence sur ordinateur (référence ReglagesOrdinateur) : sélecteur « Clair / Sombre / Auto » dans la ligne (role="radiogroup") à la place de la petite fenêtre. Style seul.
4. Administration (AdministrationOrdinateur et sa version sombre) : refonte de page avec onglets, recherche, filtres et pagination. Changement de parcours : l'annoncer en 5 lignes et attendre l'accord. Ne rien retirer de PlatformPanel : les sections absentes de l'onglet « Comptes » vont dans Invitations, Suivi et Plateforme, dont les planches ne sont pas encore dessinées (s'arrêter et les demander).
5. Alerte avec l'extension en pile (OnboardingOrdinateurAlerteExtPile*) : à joindre à la PR B de l'alerte en pile.

## Bugs 7, 8, 9, 21 et Bilan › ORP (Kevin, 02.12.2026, 11 h 05)

Paquet jobA1_maquette_2026-12-02_lot3, rangé dans docs/maquette/2026-12-02/ (lire LISEZMOI_lot3.md d’abord).

1. Bug 8 « Remplacer ton CV ? » : ProfilTelRemplacerCV (feuille du bas) et ProfilOrdinateurRemplacerCV (fenêtre de
   480 px). Pas de croix.
2. Bug 9, critères changés : encart orange (AlertesTelCriteres, AlertesOrdinateurCriteres).
3. Bug 7, compte changé dans un autre onglet : barre noire persistante avec « Recharger » (AccueilCompteChange,
   AujourdhuiOrdinateurCompteChange). Jamais en même temps qu'un autre message.
4. Bug 21 : pas de nouvelle ligne dans Compte. La ligne « Suivi ORP » du profil affiche « Inscrit · objectif » ou
   « Pas inscrit » (ProfilTelOrp, ProfilOrdinateurOrp).
5. Bilan › ORP, suite de la PR 1009 :
   - #4 OrpMoisActions : « Exporter » et « + Ajouter une recherche » sous la carte du mois, sur téléphone.
   - #3 OrpMoisAncien : encart orange « Pas encore remis à l'ORP », avec « Déjà remis » et « Exporter (PDF) », puis
     « + Ajouter une recherche » (à la place de « Compléter »). « Annuler la remise » = compte à rebours existant
     (OrpRemisV2).
   - #5 AjouterRechercheOrpTel : voir docs/decisions/2026-12-02-1120-ajouter-recherche-telephone.md (remplace ce
     point : la planche du lot 3 dessinait le formulaire d'offre).
   Rien n'est retiré de la logique d'ApplicationsView.

Styles seuls, sauf la barre persistante du bug 7, qui dépend d'un signal entre onglets : si ce signal n'existe pas
encore, l'annoncer en 5 lignes avant de coder.

## Tes critères ont changé : « Mettre à jour » les alertes (bug 9, 2.12.2026)

Accord de Kevin du 2.12.2026, 11 h 06, sur les cinq points annoncés.

1. La page Alertes sait quand les critères ont changé : une alerte existe, et les postes ou les lieux ne donnent plus les recherches proposées la dernière fois.
2. Les planches AlertesTelCriteres et AlertesOrdinateurCriteres montrent alors l'encart orange « Tes critères ont changé, pas encore tes alertes. » :
   - téléphone : bouton « Mettre à jour » ;
   - ordinateur : bouton « Mettre à jour les alertes ».
3. « Mettre à jour » réutilise exactement la règle de génération des recherches de la première alerte, sans nouvelle combinaison de poste et de lieu. Les nouvelles recherches passent « À créer ».
4. Une recherche dont l'alerte est déjà créée ou reçue sur un site n'est jamais effacée. Une proposition jamais créée est retirée. Une recherche ajoutée ou modifiée par la personne reste.
5. L'encart disparaît, puis revient au changement suivant.

Tests demandés : une alerte déjà créée n'est jamais effacée ; une proposition jamais créée est retirée ; un ajout manuel est gardé ; l'encart orange disparaît, puis revient au changement suivant. La PR cite R-1.

## En-tête des premiers pas sur ordinateur : points reliés (Kevin, 02.12.2026, 11 h 06)

- L'indicateur d'étapes de l'en-tête des écrans OnboardingOrdinateur* suit la planche OnboardingOrdinateurEtape3 du lot 5 (docs/maquette/2026-12-02) : des points reliés par des traits, au lieu des barres.
- Un seul composant commun pour tous ces écrans (frontend/src/components/OnboardingSteps.vue), dans sa propre PR, avec une capture de chaque écran OnboardingOrdinateur* à 1440×900, en clair et en sombre.
- Les planches plus anciennes (barres) ne font plus foi pour cet indicateur.

Précision (Kevin, 02.12.2026, 11 h 46) : les étapes à venir sont dessinées sur les planches OnboardingOrdinateur* « Étape 3 sur 4 » (paquet code_attente du 02.12) : point gris de 12 px #DCD8CE (sombre #4A443C), trait pointillé 6 px plein / 4 px vide de la même couleur. Pas le gris des anciennes barres.

## Tri des offres et « Tout est prêt » sur téléphone après l'alerte en pile (Kevin, 2.12.2026, 11 h 07)

Option A.

1. PR de l'alerte en pile : après « J'ai validé l'alerte », Accueil direct (AccueilAlerteCreee). Le tri d'onboarding et « Tout est prêt » restent dans le code, sans entrée.
2. PR suivante, à annoncer avant de coder :
   - retirer l'écran « Tout est prêt » : il fait doublon avec l'Accueil « C'est prêt » ;
   - tri des offres : retirer seulement l'entrée depuis l'onboarding. Le composant reste, et la ligne « Garder tes premières offres » de l'Accueil y mène quand les offres existent ;
   - ligne des valeurs par défaut avec « Modifier dans Compte » : à retirer seulement si Compte affiche déjà chacune de ces valeurs. L'annonce les liste, avec l'endroit où chacune apparaît dans Compte. S'il en manque une, on s'arrête et Kevin décide ;
   - captures avant | après à 390×844, en clair et en sombre.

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

## Alerte jobup sans offre lue (Kevin, 02.12.2026, 11 h 15)

Constat (compte d'essai, 2.12) : la vraie « Job Alerte » jobup arrivait bien, mais l'analyseur, écrit sur les
« Suggestions d'offres », n'y lisait aucune offre. L'alerte s'affichait « Active · reçue hier » avec une liste vide.
Accord de Kevin, avec ses conditions :

1. **Secours IA quand l'analyseur jobup ne trouve aucune offre** : seulement pour un e-mail jobup avec 0 offre
   extraite ; avant l'appel, retirer l'adresse jobA1, le nom, les liens de désinscription et tout identifiant
   personnel (« Tes coordonnées ne partent jamais à l'IA ») ; hors du plafond IA de la personne, dans le plafond
   total de la plateforme ; retiré quand l'analyseur dédié (3) est en place.
2. **Commande de relecture** : à blanc d'abord (affiche les offres trouvées, n'écrit rien), puis application.
   Idempotente : aucun doublon si on la relance.
3. **Analyseur dédié aux alertes jobup, sans IA**, écrit sur une alerte transférée en .eml. L'exemple rangé dans les
   tests est anonymisé (nom, adresse, liens personnels).
4. **Un e-mail sans aucune offre lue ne compte plus comme « reçue »** : nouvel état « Reçue, aucune offre lue »,
   visible dans Alertes et dans Administration. Planche à venir : l'affichage n'est pas inventé, l'état est gardé
   côté serveur en attendant.

Application (PR « Lire les vraies alertes jobup ») : 3 livré (analyseur `jobup-2`, exemple `jobup-3.eml`
anonymisé) ; 1 donc sans objet, l'analyseur dédié étant en place dès cette PR ; 2 livré (`jobbot reparse` à blanc
par défaut, `--appliquer` pour écrire, dans chaque compte) ; 4 côté serveur pour Alertes (`offers_read` de chaque
site d'une alerte, `empty` des sites suivis), l'Administration (tous les comptes) attend une fonction de base, donc
une migration, à annoncer à part.

### Ajouts de Kevin à la PR #1020 (02.12.2026, 11 h 49)

1. **Nombre d'offres annoncé** : « N nouvelles offres » extrait de l'e-mail jobup et gardé à côté des offres lues
   (`searches.announced_count`, null si l'e-mail n'annonce rien). Il sert à l'état « 2 sur 10 » de la planche
   AlertesRecues. La section « A ne pas manquer » reste ignorée.
2. **Planches AlertesRecues** (téléphone et ordinateur, clair et sombre) : lues < annoncées, « 2 sur 10 · 2
   nouvelles » au téléphone, « 2 sur 10 » avec « sur 10 » en gris (#596070, sombre #ABA398) à l'ordinateur ;
   « Aucune offre lue » en texte neutre au téléphone, pastille neutre (#ECEEF2 / #596070, sombre #2E2A26 / #ABA398)
   et « Ouvrir jobup ↗ » à la place du chevron à l'ordinateur ; annoncées inconnu : affichage actuel. PR
   d'interface à part, après la fusion de #1020.
3. **Relecture sur tous les comptes** : l'essai n'affiche qu'un numéro de compte et des chiffres (alertes, offres
   trouvées, offres déjà présentes), jamais d'adresse ni de nom (R-1) ; `--appliquer` refuse de tourner sans
   sauvegarde de moins de 24 h.
4. **Administration** : l'annonce à part explique pourquoi il faut une migration plutôt qu'une requête réservée à
   l'administrateur.

### Administration, « aucune offre lue » (Kevin, 02.12.2026, 12 h 06)

Option 2 : une commande, sans migration et sans écran. `jobbot alertes-sans-offre` affiche, sur 14 jours, le
nombre d'alertes reçues sans offre lue par site, puis par compte avec son numéro. Seulement des chiffres (C-3,
R-1). Si on en a besoin souvent, on passera à l'option 1 (fonction de base et écran), avec une planche d'abord.

## « + Ajouter une recherche » sur téléphone (Kevin, 02.12.2026, 11 h 20)

Choix A : le formulaire de candidature, comme sur ordinateur (entreprise, poste, date d'envoi ; compte tout de suite
pour l'ORP), et non le formulaire « Ajouter une offre » dessiné dans le lot 3. Planche AjouterRechercheOrpTel corrigée
(+ Sombre) :

- Titre « Ajouter une recherche ».
- Champs Entreprise, Poste, « Envoyée le » (aujourd'hui par défaut).
- Encart doux : « Compte tout de suite pour ton mois ORP. Garde un justificatif : capture de l'annonce ou e-mail de
  confirmation. »
- Bouton « Ajouter la recherche », en bas, sur toute la largeur.

La planche corrigée vient du lot 4 (jobA1_maquette_2026-12-02_lot4) et remplace celle du lot 3 dans docs/maquette/2026-12-02/.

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

## Fin des premiers pas : code expiré dans la pile, Accueil après l'alerte, reprise après « Passer » (Kevin, 2.12.2026, 11 h 25)

Paquet jobA1_maquette_2026-12-02_lot4, repris dans jobA1_maquette_2026-12-02_alerte_pile_complet (docs/maquette/2026-12-02/alerte-pile/, lire LISEZMOI.md d'abord).

1. Code expiré dans la pile : OnboardingAlertePile3Expire et OnboardingOrdinateurAlertePile3Expire (+ Sombre). Cases vides en pointillés, encart orange, « Rouvrir jobup », « J'ai validé l'alerte » désactivé jusqu'au nouveau code. Remplace les anciens CodeExpire. Changement de style seul.
2. Après « J'ai validé l'alerte » : redirection vers l'Accueil, état `v = 'alerte'` (déjà prévu dans AccueilNouveau). Planche AccueilAlerteCreee : titre « C'est prêt, … », « Dès la prochaine collecte ».
3. Reprise après « Passer » : AccueilReprendreAlerte. Le bouton « Reprendre · étape N sur 3 » rouvre la pile à l'étape enregistrée (voir 2026-12-02-1140-etape-pile-alerte.md).
4. Langues : PremiersPas6Langues avec « Courant (C1-C2) », « Intermédiaire (B1-B2) », « Notions (A1-A2) ». Remet l'option Intermédiaire retirée dans la PR 1006, avec ce libellé. Changement de style seul.
5. AjouterRechercheOrpTel : version corrigée (formulaire de candidature), elle remplace celle du lot3.

Les points 2 et 3 vont dans la PR de l'alerte en pile.

## Alerte en pile : l'étape atteinte est gardée côté serveur (Kevin, 2.12.2026, 11 h 40)

- Champ nullable, entier de 1 à 3 : l'étape la plus avancée atteinte dans la pile de l'alerte jobup. Revenir en arrière ou toucher « Modifier » sur une bande ne le fait pas baisser.
- Effacé (null) quand « J'ai validé l'alerte » réussit. Inchangé quand la personne touche « Passer ».
- « Reprendre · étape N sur 3 » rouvre la pile à N. Si N = 3 et que le code a expiré, ouvrir l'état OnboardingAlertePile3Expire.
- Effacé avec le compte. La PR cite les règles de docs/regles-securite-donnees.md (R-1).
- Tests : avancer de 1 à 3 ; « Modifier » ne fait pas baisser la valeur ; « Passer » garde la valeur ; la validation efface la valeur ; reprise avec un code expiré.

## Bilan › ORP, PR 1027 : réponses de Kevin (02.12.2026, 11 h 45)

- « Exporter le formulaire (PDF) » quitte la feuille « Autres exports » sur téléphone : le bouton « Exporter » sous la
  carte du mois le porte.
- La feuille courte « Ajouter une recherche » sans Mode, Adresse ni Contact : accepté, parce qu'une recherche à qui il
  manque une information du formulaire ORP affiche « Infos à compléter » dans la liste « À déclarer à l'ORP ».
- Après l'ajout depuis le Bilan : retour au Bilan.

## Alerte en pile : la poignée du téléphone (Kevin, 2.12.2026, 11 h 45)

1. Étape 1 : pas de poignée (planches OnboardingAlertePile1 et Sombre mises à jour). L'élément garde sa place (visibility:hidden, aria-hidden) pour que « 1 sur 3 » reste à la même hauteur qu'aux étapes 2 et 3. Pas de glissement possible à l'étape 1 : pas de bouton sans action.
2. Étapes 2 et 3 : glisser vers le bas d'au moins 80 px, ou d'un geste rapide, ramène à l'étape précédente, comme « Modifier ». Un glissement plus court remet la carte en place. Pendant le glissement : pas de défilement de la page, pas de tirer-pour-rafraîchir.
3. La poignée est un `<button>` nommé « Revenir à l'étape précédente ». Zone tactile : toute la largeur de la carte sur au moins 24 px de haut (WCAG 2.5.8). La barre grise visible ne change pas.
4. Après le retour : le focus va sur le titre de l'étape rouverte (WCAG 2.4.3) ; une région aria-live annonce « Étape N sur 3 ».
5. prefers-reduced-motion : retour en fondu.
6. L'étape enregistrée sur le serveur ne baisse pas. Rien ne change sur ordinateur.
7. Tests : glissement de 79 px (la carte revient en place) ; de 80 px (retour) ; geste rapide (retour) ; bouton au clavier (retour) ; l'étape 1 n'a pas de bouton ; le focus et l'annonce après le retour ; la valeur du serveur ne baisse pas.

## Alerte en pile : éléments de main hors planche (Kevin, 2.12.2026, 11 h 46)

- Pastille « Reçu à … · valable N minutes » sous le code : à retirer.
- Carte « Terminer mon accueil » sur l'Accueil : à retirer, doublon de « Reprendre · étape N sur 3 ».
- Attente du code : dessinée (paquet jobA1_maquette_2026-12-02_code_attente, état « attente » de OnboardingAlertePile3Expire et OnboardingOrdinateurAlertePile3Expire). « J'ai validé l'alerte » est désactivé pendant l'attente. Pas d'encart, et un message invisible role="status" « En attente du code de jobup. ».
- « Créer un compte jobup » : l'adresse jobup.ch/u/login est gardée en attendant que Kevin la vérifie.

## Contact affiché et responsable du traitement (Kevin, 02.12.2026, 11 h 50)

- La planche AdministrationOrdinateurPlateforme dessine deux champs, « Contact affiché » et « Responsable du
  traitement ». Le serveur n'en garde qu'un (`/api/privacy`, `contact`).
- Un seul champ en attendant la séparation côté serveur : il porte le responsable du traitement (information
  obligatoire, nLPD art. 19 al. 2). Son libellé dans l'onglet Plateforme est « Responsable du traitement ».
- La séparation viendra dans une PR à part, après la page Administration, annoncée d'abord en 5 lignes :
  `responsable_traitement` (obligatoire : nom et adresse de contact) et `contact_affiche` (facultatif) ; la
  migration copie le texte actuel dans les deux champs, sans rien perdre, et peut être relancée sans effet ; la page
  « Protection des données » affiche le responsable ; les liens d'aide ou de contact affichent le contact affiché, ou
  le responsable s'il est vide ; l'onglet Plateforme passe aux deux champs de la planche.

## Adresse d'alerte sans « + », pour tous les sites (Kevin, 02.12.2026, 11 h 55)

Constat : Indeed retire tout ce qui suit le « + ». Sur sa page d'inscription, l'adresse collée
`alertes+leam-93ad0ekx@joba1.ch` devient `alertes@joba1.ch` (capture du 19.11, 15 h 57). Son code
n'était rangé chez personne, et le compte Indeed créé était le même pour tous.

Option B, pour tous les sites :

1. Les nouveaux invités reçoivent `nom-code@joba1.ch`, pour tous les sites. Les adresses
   `alertes+nom-code@joba1.ch` déjà données restent acceptées.
2. Planches mises à jour, l'adresse affichée devient `kevin-0mwdr89t@joba1.ch` :
   OnboardingAlertePile2, OnboardingOrdinateurAlertePile2 et AlertesOrdinateurSite, avec leur
   version Sombre.
3. Catch-all :
   - n'accepte que les adresses qui correspondent à un code existant (format `nom-code` et
     ancien format `alertes+nom-code`) ;
   - tout autre e-mail est rejeté sans être enregistré ni journalisé en clair : ni expéditeur, ni
     objet, ni contenu. Seul un compteur journalier est gardé (docs/regles-securite-donnees.md,
     J-1, V-4) ;
   - le code reste assez long et aléatoire pour qu'on ne puisse pas le deviner (au moins 8
     caractères, comme aujourd'hui).
4. Tests : `nom-code` reçu et rangé sur le bon compte ; `alertes+nom-code` toujours rangé sur le
   bon compte ; adresse inconnue rejetée, sans aucune donnée gardée ; code Indeed reçu sur le bon
   compte.
5. Kevin vérifie que joba1.ch a un Service Mail chez Infomaniak (pas l'offre Starter) et crée le
   catch-all vers `alertes@`. Rien n'est activé en production avant sa confirmation.

Mise en œuvre : le catch-all lui-même accepte tout (Infomaniak ne filtre pas) ; le rejet se fait à
la collecte. Un e-mail de la boîte des invités dont l'adresse ne correspond à aucun code est retiré
de la boîte dans la même collecte (plus d'attente de 7 jours), sans ligne en base ni copie. Le
compteur est `guest_rejected_daily` dans les réglages de la plateforme : une date et un nombre,
30 jours. Activation : `JOBBOT_ALERT_DOMAIN=joba1.ch` (le domaine seul) au lieu de
`alertes@joba1.ch`.

## Responsable du traitement et contact affiché : modifier dans l'onglet Plateforme (Kevin, 02.12.2026, 11 h 58)

- Accord sur la séparation annoncée le 02.12 à 11 h 50 (points 1, 2, 3 et 5 du plan) : deux clés,
  `responsable_traitement` (obligatoire) et `contact_affiche` (facultatif) ; la migration 0102 recopie le texte
  actuel dans les deux ; la page « Protection des données » affiche le responsable ; l'aide et les liens « Une
  question » affichent le contact, ou le responsable s'il est vide.
- Point 4, planche AdministrationOrdinateurPlateformeModifier (lot 6, avec sa version Sombre) :
  - « Modifier » remplace la valeur par un champ de 440 px dans la ligne, avec le focus et le texte actuel. À droite :
    « Annuler » à contour, « Enregistrer » plein, de la largeur de leur texte. La ligne garde 60 px.
  - Un seul champ ouvert à la fois : ouvrir l'autre ligne annule le premier.
  - Échap = Annuler. Entrée = Enregistrer. Après l'enregistrement, le focus revient sur « Modifier » de la même ligne,
    et la valeur affichée est mise à jour.
  - Responsable vide : « Enregistrer » ne part pas, et l'état « Obligatoire » s'affiche dans le champ, à droite.
  - Contact vide : accepté, le repli sur le responsable s'applique.
  - Tout autre état non dessiné : s'arrêter et demander.

## Remplacer ton CV : ce que fait le serveur (bug 8, 2.12.2026)

Accord de Kevin du 2.12.2026, 11 h 06, sur les cinq points annoncés, avec ses ajouts.

1. Les postes (expériences) et les blocs repris de l'ancien CV sont remplacés par ceux du nouveau. Ce que la personne a ajouté ou modifié elle-même est gardé : un bloc sans document, un bloc ajouté en corrigeant une note, un bloc repris du CV puis modifié ou mis de côté.
2. L'ancien document est effacé, fichier et texte.
3. Les lettres et les CV déjà envoyés gardent leur copie.
4. La note des offres est refaite.
5. La PR cite les règles d'effacement et R-1, avec un test qui vérifie que l'ancien fichier a disparu.

Ajouts de Kevin :

- **Transaction** : l'ancien document n'est effacé qu'après la lecture réussie du nouveau. En cas d'échec, rien ne change et une erreur s'affiche.
  - Le nouveau CV est lu tout de suite après le dépôt.
  - Un nouveau CV sans texte lisible est refusé au dépôt, et l'ancien reste.
  - Si la lecture par l'IA échoue, le nouveau est retiré, l'ancien reste entier, et la cloche le dit.
  - Sans IA configurée, la lecture du texte suffit : l'ancien document est effacé et ses blocs restent, puisque rien ne les remplace.
- **Sauvegardes** : la copie de l'ancien CV dans les sauvegardes va dans les « Écarts connus » (§14 de docs/regles-securite-donnees.md), avec leur durée de conservation : au plus 6 mois.
- **Textes** : le texte de ProfilTelRemplacerCV et de ProfilOrdinateurRemplacerCV correspond à ces cinq points.
- **Tests** :
  - l'ancien fichier et l'ancien texte ont disparu ;
  - les ajouts manuels sont gardés ;
  - les copies envoyées sont intactes ;
  - un échec de lecture laisse l'ancien CV intact.

## Remise ORP en pile (Kevin, 02.12.2026, 12 h 15)

Planches : jobA1_maquette_2026-12-02_remise_orp (OrpRemisePile, OrpMoisAncien, BilanOrdinateur états remise = 1, 2, 3,
avec leur version Sombre). Accord sur les quatre points annoncés : date d'envoi enregistrée par le serveur, écran poussé
avec sa propre adresse sur téléphone, étapes 1 et 2 sans enregistrement, volet de 440 px sur ordinateur.

Téléphone

1. Entrée : dans l'encart « Pas encore remis à l'ORP » (OrpMoisAncien), « Exporter (PDF) » devient « Remettre octobre »
   (le mois concerné). Texte de l'encart : « Trois étapes : exporter, envoyer, confirmer. » « Déjà remis » ne change pas.
2. « Remettre octobre » ouvre un écran poussé avec sa propre adresse : le bouton retour du téléphone et la flèche de
   l'en-tête ramènent au Bilan. Titre « Remettre octobre », le mois en écriture manuscrite comme sur la planche.
3. Pile, même composant que l'alerte jobup (bandes, « Modifier », pas de poignée à l'étape 1, bouton noir en bas) :
   1. « Exporte le formulaire » : « Exporter (PDF) » lance l'export existant, puis passe à 2.
   2. « Envoie-le à l'ORP » : aide « Ouvrir Job-Room ↗ » (nouvel onglet), bouton « Je l'ai envoyé ».
   3. « Confirme la date d'envoi » : aujourd'hui par défaut. « Changer » ouvre le sélecteur de date existant, limité
      entre le 1er du mois remis et aujourd'hui. « Octobre est remis » enregistre la remise avec cette date, puis
      affiche OrpRemisV2 (« Annuler · 8 s » ne change pas).
4. Les étapes 1 et 2 n'enregistrent rien. Rouvrir la pile repart de l'étape 1.

Ordinateur

5. Bannière du Bilan : « Exporter le PDF » devient « Remettre octobre ». « Déjà remis » ne change pas.
6. Volet de 440 px, même composant que la relance : fond assombri, Échap et la croix ferment, focus piégé, retour du
   focus sur « Remettre octobre » à la fermeture. Même pile et mêmes libellés. Bouton bleu dans le pied du volet.

Pour les deux

7. Ne rien retirer : l'export PDF, « Déjà remis » et « Annuler la remise » restent.
8. La date d'envoi enregistrée est une donnée de l'utilisateur : la PR cite les règles de
   docs/regles-securite-donnees.md concernées (R-1).
9. Tests : passage de 1 à 3 ; « Modifier » revient à l'étape ; date par défaut = aujourd'hui ; date hors limites
   refusée ; rien n'est enregistré si on ferme avant l'étape 3 ; « Déjà remis » marche toujours ; le retour du téléphone
   ramène au Bilan.
10. Attendre que le composant de pile de l'onboarding soit sur main. Une PR pour le téléphone, une pour l'ordinateur.
    Captures planche | app à 390×844 et 1440×900, en clair et en sombre, pour l'entrée et chaque étape.

## Administration › Plateforme : états non dessinés (Kevin, 02.12.2026, 12 h 46)

- « Voir la page », à droite du titre de la section « Page « Protection des données » » : gardé, avec ↗, s'ouvre
  dans un nouvel onglet, avec un aria-label.
- Contact affiché vide : « Non renseigné » en gris (#596070, sombre #ABA398) à la place de la valeur.
- Échec d'enregistrement : le message d'erreur sous la ligne, comme les autres réglages de la page.
- Texte trop long : coupé par « … », avec le texte complet dans title et dans le champ en édition.

## Offres vides : titre de CandidaturesVideAlertes et retour de « Collecter maintenant » (Kevin, 2.12.2026, 16 h 10)

- L'écran « alertes créées, aucune offre » est la planche CandidaturesVideAlertes (paquet du 2.12, version 3), pas un état de CandidaturesVide.
- Titre sans pastille, avec l'heure de la prochaine collecte : « Tes offres arrivent ce soir à 18 h » ou « à 18 h » le jour même, jamais « aujourd'hui à … » (deux lignes à 390 px) ; « demain à 7 h » le lendemain. Heure inconnue : « Tes offres arrivent bientôt », jamais d'heure inventée. Le titre tient sur une ligne à 390 px (« bientôt », « ce soir à 18 h », « demain à 23 h »).
- « Voir mes alertes » est retiré de cet écran : doublon avec l'en-tête.
- « Collecter maintenant » : pendant la collecte, le bouton dit « Collecte en cours… » et il est désactivé (aria-busy, annonce aux lecteurs d'écran) ; si des offres arrivent, la liste se remplit, sans message ; aucune offre : barre noire « Aucune nouvelle offre pour l'instant » ; échec : barre noire « La collecte n'a pas abouti » avec « Réessayer ». Même composant que les autres barres noires.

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

## Suppression de compte : ce qui ne doit plus rester (Kevin, 02.12.2026, 16 h 35)

Suite au constat du 2.12 (ce qui reste après la suppression d'un compte). Chaque PR cite les règles de
docs/regles-securite-donnees.md qu'elle touche (R-1).

1. **Tout de suite, script de copie seulement** : les copies des sauvegardes sur le Mac
   (`make prod-sauvegardes`) sont élaguées au-delà de 6 mois, comme sur le serveur. Vérifier qu'elles sont
   chiffrées ; sinon, le dire dans la PR. Test : une copie de plus de 6 mois est effacée, une plus récente reste.
2. **Tout de suite, en priorité** : une restauration ne fait jamais revenir un compte supprimé.
   - Une liste des suppressions : le numéro du compte et la date, sans donnée personnelle, gardée au moins
     aussi longtemps que la plus vieille sauvegarde (6 mois).
   - Après toute restauration, ces suppressions sont rejouées automatiquement, avant de rouvrir l'app.
   - Test : supprimer un compte, restaurer une sauvegarde plus ancienne ; le compte et toutes ses données
     sont absents.
   - Le mode d'emploi de la restauration est mis à jour.
3. **Plus tard, après la planche** : un rappel à 90 jours de suspension dans Administration, pour Kevin
   seulement. Pas de suppression automatique.
4. **Plus tard, après la planche** : pas de désabonnement automatique chez les sites (jobA1 n'a pas les accès
   et ne doit pas les avoir). Quand l'utilisateur supprime son compte, l'écran de confirmation liste ses
   alertes avec un lien vers chaque site. Les e-mails reçus après la suppression restent rejetés et effacés
   sans rien garder, comme aujourd'hui.

Vérifier aussi que la page « Protection des données » annonce les sauvegardes (6 mois au plus) et les
journaux qui ne gardent que le numéro du compte.

### Précision : page « Protection des données » (Kevin, 02.12.2026, 20 h 56)

Option A, correction de texte seule, sans changer la structure de la page :

- la phrase « il ne revient que si toute la plateforme est restaurée » devient « Un compte supprimé reste dans les
  sauvegardes jusqu'à 6 mois, mais il ne revient jamais, même si la plateforme est restaurée. Pour cela, jobA1 note
  seulement le numéro du compte et la date de suppression, pendant 7 mois. » ;
- (phrase sur les journaux : remplacée par la précision de 21 h 23 ci-dessous.)
- À fusionner avec la PR #1044 (ou après), jamais avant : la phrase sur la restauration n'est vraie qu'avec elle.

### Précision : les journaux (Kevin, 02.12.2026, 21 h 23)

Option A, avec une nuance sur l'adresse IP. Une PR à part (#1050), qui cite R-1 :

1. L'identifiant de connexion n'est plus jamais écrit dans un journal : pour un compte connu, le numéro du compte
   seulement ; pour un identifiant inconnu, « connexion refusée » sans l'identifiant tapé.
2. L'adresse IP est gardée complète pour la sécurité (blocage des essais répétés), mais seulement dans des journaux
   bornés à 14 jours. Pas de masquage en plus. Journaux Docker : rotation et effacement à 14 jours, sur tous les
   services.
3. Aucun autre journal ne contient d'adresse e-mail, de nom, d'identifiant ou de contenu d'offre. Un test fait
   échouer la CI si un journal de connexion contient l'identifiant.
4. Page « Protection des données », à la place de la phrase proposée avant : « Les journaux gardent le numéro de
   ton compte. Pour protéger les connexions, ils gardent aussi ton adresse IP, 14 jours au plus. Jamais le contenu
   de tes données. » À fusionner avec la PR des journaux ou après, jamais avant.

## Alertes reçues : retraits et relecture des alertes en erreur (Kevin, 02.12.2026, 21 h)

Réponses de Kevin aux questions de la PR #1046 (page « Alertes reçues »,
docs/decisions/2026-12-02-1630-alertes-recues.md).

1. **Éléments absents de la planche** :
   - les filtres Site et Analyse sont retirés ;
   - « Collecter maintenant » est retiré de cette page. Il reste dans les Réglages et sur Offres vide ;
   - « Afficher plus » reste seulement en bas de « Plus tôt », pour charger les alertes plus anciennes, et
     seulement s'il en reste à afficher.
   La PR liste ces retraits avec une capture avant | après.
2. **« Réessayer » sur téléphone** : il ira dans le détail de l'alerte. Sa planche est à venir, donc rien n'est
   ajouté avant. La ligne garde « Pas pu être lu ».
3. **La relecture s'étend aux alertes en erreur** (changement de comportement, accord de Kevin) :
   - « Réessayer » relit une alerte « Pas pu être lu » (non reconnue ou en échec d'analyse), avec la même relecture
     que `jobbot reparse` ;
   - mêmes garde-fous : pas de doublon, sans effet si on la relance, et la relecture ne compte pas dans la limite
     de la personne ;
   - pendant la relecture, le bouton affiche « Relecture… » et il est désactivé. Ensuite, la ligne prend son
     nouvel état. Si l'échec persiste, la barre noire « Toujours illisible » s'affiche ;
   - tests : une alerte en erreur relue avec succès, un échec qui persiste, aucun doublon après deux relectures ;
   - la PR cite R-1.

Application : `POST /api/searches/{id}/reread` appelle `reparse(search_id=…)`, la relecture de `jobbot reparse`
limitée à une alerte. Une alerte déjà lue répond 409. Une lecture par l'IA (site lu par l'IA) est comptée comme
une lecture d'alerte de la collecte (`purpose="alert"`) : elle reste dans le plafond de la plateforme, hors des
limites de la formule.

## Tri des offres sur téléphone (Kevin, 3.12.2026, 11 h 36)

Réponses de Kevin à l'état des lieux du tri du jour (planches TrierOffresV2, TrierOffresCurseurGauche et TrierOffresCurseurDroite du paquet score sobre du 1.12) :

1. Retirer les points « 1 sur 3 » au-dessus de la barre : les onglets 1, 2, 3 de la carte donnent la position. Cette réponse remplace le point 2 du 30.11 (compteur au-dessus de la barre).
2. Retirer « Lire toute l'annonce » : c'est un doublon de « Voir l'offre complète › », qui reste.
3. Glissement : suivre la planche. On glisse le rond central de la barre du bas, pas la carte. Les boutons « Écarter » et « Garder » restent (WCAG 2.5.7), « Annuler » reste, et prefers-reduced-motion est respecté.
4. La barre en pilule de la planche remplace la barre du bas commune (« Écarter » à contour, « Garder » plein) sur cet écran.

## Lignes « À faire » de l'Accueil (Kevin, 03.12.2026, 12 h 45)

Référence : paquet `docs/maquette/2026-12-02/accueil-preparer/` (planches AccueilV2 et AujourdhuiOrdinateurV2, clair et
sombre, nouvel état e = rien). Accord de Kevin sur les quatre points annoncés le 3.12 à 11 h 36, plus deux précisions
pour l'ordinateur.

1. « Envoyer N candidatures · Lettres et CV déjà prêts » n'apparaît que si N candidatures ont leur lettre et leur CV
   prêts (le serveur le dit dans `/api/today`). La ligne ouvre la première d'entre elles.
2. « Préparer M candidatures » pour le reste du rythme : M = rythme du jour − N. Sous-titre « Tu as K offres gardées »
   (ouvre Candidatures, filtre Gardées), ou « Choisis tes offres dans Candidatures » s'il n'y a aucune offre gardée
   (ouvre Candidatures › Offres). « Envoyer » et « Préparer » peuvent apparaître ensemble.
3. « Trier N offres · Pas encore vues » compte toutes les offres non vues, même celles qui ne sont pas encore notées.
   Sur téléphone, « Top du jour » ne les retire plus de ce compte. S'il y a des offres non vues et que « Trier » manque,
   c'est un bug.
4. Le titre de l'Accueil est calculé avec les mêmes nombres que les lignes : le titre et « À faire » disent toujours la
   même chose, sur téléphone et sur ordinateur.
5. Ordinateur : le bloc « N offres à trier » de la colonne de droite disparaît quand N = 0, et la numérotation des
   lignes de « À faire » se suit sans trou (le rendez-vous ORP passe de 4 à 3 quand une ligne manque).

## Cartes d'offre : plus de pastille « Pas de note » à côté du carré « ? » (Kevin, 03.12.2026, 12 h 45)

Une offre que jobA1 ne peut pas noter (annonce sans texte ni extrait, ou trois échecs de l'IA) montre le carré
« ? » en pointillés. La pastille « Pas de note » qui l'accompagnait dans la rangée des cartes de liste est retirée,
téléphone et ordinateur : c'est un doublon du carré (une information une fois par carte), comme « Pas encore
notée » le 01.12. Le carré garde le nom « Pas de note » pour le lecteur d'écran.

La pastille « Pas de note » de la fiche d'une offre écartée (« Écartée le … · Pas de note », planche
CandidaturesOrdinateurEcartee) reste : elle n'est pas à côté d'un carré « ? ».

## Contradictions entre les règles du projet (Kevin, 03.12.2026, 13 h 27)

Décisions données à la validation de l'audit du code (docs/AUDIT.md §F, « En contradiction »). Appliquées au lot F1 dans CLAUDE.md et docs/regles-ui-ergonomie.md.

1. Contraste : un grand texte, c'est 24 px, ou 18,66 px en gras (WCAG). La règle « 3:1 dès 18 px » de CLAUDE.md est corrigée.
2. Images des PR : des liens vers docs/captures/ dans le corps de la PR, les images dans le commentaire du workflow captures-pr.yml.
3. Pied de page : supprimé sur téléphone, les liens légaux sont dans Compte › À propos de jobA1 (#1022). regles-ui §3 et §8 sont mis à jour.
4. Voile de chargement d'au moins 1,2 s : supprimé. Les blocs gris s'affichent tout de suite, à la taille finale (règle du 30.11).
5. Filtres : toute fermeture de la feuille applique les filtres, la croix aussi ; « Afficher N offres » reste pour donner le nombre.
6. Initiales d'entreprise : la tuile beige de la planche, partout ; les tuiles orange et noires sont retirées. La forme exacte et le remplacement de la décision du 1.12 « score sobre » sont dans `2026-12-04-initiales-tuile-beige.md`.
7. « Un écran qui a sa planche se refait à partir d'elle » et « aucun changement d'interface pendant le nettoyage » ne s'opposent pas : un chantier de nettoyage ne refait aucun écran. C'est écrit dans CLAUDE.md §2.

## Initiales d'entreprise en tuile beige (Kevin, 04.12.2026)

Remplace le point 4 de la décision du 1.12 « score sobre » (`2026-12-01-1515-score-sobre.md`) sur les initiales : elles ne sont plus du texte gris sans fond.

1. Initiales d'entreprise : tuile beige, téléphone et ordinateur, clair et sombre, avec la couleur, la taille et l'arrondi exacts de la planche. Valeurs prises dans le HTML des planches du paquet score-sobre (`docs/maquette/2026-12-01/score-sobre/maquettes/`) :
   - couleurs (planche `Envoyees`) : fond #F1EEE7, lettres #3D4250 (8,7:1) ; sombre (`EnvoyeesSombre`) fond #2C2722, lettres #D9D2C7 (9,9:1) ;
   - listes Offres et Envoyées : 44 px, coins de 12 sur téléphone (`Envoyees`), de 10 sur ordinateur (`CandidaturesOrdinateurB`), lettres 15 px, 700 ;
   - tri du jour sur téléphone (`TrierOffresV2`) : même fond, lettres #1B1F2A (sombre #F3EEE6), 17 px, 800.
2. Les tuiles orange, noires, bleues, menthe et ciel des initiales sont retirées. La note reste la seule couleur forte de la carte.
3. Contraste des initiales sur la tuile : au moins 4,5:1, en clair et en sombre (vérifié par `contrast.test.ts`).
4. Une entreprise qui a un vrai logo : le logo prend la place de la tuile, à la même taille, sans cadre ni fond.
5. Captures planche | app à 390×844 et 1440×900, en clair et en sombre, sur Offres et Envoyées.

## Aucune action ne pousse sur main : CHANGELOG.md et DECISIONS.md assemblés hors de git (Kevin, 08.12.2026, 21 h 30)

Kevin bloque lui-même le force push et la suppression de main, et veut pouvoir exiger une branche à jour avant chaque fusion. Il a demandé une PR pour que decisions.yml et changelog.yml ne poussent plus directement sur main (PR automatique ou autre solution). Solution retenue :

- `CHANGELOG.md` et `docs/mobile/DECISIONS.md` ne sont plus suivis par git. Ils sont assemblés là où ils servent : `make changelog` et `make decisions` en local, les images du serveur (images.yml assemble `CHANGELOG.md` avant de construire, pour la ligne « Version » de À propos).
- Pour les lire sans rien lancer : la branche « assemblage », c'est-à-dire main plus un commit qui ajoute les deux fichiers, remplacée après chaque envoi sur main par l'action assemblage.yml. Cette action remplace decisions.yml et changelog.yml.
- Le numéro de version suit toujours l'ordre des fusions : à chaque assemblage, un fragment `changelog.d/<sujet>.md` prend le numéro qui suit le dernier `changelog.d/X.Y.Z.md`, dans l'ordre où main l'a reçu (historique de git, premier parent). Rien n'est renommé. Les fichiers déjà numérotés gardent leur numéro.
- La CI refuse une PR qui ajoute `CHANGELOG.md` ou `docs/mobile/DECISIONS.md` à git, ou un fichier `changelog.d/X.Y.Z.md`.

Confirmé par Kevin le 09.12.2026 (10 h 08, option A) : avant la fusion, tout ce qui lisait `CHANGELOG.md` ou `DECISIONS.md` dans le dépôt pointe vers les sources (`docs/decisions/`, `changelog.d/`) ou vers le fichier assemblé au build. Les textes d'historique (docs/AUDIT.md, docs/HISTORIQUE.md, docs/135, docs/coordination-historique.md, anciennes décisions, fragments numérotés) restent tels quels.

## Réponses aux 9 questions de maquette de D0b (Kevin, 08.12.2026, 12 h 08)

Questions des rapports `docs/conformite-candidatures-d0b-2.md` (1 à 4), `docs/conformite-preparer-d0b.md` (5 à 8) et `docs/conformite-accueil-d0b.md` (9), numérotées comme dans le message groupé du 8.12. À appliquer après la fin de l'audit du code.

Acceptées telles que proposées : 1, 2, 5, 7, 9.

1. Pastille de l'onglet Rendez-vous : partout, téléphone et ordinateur, dès qu'un rendez-vous est à préparer ; rien à 0 (comme l'onglet Offres, décision du 8.12).
2. Carte ouverte d'une liste sur ordinateur : la liaison vers le détail reste (décision du 15.11), malgré la planche RendezVousOrdinateurOuvert du 2.12.
3. Résumé des alertes : aucun, ni pastille ni phrase. Le lot « pastilles » du 3.12 a retiré « N recherches suivies · dernière le … » partout, téléphone et ordinateur.
4. Ligne d'une alerte sur téléphone (lot alertes_telephone du 2.12) :
   - ligne 1 : le nom de la recherche ;
   - ligne 2 : les lieux en gris ; dans « À vérifier », le site en défaut à la place, en orange et en gras ;
   - à droite, une case de 26 px par site (J, in, i, jc), contour orange sur le site en défaut ;
   - « Reçue hier » seulement dans le détail de l'alerte.
5. Étapes Lettre / CV / Postuler : onglets en dossier (planche du 1.12). Détail dans `2026-12-08-preparer-etapes-langue-cv.md`.
6. Langue de la lettre : contrôle segmenté FR / DE / EN (règle des filtres du 2.12), pas de menu « Français ⌄ ». Détail dans `2026-12-08-preparer-etapes-langue-cv.md`.
7. Titres de Postuler : en minuscules (planche du 1.12).
8. CV adapté : préparé avec la lettre, comme sur les planches. Kevin donne son accord pour ce changement de comportement, avec les conditions de `2026-12-08-preparer-etapes-langue-cv.md` (lettre affichée sans attendre le CV, chargement si l'étape 2 est ouverte trop tôt, budget de l'IA respecté, tests). Annoncé en cinq lignes dans la PR.
9. Barre ORP : « 10 candidatures d'ici le 5 … » quand le mois est à 0, « Encore N d'ici … » ensuite. Quand il reste 0 candidature, la barre passe à l'état « Objectif atteint » (planche ObjectifAtteint) : jamais « Encore 0 d'ici … ».

Point 1 corrigé le 8.12 : la pastille compte les rendez-vous à noter, pas à préparer.

## Onglet Offres, Envoyées vide et phrase de l'agence (Kevin, 08.12.2026)

Réponses aux questions 1 à 3 de l'audit de conformité (D0a, `docs/conformite.md`).

1. Nombre sur l'onglet Offres : partout, téléphone et ordinateur, sur tous les onglets de Candidatures, dès qu'il y a au moins une offre pas encore vue. À 0, pas de badge. Les planches ordinateur sans badge alors que la liste contient des offres (`CandidaturesOrdinateurAucuneOuverte`, `EnvoyeesOrdinateurAucuneOuverte`, `CandidaturesOrdinateurSelection`, `AjouterEntretienOrdinateur`) sont un oubli de dessin : la règle s'applique.
2. Envoyées vide : « Aucune candidature envoyée », téléphone et ordinateur. Les planches ordinateur ont été corrigées le 2.12 (paquet `jobA1_maquette_2026-12-03_tout`). Les copies de `docs/maquette/` qui disent encore « Pas encore de candidature envoyée » (`EnvoyeesOrdinateurVide` et sa version Sombre, dans `2026-12-02/maquettes/` et `2026-12-01/score-sobre/`) sont à remplacer par celles de ce paquet, qui n'est pas encore dans le projet.
3. Phrase de l'agence : la phrase courte de la planche, mot pour mot : « Client non nommé : demande-le avant d'envoyer, pour ne pas postuler deux fois. », suivie du lien « Ce n'est pas une agence ». La version longue est retirée de l'app.

## Préparer : étapes, langue de la lettre, titres de Postuler, CV adapté (Kevin, 08.12.2026, 12 h 08)

Réponses aux questions 1 à 4 de l'audit de conformité de Préparer (D0b, `docs/conformite-preparer-d0b.md`). À appliquer après la fin de l'audit du code.

1. Étapes Lettre / CV / Postuler : onglets en dossier, planche du 1.12 (paquet « score sobre »). Même modèle que les intercalaires de Trier.
2. Langue de la lettre : trois options FR / DE / EN dans le contrôle segmenté des filtres (règle du 2.12 : un seul choix parmi peu d'options = contrôle segmenté). Piste #ECE9E1 en clair, #2C2722 en sombre ; option choisie #FFFFFF en clair, #3A342D en sombre, en gras 700 ; `role="radiogroup"`, chaque option en `role="radio"` avec `aria-checked`. Pas de menu « Français ⌄ » : la règle du 2.12 l'emporte sur la planche du 1.12 pour ce point.
3. Titres de Postuler : en minuscules, seulement une majuscule au début (planche du 1.12). Pas de capitales, pas de `text-transform: uppercase`.
4. CV adapté : préparé en même temps que la lettre, comme sur les planches. C'est un changement de comportement, annoncé en cinq lignes dans la PR. Kevin donne son accord, avec ces conditions :
   - la lettre s'affiche dès qu'elle est prête, sans attendre le CV ;
   - si le CV n'est pas prêt quand on ouvre l'étape 2, l'étape affiche l'état de chargement existant ;
   - les deux appels passent par le compteur du budget de l'IA ; si le plafond du mois est atteint, le CV n'est préparé qu'à l'ouverture de l'étape 2 ;
   - tests : lettre affichée avant le CV ; étape 2 ouverte trop tôt → chargement ; plafond atteint → aucun appel pour le CV avant l'étape 2.

Captures planche | app à 390×844 et 1440×900, en clair et en sombre.

## Relance sur ordinateur et tri du jour sur téléphone (Kevin, 08.12.2026)

Réponses aux questions 4 et 5 de l'audit de conformité (D0b, `docs/conformite-candidatures-d0b.md`). À appliquer après la fin de l'audit du code.

4. Relance sur ordinateur : la carte « Relance conseillée » dans le détail de la candidature (Envoyées) fait foi. Le panneau de droite de `RelanceOrdinateurV2` est retiré. « Relancer » depuis Aujourd'hui ou depuis une notification ouvre Envoyées sur cette candidature, carte visible. Kevin donne son accord pour retirer le panneau s'il existe dans main ; la PR liste ce qui disparaît.
5. Trier sur téléphone : la planche du 1.12 (`TrierOffresV2`, `TrierOffresCurseurGauche`, `TrierOffresCurseurDroite` et leurs versions Sombre) remplace les cartes empilées. Intercalaires 1, 2, 3, curseur central Écarter <> Garder, sans « 1 sur 3 » au-dessus ni « Lire toute l'annonce ». Le visuel de l'écran est refait d'après la planche ; les stores, les routes et les tests ne changent pas.

## Tri des Envoyées : deux choix, téléphone et ordinateur (Kevin, 08.12.2026, 21 h 33)

Réponse A à la question sur la planche FiltresEnvoyees (rapport D0a, docs/conformite.md, n° 5). Remplace, pour le tri, les trois choix décidés le 15.11.

- Le tri des Envoyées a deux choix : « À relancer d'abord » (par défaut) et « Plus récentes d'abord », comme sur la planche FiltresEnvoyees. Un tri est de la logique : le même sur le téléphone et sur l'ordinateur (règle du 3.12).
- Sur le téléphone, le tri est un contrôle segmenté à deux options, comme la planche.
- « Plus anciennes d'abord » est retiré, y compris du tri de l'ordinateur. Kevin donne son accord pour ce retrait.
- Si un utilisateur avait gardé « Plus anciennes d'abord » comme tri (réglage du compte, ou adresse `?tri=anciennes`), il revient à « À relancer d'abord », sans message.

## Offres sans note : attendre la lecture de l'annonce, renoter quand le texte arrive (Kevin, 08.12.2026, 14 h 40)

Diagnostic du 3.12 (requête en lecture seule sur le serveur, 26.11 au 3.12) : 32 offres « Pas de note », toutes
classées « annonce sans texte ni extrait » ; aucune erreur de l'IA, aucun lien avec le budget. 20 LinkedIn et 1
jobs.ch sans texte ni extrait ; 11 jobup, dont 9 avaient reçu leur texte complet après coup. La notation passait
avant la lecture de l'annonce, et l'arrivée du texte ne remettait pas l'offre dans la file.

Décision :
1. Tant que la lecture de l'annonce est encore prévue, l'offre reste « Pas encore notée » au lieu de passer en
   « Pas de note ».
2. Quand le texte arrive (lu sur la page ou collé), l'état final « Pas de note » est levé et la notation reprend
   l'offre.
3. Une migration remet en notation les offres déjà bloquées qui ont un texte ou un extrait (9 au 3.12) ; chacune
   compte dans la formule du mois.
4. LinkedIn (annonces sans texte lisible) : à vérifier à part.

## Fin de l'audit du code : lots 10+, offres sans note, branches, suite (Kevin, 08.12.2026, 15 h 39)

L'audit du code est clos (constat du 8.12 : tous les lots fusionnés sauf « 10+ »). Réponses de Kevin :

1. Lots 10+ : pas de gros chantier de structure. Règle ajoutée à CLAUDE.md (§6) : tout lot qui touche un fichier le range au passage à sa place dans la structure cible de l'audit (docs/AUDIT.md, section C.3), dans un commit séparé « refactor: déplacement », avec la mise à jour des chemins écrits en dur (`frontend/vite.config.ts`, `frontend/scripts/poids.mjs`, `scripts/ci_formats.py`, `.github/workflows/audit-regles.yml`). Jamais de déplacement d'un fichier touché par un autre fil en cours.
2. Offres sans note : le correctif proposé le 3.12 est accordé (attendre la lecture du texte avant de noter, renoter à l'arrivée du texte, vérifier LinkedIn), avec la migration qui renote les 9 offres bloquées.
3. Branches : d'abord une PR qui récupère docs/12 et le registre IDE ; ensuite, les 80 branches restantes présentées avec une action proposée pour chacune, que Kevin approuve.
4. Ensuite, dans cet ordre : proposition de protection de `main` (branche à jour obligatoire avant fusion ou merge queue, avantages et inconvénients), sans la changer ; consignes de la session Maquette à partir des règles finales de F1 ; puis les décisions du 8.12 encore à suivre et les écrans reportés après l'audit, une PR par écran.

## Réponses aux 10 questions de maquette de D0 (Kevin, 09.12.2026)

Questions Q1 à Q10 de docs/conformite-recap-d0.md §4 (détail dans les rapports D0b cités). Les corrections d'interface se font après le gel, dans un fil à part ; chaque point attend dans docs/decisions/a-appliquer.md.

Acceptées telles que proposées : Q3, Q4, Q5, Q7, Q8, Q9, Q10.

- Q3 Mon profil : refaire d'après les planches, garder les blocs de l'app sous « Mon parcours ».
- Q4 Objectif du mois : construire la feuille dessinée et garder la page « Objectif ORP et sites ».
- Q5 Notifications : l'app reste telle quelle. La planche est corrigée : la ligne « E-mail en plus des notifications » est retirée des 14 planches Réglages (téléphone et ordinateur, clair et sombre), paquet jobA1_maquette_2026-12-09_reglages rangé dans docs/maquette/2026-12-02/ (LISEZMOI_REGLAGES_0912.md). Rien à coder ; l'écart n'est plus signalé.
- Q7 CV illisible, téléphone : suivre la planche du 2.12.
- Q8 Lecture du CV, ordinateur : barre seule, comme la planche du 2.12.
- Q9 Panneau de l'Assistant, ordinateur : suivre la planche (bulle et pastilles d'action).
- Q10 Administration › Suivi : garder les vrais noms des étapes de l'app.

Corrigées :

- Q1 Bilan › Résultats : refaire le téléphone d'après la planche et garder les blocs en plus sous « Le carnet ». La planche ordinateur existe déjà : l'onglet Résultats de BilanOrdinateur (état onglet = résultats). Ne pas la demander, la suivre.
- Q2 Fiche ORP : casse normale sur les deux formats, pas de capitales. Les noms d'entreprise suivent la règle d'affichage du 9.12 (sigles SA, AG, Sàrl… gardés).
- Q6 Réglages : une seule page Réglages. Connexions : Get'emAll seulement (ni Gmail ni Canva). La section « Extension du navigateur » reste sur cette page.

## Noms d'entreprise affichés en casse normale (Kevin, 09.12.2026)

Remplace la règle « 4 lettres ou moins » proposée le même jour. Appliquée le 10.12 dans le fil des corrections d'interface.

- Noms d'entreprise tout en capitales, affichage seul (les données enregistrées ne changent pas) : un mot de la liste des sigles connus reste en capitales (fichier dédié et modifiable : UBS, BCV, EPFL, CFF, SBB, CICR, HUG, CHUV, SIG, CERN, IKEA, AXA…), sans règle de longueur (« COOP » → « Coop », « LIDL » → « Lidl ») ; les formes juridiques gardent leur écriture (SA, AG, Sàrl, Sagl, GmbH, SNC, Ltd, Inc, & Cie) ; le reste prend une majuscule au début de chaque mot, sauf les petits mots à l'intérieur du nom (de, du, des, la, le, les, et, à, d', l') ; majuscule après un trait d'union (« SAINT-GOBAIN » → « Saint-Gobain ») ; élision en tête « L'ORÉAL » → « L'Oréal », à l'intérieur « CAFÉ D'ORIENT » → « Café d'Orient » ; accents gardés ; un nom qui a déjà des minuscules ne change pas (« kDrive »). Tests : COOP, LIDL, UBS, HÔPITAL DE LA RIVIERA, SAINT-GOBAIN, L'ORÉAL, CAFÉ D'ORIENT, INFOMANIAK NETWORK SA, kDrive. La PR liste les 20 noms en capitales les plus fréquents en base avec leur affichage, pour Kevin. Remplace la règle « 4 lettres ou moins » du même jour.

## Tri du jour à 3 offres fixées par le serveur (Kevin, 09.12.2026, appliqué le 13.12)

Remplace la règle du 22.10.2026 (docs/124 §D, « 3 offres, jusqu'à 5 quand le mois est à rattraper ») et, pour la ligne « Trier », la règle des lignes « À faire » du 3.12 (2026-12-03-1245-accueil-lignes, « compte toutes les non vues »).

Constat (Aujourd'hui sur ordinateur, 9.12) : l'éventail affichait « 5 offres à trier · 2 sur 5 » alors que la planche AujourdhuiOrdinateurV2 et le téléphone (TrierOffresV2) en ont 3. Le 5 venait de `DOSE_CATCH_UP`, pris quand le mois ORP est en retard. D'autres offres revenaient après le tri : la sélection n'était enregistrée nulle part, elle était recalculée à chaque chargement, et l'éventail recréé (fenêtre réduite en largeur téléphone puis agrandie) repartait sur les suivantes. La page « Trier les offres » ne regardait pas si le tri du jour était fait, et le tri fini n'était noté que sur l'appareil (localStorage).

1. Tri du jour : toujours 3 offres au plus, même quand le mois ORP est en retard. Titre « N offres à trier », compteur « K sur N », N ≤ 3. L'éventail garde au plus 3 cartes, puis 2, puis 1 (planches TrierOffresOrdinateurV2Deux et V2Une).
2. Le serveur fixe les 3 offres du jour (migration acceptée) ; le téléphone et l'ordinateur lisent cette même liste.
   - Jour = de minuit à minuit, heure de Zurich. La liste est fixée à la première ouverture du jour, sur l'un ou l'autre appareil, et ne change plus jusqu'au lendemain.
   - Une offre retirée ou expirée en cours de journée sort de la liste sans être remplacée.
   - Les offres non vues hors de la sélection restent dans Candidatures › Offres et dans le badge de l'onglet ; elles n'entrent pas dans le tri du jour.
3. Le téléphone garde les offres « Top du jour » dans le tri : même liste que l'ordinateur.
4. (13.12) La ligne « Trier » de l'Accueil et d'Aujourd'hui lit cette même liste : elle compte les offres non triées de la liste du jour et disparaît quand la liste est finie.
5. Tests : 7 offres non vues donnent un tri de 3 ; même liste sur les deux appareils ; rechargement, même liste ; changement de jour, nouvelle liste ; offre expirée, tri à 2 ; ligne « Trier » à 0, absente.

Application (13.12) : `GET /api/triage` (backend/src/jobbot/triage/service.py) ; la liste est gardée dans les réglages du compte (`settings`, clé `triage_day`), sans migration ; une liste vide n'est pas fixée (la première offre notée de la journée remplit le tri) ; la démo publique, en lecture seule, calcule la liste sans l'écrire. Une offre triée reste dans la liste avec son statut, et le tri reprend à la suivante sur les deux appareils.

## Consignes Maquette : 11 décisions (Kevin, 09.12.2026, 14 h 39)

1. Pastille Rendez-vous : compte les rendez-vous à noter (passés, sans notes). Rien à 0.
2. « Carte Objectif ORP d'Envoyées » sort de « Ce qui reste ouvert » : la carte a été retirée d'Envoyées le 3.12.
3. Cartes de liste : « Gardée » = signet 11 × 14 px juste après le titre ; « Provisoire » = ScoreTile à contour de 2 px, sans fond, de la couleur du chiffre, lue « …, provisoire » ; « Agence » va dans la ligne « Agence · Lieu » ; « Ajoutée par toi » est retirée.
4. Ajouts au §4 des consignes : tri du jour = 3 offres fixées par le serveur une fois par jour, les mêmes sur les deux appareils ; noms d'entreprise en capitales affichés en casse normale ; tri d'Envoyées à 2 options ; Réglages en une seule page, Connexions = Get'emAll seulement, la section Extension reste ; fiche ORP en casse normale.
5. Mettre jobA1_maquette_2026-12-03_tout.zip dans docs/maquette/2026-12-02/ et retirer le point ouvert. Le paquet n'est pas dans les fichiers du projet le 9.12 : le point reste ouvert.
6. Toast : 5 s partout ; bandeau « Annuler » : 6 s.
7. Jeton proposé --logo-tile-compact = 32 px, pour les cartes de liste fines. La carte d'offre du téléphone sera redessinée avec un rayon de 20 et des marges sur la grille de 4 ; paquet à venir.
8. Vérifier dans l'app les conditions WCAG 2.2.1 des « Annuler » : (a) un équivalent permanent ailleurs ; (b) pause au survol et au focus. Lister les « Annuler » sans équivalent et ajouter la règle.
9. Signet Gardée = icône de couleur, --icon-peach (#B4631F / #F2B98E), jamais --warning. Ajouter « Gardée = signet 11 × 14 px, --icon-peach ».
10. Règle d'affichage des noms d'entreprise en capitales : liste des sigles connus, formes juridiques, petits mots, trait d'union, élision, tests. La PR qui l'applique liste les 20 noms en capitales les plus fréquents.
11. Vérifier le contraste de --icon-peach sur les fonds des cartes, au moins 3:1 ; si un fond est sous 3:1, s'arrêter et le dire.

Résultats des vérifications (9.12) : point 11, aucun fond sous 3:1 (le plus bas : 3,92:1 sur #EEF1FC). Point 8, la pause au survol et au focus est en place ; les actions sans équivalent permanent sont listées dans docs/decisions/a-appliquer.md, Kevin décide pour chacune.

## Règles de la lettre de motivation (Kevin, 10.12.2026, 14 h 10)

Critique d'une lettre générée (offre Pictet, DevOps), chaque critique devient une règle appliquée par le générateur (prompt et contrôles après génération), en français et en anglais (et en allemand) :

- pas de paragraphe d'écarts ou de limites ; un manque détecté sert à choisir quoi mettre en avant, pas à l'écrire ;
- première phrase autonome, sans démonstratif renvoyant hors du texte ;
- phrase 1 = « I am applying for [titre] ([référence]) », avec un emplacement optionnel pour un référent ;
- paragraphes ouverts sur une réalisation, pas sur une catégorie d'exigence ;
- logistique (nationalité, domicile, mobilité) en une courte proposition en fin de lettre, et seulement si l'annonce la mentionne ;
- jamais d'auto-étiquette de séniorité (« junior ») ;
- une phrase de motivation liée à un élément précis de l'annonce, formulée comme un intérêt ;
- métriques = chaînes figées du profil insérées telles quelles, jamais reformulées ni arrondies, avec un contrôle qui le vérifie ;
- 4 paragraphes au plus et une limite de noms de technologies par phrase ;
- si le PDF est produit par jobA1 : pas de bloc expéditeur dupliqué et un vrai bloc destinataire.

Appliqué : docs/regles-lettre.md (prompt letter-v4, relecture letter-review-v3, llm/letter_rules.py, letters/pdf.py, letters/document.py). L'écran de Préparer (nom en double) suit dans une PR à part.

Réponses de Kevin du même jour (15 h 34) aux six questions :

1. Les règles vont dans docs/regles-lettre.md, cité dans CLAUDE.md. Le fichier sépare les contraintes dures des préférences de style, et donne les sorties cassées de la lettre Pictet en contre-exemples (« That product-oriented view… », le paragraphe d'aveu). Les cinq règles y figurent explicitement : pas de paragraphe d'écarts, pas de démonstratif orphelin en phrase 1, pas d'ouverture de paragraphe sur une catégorie d'exigence, pas d'auto-étiquette de séniorité, une phrase de motivation liée à l'annonce.
2. Technologies : trois au plus dans une phrase narrative, sans limite dans une énumération explicite introduite par deux points ou une parenthèse (« Lambda, API Gateway, S3, CloudFront » décrit une pile cohérente).
3. Référent en phrase 1 s'il est dans la consigne, sans nouveau champ. Le nom est inséré tel qu'il apparaît, jamais reformaté ; une recommandation sans nom complet donne « referred by a member of your team ».
4. Bloc destinataire par défaut : entreprise, « Ressources humaines », localité. La localité vient du champ lieu de l'offre, jamais d'une déduction ; sans lieu, la ligne est supprimée.
5. Nom en double : PDF dans la PR des règles, écran de Préparer dans une PR à part.
6. Métriques : les nombres sont immuables ; l'unité, le connecteur d'intervalle et le séparateur décimal suivent la langue de la lettre (« 1-3 min » → « 1 à 3 min », virgule décimale en français, point en anglais).

## Ordre des corrections d'interface après l'audit (Kevin, 10.12.2026, 15 h 10)

Réponses aux cinq questions du fil « Corriger l'interface après l'audit ».

1. Ordre validé : lot 1 (règles communes), lot 2 (« à refaire » de style seul), lot 3 (changements de parcours), lot 4 (écarts mineurs restants), puis le lot de performance CSS. Cartes de la liste Offres : pas d'attente de paquet. Carte du téléphone avec les jetons : rayon 20 (carte de liste), marges intérieures 12 ou 16 (grille de 4), tuile d'initiales de 32 px (jeton --logo-tile-compact, au § 2 de docs/consignes-maquette.md). La session Maquette aligne ses planches ensuite.
2. Chaque PR « à refaire » corrige aussi les écarts mineurs de la même page. Le lot 4 ne garde que les pages sans « à refaire ».
3. La règle actuelle reste : une réponse d'employeur ne change rien toute seule, la notification fait choisir. Le bandeau « statut changé par un e-mail » n'est pas codé. Les planches EnvoyeesStatut et CandidaturesOrdinateurStatut (et leurs versions sombres) ont tort sur ce point.
4. Glisser pour écarter : oui, planche CandidaturesGlisser, avec trois conditions.
   - Bouton équivalent : « Écarter » dans le menu ⋯ de la carte et dans le détail de l'offre (WCAG 2.5.1).
   - Bandeau « Remettre dans le tri », 6 s, en pause au survol et au focus.
   - Seuil : environ 40 % de la largeur de la carte, sinon la carte revient en place.
   Tests : glisser sous le seuil, rien ; au-delà, écartée et bandeau ; « Remettre », l'offre revient à sa place. Changement de comportement accordé, annoncé en 5 lignes dans la PR.
5. Le tri du jour à 3 et la fiche offre Indeed restent dans leurs fils ; le fil des corrections ne touche pas à leurs fichiers.

Q10 du 9.12 (Administration › Suivi, vrais noms des étapes) n'appelle aucun code : sa règle est écrite dans docs/regles-ecrans.md par la même PR.

## Fiche d'une offre provisoire (Indeed) : réponses de Kevin (Kevin, 13.12.2026)

Constat du 9.12 : la fiche d'une offre provisoire sur téléphone n'avait jamais été comparée à sa planche (OffreProvisoire, paquet score sobre du 1.12, état « Annonce illisible ») ; la démo n'avait pas cet état et l'audit D0 l'avait marqué comme fait. Écarts corrigés : date en pastille « Reçue le … » au lieu de la ligne de l'entreprise, plus de grille Taux · Contrat · Télétravail, « Extrait de l'alerte » en 15/700 foncé au lieu des petites capitales, logo sans cadre ni fond (décision du 4.12, point 4).

Réponses de Kevin aux deux questions :

1. Offre provisoire : la ligne « ! » qui dit ce qui manque s'affiche. Une information n'apparaît qu'une fois : si l'en-tête porte déjà une pastille « Provisoire », la pastille est retirée et la ligne reste (elle dit pourquoi et ce qu'il faut faire). Le carré de note à contour, avec son nom lu « …, provisoire », ne change pas.
2. « Modifier l'adresse » quitte le titre et passe dans le menu ⋯ de la fiche, en dernière entrée. La fonction est gardée, seul son emplacement change.

## CV : titre sans séniorité, certification une seule fois (14.12.2026)

Réponses de Kevin du 11.12, confirmées le 14.12, après le CV Auterion :

1. Chiffre NAGRA : en attente du choix de Kevin (« 1-3 min à 2-5 s » ou « 5-10 min à 30 s ») ; c'est le bloc du profil qui change, le CV et la lettre suivent.
2. Titre du CV : « DevOps / Platform Engineer », sans « Junior » ni mot plus fort.
3. CKA : une seule mention, dans Formation : « Certified Kubernetes Administrator (CKA) : en préparation, examen prévu en décembre 2026 ». Retirée du résumé et de l'expérience. Règle : une certification n'apparaît comme obtenue que si le profil donne une date d'obtention.

Appliqué : règles 16 et 17 et paragraphe « Certifications » de docs/regles-lettre.md.

## Trier sur téléphone : intercalaires, rond à glisser et carte (Kevin, 14.12.2026)

Constat (captures de Kevin, 14.12, app.joba1.ch/candidatures/trier en 399 × 872) : le rond de la barre Écarter / Garder s'arrêtait à 95 px du milieu, là où la planche TrierOffresCurseurDroite le dessine, et semblait bloqué ; la carte montrait deux intercalaires au plus, le début de l'annonce (présentation de l'entreprise) au lieu des exigences, des raisons sur deux lignes, le canton après la ville et un signet vide.

1. Intercalaires (remplace la consigne précédente) : un par offre à trier, N offres donnent N intercalaires numérotés, de gauche à droite 1 (« Offre 1 sur N », devant) puis 2, 3… N. Chacun passe derrière le précédent (z-index N − index) ; l'ordre du clavier et du lecteur d'écran reste 1 → N. Une offre triée : son intercalaire disparaît, les suivants avancent d'un cran et gardent leur numéro (« Offre 2 sur N »). En 390 px, le premier fait environ 150 px, les autres environ 56 px et se chevauchent ; rien ne déborde à 320 px. Tests avec N = 5, 3 et 1.
2. Rond à glisser : il va jusqu'au bout de la barre (choix sur la carte de décision, 14.12).
3. Citation : la phrase de l'annonce qui contient le plus de compétences du profil (pas la première phrase), 200 caractères au plus, ces mots surlignés comme sur la planche. Si aucune phrase ne correspond, pas de citation.
4. Raisons : une ligne chacune, 40 caractères au plus. Règle ajoutée à la consigne de l'IA, et « … » en dernier recours.
5. Pastilles contrat · taux · trajet : affichées si l'offre a la donnée, rien sinon.
6. Titre sur 2 lignes au plus avec « … » ; lieu sans canton quand la ville suffit (« Genève », pas « Genève, GE ») ; icône de Garder pleine comme sur la planche. « il y a 2 j » sur la planche est une erreur (jamais « il y a ») : ne pas l'ajouter.

Appliqué : la citation prend les mots clés demandés que le profil couvre (`keywords_asks`, `covered`) ; la consigne des points (score-v8 et score-v9) passe de « 12 mots au plus » à « 40 caractères au plus, espaces compris » ; aucune offre n'a de temps de trajet, la pastille de trajet ne s'affiche donc jamais, et la pastille télétravail, qui marche dans main, est gardée.

## Réponses de Kevin au rapport d'audit du 14.12.2026 (12 h 39)

Rapport : [docs/audit-2026-12/RAPPORT.md](https://github.com/0xCAF3D0OD/job-bot/blob/audit-2026-12/docs/audit-2026-12/RAPPORT.md) (branche `audit-2026-12`). Les numéros renvoient à ses questions et à ses écarts.

Oui aux recommandations des questions 1, 3, 5, 6, 7, 8, 10, 11, 12, 13 et 14.

- Question 2. Accueil : la phrase sous le titre est retirée, sans exception (aucune phrase d'explication hors carte, consignes § 4). Même chose pour les phrases sous les titres de section du Bilan et des Résultats.
- Question 4. En-tête de Compte : logo + titre en 30 px, comme tous les onglets (Candidatures, Bilan, Assistant, Compte). docs/design/regles.md § 6 est corrigé dans ce sens ; la session Maquette corrige sa planche Compte.
- Question 9. Production : Kevin déploie le dernier main vert, puis vérifie « 3 offres à trier ».
- Écart n° 2. « Garder » de l'éventail en bouton bleu plein (paire « Écarter » à contour + « Garder » plein, comme Trier).

Ordre des corrections : celui du rapport, une PR par page, d'abord les 4 bloquants. L'ordre 1 (fiche d'une offre) et les écarts n° 31, 55, 40 et 45 sont des changements de comportement : chacun s'annonce en 5 lignes dans sa PR, Kevin a donné son accord.

Planches : la session Maquette livre un paquet qui retire le nom réel et l'adresse d'alerte réelle de toutes les planches (remplacés par « Camille Exemple » et une adresse fictive), corrige les planches listées dans le rapport et ajoute les planches manquantes. D'ici là, aucune donnée réelle tirée d'une planche n'entre dans le code, les tests ou les captures.

## Réponses de Kevin aux questions du 14.12 (13 h 14)

Questions posées par le fil des corrections d'interface (pile de l'Accueil, cartes fines, feuilles du bas, n° 6 de l'audit) et par le fil du tri (points 2 et 3, rangés par ce fil).

4. Pile de l'Accueil : sous 740 px de hauteur, le dernier bloc peut recouvrir le titre du bloc précédent pour rester lisible en entier. Au-dessus de 740 px, la pile complète s'applique (chaque titre visible).
5. Cartes fines de la liste Offres : 72 px fixes, pas de 3e ligne. Un avertissement prend la place du lieu sur la ligne 2 (« Alpstack · Arnaque possible »).
   - « Retirée » et « Arnaque possible » : texte --warning et icône.
   - « Écartée », « À vérifier », « Déjà postulé », « Hors de tes filtres » : neutres (--text-secondary).
   - Plusieurs avertissements : le plus grave seulement, dans cet ordre : Arnaque possible, Retirée, Déjà postulé, Écartée, À vérifier, Hors de tes filtres.
   - Le nom lu de la carte dit l'avertissement et le lieu.
6. Toutes les feuilles du bas collées aux bords gauche, droit et bas, coins arrondis en haut seulement (BottomSheet). Remplace l'îlot du 17.11. PR à part.
7. Sous 360 px seulement : « Alertes » devient l'icône enveloppe (nom lu « Alertes »), titre de page à 22 px (--font-section), exemple du champ « Rechercher », nom lu du champ « Rechercher un poste, une entreprise, un lieu ».
8. Mettre à jour docs/consignes-maquette.md avec les règles du 14.12 une fois appliquées, et le dire à Kevin pour la session Maquette.

## Trier sur téléphone : raisons à 32 caractères, troisième pastille télétravail (Kevin, 14.12.2026)

Réponses de Kevin aux questions de la PR #1169 (règle du 14.12, 2026-12-14-1000-trier-telephone-carte) :

1. Raisons de Trier : 32 caractères au plus dans la consigne de l'IA (au lieu de 40, qui ne tenaient pas sur une ligne à 390 px) ; « … » en dernier recours à 320 px.
2. Troisième pastille de Trier : télétravail (le trajet n'existe dans aucune offre).

Remplace, pour la longueur des raisons, le point 4 de 2026-12-14-1000-trier-telephone-carte.

## Quatre écarts de comportement du rapport d'audit du 14.12

Kevin, 14.12, 14 h 44 (réponse A : oui aux quatre, chacun annoncé en 5 lignes dans sa PR).

- N° 5 : la démo garde les 5 onglets ; l'onglet Assistant ouvre une page simple « L'assistant n'est pas disponible dans la démo. » (pas de redirection vers l'Accueil).
- N° 20 : dans la démo, aucun appel au brouillon de relance ; le message d'exemple s'affiche, et la console ne montre plus d'erreur 403.
- N° 22 : la carte Rendez-vous est cliquable en entier, sans ⋯ ni « Modifier ». Ces actions passent dans le détail du rendez-vous ; la PR les liste avant/après pour qu'aucune ne disparaisse.
- N° 47 : la démo dépose un CV fictif (Camille Exemple), cohérent avec les compétences affichées.

## Bilan › Résultats, téléphone : « Le carnet » (14.12.2026, 17 h 16)

Décision de Kevin, réponse A :
« Noter ce qui a été convenu » ouvre directement la feuille de note du rendez-vous ORP (nouvelle adresse sous Rendez-vous), comme sur la planche BilanResultats.
Annonce en 5 lignes dans la PR, après la fusion de la PR Rendez-vous (accord donné).
En arrivant directement à cette adresse, la feuille s'ouvre au-dessus de la page Rendez-vous.

## Retirer les signes d'écriture IA (16.12.2026, 10 h 53 et 11 h 21)

Demande : appliquer docs/audit-2026-12/LISEZMOI-signes-ia.md (branche audit-2026-12) dans l'ordre : §0, PR 1, PR 2 après la PR 1, PR 3, et les points du §5 dans les PR de leur page. Ce document vaut accord pour les changements de comportement qu'il décrit.

Ligne de docs/decisions/a-appliquer.md, telle qu'écrite :

> 2026-12-16 · Textes générés et interface · Retirer les signes d'écriture IA (docs/audit-2026-12/LISEZMOI-signes-ia.md) · PR 2 à 4 (PR 1, textes envoyés aux employeurs : règle 18 de docs/regles-lettre.md). Réponses de Kevin du 16.12 : slogan « Moins chercher, plus vivre. » gardé ; second appel à l'IA gardé, un seul, compté dans le plafond ; objet de la relance « Relance : candidature [poste] » (espace insécable), « Nachfassen: Bewerbung als [poste] », « Follow-up: application for [poste] » (PR 1) ; lettre de démo : élision par la règle de letter_rules.opening_sentence, casse du titre inchangée, élision devant a, e, i, o, u, y et voyelles accentuées, jamais devant « h » (« de Head of Platform ») (PR 3) ; message de contact sans crochets : « Bonjour, », sans signature de l'IA, le prénom du profil ajouté par le code, rien sans prénom ; surlignage du §5 annulé (PR 1) ; relance sans nom : pas de signature, contrôle des signes avant la signature (PR 1).

Réponses de Kevin (11 h 21) :

1. Slogan « Moins chercher, plus vivre. » : gardé.
2. Second appel à l'IA : gardé, un seul, compté dans le plafond mensuel.
3. Objet de la relance : « Relance : candidature [poste] » (espace insécable avant le deux-points), « Nachfassen: Bewerbung als [poste] », « Follow-up: application for [poste] ».
4. Lettre de démo : élision par la règle de letter_rules.opening_sentence (variable `de`), pas une seconde fonction ; casse du titre inchangée ; élision devant a, e, i, o, u, y et voyelles accentuées, jamais devant « h ».
5. Message de contact : plus de crochets ; contact-v2.md commence par « Bonjour, » et ne signe pas ; le code ajoute le prénom du profil (jamais envoyé à l'IA, règle X-5) ; sans prénom, pas de signature. Le surlignage du §5 (ContactsPanel) est annulé.
6. Relance sans nom : pas de signature ; le contrôle des signes passe avant la signature.

Administration, Test utilisateurs (12 h 08) : [2026-12-16-1208-administration-test-utilisateurs.md](2026-12-16-1208-administration-test-utilisateurs.md).

Appliqué par #1197 (textes, llm/style.py), #1198 (serveur et lettre de démo), #1199 à #1203 (pages), #1204 (Administration), #1205 (extension), #1206 (test de la lettre de démo) et la PR de fin (contrôle du tiret cadratin dans frontend/scripts/regles.py). Règles : docs/regles-lettre.md n° 18, docs/regles-ecrans.md §1 et §12.

## Administration, Test utilisateurs : étape jamais atteinte et étape en cours (16.12.2026, 12 h 08)

Réponse de Kevin à la question du fil « Retirer les signes d'écriture IA » (le tiret cadratin des cases vides du tableau) :

- Étape jamais atteinte : tiret court « – » (U+2013, pas de tiret cadratin) en `--text-secondary`, nom lu « pas encore ».
- « en cours » seulement si l'étape a commencé sans être terminée ; sur téléphone, coupé par « … » s'il ne tient pas, avec le texte complet dans le nom lu.
- Aucune cellule vide sans nom lu. Rien ne déborde à 320 px.
- Captures à 390×844 et 1440×900, en clair et en sombre, avec un compte qui n'a pas commencé, un compte en cours et un compte qui a fini.

Application : une étape « a commencé » quand l'étape d'avant est atteinte ; la première (Alerte) n'a pas d'étape d'avant, elle reste « pas encore » tant qu'elle n'a pas de date (le serveur ne donne que les dates des étapes).

## Filtres : pastille choisie et phrase des offres écartées (16.12.2026, 20 h 52)

Questions posées après la comparaison des filtres aux planches du 2.12 (#1210) : la pastille de contrat choisie demandée « en encre pleine » alors que les planches la teintent, et la phrase de la planche « Tu les retrouves dans Suivi », fausse sans onglet Suivi.

Réponses de Kevin :

1. Pastille de contrat choisie : teintée (--primary-soft), comme les planches et la règle « puce choisie ». Le bouton plein reste réservé à « Afficher N offres ». La consigne « encre pleine » était fausse.
2. Sous « Masquer les offres écartées » : « Éteins ce réglage pour les voir dans la liste. » La planche sera corrigée par la session Maquette.

Rien à coder : l'app faisait déjà les deux. Règle dans docs/regles-ecrans.md (Filtres) et docs/consignes-maquette.md §4.

## Lettres de certificat signées sans crochets (Kevin, 16.12.2026, 21 h 52)

Point resté ouvert après le chantier « Retirer les signes d'écriture IA » : backend/src/jobbot/certificates/letters.py signait « [ton prénom et nom] » quand le profil n'avait pas de nom.

Ligne de docs/decisions/a-appliquer.md, telle qu'écrite :

> 2026-12-16 · Lettres de certificat (correction, certificat intermédiaire) · Jamais de « [ton prénom et nom] » : sans nom dans le profil, un champ « Ton nom » (obligatoire) s'affiche sur place avant de rédiger, le nom saisi est enregistré dans le profil, puis la lettre est signée avec ; règle dans docs/regles-lettre.md : aucun texte entre crochets dans une lettre générée. Tests : profil sans nom, champ affiché et lettre signée avec le nom saisi ; profil avec nom, pas de champ. Comportement : annonce en 5 lignes dans la PR (accord donné). Réponses de Kevin du 16.12, point 3.

Réponse de Kevin (point 3 de ses réponses du 16.12) :

- Jamais de « [ton prénom et nom] » dans une lettre.
- Avant de générer, si le profil n'a pas de nom, un champ « Ton nom » (obligatoire) s'affiche sur place ; le nom saisi est enregistré dans le profil, puis la lettre est signée avec.
- Comportement : annoncé en 5 lignes dans la PR (accord de Kevin).
- Règle dans docs/regles-lettre.md : aucun texte entre crochets dans une lettre générée.
- Test : profil sans nom, champ affiché, lettre signée avec le nom saisi ; profil avec nom, pas de champ.

Les points 1 et 2 du même message (filtres) sont appliqués dans un autre fil. Règle : docs/regles-lettre.md n° 19.

## Premiers pas sur téléphone sans « Tout est prêt » ni tri (Kevin, 2.12.2026, feu vert le 17.12.2026)

Ligne de docs/decisions/a-appliquer.md, telle qu'écrite :

> 2026-12-02 · Premiers pas, téléphone · Retirer l'écran « Tout est prêt » (doublon de l'Accueil « C'est prêt ») et l'entrée du tri d'onboarding (le composant reste, la ligne « Garder tes premières offres » y mène) ; retirer la ligne des valeurs par défaut seulement si Compte affiche chacune d'elles. À annoncer en 5 lignes, captures avant | après à 390×844.

Condition de Kevin (17.12) : seulement si la planche du téléphone n'a plus cet écran ; lister dans la PR ce que l'écran contenait et où chaque information ou action se retrouve ; s'arrêter si quelque chose disparaissait sans équivalent.

Vérifié : le paquet alerte_pile_complet du 2.12 (docs/maquette/2026-12-02/alerte-pile/LISEZMOI.md) dessine sur téléphone 6 questions, l'alerte en pile (« Étape 7 sur 7 »), puis l'Accueil (AccueilAlerteCreee) ; ni tri ni « Tout est prêt ». Chaque élément de l'écran a son équivalent (liste dans la PR) : rien ne disparaît.

Règle : docs/regles-ecrans.md §10.

## Cartes fines de la liste Offres : réponses de Kevin (17.12.2026, 11 h 03)

Réponses aux trois questions du fil « Ranger a-appliquer puis cartes fines et feuilles du bas ». Elles complètent le point 5 des réponses du 14.12, 13 h 14 (2026-12-14-1314-reponses-lisezmoi.md) et la ligne « Cartes fines du 3.12 » du 14.12.

1. Carte d'offre, téléphone : taux, contrat, télétravail et « Reçue le » sont retirés de la carte. Ils restent uniquement dans « L'offre en bref » de la fiche d'offre. La carte garde 72 px de haut, aucun retour à la ligne ne l'agrandit.
2. Place du lieu sur la carte du téléphone : une seule information à la fois, choisie dans cet ordre de priorité : Arnaque > Retirée > Déjà postulé > Écartée > À vérifier > Hors de tes filtres > raison d'un filtre > Profil à compléter > Spontanée > lieu. Si plusieurs états s'appliquent, seul le premier de la liste s'affiche. Un test vérifie cet ordre.
3. Ordinateur : les cartes d'offre ne changent pas. Seuls le badge « 99+ » et le titre du jour collé en haut s'appliquent aussi à l'ordinateur.

Rappel du 14.12 : cartes de 72 px fixes, une ligne de titre, une ligne « entreprise · lieu », rayon 20, tuile de 32 px, note à droite ; « Retirée » et « Arnaque possible » en --warning avec icône, les autres neutres ; le nom lu de la carte dit l'avertissement et le lieu ; badge de l'onglet Offres plafonné à « 99+ », nom lu avec le nombre exact.

## Exemple de relance sans crochets (Kevin, 17.12.2026, 11 h 28)

Suite de [2026-12-16-2152-lettres-certificat-sans-crochets.md](2026-12-16-2152-lettres-certificat-sans-crochets.md) : l'exemple de relance de la démo signait encore « [ton prénom et nom] ».

Ligne de docs/decisions/a-appliquer.md, telle qu'écrite :

> 2026-12-17 · Exemple de relance et textes à copier · La règle 19 vaut pour tout texte prêt à envoyer : l'exemple de relance de la démo signe « Camille Exemple » ; un compte sans nom reçoit une relance sans signature ; un test refuse « [ » … « ] » dans tout texte généré ou d'exemple qu'on peut copier ou envoyer (lettres, relances, exemples de la démo). PR à part. Réponse de Kevin du 17.12.

Réponse de Kevin :

- Exemple de relance : oui, la règle 19 s'applique (aucun texte entre crochets dans un texte prêt à envoyer). PR à part.
- Démo : l'exemple signe « Camille Exemple ».
- Compte sans nom : relance sans signature (règle actuelle des relances).
- Un test refuse « [ » … « ] » dans tout texte généré ou d'exemple qu'on peut copier ou envoyer (lettres, relances, exemples de la démo).

Règle : docs/regles-lettre.md n° 19, réécrite.

## Demande de prise en charge d'une formation sans crochets (Kevin, 17.12.2026, 12 h 03 et 12 h 08)

Suite de [2026-12-17-1128-relance-sans-crochets.md](2026-12-17-1128-relance-sans-crochets.md) : la demande à l'ORP de la page Formations gardait « [nom du conseiller] », « [montant] », « [durée] » et « [ton prénom et nom] ».

Ligne de docs/decisions/a-appliquer.md, telle qu'écrite :

> 2026-12-17 · Bilan › Formations, demande de prise en charge · Aucun texte entre crochets : « Bonjour Madame X, » ou « Bonjour Monsieur X, » si la civilité du conseiller ORP est écrite (« Mme », « Madame », « M. », « Monsieur »), sinon « Bonjour, » ; coût et durée repris de la fiche ou de deux champs facultatifs, la phrase ne garde que les valeurs connues, sans ponctuation orpheline ; signature du profil, sinon « Ton prénom et nom » obligatoire avant la demande. Test de tous les cas. Annonce acceptée par Kevin le 17.12.

Réponse de Kevin (12 h 03) : même règle que la relance, PR à part ; aucun texte entre crochets ne doit jamais apparaître ni partir.

1. Salutation : « Bonjour, » par défaut ; « Bonjour Monsieur X, » ou « Bonjour Madame X, » si le profil ORP a le nom du conseiller et que la civilité est connue.
2. Coût et durée : repris de la fiche s'ils sont connus ; sinon la phrase est retirée, pas remplacée. Deux champs facultatifs, « Coût (facultatif) » et « Durée (facultatif) » ; remplis, la phrase revient.
3. Signature : prénom et nom du profil ; s'ils manquent, champ « Ton prénom et nom » dans l'écran, l'envoi attend. Pas de lettre sans signature.
4. Test : jamais « [ » ni « ] », dans tous les cas.

Accord sur l'annonce (12 h 08), avec deux précisions :

1. Civilité : « M. » et « Monsieur » comme « Mme » et « Madame » ; nom seul sans civilité : « Bonjour, », jamais « Bonjour Nom, ».
2. Coût et durée : une seule valeur connue, la phrase ne garde qu'elle, sans vide ni ponctuation orpheline ; cas ajouté au test.
3. Planche au prochain paquet de maquette : la PR liste le bloc comme « planche à venir, composants existants ».

Règle : docs/regles-lettre.md n° 19.

## Espacements du téléphone : réponses de Kevin (17.12.2026, 20 h 05)

Réponses aux questions 1 à 3 du rapport d'audit des espacements du 17.12 (branche audit-espacements, docs/audit-espacements/RAPPORT.md), point 4 du message de Kevin.

- Gouttière : 20 px.
- Entre deux cartes ou sections : 20 px ; sous un titre de section : 12 px. Les écarts de 16 et 22 px se ramènent à ces valeurs.
- Feuille Formations : hauteur du contenu, 90 % de l'écran au plus, défilement intérieur au-delà.

## Confirmations sur place à la place du bandeau « Annuler » (Kevin, 17.12.2026, 17 h 02, et 18.12.2026, 13 h 32)

Suite de la ligne du 9.12 de docs/decisions/a-appliquer.md (« Actions rares qui détruisent ») et du point 3 du contrôle de conformité du 17.12 : six suppressions passaient par le bandeau seul, sans moyen de revenir en arrière après 6 s (WCAG 2.2.1).

Ligne de docs/decisions/a-appliquer.md, telle qu'écrite le 9.12 :

> 2026-12-09 · Actions rares qui détruisent · Confirmation sur place avec InlineConfirm avant l'action (pas de fenêtre par-dessus l'écran) et plus de bandeau « Annuler » : suppressions (profil, recherche d'alerte, « Tu ne suis plus », contact, document et bloc du parcours, question, entraînement, rendez-vous ORP, candidature, retour d'entretien), révocation de l'extension et de l'agenda, carte Google Emplois masquée, premiers pas masqués, phrase retirée de la lettre, notifications marquées comme lues ; à vérifier : candidature retirée (Préparer), « Classée sans réponse », informations ajoutées à l'offre. Changement de comportement accordé par Kevin (9.12) : la PR l'annonce en 5 lignes avec la liste. Le bandeau reste pour les actions fréquentes qui ont un équivalent permanent (écarter une offre → « Remettre dans le tri »). Fil des corrections d'interface.

Réponse de Kevin du 17.12 (17 h 02), option A d'une question à deux voies (décision du 9.12 ou corbeille de 30 jours) :

1. On applique la décision du 9.12 : InlineConfirm avant chaque suppression rare, sans bandeau « Annuler », sans minuteur, sans migration.
2. Pas de corbeille, pas de « Supprimés récemment », pas de migration.
3. Les deux clés d'accès (agenda, extension) gardent « Relier de nouveau » comme équivalent permanent.
4. Une PR par page, qui retire sa ligne de a-appliquer.md et écrit la règle dans docs/regles-ecrans.md.
5. Une page sans planche qui dessine son InlineConfirm : s'arrêter et demander la planche.

Paquet de Maquette du 18.12 (« confirmations », 60 planches, 15 écrans au téléphone et sur ordinateur, clair et sombre ; LISEZMOI dans docs/maquette/2026-12-18/confirmations/). Annonce en 5 lignes acceptée par Kevin le 18.12 (13 h 32), avec ces réponses :

1. Annonce acceptée : 15 écrans (avec RetourEntretienConfirmer et GoogleEmploisConfirmer).
2. Retour d'entretien : InlineConfirm rouge. Carte Google Emplois : InlineConfirm bleu. « Tu ne suis plus » et « phrase retirée de la lettre » gardent le bandeau « Annuler » de 6 s pour de bon (actions fréquentes qu'on peut refaire, règle du 9.12).
3. « Classée sans réponse » et informations ajoutées à l'offre : bandeau gardé, avec un équivalent permanent dans « ⋯ » (à vérifier qu'il existe). Vérifié le 18.12 : « Classée sans réponse » a « Changer le statut » dans le ⋯ de la candidature ; les informations ajoutées à l'offre n'ont pas d'équivalent (seul « Modifier l'adresse »), question posée.
4. Bouton bleu pour « Masquer » et « Tout marquer » : oui. Toasts au passé, avec le nom de l'objet quand il tient : oui.

## Fiche teintée par le logo (Kevin, 18.12.2026, 14 h 07)

Paquet fiche-logo-teinte du 18.12 (docs/maquette/2026-12-18/fiche-logo-teinte/), accord avec une correction :

- La couleur de l'entreprise n'est pas calculée sur le téléphone. Elle est calculée une seule fois par entreprise, au moment où le logo est récupéré, puis enregistrée avec l'entreprise : une couleur hexadécimale, ou vide si le logo n'a pas de couleur vive.
- Le téléphone et l'ordinateur lisent cette valeur. Aucun calcul dans le navigateur.
- Règle de calcul : LISEZMOI du paquet, §3 (couleur vive la plus présente ; saturation sous 45 % ou luminosité sous 35 % ignorées ; mélange à 18 % au plus, baissé par paliers de 2 % si un contraste n'est pas tenu).
- Orange et rouge gardés. Jeton --hero-tint-max 18 % accepté.
- Exception à la règle du 4.12 (logo sans cadre ni fond) : dans la zone sombre du haut de la fiche seulement, le logo garde une tuile blanche, sinon un logo noir disparaîtrait. Partout ailleurs, il reste sans cadre ni fond.
- C'est un changement de données : la PR cite les règles de docs/regles-securite-donnees.md concernées.

## Notifications du téléphone : « ⋯ », archiver, glisser et appui long (Kevin, 18.12.2026, 14 h 07)

Planches Notifications et NotificationsSombre du paquet 1 du 17.12 (docs/maquette/2026-12-17/p1_bloquants/), point B.1 du POUR_CODE du 17.12 au soir.

- Accord pour la migration annoncée : colonne `notifications.archived_at` ; une notification archivée reste en base, sort de la liste et du compteur « Non lues », reste dans l'export, part avec les autres au bout de 90 jours ou à la suppression du compte. Pas d'écran des archives.
- Une notification non lue qu'on archive n'est pas marquée comme lue : « Annuler » la remet comme avant (recommandation acceptée avec l'accord).
- Glisser et appui long ajoutés dans la même PR, comme dessinés (choix de Kevin, 18.12, 14 h 08).
- Le « ⋯ » de 44 px prend la place du chevron ; il ouvre la feuille Archiver / Marquer comme lu, la même que l'appui long ; pas de « ⋯ » sur les têtes de groupe.
- Indice de l'appui long à la première visite seulement : écart de 44 px de la 1re carte, puis anneau de 48 px deux fois ; rien en mouvement réduit.
- Ordinateur inchangé tant que Kevin n'a pas décidé (section D du POUR_CODE).

## Sections repliables des listes (Kevin, 18.12.2026, 14 h 29)

Paquet listes-onglets du 18.12 (docs/maquette/2026-12-18/listes-onglets/), annonce acceptée :

- Les sections des listes de Candidatures deviennent des onglets (intercalaires) : Offres (Les plus proches, Autres offres), Envoyées (À relancer, Entretiens, Cette semaine, Plus tôt), Rendez-vous (À venir, À noter, Passés). L'onglet est un bouton dans le titre de la section, avec aria-expanded et aria-controls.
- Toucher l'onglet replie ou rouvre la section. Tout est déplié à chaque ouverture de l'écran. L'état n'est pas enregistré : ni donnée, ni appel au serveur.
- Jeton --ease-soft : cubic-bezier(.2, 0, 0, 1), dans les deux sens. Déplier en --motion-open (500 ms), replier en --motion-close (350 ms).
- Contrôle de conformité contre les 24 planches du paquet (dépliées et repliées, clair et sombre) et contre animations/*.mp4 pour le mouvement.
- Ordinateur : le repli s'applique aussi, mais rien n'est codé côté ordinateur avant les planches ordinateur de Maquette (tri, filtres, pastille Rendez-vous).
- EnvoyeesStatut : Maquette la refait (pile et onglets) dans le prochain paquet ; d'ici là, elle ne sert pas de référence.

## Glisser pour écarter et indice, liste Offres du téléphone (Kevin, 18.12.2026, 18 h 22)

Paquet listes-pile du 18.12 (docs/maquette/2026-12-17/listes-pile/, LISEZMOI §3), planches CandidaturesSelection, CandidaturesGlisser et CandidaturesIndice du paquet listes-onglets du 18.12 ; les quatre changements de la pile acceptés par Kevin le 18.12 à 13 h 32 (dont l'indice) :

- Glisser pour écarter sur les cartes fines : ne pas le livrer sans le mode « Sélectionner », qui sert d'équivalent permanent.
- La feuille suit le doigt et découvre « ✕ Écarter » (--swipe-discard). Seuil : 35 % de la largeur (le même que le tri du jour) ; au seuil, le libellé passe à 108 %.
- Lâchée après le seuil : la feuille sort en 300 ms, la pile se resserre (350 ms), puis le message « Offre écartée · Annuler ». Lâchée avant : elle revient en 200 ms.
- Indice : une seule fois, la feuille du haut glisse de 112 px puis revient avec un petit rebond ; plus jamais après le premier vrai glisser ; jamais si le téléphone demande moins d'animations.
- Sélection : la feuille cochée prend --linked-selected-bg et un trait --action de 1,5 px en haut.

Remplace la ligne de a-appliquer.md du 10.12 (seuil d'environ 40 %, « Écarter » dans un menu ⋯ de la carte, que les feuilles de la pile n'ont plus) :

- 2026-12-10 · Liste Offres, téléphone · Glisser une carte pour l'écarter (planche CandidaturesGlisser) : seuil d'environ 40 % de la largeur de la carte, sinon elle revient en place ; équivalent sans geste « Écarter » dans le menu ⋯ de la carte et dans le détail de l'offre (WCAG 2.5.1) ; bandeau « Remettre dans le tri » 6 s, en pause au survol et au focus. Tests : sous le seuil rien, au-delà écartée et bandeau, « Remettre » remet l'offre à sa place. Changement de comportement accordé : annonce en 5 lignes dans la PR. Fil des corrections d'interface.

## Animations au téléphone : réponses au contrôle du 18.12 (Kevin, 18.12.2026, 19 h 18 et 19 h 22)

Rapport : fichier du projet animations-telephone-1812/RAPPORT.md (T1 à T6, film image par image à 390 px).

- T1, T2, T3 : accord ; la liste Offres sur les jetons du mouvement (#1263).
- T4 : l'écran de lancement (§53, #847) reste, uniquement au démarrage à froid tant que le code de l'application se charge ; jamais lors d'une navigation interne ; pas de durée minimale. Le squelette prend le relais pour les données.
- T5 : Figtree hébergée par l'application et préchargée ; chaque segment du sélecteur garde au moins 8 px de marge intérieure, quelle que soit la police.
- T6 : fil à part pour l'encodage à l'import ; d'ici là, un titre trop long ou abîmé se coupe avec « … » sur une ligne, sans faire grandir la carte ; un titre inventé dans les tests, jamais de données réelles.
- Feuille du bas : alignée sur consignes-maquette.md §2 (entrée --motion-sheet, 24 px et 300 ms ; sortie 200 ms ; fond assombri en fondu de 200 ms ; plus de courbe en dur), dans une PR à part. Les durées du repli des sections (--motion-open 500 ms, --motion-close 350 ms) ne changent pas.
- Fiche d'une offre : --motion-enter à l'ouverture, --motion-exit au retour, au lieu du fondu de 200 ms et du glissé de 250 ms en dur.
- Trier, mouvement réduit : accord (#1267).
- Glisser pour écarter sur les cartes fines : pas livré sans le mode « Sélectionner », qui sert d'équivalent permanent.
- Prochain contrôle filmé : ajouter le repli des sections (#1256) et le glisser pour archiver des notifications, une fois codés.

## Titre abîmé à l'import (Kevin, 18.12.2026, 19 h 18)

- T6 du contrôle des animations (« â€“ IsovalentÂ ») : un fil à part pour l'encodage à l'import.
- D'ici là, un titre trop long ou abîmé se coupe avec « … » sur une ligne, sans faire grandir la carte.
- Pas de données réelles dans les tests : reproduire avec un titre inventé.

## Relecture des alertes sans effacer (Kevin, 18.12.2026, 20 h 35)

- Oui pour `jobbot reparse --appliquer`, après une petite PR : dans `_correct_offers`, ne jamais remplacer une valeur non vide par une valeur vide (titre, entreprise, lieu), et ne recalculer canton, coordonnées et empreinte que si le lieu change vraiment. Raison : `fill` complète des champs vides après l'import ; la relecture les effacerait.
- Test avec des données inventées : offre importée sans entreprise, complétée par `fill`, puis reparse : l'entreprise reste. Citer R-1 dans la PR.
- Ensuite : reparse à blanc (chiffres par compte, sans nom ni adresse ; s'arrêter si « à corriger » dépasse nettement le nombre de titres abîmés), sauvegarde manuelle, `--appliquer`, vérifier le titre sur la fiche.

## Listes à 80 px, en-tête qui se replie, Alertes et Sélectionner (Kevin, 18.12.2026, 21 h 05, 21 h 08 et 22 h 31)

Paquet listes-80 du 18.12 (docs/maquette/2026-12-18/listes-80/), décisions de Kevin (« fais comme ça », 21 h 05 et 21 h 08) :

1. Les listes en pile passent à 80 px par élément visible (au lieu de 72).
2. « Tout effacer » n'apparaît qu'à partir de 2 filtres actifs. Avec un filtre, le × de la puce suffit.
3. Le lien « Alertes » quitte l'en-tête de Candidatures. La page « Alertes reçues » se trouve dans Compte › Ma recherche › Alertes e-mail. Un encart orange apparaît dans la liste seulement quand une alerte n'a pas pu être lue.
4. « Sélectionner » quitte l'intercalaire « Les plus proches » et prend la place d'« Alertes », en haut à droite. En mode sélection, le × apparaît au même endroit. Sur ordinateur, « Mes alertes e-mail » devient « Sélectionner ».
5. En mode sélection, « Annuler » en bas est retiré : le × en haut fait la même chose. « Écarter 2 offres » prend toute la largeur.
6. L'en-tête de Candidatures, Envoyées et Rendez-vous reste accessible au défilement : la recherche, les filtres, « + » et les onglets restent en haut ; la ligne du titre se replie quand on descend et revient dès qu'on remonte.

Réponses de Kevin du 18.12, 22 h 31 :

1. Accord, si l'encart ne reçoit que le nombre d'alertes en erreur et le lien vers Alertes reçues (ni adresse ni contenu d'e-mail).
2. Une alerte compte si son dernier e-mail reçu, de moins de 7 jours, est illisible. L'encart part quand un e-mail plus récent de la même alerte est lu, ou 7 jours passent, ou le problème est réglé (relecture réussie, alerte supprimée). Ouvrir la page ne le fait pas partir. Tests avec des données inventées pour les trois cas.
3. Intercalaire de la section en cours collé sous l'en-tête : oui, plus tard, paquet à part.
4. Pas de menu derrière « + » : il ouvre toujours « Ajouter une offre ». Une ligne « Ajouter une alerte e-mail › » en bas de cette feuille ; planche (clair et sombre) au prochain paquet listes de Maquette, ne pas coder avant.
5. « Retour en haut » en sombre : --snackbar-bg / --snackbar-text, au prochain paquet listes.

## Aucune erreur technique à l'écran (Kevin, 20.12.2026, 14 h 23 et 14 h 26)

- Règle absolue, dans CLAUDE.md : aucune erreur technique ne s'affiche jamais à l'utilisateur. Ni message de serveur, ni nom de variable, ni nom de fournisseur (Anthropic…), ni code HTTP, ni trace, ni texte d'exception.
- Constat : dans l'Assistant, une clé refusée a affiché « clé API Anthropic refusée : vérifier JOBBOT_ANTHROPIC_API_KEY », en rouge, dans la conversation.
- Audit : tous les endroits où un texte venant du serveur ou d'une exception peut arriver à l'écran, en tableau (fichier, ligne, ce qui peut s'afficher).
- Serveur : les réponses d'erreur ne renvoient qu'un code d'erreur connu (« assistant_indisponible », « reseau », « inconnu »…), jamais le texte interne. Le détail technique part dans les journaux, sans donnée personnelle.
- Interface : chaque code a un message écrit pour l'utilisateur, qui dit ce qu'il peut faire. Pour l'Assistant : « L'Assistant est indisponible pour le moment. » avec un bouton « Réessayer ». Un code inconnu affiche un message générique, jamais le texte reçu.
- Format selon la règle des messages : dans la conversation pour l'Assistant, état d'erreur de la page pour un chargement, toast noir pour une action qui échoue.
- Une clé d'IA refusée ou un quota dépassé prévient l'exploitant : journal et notification à l'administration, pas à l'utilisateur.
- Tests : chaque appel en échec (clé refusée, délai dépassé, erreur 500, réponse illisible), sans texte technique à l'écran. Un contrôle en CI qui échoue si un err.message ou un detail de réponse est affiché directement.
- Réponses aux questions (14 h 26) :
  1. Les quelque 130 messages du serveur deviennent tous des codes, même ceux déjà lisibles ; leurs phrases passent dans l'interface.
  2. Un message avec un nombre : le code et le nombre seul, la phrase écrite dans l'interface.
  3. Alerte à l'exploitant (cloche et téléphone, lien vers Administration) : la première dès la première erreur, pas à heure fixe ; ensuite au plus une par jour tant que le problème dure ; un message « rétabli » quand il est réglé. Aucune partie de la clé dans l'alerte.
  4. Pas de bouton à contour seul (réservé à l'action secondaire d'une paire) : « Réessayer » est l'action principale, bouton bleu plein. Une ligne dans a-appliquer.md pour que Maquette dessine l'état d'erreur de l'Assistant (téléphone et ordinateur, clair et sombre), puis l'app s'aligne sur la planche.

## État d'erreur de l'Assistant et erreurs dans Administration (Kevin, 21.12.2026, 9 h 56 et 10 h 21)

- Administration : le texte technique reste caché, avec un renvoi aux journaux. Même règle que l'état d'erreur de l'Assistant.
- Planches livrées par Maquette : AssistantErreur et AssistantErreurAttente, téléphone et ordinateur, clair et sombre (paquet jobA1_maquette_2026-12-21_assistant-jetons, qui passe aussi les 18 planches Assistant aux jetons).
- Accord sur les cinq points annoncés : la panne dans une bulle de l'Assistant, « Réessayer » en bouton bleu plein sous la bulle, l'état « Réessayer dans N s » grisé, la durée donnée par le serveur, les autres codes sans bouton ; le style des planches et la règle Administration dans la même PR.
- Décompte : il suit la durée donnée par le fournisseur (Retry-After ou équivalent), 60 s au plus. « 30 s » sur la planche n'est qu'un exemple. Sans durée du fournisseur : pas de décompte, « Réessayer » actif tout de suite.
- Pendant un nouvel essai : le bouton disparaît, les trois points d'attente de l'Assistant s'affichent (état déjà dessiné). Pas de double envoi.
- Erreurs qu'un nouvel essai ne règle pas : la bulle s'affiche sans bouton, comme pour une question refusée ou trop large. C'est le cas d'une clé refusée et du budget IA du mois épuisé. Le détail technique va dans les journaux, et dans Administration selon la règle déjà donnée.
- Dans la même PR : le style des 18 planches Assistant passées aux jetons, et la règle Administration (texte technique caché, renvoi aux journaux).

## Commande reparer-titres (Kevin, 21.12.2026)

- Titres abîmés : option A, `jobbot reparer-titres`.
- Sans option (à blanc) : nombre d'offres à réparer par compte, plus 5 exemples avant/après.
- Ne jamais écrire un champ vide par-dessus un champ rempli.
- Rejouable : la relancer ne change pas une offre déjà réparée.
- `--appliquer` exige une sauvegarde de moins de 24 h.
- Commandes exactes, dans l'ordre : à blanc, sauvegarde, `make prod-sauvegardes`, `--appliquer`.

## Lien « Aide » sans contact (contrôle du 20.12, N26)

Kevin, 21.12, 10 h 21, point 5 : « Je renseigne l'adresse de contact en prod, sans code. Tant qu'elle est vide, le lien « Aide » est masqué. »

Appliqué : téléphone (Compte) et ordinateur (panneau du compte), règle dans docs/regles-ecrans.md.

## Chargement de la liste des offres : réponses au contrôle du 20.12 (Kevin, 21.12.2026, 10 h 21)

Rapport : contrôle du 20.12 sur la production (19d15d5), défauts N2, T2 et T4.

- N2, T2 et T4 dans une même PR. T5 reste au fil des animations.
- Ce que la PR fait (constaté en local à 390 px, données retardées de 1,3 s) : la pile n'est plus remplacée par une liste vide placée sous le squelette ; l'onglet « Les plus proches » arrive dans la même image que les offres ; « Sélectionner » est déjà dans l'en-tête pendant le chargement, comme sur la planche CandidaturesChargement ; plus de blocs gris d'une autre forme avant la pile. CLS de 0,87 à 0,0001.
- T4 : le voile du premier chargement (logo qui saute et nom de la page, par-dessus la page qui montre déjà son squelette après 1 s) est retiré sur toutes les pages : un seul état de chargement, le squelette, comme décidé le 18.12.
- T2 (cartes délavées) n'a pas été reproduit : l'entrée des cartes dure 320 ms et finit à opacité pleine. Les captures du contrôle ont été prises panneau du navigateur caché, ce qui fige les animations.

## Recherche déclarée à l'ORP : Annuler et libellé unique (Kevin, 21.12.2026, 10 h 21)

Rapport : contrôle du 20.12 sur la production (19d15d5), défauts N4 et N9.

- N4, coche « déclarée » : bandeau « Recherche déclarée · Annuler », 6 s, même composant que « Notification archivée » ; « Annuler » aussi dans la fiche ORP, toujours disponible.
- N9 : un seul libellé, « À compléter pour l'ORP », sur les trois écrans. Une ligne sur téléphone, sans augmenter la hauteur de la carte.

## Position du toast au téléphone (contrôle du 20.12, N7)

Kevin, 21.12, 10 h 21, point 4 : « N7, toast : dans ce chantier ; position : au-dessus du bouton central de la barre du bas, en comptant ce qui dépasse de la barre, avec 8 px d'écart ; captures 390 et 360 px, clair et sombre. »

Mesuré le 21.12 sur main : bas du toast à 730 px, haut du bouton central à 738 px, à 390 et 360 px, clair et sombre. Déjà conforme, aucun code changé. Règle dans docs/regles-ui-ergonomie.md, captures dans docs/captures/relance-toast-2012.

## Onglets en pastilles au téléphone : largeur au texte (Kevin, 21.12.2026, 10 h 56)

Suite de la question du 18.12 (T5, [2026-12-18-1918-animations-telephone.md](2026-12-18-1918-animations-telephone.md)) : « Rendez-vous » ne tenait pas avec 8 px de marge intérieure à 320 et 360 px.

- Ne pas passer à 6 px (hors grille, et ça ne suffit pas). Remplace les « 8 px quelle que soit la police » du 18.12.
- Chaque onglet prend la largeur de son texte : `flex: 1 1 auto` au lieu de `flex: 1 1 0`.
- Marge intérieure des onglets : 4 px au téléphone.
- Sous 360 px seulement : texte des onglets en 13 px.
- Contrôle en capture à 320, 360 et 390 px, en clair et en sombre : pastille entière, aucun texte coupé, cible d'au moins 24 × 24 px.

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

## État de l'IA et coût en CHF sur État du service (contrôle du 20.12, N6 et N22)

Kevin, 21.12, 11 h 47, point 1 : « N6 et N22, État du service (sans planche) : ligne IA : « En panne depuis 11 h 42 » quand le dernier appel a échoué ; heure exacte, jamais « il y a » ; « depuis le 20.12, 11 h 42 » si la panne date d'un autre jour ; dans la pastille d'état existante, couleur d'erreur, aucun nouveau composant ; « Active » revient dès qu'un appel réussit ; coût en CHF, comme la notification Budget de l'IA ; afficher à côté le taux utilisé et sa date (ex. « 1 USD = 0,89 CHF au 21.12 »). »

Appliqué : `down_since` et le coût en CHF dans /api/scoring et /api/scoring/remote, ScoringCard.vue, règle dans docs/regles-ecrans.md.

## Statut « En attente » et « Sans réponse » (contrôle du 20.12, N16)

Kevin, 21.12, 11 h 47, point 2 : « N16, dialogue Statut : garder « En attente » coché ; sous cette option seulement, dans la même ligne : « Sans réponse depuis 10 jours » ; 14 px, --text-secondary, une ligne, rien de plus. »

Appliqué dans SentDetail.vue (dialogue Statut, téléphone et ordinateur), règle dans docs/regles-ecrans.md.

## Construire à neuf, puis remplacer (Kevin, 22.12.2026)

Une page refaite (règle de [2026-12-22-refaire-la-page-entiere.md](2026-12-22-refaire-la-page-entiere.md)) suit ces étapes, une PR par page.

Étape 0, avant de coder
- Le zip de la page est décompressé dans docs/maquette/<date>/ et commité : le test visuel compare l'app à ces planches, en local comme en CI. Le LISEZMOI du zip liste les états ; chaque planche s'ouvre seule dans un navigateur et donne les valeurs exactes.
- Ces planches sont la seule référence de la page : ni l'écran actuel, ni d'anciennes planches.
- La PR liste chaque fonction de la page actuelle (boutons, liens, champs, filtres, gestes, états, entrées de menu, messages) avec la planche où elle se trouve. Une fonction sur aucune planche est gardée, listée et posée à Kevin (règle 3 du 14.11).
- Les fichiers de logique ne changent pas : stores, composables, services, appels au serveur, routes, types.

Étape 1, les composants
- Dans frontend/src/ui/, d'après le HTML des planches, sans importer aucun ancien style ; ceux des PR précédentes sont réutilisés.
- Couleurs, tailles, rayons et espacements par jetons (docs/mobile/tokens.css), aucune valeur en dur. Une valeur sans jeton s'ajoute à tokens.css et se signale dans la PR.

Étape 2, la page neuve
- Un fichier neuf dans frontend/src/pages/, construit d'après tous les états de ses planches, avec seulement les composants de frontend/src/ui/, branché sur les mêmes données et la même logique que l'ancienne page.
- Chaque état listé dans le LISEZMOI du zip existe dans la page.

Étape 3, le test, avant de brancher
- Test Playwright à 390×844, en clair et en sombre, pour chaque état : chaque capture est comparée à la planche du même nom (toHaveScreenshot, seuil 1 %). Une planche qui montre un panneau ouvert, un geste ou une animation se compare à l'état final affiché.
- La PR n'est prête que si tous les tests passent ; ils sont dans la CI et restent bloquants.

Étape 4, le remplacement
- La route téléphone de la page pointe vers la page neuve.
- L'ancienne page téléphone et tout son CSS sont supprimés dans la même PR. Un morceau qui sert encore ailleurs : s'arrêter et dire où.
- Ordinateur : rien ne change, vérifié par une capture avant/après de la même page à 1440×900.

Dans chaque PR
- Pour chaque état, en clair et en sombre : la planche à gauche, l'app à droite, les écarts entourés en rouge.
- Le résultat des tests visuels.
- La liste des fonctions de l'étape 0, avec la planche de chacune, et celles gardées sans planche.
- La section « Conformité maquette » et la phrase « J'ai comparé chaque écran à sa planche : oui / non, écarts : … ».

## Refaire la page entière quand la structure change (Kevin, 22.12.2026)

- Un changement visuel qui touche la structure d'une page (disposition, titres de groupe, cartes, espacements entre blocs, ordre des éléments) : la page est refaite entière, à neuf, d'après toutes ses planches, puis elle remplace l'ancienne. On ne retouche jamais l'ancienne page.
- Un changement qui ne touche pas la structure (un logo, une icône, une image) : on remplace seulement l'élément.
- La règle vaut pour chaque demande à partir du 22.12. La façon de faire est dans [2026-12-22-methode-nouveau-style.md](2026-12-22-methode-nouveau-style.md).

## Notifications sur ordinateur et cloche (Kevin, 22.12.2026, 9 h 24)

Réponses de Maquette transmises par Kevin le 22.12, sur les questions du paquet jobA1_maquette_2026-12-21_notifications-suite :

1. Déploiement et adresse de contact : Kevin s'en occupe.
2. Sur ordinateur, à partir de 2 Relances ou Nouvelles offres du même jour, une seule ligne qui ouvre la page du groupe (planche NotificationsGroupe du paquet ordinateur-4).
3. La cloche compte jusqu'à « 99+ » (un badge peut porter 4 caractères, « + » compris). La pastille reste sous 32 px de large.
4. Garder 2 niveaux (décision du 1.12). La référence est NotificationsPageOrdinateur* du paquet ordinateur-4 ; elle remplace NotificationsOrdinateur* et NotificationsOrdinateurRelances* du 21.12, dont la troisième ligne « Voir les offres » était une erreur.
5. Pas d'icône « Archiver » dans la ligne : « Archiver » est une entrée du menu « ··· » de la ligne (NotificationsPage_Menu, paquet ordinateur-4).

Point 3 appliqué le 22.12 (règle dans regles-ecrans.md §13). Points 2, 4 et 5 : ligne dans a-appliquer.md, en attente du paquet ordinateur-4.

## Étiquettes des groupes au téléphone : un titre en petites capitales (Kevin, 22.12.2026)

- Sur téléphone, l'étiquette en forme d'onglet blanc au-dessus des groupes de cartes devient un titre en petites capitales posé sur le fond.
- Un composant GroupHeader commun aux 4 pages : un h2 qui contient un bouton de 44 px de haut sur toute la largeur, sans fond, sans bord, sans ombre ; titre en 13 px gras, letter-spacing .06em, en capitales ; à droite le nombre (« 24 offres ») en 13 px demi-gras puis le chevron ; aria-expanded et aria-controls ; jamais de point « · ».
- Couleurs par jetons : titre #474C59 et nombre #596070 en clair, #C7BFB3 et #ABA398 en sombre.
- Le groupe suivant commence 24 px sous la dernière carte ; les cartes ne passent plus sous le titre.
- Le changement touche la structure de 4 pages : chacune est refaite en entier ([2026-12-22-refaire-la-page-entiere.md](../2026-12-22-refaire-la-page-entiere.md)), une PR par page, dans cet ordre : Candidatures › Offres, Candidatures › Envoyées, Candidatures › Rendez-vous, Notifications. Paquets du 22.12 (jobA1_maquette_2026-12-22_<page>-telephone), rangés dans docs/maquette/2026-12-22/.

## Téléphone : une carte par groupe, l'entête reste en haut au défilement

Décision de Kevin, 22.12.2026, entre 14:58 et 15:26. Remplace, pour le téléphone, la pile de cartes d'un bord à l'autre avec les titres en petites capitales posés sur la carte du dessus (décision du 22.12 matin sur les étiquettes, et piste « une pile par groupe » de 14:40, abandonnée avant livraison).

Pages en liste concernées : Offres, Envoyées, Rendez-vous, Notifications, Alertes e-mail (et ses pages), et Compte (Kevin, 18:34 : « reproduire le système ici aussi »). Offres : accord de Kevin à 16:29 (« oui pour offre ») ; pour les offres, ce modèle remplace la règle du 03.12 « chaque offre garde sa propre carte » : chaque offre est une ligne séparée par un trait. Ordinateur non concerné. L'Accueil ne change pas pour l'instant.

1. Chaque groupe est une carte d'un bord à l'autre de l'écran, comme les bandes de l'Accueil : rayon 32 px en haut, la carte suivante recouvre 28 px de la précédente, ombre 0 -4px 10px rgba(27,31,42,.04) en clair (rgba(0,0,0,.25) en sombre).
2. Le titre du groupe est l'entête de la carte : 22 px, 800, couleur de texte ; compteur à droite (14 px, 600, texte secondaire) ; chevron pour replier ; 64 px de haut. Les petites capitales disparaissent sur ces pages.
3. Au défilement, seul l'entête du groupe en cours reste collé en haut (position sticky, top 0) ; il est remplacé par le suivant. Pas d'entêtes empilés, pour garder la place de la liste sous l'en-tête de Candidatures.
4. Les lignes d'un groupe sont dans le corps de la carte, séparées par un trait de 1 px --line en retrait : il commence après la tuile ou l'icône et s'arrête à 20 px du bord.
5. Chaque ligne qui ouvre une page porte un chevron gris (--chevron) à droite ; toute la ligne se touche (76 px de haut avec tuile, 68 px au moins sinon).
6. Appui : toute la ligne prend un voile bleu transparent, rgba(36,69,194,.08) en clair, rgba(125,149,255,.14) en sombre, sans autre animation. Il s'affiche après 80 ms pour ne pas clignoter pendant le défilement. Sur ordinateur, le même voile au survol.
7. Couleur des cartes (version de 16:49) : les cartes sont gris clair #F6F6F6 sur fond blanc (point 11). Une teinte très légère seulement pour un groupe qui demande d'agir ou qui annonce un rendez-vous, pour aider à distinguer les blocs sans prendre la place : pêche #F9F1EC (sombre #2A211B) pour agir : À relancer, À noter, À faire, À ouvrir ; bleu #F0F2F9 (sombre #1F2436) pour les rendez-vous : Entretiens, À venir. Les autres groupes restent gris. Titre toujours en couleur de texte, sans icône. Les tuiles d'initiales et les pastilles neutres sont blanches (#FFFFFF) sur toutes les cartes en clair, et --surface (#221E1A) sur les cartes teintées en sombre.
8. Écartés le 22.12 : ombre entre les lignes (dit « surface posée sur une autre »), titre dans l'ombre, onglet, pastille, bande, pile par groupe, entêtes empilés, teinte franche, titre et icône colorés, tuile qui s'enfonce, chevron qui avance.
9. Signes « IA » retirés le 22.12 (références : supercharge.design, Paralect, Luca Di Domenico, Noqode, The Fountain Institute) : les lignes montrent un logo d'entreprise, les initiales ne sont qu'un remplacement quand le logo manque (environ une ligne sur quatre dans les planches) ; logo et tuile occupent la même place de 44 px, pour que les textes s'alignent ; une pastille d'état seulement si elle apprend quelque chose (« Vue », « Refusée », « Réponse » ; plus « Envoyée » dans Envoyées) ; virgule au lieu du point médian « · » dans les sous-titres ; pas d'étiquette en capitales au-dessus d'un titre ; pas de phrase d'aide sous un élément évident ; même taille de titre de ligne partout (16 px). Les logos des planches sont des marques inventées : ne pas les reprendre, l'app affiche le vrai logo (CompanyLogo).
11. Fond (Kevin, 22.12, 16:45 et 16:49) : en clair, le fond de page est blanc #FFFFFF et les cartes gris clair #F6F6F6 (« le fond blanc marche mieux et un gris léger pour définir ») ; gris éclairci à 17:00 sur la référence des cartes du site CFF (#F6F6F6), parce que la lecture est plus simple sur un fond plus clair ; le fond crème est écarté (signe « IA »), comme le dégradé dans l'entête des cartes. Traits #E2E2DF, rail des onglets #EDEDEB, champs blancs. Le sombre garde son fond et ses cartes. Exception Offres (Kevin, 17:11, 17:15 et 18:05) : la page Offres n'a pas de couleur d'action, donc fond gris #F6F6F6 sur toute la page, en-tête compris (la barre de navigation du bas reste blanche, comme sur les autres pages) et une carte blanche #FFFFFF par groupe (« Les plus proches », « Autres offres »), la carte suivante recouvre la précédente de 28 px comme sur les autres pages (Kevin, 18:32), rayon 32 px ; les offres restent des lignes séparées par des traits dans la carte, jamais une carte par offre (pas de carte dans une carte) ; tuiles d'initiales gris #F1F1EF. Règle : là où une couleur marque une action, fond blanc ; liste neutre d'objets à comparer, fond gris et carte blanche. Les teintes restent très pâles : on les sent plus qu'on ne les voit. Le reste de la plateforme (Accueil, ordinateur) suivra dans un paquet à part.
12. Notifications non lues (Kevin, 16:29) : point bleu de 8 px à gauche (#2445C2, sombre #7D95FF) et titre en gras ; titres lus en 500 ; plus de fond teinté pour les non lues (la ligne garde la couleur de la carte, opaque, à cause du calque « Archiver » dessous).
13. Mêmes éléments, même place (Kevin, 18:16), mesuré à 390×844 : dans Candidatures (Offres, Envoyées, Rendez-vous, au repos, vides et en chargement), logo et titre à y 20, recherche à y 74, onglets à y 138, premier groupe à y 199. Les états vides gardent la recherche (et le + sur Offres), pour que les onglets ne sautent pas d'un onglet ou d'un état à l'autre. Sous-pages (Notifications, Relances, Alertes e-mail et ses pages) : même entête de 64 px, retour 48 × 48 à x 8, y 12, icône 24 px, titre 22 px gras à x 60, action à droite 48 × 48.
14. Rendez-vous (Kevin, 18:49) : le dernier rendez-vous ORP passé et son objectif (« Ce qui a été convenu », Objectif, Modifier dans l'app) devient une ligne du groupe Passés, au-dessus de Carnet ORP, avec son calendrier en gris (passé) et un chevron qui ouvre le rendez-vous ; l'objectif se modifie dans cette page. Plus de carte à part façon ordinateur.
10. Règle du 22.12 (Kevin) : la structure des pages change, donc Code refait chaque page entière à neuf d'après les planches, puis remplace l'ancienne.
