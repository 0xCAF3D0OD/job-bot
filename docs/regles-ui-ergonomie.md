# jobA1 : règles d'interface et d'ergonomie

Version 1.8 · 9 décembre 2026 (nettoyage après l'audit : doublons avec docs/regles-ecrans.md et docs/design/regles.md retirés, règles remplacées réécrites)

Ce document fixe la structure de jobA1. Toute interface doit s'y conformer. **Claude Code n'invente aucune structure, aucun composant et aucun mot qui ne figure pas ici ou sur les planches de la maquette.** Un besoin nouveau se propose d'abord, il ne se code pas.

---

## 0. Ordre de priorité des sources

L'ordre de ce qui fait foi est celui de `CLAUDE.md` §1 ; ce document vient pour ce que les maquettes ne disent pas. Les règles par écran sont dans `docs/regles-ecrans.md`. Viennent ensuite les règles déjà validées dans `docs/` (notamment `docs/interface.md`, `docs/63-largeur-utile.md`, `docs/86-bon-rythme.md`) et les références externes (section 9).

Si une contradiction est trouvée, la signaler, ne pas trancher seul.

---

## 1. Promesse et hiérarchie

**Phrase guide** : jobA1 tient ton objectif ORP sans y passer tes journées, te montre ce qui obtient des réponses et t'aide à progresser.

| Niveau | Fonctions | Traitement |
|---|---|---|
| 1. Cœur | Objectif ORP du mois · Dose du jour · Bilan | Toujours visibles, premier niveau |
| 2. Progresser | Formations liées aux manques · Assistant jobA1 | Accessibles, jamais en avant |
| 3. Support | Collecte, note, CV et lettre, suivi et relances, retour d'entretien, résumé ORP | Présents au moment utile, discrets |

Une fonction qui ne sert aucun de ces niveaux ne s'ajoute pas.

---

## 2. Structure et navigation

- **Ordinateur : trois entrées, pas une de plus** : Aujourd'hui · Candidatures · Bilan, en haut. Cloche des
  notifications en haut à droite.
- **Téléphone (jusqu'à 820 px) : cinq onglets dans la barre du bas** : Accueil · Candidatures · Assistant · Bilan ·
  Compte (D1, 2026-11-02 ; Material 3 : 3 à 5 destinations). « Accueil » est le nom du téléphone pour Aujourd'hui,
  l'adresse reste `/aujourdhui` ; « Bilan » garde son nom, avec trois sous-onglets ORP · Bilan · Formations (D2,
  2026-11-02). Compte réunit Profil et Réglages ; Notifications (`/notifications`) et Assistant (`/assistant`) sont des
  pages sur téléphone (Q4, 2026-11-02). Les adresses actuelles restent.
- **Candidatures** : trois sous-onglets **Offres · Envoyées · Rendez-vous**, avec les mêmes noms sur téléphone et
  sur ordinateur (Q5, 2026-11-02 ; « À traiter » s'appelle « Offres » depuis #641, 11.11.2026). Les Alertes s'ouvrent par le lien
  « Alertes » en haut de Candidatures.
- **Une page, une question** :
  - Aujourd'hui : « Qu'est-ce que je fais aujourd'hui ? »
  - Candidatures : « Où en sont mes candidatures ? »
  - Bilan : « Qu'est-ce qui marche, et quoi améliorer ? »
- Un élément qui ne répond pas à la question de sa page change de page ou disparaît.
- Profondeur maximale : 2 niveaux (page, puis détail). Pas de troisième niveau d'onglets.
- Lien de retour : forme et couleur dans `docs/design/regles.md` §6 (téléphone : flèche « ← » puis le titre ; ordinateur : « ‹ Page » en bleu au-dessus du titre).
- Chaque page a son titre d'onglet : « Page · jobA1 », avec le nom affiché dans l'app (« Envoyées ») ; un détail ouvert met son titre devant (« Titre de l'offre · Offres · jobA1 », « Ma candidature · Titre · jobA1 ») (contrôle du 20.12, N23).
- Ouvrir un détail change l'adresse ; le bouton Retour le referme. Sur deux colonnes, la sélection d'une candidature reste dans l'adresse (`?candidature=`) et survit au rechargement, sans ajouter d'étape à l'historique (contrôle du 20.12, N13).

## 3. Gabarit de page

Ordre fixe, de haut en bas :

1. Titre de la page (**pas de sous-titre**). Exception : une étiquette au-dessus du titre, en style étiquette (majuscules, `--font-caption` 600, `--letter-label`, `--muted`), pour une précision courte comme la date d'Aujourd'hui. Ce n'est pas un sous-titre : quelques mots, jamais une phrase, toujours au-dessus du titre.
2. Conclusion ou état principal en une phrase (ex. « 4 offres à examiner, 6 relances… », « Les offres de jobs.ch obtiennent plus souvent une réponse »).
3. **Au plus une action principale** (bouton plein) ; aucune quand l'écran se parcourt, comme une liste d'offres à ouvrir.
4. Contenu, l'essentiel d'abord ; le détail est replié et s'ouvre au clic.
5. Pied de page sur ordinateur seulement (§8).

Règles :
- Au plus une action principale par écran. Les autres actions sont secondaires (bouton contour ou lien).
- Bande d'action (1.6.48) : une bande accent pleine largeur sous la conclusion, avec une carte posée dessus qui rend explicite l'action la plus importante de la page et porte sa seule action principale. Une seule bande par page. Elle n'apparaît que s'il y a quelque chose à faire. Elle ne répète jamais le contenu de la page (1.6.54) : pas de bande sur Offres, où la liste est déjà la tâche et le nombre déjà dans l'onglet et la conclusion.
- La conclusion (1.6.62) donne l'état général, sans répéter la bande, qui porte l'enseignement transformé en action. Elle reste exacte dans tous les cas : aucune réponse, trop peu de données, rien à comparer (NN/g : être exact, ne pas embellir).
- **Structure des sections (1.6.69, série du 27.10)**, inspirée de la structure des pages des CFF (la structure seulement : ni leurs textes, ni leur police, ni leurs couleurs, ni leurs pictogrammes ; on écrit « inspiré de la structure des pages des CFF », jamais « style CFF ») :
  - un **titre de section sans point final**, puis des **cartes construites pareil** : un titre en gras, une phrase dessous, le contrôle, l'état ou l'action **à droite sur la même ligne** (loi de proximité) ;
  - les éléments liés vont dans **la même carte**, séparés d'un filet (les sites suivis, les sites d'une recherche d'alerte) ;
  - un détail long se **replie** : le repliable porte une icône, un titre et **l'enseignement en une phrase**, visible replié ; chevron vers la droite fermé, vers le bas ouvert (Bilan) ;
  - sur téléphone, un contrôle large (champ et son texte, jours de la semaine) passe sous le texte ; un interrupteur reste à droite. Un contrôle très large (jeton, adresse, zone de texte) passe sous le texte à toutes les tailles ;
  - composants : `SettingCard` et `SettingRow` (Réglages, Alertes), `DisclosureRow` avec `icon` et `description` (Bilan, Suivi, Rendez-vous ; la phrase remplace le compte à droite).
- **Enregistrement immédiat (1.6.65)** : pas de bouton « Enregistrer ». Un interrupteur ou un choix s'applique tout de suite ; un champ chiffré s'enregistre quand on le quitte, pas à chaque frappe. « Enregistré » s'affiche à côté du champ et s'annonce aux lecteurs d'écran (message d'état, WCAG 4.1.3). Une valeur impossible : l'erreur sous le champ, reliée à lui (WCAG 3.3.1), et l'ancienne valeur reste enregistrée. Une désactivation qui se rattrape (un site suivi) propose « Annuler » pendant 6 s (§4).
- **Une confirmation dit ce qui est vraiment fait (1.6.69)** : jamais « c'est fait » si une étape reste à l'utilisateur. Exemple : ajouter une recherche ne crée l'alerte sur aucun site ; la confirmation dit « Recherche ajoutée » et « Il te reste à créer l'alerte sur … », avec l'action en bouton principal.
- Pas plus de 3 cartes visibles sans défilement sur téléphone.
- Les listes longues se replient au-delà de 3 éléments (« Tout voir »).

Largeurs (1.6.32) :
- **La page** : un seul conteneur centré, largeur maximale de **1 020 px** (`--page-max`), marges comprises ; **chaque
  bloc prend toute sa largeur**. 1 020 px est un choix de jobA1, compatible avec la largeur large de Polaris (`inlineSize`
  `large`), recommandée pour les tableaux de bord. Pages concernées : **Aujourd'hui, Suivi, Alertes,
  Rendez-vous et Bilan**. Seule exception : **Candidatures › Offres** garde **1 280 px** (`--page-wide`) pour ses
  deux colonnes, la liste et le détail d'une offre ouverte côte à côte (les filtres sont dans la barre d'outils
  depuis la planche « Barre d'outils Offres ») : à 1 020 px, la liste n'aurait que 462 px et le détail 486 px. Sans
  offre ouverte, la ligne d'offre garde son texte à la mesure (Listes, ci-dessous).
- **Pas de colonne étroite avec le côté droit vide.** Une colonne d'appui (l'`aside` de Polaris) ne reçoit que du
  contenu d'appui : **jamais une commande principale, jamais un contenu requis** (Polaris, mise en page).
- **Le texte courant et les phrases de conclusion** : **75 caractères** par ligne au plus, à toutes les tailles
  d'écran (`--measure`, Baymard Institute : 50 à 75 caractères pour le texte courant ; WCAG 2.2, 1.4.8 : 80 au plus).
  Material Design (40 à 60) vient après Baymard dans l'ordre des références (§9) : il ne s'applique pas ici.
  `--measure` vaut 31 em (496 px à 16 px), relatif à la taille du texte. Un `ch` ne suffit pas, il est plus large que la
  lettre moyenne. La mesure limite le texte, pas le bloc : la carte garde toute la largeur de la page.
- **Réglages** (1.6.65, remplace le modèle de Polaris de la 1.6.35) : une seule colonne, la structure des sections
  ci-dessus (une carte par réglage, le contrôle à droite). Le sommaire des rubriques reste à gauche sur ordinateur.
- **Les tableaux tiennent dans leur carte** (« Toutes les candidatures ») : aucun défilement horizontal sur ordinateur ;
  les colonnes se partagent la largeur et le texte passe à la ligne.
- **Jamais de « … »** dans une ligne de liste : le texte passe à la ligne.
- **Les boutons** : **la largeur de leur texte, à toutes les tailles** (Material Design 3 : la largeur d'un bouton suit
  son libellé). Sur téléphone, une cible d'au moins **44 px** de haut (Apple Human Interface Guidelines : 44 points ;
  Nielsen Norman Group : environ 1 cm). Pas de bouton pleine largeur.
