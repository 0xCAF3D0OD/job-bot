# Consignes pour la session Maquette

Pour la session qui dessine les planches de jobA1. But : qu'une planche se code telle quelle, avec les composants, les jetons et les règles d'aujourd'hui, sans écart à corriger après.

État au 9 décembre 2026 (règles finales du lot F1 et décisions de Kevin du 9.12).

## 0. Ce qui fait foi

- Dans l'ordre : une décision de Kevin, puis les décisions écrites du paquet (LISEZMOI), puis le dessin de la planche, puis ce document.
- Une planche qui contredit une décision de Kevin est une erreur de planche : la décision gagne.
- Un écran ou un état que personne n'a demandé ne se dessine pas ; il se propose dans le LISEZMOI.
- Une fonction qui existe dans l'app et manque sur la planche est signalée dans le LISEZMOI, jamais retirée en silence.

## 1. Composants existants

Convention de noms :

- **Sheet** = feuille du bas (téléphone).
- **Panel** = panneau latéral (ordinateur).
- **Card** = carte de liste.
- **Phone** / **Desktop** = variante d'un seul format.
- Les noms sont en anglais, sauf ORP, Droits et Rendez-vous.

Règles :

- Le LISEZMOI du paquet liste, pour chaque planche, les composants utilisés, avec leur nom ci-dessous.
- Un composant qui n'est pas dans cette liste s'annonce ainsi : « Nouveau composant : nom proposé, rôle, pourquoi aucun existant ne convient ».
- Un composant existant garde son dessin : une planche ne le redessine pas autrement pour un seul écran.
- Le code se range au fil des lots dans une nouvelle structure de dossiers : les noms des composants ne changent pas.

### Structure et navigation

| Nom | Rôle | Quand l'utiliser |
|---|---|---|
| AppHeader | En-tête | Téléphone : logo et cloche sur l'Accueil, logo et titre de 30 px sur une page d'onglet, « ← » et titre sur une sous-page. Ordinateur : logo, 3 entrées, recherche, cloche, compte. |
| BottomNav | Barre d'onglets du téléphone | Toujours 5 onglets (Accueil, Candidatures, Assistant, Bilan, Compte) ; l'onglet actif est un rond plein dans un creux. |
| bottom-bar | Barre d'action fixée en bas (téléphone) | Au plus une action à contour à gauche, l'action principale pleine à droite, qui prend le reste de la largeur. |
| FolderTabs | Onglets des vues | Vues d'une même page : Candidatures (Offres, Envoyées, Rendez-vous), Bilan (ORP, Résultats, Formations). Téléphone : barre de pastilles de même largeur (18.12) ; ordinateur : onglets en dossier. |
| StepTabs | Étapes d'une candidature | Lettre, CV, Postuler : barre de pastilles au téléphone (18.12), onglets en dossier sur ordinateur. |
| SegmentedControl | Contrôle segmenté | 2 à 5 choix courts sur le même contenu (période, langue FR / DE / EN). |
| StepProgress | Progression « 1 sur 5 » | Traiter une liste un élément à la fois (relances). |

### Listes et cartes

| Nom | Rôle | Quand l'utiliser |
|---|---|---|
| ListCard | Carte de liste commune | Base de toute carte d'offre ou de candidature, même hauteur quel que soit le texte. |
| OfferCard | Carte d'une offre | Liste Offres, téléphone et ordinateur. |
| SentCard | Carte d'une candidature envoyée | Liste Envoyées, statut à droite. |
| OfferLine | Ligne d'une offre sans carte | Une offre dans une liste à traits. |
| BlockRow | Ligne à flèche, cliquable en entier | Une entrée qui mène à une sous-page. |
| GroupedList, GroupedRow | Liste groupée | Compte, Réglages : titre de section hors de la carte, lignes séparées par un filet. |
| SettingCard, SettingRow | Carte de réglage | Un réglage avec son contrôle à droite, sur la même ligne. |
| DisclosureRow | Repliable | Un détail long qui se déplie sur place. |
| CardHead | Tête de carte | « Titre · nombre » à gauche ; « Tout voir » ou une action suivie de « ⋯ » à droite. |
| ShowMore | « Afficher plus (4) » | Déplier la suite en bas d'une carte. |
| LinkedDetail | Zone de détail reliée à la liste | Ordinateur : liste à gauche, détail à droite, reliés par la flèche et l'encoche. |