- **Les champs** : une largeur selon le contenu prévu (Baymard Institute : la largeur d'un champ annonce la longueur
  attendue ; un écart fait douter de l'étiquette) : **nom 20 caractères** (`--field-20`), **lieu 30 caractères**
  (`--field-30`), **date et heure à leur taille naturelle** ; les nombres courts (objectif, note sur 100, jour du mois)
  à 5 caractères (`--field-5`) ; **la recherche peut rester fluide**.
- **Les listes** : le statut ou l'action reste **près du texte** qu'il concerne ; aucune ligne de liste ne dépasse la
  largeur de la page. La Ligne d'offre arrête son texte à la mesure (`--measure`) : le verdict et l'action suivent le
  poste, jamais au bord d'une carte large (Offres, Tri du jour). Loi de proximité (Gestalt, NN/g).

## 4. Composants (seuls autorisés)

| Composant | Règle |
|---|---|
| **Note d'une offre** | Quatre mots fixes, échelle unique 50 / 75 / 85 (`SCORE_SCALE`) : Très proche (85 et +) · Proche (75 à 84) · À creuser (50 à 74) · Loin (moins de 50). Affichage (tuile de note, couleurs) : `docs/regles-ecrans.md` §1. Le même composant sur téléphone et sur ordinateur. Jamais de visage triste. « À creuser » en orange de note (`--score-dig`). |
| **Couleur orange** | Réservée à ce qui demande d'agir : « À joindre », notifications, relances, rattrapage ; seule autre exception, « À creuser » (`docs/regles-ecrans.md` §1). La pêche (`--peach`, `--spark`) est une chaleur de marque, jamais un statut. Une couleur ne porte jamais seule une information. |
| **Rouge** | Uniquement les vraies erreurs et les actions destructives (supprimer, écarter). |
| **Progression ORP** | Une **barre**, jamais un cercle (`docs/design/regles.md` §5), avec **« x sur y » toujours écrit**. Le cercle liquide ne sert plus qu'au contour de l'Assistant. |
| **Semaine** | Points par jour : rempli = candidature, cerclé = aujourd'hui. |
| **Offres du jour** | Sur Aujourd'hui, la carte « Tri du jour » (le nombre d'offres, la meilleure en aperçu, « Commencer le tri ») ; le tri terminé : « Tri terminé · À demain », sans bouton plein. Le tri dans son écran (2e niveau, §2) : une offre à la fois en pile de cartes, avec une phrase « pourquoi » d'une ligne ; les manques sont dans la fiche. Garder et Écarter côte à côte, chacun sur la moitié de la carte : une décision binaire, deux grandes cibles (loi de Fitts) ; c'est la seule exception à « pas de bouton pleine largeur » (§3). « Annuler » pendant 6 s ; à la fin, retour à Aujourd'hui. Balayage autorisé sur téléphone, en plus des boutons. |
| **Écran vide** | **La première fois** (« Pas encore de … ») : ce que la page fera, puis une action principale, un bouton plein (§3.3), une éventuelle seconde action en contour. L'illustration attribuée à l'écran (voir Illustrations), sinon le visage du 1. Titre sans point final. **Réussite** (tout est fait) : l'illustration de la réussite, quand ça revient, pas de bouton plein. **Aucun résultat** (des filtres ne laissent rien) : ni illustration ni visage, une ligne grise à la place de la liste et « Effacer les filtres ». **Vide dans une carte** : une ligne grise « Aucun … pour l'instant. » sous la tête de carte, sans « · 0 » ; l'action reste dans la tête. Inspiré des états vides de Polaris et de NN/g (premier usage, aucun résultat). |
| **Chargement** | Des blocs gris à la forme et **à la taille du contenu final** (`LoadingBlocks`), **tout de suite**, la tête de carte déjà affichée. Un onglet déjà vu reste affiché au retour, à sa position, et se met à jour en silence. **Une seule annonce « Chargement… » par zone** (WCAG 4.1.3). **Un seul système** (ISO 9241-110, cohérence) : le voile du visage seulement au tout premier chargement de l'application ; un changement de page montre la page déjà vue, ou les blocs gris tout de suite. Animations coupées si le système le demande (`prefers-reduced-motion`). |
| **Action en cours** | Le bouton garde sa place et **sa largeur** (`BusyButton`) : le nom de l'action suivi de « … » (« Rédaction… »), **`aria-disabled="true"` et pas `disabled`**, pour que le focus reste dessus (WCAG 2.4.3), et l'état annoncé (WCAG 4.1.3). **Il garde sa couleur et son contraste** : occupé n'est pas désactivé, pas d'opacité réduite. |
| **Téléchargement en préparation** | Le bouton garde **sa largeur et son libellé** (« Word ») : pendant la préparation, **son icône devient un indicateur** ; prêt, une coche 2 s ; en échec, « Réessayer ». L'état et la taille sont annoncés (`aria-live`, « Word téléchargé, 84 Ko. »), jamais écrits à côté du libellé. L'audit téléphone met ces états en préparation (données simulées, la démo n'a pas d'IA) et refuse un bouton qui change de largeur. |
| **Aération** | WCAG 1.4.12 : **interligne 1,5** pour le texte courant (`--leading-normal`) ; **après un paragraphe, deux fois la taille du texte** (`--paragraph-gap`, `p + p` et les paragraphes de la lettre) ; **un écart fixe entre un libellé et sa valeur** (`--label-gap`, 8 px : champs, listes de faits). |
| **Premiers pas** | Une carte, une étape à la fois, « 2 sur 5 ». |
| **Sélection unique (1.6.58, 1.6.69 ; D4 révisée par Kevin le 2026-11-03)** | Trois styles, chacun avec un sens. **Le segment dit où je suis** : dans un contrôle segmenté (vues d'une page, période, type), le segment choisi est une **carte** (`--surface`, bord 1 px `--line`, léger relief, texte `--text` en 700) posée sur un **rail** `--surface-muted` ; les autres segments n'ont aucun fond, texte `--text-tertiary` en 600. Figtree est servie par l'application et préchargée (`vite.config.ts`) : les libellés des onglets en pastilles ne s'affichent jamais dans une police de secours plus large (Kevin, 18.12). Au téléphone, chaque onglet en pastilles prend la largeur de son texte, avec 4 px de marge intérieure, et son texte passe en 13 px sous 360 px : jamais de pastille ni de libellé coupés (Kevin, 21.12). Segments de 44 px, rail de 52 px, coins `--radius-card` pour le rail et `calc(var(--radius-card) - var(--space-1))` pour le segment. **La puce teintée dit ce que j'ai filtré ou choisi** : fond `--primary-soft`, bord `--primary-graphic`, texte `--primary-text` ; une puce non choisie a un bord `--field-border` de 1 px (3:1 sur la carte, WCAG 1.4.11, testé en clair et en sombre). Le menu de l'en-tête sur ordinateur garde la pastille teintée. **Le rond plein est réservé à la barre du bas du téléphone** (D4, 2026-11-02) : l'onglet actif est un rond bleu plein posé dans un creux de la barre, libellés toujours visibles, avec une zone vide de 22 px au-dessus (`--nav-spacer`) ; ailleurs, jamais de sélection pleine, pour ne pas imiter le bouton principal (§3). L'état choisi est aussi annoncé aux lecteurs d'écran : `aria-current="page"` pour des liens, `aria-checked` pour des radios, `aria-selected` pour des onglets. Le survol, une couche neutre à 8 % sans accent ; le focus clavier, un contour accent de 2 px. **Soulignement** : seulement pour un second niveau sous un contrôle segmenté (3 px, accent), jamais au premier niveau. NN/g, cohérence. |
| **Boutons segmentés** | Pour filtrer ou changer l'affichage d'une même carte, ou choisir une option : 2 à 5 choix (Material Design 3, boutons segmentés), dans l'ordre naturel (du plus court au plus long : Un mois, 3 mois, Tout). Jamais pour aller vers un autre contenu : on navigue par le menu et les onglets de page (§2 : pas de troisième niveau d'onglets). La sélection suit la **sélection unique** ci-dessus, sans rail (1.6.69 ; remplace le rail de la 1.6.41). Le texte reste sur une ligne, jamais coupé. Hauteur `--control-h`. Du texte seul. Exemples : la période du Bilan, la Note des Offres. |
| **Recherche globale (1.6.69)** | Ordinateur : un champ visible dans l'en-tête, à gauche de la cloche. Téléphone (D11, 2026-11-02) : **pas de loupe dans l'en-tête** ; la recherche est le champ en haut de Candidatures (maquette `Candidatures`), qui garde le comportement ci-dessous. Elle cherche dans les données de l'utilisateur (offres, candidatures, entreprises) ; résultats groupés par type, 3 au plus par groupe, puis « Tout voir » ; clavier selon le combobox de l'APG du W3C. En bas : « Suivre cette recherche », en un clic, qui ajoute une recherche d'alerte (la recherche se fait une fois, puis la collecte est automatique, §1) ; la confirmation dit ce qu'il reste à faire (§3). |
| **Repliable (1.6.61)** | Une ligne qui se déplie sur place : titre, et en option une icône dans une pastille et une phrase (l'enseignement, visible replié). Chevron vers la droite fermé, vers le bas ouvert, partout. Jamais un repliable dans un repliable (NN/g). |
| **Pastille d'état (1.6.74)** | Un état en quelques mots, **au bout de la ligne** qu'il qualifie (`StatusPill`). Quatre tons : **neutre** (gris), **à faire** (orange : il y a une action), **réussi** (vert), **erreur** (rouge : seulement une vraie erreur). Le point et le mot disent l'état, jamais la couleur seule (WCAG 1.4.1). Sans point : une étiquette (« Spontanée », « En ligne »), toujours neutre. **Un état dans une phrase, sous un titre, reste du texte coloré** (Ligne d'offre) : la pastille seulement en bout de ligne. |
| **Illustrations (docs/141, Kevin, 2026-11-06 ; remplace 1.6.73 et D10 sur ce point)** | Trois figures, **une seule par écran** : le **logo transformé** (`FaceTransform`) dit où l'on est, dans les transitions de page et les en-têtes ; le **personnage** (`Illustration`, kit `personnage/`) marque un moment ou remplit un écran plein (liste fermée dans docs/141 §3 : premiers pas, connexion, page introuvable, maintenance, pas de connexion, aucune offre, candidature envoyée, objectif ORP atteint, première collecte, Rendez-vous vide, entretien décroché, compte supprimé, refus reçu) ; les **petites mascottes d'humeur** (`MoodAnimation`) disent un état dans un petit espace : chargement, erreur dans la page, notifications. **Jamais le personnage sur un écran de travail** (fiche offre, lettre, CV, formulaires). Personnage : 400 px en 1×, 800 px en 2×, `width`/`height` fixés, décoratif (`alt` vide, `aria-hidden`), chargé à l'affichage sauf sur un écran plein, un fondu de 200 ms coupé par « réduire les animations », aucune autre animation ; 200 px au plus dans une liste, 240 px sur ordinateur, 360 px aux premiers pas. Garde-fou : `frontend/src/personnage.test.ts`. L'ancienne série (`SceneIllustration`) se retire écran par écran (docs/141 §4). |
| **Tête de carte** | « Titre · nombre » à gauche (`CardHead`), **à hauteur fixe** avec ou sans action ; à droite, **soit** le lien « Tout voir », **soit** une action en taille compacte (« + Ajouter ») suivie de « ⋯ ». **« Tout voir » mène toujours à la page** ; ce qui se déplie sur place s'appelle « Afficher plus (4) », puis « Afficher moins », en bas de la carte (`ShowMore`). Inspirée des en-têtes de carte de Polaris. |
| **Copier** | Un bouton avec la seule icône, **juste à côté de la valeur** (adresse, code, jeton) (`CopyButton`). « Copier » en légende au survol et au focus (WCAG 1.4.13) ; après le clic, la coche verte et « Copié » pendant 2 s, annoncés aux lecteurs d'écran (WCAG 4.1.3). Inspiré du bouton de copie de GitHub (Primer). |
| **Menu « ⋯ »** | **Toujours le dernier élément à droite**, sur une ligne comme dans une tête de carte (`MoreMenu`). Nommé « Plus d'actions » (ou « Plus d'actions sur … ») pour les lecteurs d'écran. Chaque entrée a son icône. **Pas de rouge dans le menu** : une action rare qui détruit ou qu'on ne refait pas (Supprimer, Révoquer, Masquer pour de bon) ouvre une confirmation sur place (`InlineConfirm`, paquet du 18.12 : la question qui nomme l'objet, une phrase facultative, l'action à contour rouge, ou bleu si elle ne détruit rien, et « Garder » qui a le focus ; à la place de la ligne dans une carte, en bloc encadré sous l'en-tête pour une action de page), puis un toast de 5 s au passé, sans « Annuler » ; une action fréquente qu'on peut refaire propose « Annuler » pendant 6 s. Une seule action : pas de menu, l'action directement. |
| **Champ de formulaire** | `FormField` : **le libellé au-dessus**, en semi-gras, jamais remplacé par l'exemple grisé (WCAG 3.3.2). **« (facultatif) »** en gris après le libellé d'un champ facultatif, **pas d'astérisque** sur les autres (Material 3, champs de texte). Une aide d'une ligne en gris **sous le libellé** (« jj.mm.aaaa »). **L'erreur sous le champ**, avec une icône, en rouge semi-gras, reliée au champ (`aria-describedby`, `aria-invalid`) : elle dit quoi faire (« Indique l'entreprise. ») ; elle apparaît en quittant le champ puis à l'envoi, la valeur tapée reste, elle disparaît dès que c'est corrigé (WCAG 1.4.1, 3.3.1, 3.3.3 ; Material 3 et Polaris). **La largeur dit la réponse attendue** (Baymard Institute, Form Field Width) : `--field-5` (NPA), `--field-10` (date jj.mm.aaaa), `--field-20` (nom), `--field-30` (lieu) ; une adresse ou un texte jusqu'à la mesure. |
| **Champ (apparence)** | Planche « Champs ». Une seule forme pour les champs de texte, listes, dates et zones de texte : fond `--field-bg` (distinct de la carte), bordure `--field-border` (3,7:1 sur le champ, 4,0:1 sur la carte en clair, 4,06:1 en sombre ; WCAG 1.4.11), rayon `--radius-card` (18 px, celui des cartes, D7), **48 px** de haut (`--field-h`), texte 16 px. États : survol `--field-border-hover` ; **focus** bordure 2 px `--accent` + halo `--accent-soft` 3 px, à la souris comme au clavier (WCAG 2.4.7) ; **erreur** 2 px `--down-text` + message sous le champ avec icône ; désactivé (`--panel`, texte `--muted`) ; lecture seule (pointillés). Liste : la même boîte, chevron de notre jeu d'icônes. Zone de texte : 3 lignes au moins, elle s'agrandit avec le contenu. **Le texte d'exemple ne remplace jamais le libellé ni l'aide.** La recherche de l'en-tête suit les mêmes états, en capsule, à la hauteur des contrôles de l'en-tête (`--control-h` : 40 px, 44 sur téléphone). **48 px seulement dans un formulaire.** Dans une barre de filtres ou d'outils, un ajout rapide, une cellule de tableau ou un menu, la variante compacte `field-compact` (Material 3, puce de filtre avec menu) : toute la rangée prend `--control-h` (40 px, 44 sur téléphone), une liste compacte est une capsule. **La place du chevron vient du composant et n'est jamais écrasée** : aucune règle de page ne fixe le padding d'un champ, et le texte d'une liste ne passe jamais sous son chevron. Les zones de texte **s'agrandissent seules** avec leur contenu, **sans poignée** de redimensionnement (`resize: none`, `field-sizing: content`, `useAutoGrow` sans lui). |
| **Case, radio, interrupteur** | Case et radio **dessinées** : 20 px, cochées en `--accent`, non cochées en `--field-border`, rayon 6 px pour la case ; toute la ligne est l'étiquette, 44 px. **Case** : ce qui s'applique à l'envoi, et les listes à cocher (choix multiple, tâches faites) même enregistrées tout de suite, qui disent alors « Enregistré », annoncé (WCAG 4.1.3). **Interrupteur** (`role="switch"`) : un réglage isolé, enregistré tout de suite (Apple HIG, Material 3). Les jours de recherche : puces à cocher sur une ligne, 44 px de haut, la sélection en pastille teintée. **Un consentement n'est jamais coché d'avance** ; sans lui, l'envoi est bloqué et le message est sous la case, qui reçoit le focus (nLPD, WCAG 3.3.1). |
| **Choisir** | 2 à 5 choix courts qui changent l'affichage tout de suite : **boutons segmentés** ; plus de 5 choix : **liste déroulante** ; oui ou non pris en compte à l'envoi : **case à cocher**, dont **toute la ligne est l'étiquette**, 44 px de haut sur téléphone ; oui ou non enregistré tout de suite : **interrupteur** (Réglages, §3). |
| **Formulaire** | Dans une fenêtre ou une feuille : **un seul bouton principal**, nommé par l'action (« Enregistrer la candidature »), **en bas à gauche**, puis « Annuler ». À l'envoi, le focus va au **premier champ en erreur** ; pas de message global à la place des messages sous les champs. |
| **Structure téléphone (jusqu'à 820 px)** | **Un seul seuil, 820 px** ; entre 821 et 1327 px, les conteneurs de 1 280 et 880 px prennent `max-width`. En dessous, **la nouvelle identité mobile** (`docs/mobile/`, docs/139) ; on garde les pièces de structure inspirées de l'application CFF (listes groupées, feuille du bas, action fixée en bas, contrôle segmenté, recherche). Les couleurs, rayons et tailles viennent des variables partagées avec l'ordinateur. **Une colonne**, gouttière de 20 px (`--space-5`) ; 20 px (`--space-5`) entre deux cartes ou sections, 12 px (`--space-3`) sous un titre de section ; toujours par variable, jamais en dur (Kevin, 17.12). À ne pas reprendre : onglets sans libellé, plus de 5 onglets, carte du nom en haut de chaque page, paragraphes longs dans les réglages, rouge pour l'action principale. |
| **Liste groupée** | Apple HIG, *inset grouped* : **le titre de section hors de la carte**, une carte par groupe, les lignes séparées par un filet (décalé sous l'icône). Une ligne : icône facultative, libellé, puis à droite un chevron, une valeur ou une commande ; **toute la ligne est cliquable, 48 px de haut au moins**. Réglages et Profil : titre + une phrase grise + commande à droite ; une radio ou une case : **toute la ligne est l'étiquette** (WCAG 2.5.8). |
| **Feuille du bas** | Material 3, *bottom sheets* : pour les filtres d'Offres, le menu « ⋯ » et le choix d'une date. **Titre à gauche, ✕ rond à droite, action principale en bas** (tailles : `docs/design/regles.md` §4). Filtres : `docs/regles-ecrans.md` §1 (Baymard Institute, filtres). Sur téléphone, le panneau de la cloche s'ouvre **en plein écran** avec la même tête. |
| **Progression pas à pas** | Pour traiter une liste un élément à la fois (tri, relances) : « 1 sur 5 » en gris, puis une barre d'un segment par élément, ceux vus en --accent (`StepProgress`) ; au-delà de 10, une barre continue. Pas de phrase « 5 offres à trier. » en plus. Le texte est annoncé (`aria-live`), la barre est décorative. |
| **Raccourcis ← →** | Pour deux actions de même largeur, « ← Écarter » à gauche et « → Garder » à droite. Les raccourcis ne s'affichent pas sous les boutons. Les flèches agissent hors des champs et des fenêtres ouvertes (`useArrowKeys`) ; les boutons portent `aria-keyshortcuts`. Après chaque choix, « Annuler » pendant 6 s (bandeau `UndoToast`). |
| **Choix d'un seuil dans les filtres** | « Note minimale » : des boutons radio dans la feuille de filtres, ligne entière cliquable (`GroupedRow label`, la radio dans `start`), appliqués à la fermeture de la feuille. |
| **Contrôle segmenté pleine largeur** | Pour 2 ou 3 vues d'une même page sur téléphone : les segments se partagent la largeur, le choix actif en carte sur le rail (Sélection unique). Remplace les onglets du Profil : **Critères, Parcours, Coordonnées** (« Coordonnées » et non « Contact », qui se confond avec les contacts du Suivi). **Un libellé n'est jamais coupé** : le test téléphone de la CI le vérifie en 320 px ; s'il l'est, le libellé court prend sa place (« Contact »). |
| **Réglages** | **Téléphone : une liste** (Ma recherche, Être averti, Compte et aide), chaque entrée ouvre sa sous-page, avec « ← Réglages » en haut. **Ordinateur : liste et détail** (Material 3, *list-detail*) : la liste à gauche, la sous-page à droite, sur le même écran, pas de pages séparées. Le réglage le plus utilisé reste **à un toucher** depuis la liste. Dans une sous-page, les lignes suivent la liste groupée (titre, phrase grise, commande à droite). |
| **Carte avec compteur** | Le nombre en pastille (`CountBadge`) à droite du titre de la carte ou du groupe ; une carte vide suit « Écran vide » (vide dans une carte). |
| **Recherche (téléphone)** | Un champ avec **✕ pour effacer** et « Annuler » à côté ; avant la saisie, les **recherches récentes**, chacune avec une horloge ; les résultats, groupés par type, **séparés des récents**. |
| **Barres de défilement** | Partout, fines (`scrollbar-width: thin`) et de **8 px** : pouce `#C9C5BA`, `#A9A397` au survol, piste transparente. En sombre, `#4A433B` et `#6A6157` (pas de maquette sombre : à valider). Firefox et Chrome : `scrollbar-width` et `scrollbar-color` ; Safari : `::-webkit-scrollbar`. **Rien ne change en contraste élevé** (`forced-colors`). Écart connu : le pouce clair fait 1,6:1 sur le fond crème, sous le 3:1 de WCAG 1.4.11. **Une zone horizontale qui cache sa barre** (onglets, rubriques) montre un fondu au bord tant qu'il reste du contenu de ce côté ; sans ce fondu, la barre réapparaît. |
| **Visage du 1** | 16 à 32 px dans l'usage courant. Grande taille réservée aux moments rares. Un seul visage animé à l'écran. |

Un composant absent de cette liste ou des planches ne se crée pas sans validation.

## 4 bis. Échelles (docs/135)

Toute valeur passe par une variable de `frontend/src/style.css`.

| Échelle | Variables | Valeurs |
|---|---|---|
| Espacements (base 4 px) | `--space-1` · `-2` · `-3` · `-4` · `-5` · `-6` · `-8` · `-12` | 4 · 8 · 12 · 16 · 20 · 24 · 32 · 48 px |
| Texte | `--font-caption` · `-small` · `-body` · `-title` · `-section` · `-figure` · `--title-tab` · `--font-page` | 12 · 14 · 16 · 18 · 22 · 26 · 30 · 32 px (`--title-tab`, titre d'un écran d'onglet sur téléphone, D7, 2026-11-02 ; le titre d'une sous-page est `--font-section`, 22 px) |
| Rayons | `--radius-sm` · `--radius-card` · `--radius-block` · `--radius-pill` | 8 · 18 · 34 · 999 px (D7, 2026-11-02 : 18 pour les cartes, 34 pour les blocs de rubrique de l'accueil ; remplace `--radius` 12 ; les cercles restent des cercles) |
| Graisses | `--weight-regular` · `--weight-semibold` · `--weight-bold` | 400 · 600 · 700 |
| Interlignes | `--leading-none` · `--leading-tight` · `--leading-normal` | 1 · 1,3 · 1,5 |

- Les titres, boutons et liens actifs sont en 600 ; les liens inactifs du menu en 400.
- Le bouton secondaire se voit à son bord : `--faint`, 3:1 au moins. Le bouton principal désactivé est gris, pas bleu pâle.
- Pendant une attente courte avant que l'action soit prête (la relance qui s'écrit), le bouton principal reste bleu, `aria-disabled`, sans effet : jamais pâle puis bleu à l'affichage (contrôle du 20.12, N20).
- Toast au téléphone : 8 px au-dessus du bouton central de la barre du bas, en comptant ce qui dépasse de la barre (Kevin, 21.12, N7 ; captures 390 et 360 px dans docs/captures/relance-toast-2012).
- Un seul gris pour le texte secondaire, `--muted` (au moins 4,5:1) ; `--faint` est réservé à ce qui n'est pas du texte (chevrons, soulignés en pointillé, encre des dessins, bord des boutons secondaires, jours vides, cases ORP et points des premiers pas à faire), au moins 3:1 (3,3:1 visé en clair).
- Une seule orange pour l'interface, `--orange`, avec `--orange-text` pour le texte et `--orange-soft` pour les fonds ; `--logo-spark` est réservé au logo et au visage du 1.
- Hors échelle : la lettre, le CV et la feuille ORP (ils imitent le papier et le PDF), les valeurs en `em`, les pourcentages, les réserves de place d'un élément fixe, les textes des graphiques en SVG.
- Les filets : 2 rem de chaque côté sur ordinateur. Les logos d'entreprise : coins de 8 px.

## 5. Mots

- Une chose = un mot, partout.
- Vocabulaire ORP : objectif, preuves, conseiller, rendez-vous.
- Termes validés : Gardées · À préparer · Poste obtenu.
- Les preuves du mois **se remettent** : « Remettre les preuves d'octobre » et son bouton « Remettre » (Aujourd'hui),
  « Marquer comme remis » et « Preuves d'octobre remises » (Suivi). « Compléter » ne sert qu'à une ligne à laquelle
  il manque une information ; « atteint » parle de l'objectif du mois, pas des preuves.
- Un mois après « de » s'élide : « d'octobre », « d'août » (`ofMonth`, `frontend/src/format.ts`).
- Interdits pour l'utilisateur : jargon technique (README, réglage d'installation, lecteur intégré, Diagnostic), anglicismes inutiles, mots ambigus (Retenues, Engagement, Commencées, Progresser). « Progresser » reste interdit, sur téléphone aussi (D2, 2026-11-02) : l'onglet s'appelle « Bilan ».
- Ton : tutoiement, phrases courtes, aucun tiret cadratin.

**Dates (1.6.74)** : une seule façon de les écrire (`frontend/src/dates.ts`, heure de Zurich) :
- dans une liste : « 12 oct. » (avec l'année si elle diffère : « 12 oct. 2025 ») ; « aujourd'hui », « hier » pour les deux derniers jours ;
- dans une phrase : « le 12 octobre », « le 1er octobre » ;
- l'heure seulement quand elle compte : « aujourd'hui à 14 h », « reçu à 14 h 05 » ; un rendez-vous : « jeudi 29 octobre à 9 h 30 » ;
- les durées : « depuis 9 jours », « dans 3 jours » ;
- jamais « il y a 3 h » ;
- seule exception : la feuille ORP imprimée garde le format du formulaire officiel (« 12.10.2026 »).

**Montants et accords** : un montant en CHF s'écrit avec la virgule partout, notifications comprises (« 8,50 CHF ») ; un nombre s'accorde (« 1 recherche sur 13 ») avec `plural` ; un message ne nomme que des onglets et sections qui existent dans l'app (« Offre écartée », plus « Tu la retrouves dans Suivi ») (contrôle du 20.12, N8 et N22).

**Lecteur d'écran** : la virgule lue entre deux morceaux d’une ligne se colle au morceau d’avant avec la classe `.sr-comma` (« Apparence, Auto ») ; `.visually-hidden`, en position absolue, ferait lire « Apparence , Auto » (contrôle du 20.12, N17). Un texte provisoire faux ne s'affiche pas en attendant les données : pas de « Compte de kevin » tiré du nom de connexion avant le profil, pas de « Ton nom » dans l'aperçu de la lettre quand le profil a un nom (N21, N27).

## 5 bis. Erreurs

Règle de Kevin du 20.12.2026 ; audit et fonctionnement : [docs/erreurs-techniques.md](erreurs-techniques.md).

- **Aucune erreur technique à l'écran** : ni message de serveur, ni nom de variable, ni nom de fournisseur (Anthropic…), ni code HTTP, ni trace, ni texte d'exception, sur aucun écran, ni dans l'extension.
- **Un code, une phrase** : le serveur répond seulement par un code du catalogue (`backend/src/jobbot/api/erreurs.py`) et ses nombres ; le détail technique va au journal, sans donnée personnelle. L'interface dit la phrase du code (écrite dans `frontend/src/lib/erreursPhrases.ts`, donnée par `frontend/src/lib/erreurs.ts`), qui dit quoi faire. Un code inconnu dit la phrase générique, jamais le texte reçu. Un nouveau code a sa phrase dans la même PR (`test_erreurs.py` le vérifie).
- **Où** : dans la conversation pour l'Assistant (voir la ligne suivante) ; l'état d'erreur de la page pour un chargement ; le toast noir pour une action qui échoue ; sous le champ pour une valeur refusée.
- **Assistant** (Kevin, 21.12, planches AssistantErreur et AssistantErreurAttente) : la phrase dans une bulle de l'Assistant ; dessous, « Réessayer » en bouton bleu plein, qui disparaît pendant le nouvel essai (trois points d'attente, pas de double envoi). Si le fournisseur donne une durée, « Réessayer dans N s » grisé (aria-disabled) jusqu'à 0, 60 s au plus ; sinon actif tout de suite. Une panne qu'un nouvel essai ne règle pas (clé refusée, IA non configurée, budget du mois épuisé) : la bulle sans bouton.
- **Administration** (Kevin, 21.12) : même règle ; l'état des tâches et la sauvegarde disent ce qui a échoué sans le texte technique, et renvoient aux journaux.
- **L'exploitant** : une clé d'IA refusée, un crédit épuisé ou un quota dépassé l'alertent (cloche et téléphone) dès la première erreur, puis au plus une fois par jour, puis « rétablie » ; aucune partie de la clé. La personne lit seulement que le service est indisponible.
- **Contrôle de CI** : `frontend/src/lib/erreurs.test.ts` refuse un `detail` de réponse ou un `message` d'exception affiché directement.

## 6. Mouvement

- Chargement : §4 « Chargement ». Jamais de chargement rallongé pour une animation, jamais d'animation dans les en-têtes (WCAG 2.2.2).
- Micro-animations seulement sur les gestes clés, celles de `docs/mobile/maquettes/Animations.dc.html` (D9) : candidature envoyée (arche, 1,2 s), objectif atteint (soleil « Fête », 1,8 s), nouvelle offre bien notée (1,1 s), refus reçu (triangle gris, 1,6 s), connexion perdue (hochement, 0,6 s), candidature notée (clin d'œil, 0,45 s), aucune offre (loupe), tout est lu (cloche), pop « Joie » (coches, signet). **Jouées une fois** à l'apparition ; seules l'attente et « Rafraîchir » bougent tant que ça charge.
- Quatre vitesses, rien au-delà de 600 ms pour l'interface (règle 10 des maquettes) : `--t-fast` 200 ms (couleur, appui), `--t-standard` 300 ms (feuille, onglet), `--t-joy` 400 ms (réussite, ressort doux), `--t-party` 600 ms (objectif atteint seulement).
- La séparation sous l'en-tête n'apparaît que quand le contenu défile dessous, en fondu bref de 250 ms (Material Design 3, barre du haut) ; sans fondu si l'appareil demande moins d'animations (WCAG 2.2, 2.3.3 ; Apple HIG, Mouvement).
- Appui et arrivée (D13, 2026-11-05) : tout ce qui se touche s'enfonce à 97 % et ses couleurs passent en fondu (`--t-fast`), sans le rectangle bleu du navigateur ; le contenu qui remplace les blocs gris entre avec `--motion-enter`.
- Entrée et sortie des éléments (`frontend/src/motion.css`, docs/mouvement.md) : changer de page reste instantané, seuls les éléments d'une page s'animent. Entrée : opacité et 8 px vers le haut, `--motion-enter` (320 ms, Material 3 « emphasized decelerate »), cascade de `--motion-stagger` (40 ms) sur les 5 premiers éléments visibles au plus. Sortie : opacité et 4 px vers le bas, `--motion-exit` (180 ms, « emphasized accelerate »). Feuille du bas (téléphone) : 24 px, 300 ms ; fond assombri : fondu de 200 ms ; sortie 200 ms, la feuille se ferme à la fin de sa sortie (Kevin, 18.12). Fiche d'une offre : --motion-enter à l'ouverture, --motion-exit au retour (18.12). Changement d'étape : l'ancien contenu sort en 150 ms, puis le nouveau entre, jamais les deux à la fois ; la barre glisse en 300 ms. Seulement `opacity` et `transform` ; rien ne bloque un clic ; le texte tapé, les champs et les listes longues ne s'animent pas ; un élément qui attend ses données entre quand elles sont là, après un squelette à sa taille finale.
- Mouvement réduit (WCAG 2.3.3) : un fondu d'opacité seul, 150 ms, sans déplacement ni cascade ; les autres mouvements s'arrêtent.

## 7. Accessibilité (WCAG 2.2 niveau AA, obligatoire)

- Contraste texte ≥ 4,5:1 (≥ 3:1 pour un grand texte : 24 px, ou 18,66 px en gras, WCAG 1.4.3).
- Cibles tactiles ≥ 24 × 24 px (WCAG 2.5.8) ; **44 px de haut sur téléphone** (jusqu'à 820 px ou écran tactile), y compris les liens et boutons texte (« Relancer », « Tout voir », « Modifier ») : une zone invisible agrandie autour du texte, sans changer son aspect. Les zones de deux liens voisins ne se chevauchent pas. La classe `.cible` pose cette zone (« data-cible » des planches, paquet 2 du 17.12) ; le contrôle f du test d'affichage la mesure, 44 px au téléphone et 24 sur ordinateur.
- Sur téléphone, rien ne sort de l'écran en 320 px.
- Vrais éléments : `<button>`, `<a href>`, `<label>` ; jamais de clic sur une `div`.
- Lien « Aller au contenu » en premier.
- Une seule étape marquée comme courante dans un parcours.
- Le focus passe au contenu ouvert (détail d'une offre) ; au téléphone, la liste cachée sous la fiche est inerte, et le focus revient sur sa carte à la fermeture. Une fenêtre ouverte depuis un menu « ⋯ » rend le focus à « ⋯ » (contrôle du 20.12, N3 et N5).
- Une zone annoncée (`aria-live`) ne parle qu'après un changement fait par la personne, jamais à l'ouverture d'une page (N18).
- Après un changement de page par la barre du bas ou le menu du haut, le focus passe au contenu (`#contenu`) (contrôle du 20.12, N28).
- L'ordre du code suit l'ordre de lecture : sur deux colonnes, la liste vient avant le détail (contrôle du 20.12, N24).
- Une couleur ne porte jamais seule une information : toujours un mot ou une forme.

## 8. Confiance

- Mentions légales, confidentialité (nLPD) et À propos : en pied de page sur ordinateur, dans Compte › À propos de jobA1 sur téléphone, et en lien sur les pages sans connexion (#1022).
- Dire clairement ce qui part à l'IA et ce qui n'y part jamais (coordonnées).
- Pas de lien vers le code dans l'interface utilisateur.

## 9. Références

Par ordre d'autorité : en cas de désaccord, la plus haute l'emporte.

1. **Normes** : WCAG 2.2 AA (W3C) ; ISO 9241, parties 110 (principes de dialogue) et 210 (conception centrée sur l'utilisateur).
2. **Recherche** : Nielsen Norman Group ; Baymard Institute.
3. **Systèmes de design** : Material Design 3 (Google) ; Polaris (Shopify) ; Apple Human Interface Guidelines.
4. **Aide-mémoire** : Laws of UX. Jamais seul pour trancher.

On reprend les principes, jamais l'apparence. Une structure de page empruntée à un site (les pages des CFF pour les sections, 1.6.69) se dit « inspirée de la structure de … », jamais « style … ». **Chaque choix d'interface dans une PR cite au moins une de ces références.**

## 10. Méthode de travail pour Claude Code

1. Ordre des sources et planche manquante : `CLAUDE.md` §1 et §2.
2. Utiliser les composants existants et les variables de `frontend/src/style.css` (couleurs, espacements, rayons, typographie). Aucune valeur en dur.
3. Après chaque changement : vérifier les sections 3, 4, 5 et 7, et le signaler dans la PR (« Règles vérifiées : … »), avec la référence de la section 9 qui justifie chaque choix d'interface.
4. Une règle à changer se discute d'abord, jamais directement dans le code ; la décision s'écrit comme le dit `CLAUDE.md` §4.