### Feuilles, panneaux et menus

| Nom | Rôle | Quand l'utiliser |
|---|---|---|
| BottomSheet | Feuille du bas | Téléphone : filtres, actions, choix d'une date. Collée aux bords gauche, droit et bas, coins arrondis en haut seulement (14.12). |
| ChoiceSheet | Feuille à choix unique | Téléphone : un choix parmi plusieurs ; elle se ferme dès le choix. |
| SidePanel | Panneau latéral | Ordinateur : cloche, compte, Assistant, volets d'ajout. |
| ChoicePanel | Panneau à choix unique | Ordinateur, Réglages : un choix parmi plusieurs, en lignes radio. |
| ChoiceMenu | Menu de choix | Ordinateur : une valeur à changer à côté de son libellé. |
| MoreMenu | Menu « ⋯ » | Les actions secondaires d'une ligne ou d'une carte, toujours en dernier à droite. |
| InlineConfirm | Confirmation sur place | Une action rare qui détruit (supprimer, révoquer) : confirmée avant, sans bandeau « Annuler ». |

### Boutons et champs

| Nom | Rôle | Quand l'utiliser |
|---|---|---|
| bouton plein (primary) | Action principale | Un seul visible par écran. |
| bouton à contour (secondary) | Action secondaire | Les autres actions à côté du bouton plein. |
| lien texte | Action tertiaire | « Tout effacer », « Plus tard », « Voir… ». |
| IconButton | Bouton à icône seule | Une action sans texte, toujours avec un nom lu. |
| BusyButton | Bouton occupé | Une action qui prend du temps : « Rédaction… », même largeur, même couleur. |
| CopyButton, CopyField | Copier une valeur | Adresse, code, valeur à recopier dans un formulaire. |
| FormField | Champ de formulaire | Tout champ de texte, liste ou zone de texte d'un formulaire. |
| Composer | Zone de saisie unique | Un message libre envoyé tel quel (Assistant, demander une modification). |
| DateField, DateTimeField | Pilule date ou date et heure | Choisir une date ; le sélecteur prend la place du formulaire. |
| TaskCheck | Cercle à cocher d'une tâche | Une tâche faite hors de l'app. |

### Contenu

| Nom | Rôle | Quand l'utiliser |
|---|---|---|
| ScoreTile | Carré de note | La note d'une offre, partout ; à contour sans fond si elle est provisoire ; carré pointillé « ? » si elle n'est pas notée. |
| CompanyLogo | Logo ou tuile d'initiales | L'entreprise : son logo sans cadre, sinon la tuile beige d'initiales ; tuile compacte de 32 px dans une carte de liste fine. |
| StatusPill | Pastille d'état | Un état en quelques mots, au bout de la ligne qu'il qualifie. |
| CountBadge | Pastille de nombre | Un nombre sur un onglet ou sur la cloche. |
| OrpBar | Barre de l'objectif ORP | Le seul dessin de l'objectif du mois. |
| CalendarDate | Icône calendrier avec la date | Un rendez-vous ou une date dans une liste. |

### États et messages

| Nom | Rôle | Quand l'utiliser |
|---|---|---|
| LoadingBlocks | Blocs de chargement | Toute zone qui attend ses données. |
| EmptyState | État vide | Liste vide, aucun résultat, fin du tri. |
| NetworkError | Pas de connexion | La page n'a pas pu se charger. |
| AppToast | Toast noir | Confirmer une action qu'on vient de faire. |
| UndoToast | Bandeau « Annuler » | Une action fréquente qu'on peut refaire, avec un équivalent permanent (écarter une offre). |
| FieldSaveStatus, SavedStatus | « Enregistré » | Sous un champ ou après une case qui s'enregistre seule. |
| Illustration | Personnage | Un moment ou un écran plein, jamais un écran de travail. |
| MoodAnimation | Petite mascotte d'humeur | Chargement, erreur dans la page, notifications. |
| TroupeLoader | Attente longue | Une attente de plus d'une seconde (lecture du CV, écriture). |
| PrivacyLink | Lien « Protection des données » | En bas des pages sans connexion, sur téléphone. |

## 2. Jetons de design

- Une planche n'utilise que les valeurs ci-dessous, en les nommant par leur jeton.
- Toute valeur nouvelle s'écrit dans le LISEZMOI : « Proposition de jeton : nom, valeur claire, valeur sombre, usage ».
- Toute couleur existe en clair et en sombre ; en sombre, ce qui est devant est plus clair.

### Couleurs

| Jeton | Usage | Clair | Sombre |
|---|---|---|---|
| --bg | Fond de page, de l'en-tête et de la barre du bas | #F7F5F0 | #171411 |
| --surface | Cartes | #FFFFFF | #221E1A |
| --surface-muted | Rail du contrôle segmenté, lignes en sombre | #ECE9E1 | #2C2722 |
| --line | Traits et séparateurs | #E5E2D9 | #38322B |
| --line-strong | Trait d'une carte posée sur la page | #D8D4CA | #4E473E |
| --list-card-line | Bord d'une carte de liste | #ECE9E1 | #38322B |
| --text | Texte principal | #1B1F2A | #F3EEE6 |
| --text-secondary | Texte secondaire, le seul gris de texte | #596070 | #ABA398 |
| --text-tertiary | Segments non choisis | #474C59 | #C7BFB3 |
| --action | Bouton plein, contour des boutons secondaires | #2445C2 | #7D95FF |
| --on-action | Texte sur le bouton plein | #FFFFFF | #171411 |
| --primary-text | Liens et texte des boutons à contour | #1A3496 | #AEBDFF |
| --primary-soft | Puce choisie, pastille d'explication | #E8ECFB | #232B45 |
| --linked-selected-bg | Carte choisie d'une liste reliée | #EEF1FC | #232B45 |
| --linked-line | Trait de la zone de détail reliée | #D5D1C7 | #4E473E |
| --field-bg | Fond d'un champ | #F7F5F0 | #2C2722 |
| --field-border | Bord d'un champ au repos | #8C8478 | #8C8478 |
| --chevron | Chevrons et flèches décoratives | #8C8478 | #ABA398 |
| --warning | Orange de texte : « À creuser », à faire | #A8540E | #F2A766 |
| --icon-peach | Orange des ronds de tâche en retard et des icônes | #B4631F | #F2B98E |
| --success | Vert : réussi, note de 75 et plus | #17734A | #62D497 |
| --danger | Rouge : vraie erreur, action qui détruit | #B4371F | #FF8A73 |
| --chip-soft | Pastille neutre | #F1EFE9 | #2C2722 |
| --logo-tile-bg, --logo-tile-fg | Tuile d'initiales (fond, lettres) | #F1EEE7, #3D4250 | #2C2722, #D9D2C7 |
| --tile-high-bg, --tile-high-fg | Carré de note, 75 et plus | #E3F3EA, #17734A | #1F3A2C, #62D497 |
| --tile-mid-bg, --tile-mid-fg | Carré de note, 50 à 74 | #FCEEDD, #A8540E | #3A2A1C, #F2A766 |
| --tile-low-bg, --tile-low-fg | Carré de note, moins de 50 | #ECEEF2, #596070 | #2E2A26, #ABA398 |
| --tile-dash | Pointillé du carré « ? » | #D5D1C7 | #4A443C |
| --info-soft-bg, --info-soft-text | Encart doux | #EDE6D6, #5E5341 | #2C2722, #CFC6B8 |
| --warning-box-bg, -line, -text | Encart orange (fond, bord, texte) | #FBF0DF, #EBCB9A, #8A4B0F | #3A281E, #6B4526, #FFB08A |
| --snackbar-bg, -text, -action | Toast noir (fond, texte, action) | #1B1F2A, #FFFFFF, #AEBDFF | identique |

### Texte

- Police : Figtree partout ; Caveat Brush seulement pour les titres manuscrits déjà dessinés (Trier, Aujourd'hui sur ordinateur).
- Tailles : --font-caption 12, --label-caps 13 (sur-titre en capitales, 700), --font-small 14, --font-label 15, --font-body 16, --font-title 18, --font-section 22, --font-figure 26, --title-login 28, --title-tab 30, --font-page 32.
- Graisses : --weight-regular 400, --weight-medium 500, --weight-semibold 600, --weight-bold 700, --weight-heavy 800.
- Interlignes : --leading-none 1, --leading-tight 1,3, --leading-normal 1,5 pour le texte courant.
- Jamais de texte sous 13 px, sauf l'étiquette de 12 px.

### Espacements, tailles et rayons

- Grille de 4 px : une valeur hors grille (14, 18,5 px) s'arrondit sur la grille.
- Espacements : --space-1 4, --space-2 8, --space-3 12, --space-4 16, --space-5 20, --space-6 24, --space-8 32, --space-12 48.
- Rayons : --radius-sm 8, --radius-card 18, --radius-block 34, --radius-pill 999.
- Boutons : --btn-primary 54, --btn-secondary 52, --btn-tertiary 48, --btn-compact 40 ; cible minimale --target-min 44.
- Champ de formulaire : --field-h 48.
- Jeton --logo-tile-compact (Kevin, 9.12 et 10.12) : 32 px, tuile d'initiales réservée aux cartes de liste fines (carte d'offre sur téléphone).
- Largeurs : --page-max 1020, --page-wide 1280 (Candidatures sur ordinateur), --measure 31 em (75 caractères au plus par ligne).
- Seuil unique : 820 px ; en dessous, téléphone.

### Ombres et mouvement

- Ombres : --list-card-shadow (cartes de liste, en clair seulement), --shadow-panel (panneaux), --shadow-menu (menus).
- Mouvement : --motion-enter 320 ms (entrée : fondu et 8 px vers le haut), --motion-exit 180 ms (sortie : 4 px vers le bas), --motion-stagger 40 ms sur 5 éléments au plus.
- Feuille : 24 px et 300 ms à l'entrée, 200 ms à la sortie ; fond assombri en fondu de 200 ms.
- Mouvement réduit : un fondu seul de 150 ms.
- Changer de page est instantané : seuls les éléments d'une page s'animent.

## 3. États obligatoires pour chaque écran

Pourquoi : les neuf défauts de rendu corrigés par l'audit (A1 à A9) venaient tous d'états de chargement qui ne ressemblaient pas à la page finale.

Chaque écran est livré dans ces états, en téléphone et en ordinateur, en clair et en sombre :

1. **Chargé** : le cas courant, avec des données réalistes.
2. **Chargement** : des blocs gris à la place et à la taille exactes du contenu final, affichés tout de suite ; l'en-tête, le titre, les onglets et les têtes de carte déjà là.
3. **Vide** : première fois (rien encore), aucun résultat (filtres), et réussite (tout est fait) quand l'écran l'a.
4. **Erreur** : pas de connexion, et erreur dans la page (une zone qui n'a pas pu se charger).
5. **Texte long** : titre de 80 caractères, entreprise de 60, six pastilles, nombres à trois chiffres.
6. **Arrivée directe** : la page ouverte par son adresse (lien de notification, rechargement), sans la liste ou la page d'avant dessous.

Règles :

- Aucun état intermédiaire ne dit une chose fausse : pas de « Rien pour l'instant » pendant le chargement.
- Un élément qui arrive plus tard (pastille, logo, illustration, compteur) a sa place réservée dès le chargement.
- Un onglet déjà vu se réaffiche tel quel au retour : pas d'état de chargement à dessiner pour ce cas.

## 4. Décisions récentes à respecter

Décisions du lot F1 (3 et 4 décembre) :

- Pied de page retiré sur téléphone : les liens légaux sont dans Compte › À propos de jobA1 ; il reste sur ordinateur.
- Pages sans connexion sur téléphone : seul le lien « Protection des données » en bas.
- Plus de voile de chargement de 1,2 s : les blocs gris s'affichent tout de suite.
- Filtres : toute fermeture de la feuille applique les filtres, la croix aussi ; « Afficher N offres » reste pour donner le nombre.
- Filtres (16.12) : pastille choisie teintée, jamais pleine, Contrat compris ; sous « Masquer les offres écartées », « Éteins ce réglage pour les voir dans la liste » (plus d'onglet Suivi : la planche Filtres du 2.12 est à corriger).
- Initiales d'entreprise : tuile beige partout, téléphone et ordinateur ; plus aucune tuile orange, noire, bleue ou verte.
- Tuile d'initiales : 44 px, coins de 12 sur téléphone et de 10 sur ordinateur, lettres 15 px 700 ; au tri du jour, lettres 17 px 800.
- Grand texte (contraste 3:1) : 24 px, ou 18,66 px en gras.

Note et cartes de liste (1er au 3 décembre) :

- La note est un carré plein (ScoreTile) partout ; plus d'anneau.
- Échelle : 75 et plus en vert, 50 à 74 en orange, moins de 50 en gris.
- Offre pas notée : carré pointillé « ? » seul, sans pastille « Pas encore notée » ni « Pas de note » à côté.
- Une seule couleur forte par carte, la note : les pastilles « Top du jour » et « À vérifier » sont neutres, seule leur icône est colorée.
- « Gardée » = signet 11 × 14 px, --icon-peach, juste après le titre, sans pastille ; une icône colorée, pas une exception (9.12).
- « Provisoire » = ScoreTile à contour de 2 px, sans fond, de la couleur du chiffre ; nom lu « Note : N sur 100, provisoire » (9.12).
- « Agence » s'écrit dans la ligne « Agence · Lieu », sans pastille (9.12).
- « Ajoutée par toi » ne figure plus sur la carte (9.12).
- « Offre expirée » et « Retirée » gardent l'orange : elles changent ce qu'on peut faire.
- Carte de liste téléphone : bord --list-card-line, rayon 20, ombre --list-card-shadow en clair.
- Jamais de retour à la ligne dans une carte de liste : titre, « entreprise · lieu » et pastilles sur une ligne, coupés par « … » (la carte d'offre du téléphone n'a plus de pastilles : voir les décisions du 14 et du 17 décembre ci-dessous).
- Logos d'entreprise sans cadre ni fond.

Messages (1er décembre) :

- État ou action dans le champ, à droite, seulement si la valeur et l'action tiennent sans être coupées.
- Encart doux : une information neutre qui reste.
- Encart orange : un avertissement qui reste tant que la situation dure.
- Toast noir : la confirmation courte d'une action qu'on vient de faire, 5 s partout, jamais une information à lire pour continuer (9.12).
- Pas de ligne « icône + phrase » posée seule sous un champ.
- Action rare qui détruit : InlineConfirm avant, sans bandeau « Annuler ». Action fréquente qu'on peut refaire : bandeau « Annuler » de 6 s, en pause au survol et au focus, avec un équivalent permanent (ex. « Remettre dans le tri ») (WCAG 2.2.1, 9.12).
- Une seule durée de bandeau « Annuler » : 6 s, justificatifs ORP compris (9.12).

Décisions du 8 décembre :

- Pastille de nombre sur l'onglet Offres dès qu'une offre n'est pas vue, sur Rendez-vous dès qu'un rendez-vous est à noter (passé, sans notes) ; rien à 0.
- Envoyées vide : « Aucune candidature envoyée ».
- Tri des Envoyées : deux options, « À relancer d'abord » et « Plus récentes d'abord ».
- Ordinateur : la carte ouverte d'une liste reste reliée au détail (flèche et encoche).
- Alertes : aucun résumé « N recherches suivies » ; une ligne d'alerte sur téléphone = nom, lieux en gris, une case de 26 px par site.
- Préparer : étapes en onglets (pastilles au téléphone depuis le 18.12, dossier sur ordinateur), langue de la lettre en contrôle segmenté FR / DE / EN, titres de Postuler en minuscules.
- Barre ORP : « 10 candidatures d'ici le 5 … » à 0, « Encore N d'ici … » ensuite, état « Objectif atteint » quand il ne reste rien.
- Relance sur ordinateur : la carte « Relance conseillée » dans le détail, pas de panneau à droite.
- Trier sur téléphone : une carte à glisser sur fond --trier-bg ; vague Écarter (--swipe-discard) à gauche, Garder (--swipe-keep) à droite ; seuil 35 % ; boutons Écarter et Garder en bas comme équivalent du geste. Plus d'intercalaires ni de curseur central (17.12).

Décisions du 9 décembre :

- Tri du jour : toujours 3 offres, fixées par le serveur une fois par jour, les mêmes sur téléphone et sur ordinateur.
- Noms d'entreprise écrits tout en capitales : affichés en casse normale (« COOP » devient « Coop ») ; les sigles connus (UBS, CFF, EPFL…) et les formes juridiques (SA, AG, Sàrl, GmbH…) gardent leur écriture ; un nom qui a déjà des minuscules ne change pas.

Décisions du 14 décembre (Trier sur téléphone) :

- Carte : titre sur 2 lignes au plus, lieu sans canton (« Genève »), jamais « il y a » ; pastilles contrat · taux · télétravail, seulement si la donnée existe (pas de pastille de trajet) ; citation = la phrase de l'annonce qui contient le plus de compétences du profil, 200 caractères au plus, ces mots surlignés, sinon aucune ; raisons sur une ligne, 32 caractères au plus ; signet de « Garder » plein.
- Réglages : une seule page ; Connexions = Get'emAll seulement ; la section « Extension du navigateur » reste.

Décisions du 14 et du 17 décembre (appliquées, détail dans [regles-ecrans.md](regles-ecrans.md)) :

- Carte d'offre du téléphone : 72 px fixes, deux lignes, aucun retour à la ligne ; ni taux, ni contrat, ni télétravail, ni « Reçue le » (ils restent dans « L'offre en bref » de la fiche).
- Ligne 2 de cette carte : « Entreprise · une seule information », la première qui s'applique dans cet ordre : Arnaque > Retirée > Déjà postulé > Écartée > À vérifier > Hors de tes filtres > raison d'un filtre > Profil à compléter > Spontanée > lieu. « Arnaque possible » et « Retirée » en --warning avec icône, les autres neutres ; le nom lu dit l'avertissement et le lieu.
- Carte d'offre de l'ordinateur : inchangée. Sur les deux appareils : badge de l'onglet Offres plafonné à « 99+ » et titre du jour collé en haut de la liste.
- Feuilles du bas (BottomSheet) : collées aux bords gauche, droit et bas, coins de 28 px en haut seulement, zone de sécurité du bas sous les actions ; plus de feuille en îlot.
- Pile de l'Accueil du téléphone : sous 740 px de haut, le dernier bloc peut recouvrir le titre du bloc précédent pour se lire en entier ; au-dessus, chaque titre reste visible.
- Sous 360 px de large seulement : « Alertes » devient l'icône enveloppe (nom lu « Alertes »), titre de page à 22 px (--font-section), exemple du champ « Rechercher ».
- Fiche ORP : en casse normale, sans capitales, téléphone et ordinateur.

Règles de design en vigueur :

- Au plus un bouton plein visible par écran, en plus du bouton de la barre d'onglets et d'Envoyer du Composer.
- Pas de carte dans une carte.
- Une carte est cliquable en entier ; une information seule n'a pas de cadre.
- Une information n'apparaît qu'une fois par carte.
- Texte hors carte : un titre ou un lien, jamais une phrase d'explication ; une explication devient une pastille.
- Aucune phrase ne répète le titre ou l'image ; on comprend l'écran en 3 secondes.
- Pas de sous-titre sous le titre de page ; au plus une étiquette courte au-dessus.
- Orange réservé à ce qui demande d'agir et à la note de 50 à 74 ; jamais une couleur d'action.
- Rouge seulement pour une vraie erreur ou une action qui détruit.
- Tout ce qui est cliquable est bleu : plein, à contour 1,5 px, ou lien texte.
- Deux boutons voisins : 12 px entre eux ; un lien texte à côté d'un bouton : 24 px.
- Barre d'action du bas : boutons de 48 px, 12 px d'écart, trait du haut --line, fond --bg.
- Feuilles et panneaux : titre 20 px 800, croix ronde de 44 px à droite, sur-titres en capitales 13 px 700, bouton principal en pilule de 52 px en bas.
- Panneau sur ordinateur : carte flottante à 16 px du haut, de la droite et du bas, coins de 24 px.
- Feuille à choix unique : elle se ferme dès le choix.
- Liste en carte : la flèche › à 16 px du bord intérieur de la carte, dans toutes les listes.
- Retour : une seule forme, la flèche « ← » de 24 px dans une zone de 48 px, puis le titre.
- Icônes décoratives sans fond ni rond coloré derrière.
- État vide : centré sous l'en-tête de page, en-tête inchangé, sans recherche ni filtres si la liste est vide faute de contenu.
- Le personnage n'apparaît jamais sur un écran de travail (fiche d'offre, lettre, CV, formulaire) ; une seule figure par écran.
- Dates : « 12 oct. » dans une liste, « le 12 octobre » dans une phrase, jamais « il y a 3 h ».
- Mots : tutoiement, phrases courtes, pas de tiret cadratin, jamais « Progresser » ni jargon technique.

## 5. Accessibilité (WCAG 2.2 AA), en règles de dessin

- Texte : contraste de 4,5:1 au moins sur son fond, en clair et en sombre.
- Grand texte (24 px, ou 18,66 px en gras) : 3:1 au moins.
- Éléments d'interface (bord d'un champ, contour d'un bouton, case, icône qui informe) : 3:1 au moins.
- Lien dans un texte courant : souligné, jamais distingué par la seule couleur.
- Cible tactile : 44 px de haut au moins sur téléphone, liens texte compris (zone agrandie sans changer l'aspect).
- Cible sur ordinateur : 24 × 24 px au moins ; deux cibles voisines ne se chevauchent pas.
- Focus : un anneau visible de 2 px, jamais caché sous une barre fixe, une feuille ou un panneau.
- Rien ne repose sur la couleur seule : toujours un mot, une forme ou une icône en plus.
- Une icône cliquable sans texte a un nom écrit dans le LISEZMOI.
- Un champ a un libellé visible ; l'exemple grisé ne remplace jamais le libellé.
- Une erreur s'écrit sous son champ et dit quoi faire.
- Un geste (glisser, balayer) a toujours des boutons équivalents.
- Pas de texte noir sur fond sombre, pas de fond blanc en mode sombre. Exception « papier » : la lettre et le CV (aperçu du PDF) restent une feuille blanche à texte foncé en sombre, sur téléphone comme sur ordinateur (14.12).
- Aucune ligne ne dépasse l'écran en 320 px de large.

## 6. Format de livraison d'une planche

- Un paquet daté : jobA1_maquette_AAAA-MM-JJ_sujet, avec un LISEZMOI, les planches en HTML et une capture PNG de chacune.
- Pages Téléphone et Ordinateur séparées, chacune en clair et en sombre.
- Cadres : 390 × 844 pour le téléphone, 1440 × 900 pour l'ordinateur.
- Nom d'une planche : NomEcran pour le téléphone, NomEcranOrdinateur pour l'ordinateur, suffixe Sombre pour le sombre, suffixe d'état ensuite (Vide, Chargement, Erreur).
- Chaque planche est reliée à sa route dans le LISEZMOI, par exemple « Envoyees · /candidatures/suivi ».
- Une planche qui remplace une planche existante garde son nom exact.
- Le LISEZMOI donne, pour chaque planche : sa route, ses états, ses composants, ses propositions de jetons ou de composants, et ce qui change par rapport à la planche d'avant.
- Les valeurs exactes (tailles, couleurs, rayons) sont celles du HTML et nommées par leur jeton.

Une planche ne contient pas :

- d'annotation, de cote ou de flèche d'explication dans le dessin : tout va dans le LISEZMOI ;
- de données réelles d'une personne ni de texte de remplissage (« Lorem ipsum ») ;
- d'anneau de note, de cercle liquide, de tuile d'initiales colorée ni de pastille « Pas encore notée » à côté du « ? » ;
- de pastille « Gardée », « Provisoire », « Agence » ou « Ajoutée par toi » sur une carte de liste ;
- plus d'un bouton plein, de phrase qui répète le titre ni de texte hors carte autre qu'un titre ou un lien ;
- de valeur hors jetons qui n'est pas annoncée comme proposition ;
- d'état intermédiaire faux (vide affiché pendant le chargement) ;
- d'écran ou d'état que personne n'a demandé.

## Ce qui reste ouvert

- Rayons dessinés sans jeton : 20 px (carte de liste téléphone), 24 px (panneaux, feuilles), 12 et 10 px (tuile d'initiales), 16 px (encart doux) ; à nommer en jetons ou à ramener à l'échelle.
- Carte d'offre du téléphone : codée sans attendre de paquet (Kevin, 10.12) avec le rayon de carte de liste (20), des marges intérieures de 12 ou 16 et la tuile --logo-tile-compact ; la session Maquette aligne ses planches sur l'app.
- Encart doux et encart orange : pas encore de composant commun, chaque écran les dessine.
- Feuille à choix unique qui se ferme au choix : décidée par Kevin le 17.11, pas encore écrite dans les règles des écrans.
- Règles d'interface écrites avant la note en carré : elles décrivent encore l'anneau, le cercle liquide et « jamais de … dans une ligne de liste » ; à mettre à jour.
