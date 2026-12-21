# Règles des écrans

Les décisions de Kevin déjà appliquées dans le code, réécrites en une ligne chacune, rangées par écran (décision du 9.12 : « ne pas les empiler »). CLAUDE.md cite ce document : on n'a jamais besoin de lire docs/decisions/ pour travailler. La date entre parenthèses renvoie au fichier d'origine, dans docs/decisions/archive/, qui sert seulement d'historique. Une décision pas encore appliquée est une ligne de docs/decisions/a-appliquer.md.

Quand une nouvelle décision est appliquée, sa règle remplace ici la ligne qu'elle change (on réécrit, on ne complète pas), et son fichier part dans l'archive dans la même PR.

Ordre de priorité, valeurs exactes des planches et jetons : CLAUDE.md §1. Règles générales d'ergonomie : docs/regles-ui-ergonomie.md. Données des utilisateurs : docs/regles-securite-donnees.md.

## 1. Identité, style et composants communs

- En-tête du téléphone : sur l'Accueil le logo et la cloche ; sur une page d'onglet le logo et le titre à 30 px (`--title-tab`) ; sur une sous-page le retour et le titre. Ni loupe ni menu du compte (2.11).
- Aucun tiret cadratin dans le texte de l'interface (16.12) : une valeur absente se dit en mots (« Non précisé », « à compléter », « en cours ») ou par un tiret court « – » lu « pas encore » ; un séparateur est un point médian « · ». Contrôlé par l'audit des règles (frontend/scripts/regles.py).
- Couleurs : traduction des planches par les jetons de docs/mobile/tokens.css, dont `--line-strong`, `--field-border`, `--text-disabled` et les ombres `--shadow-*` (8.11). Le texte #8C8478 des planches ne sert jamais pour du texte : gris secondaire (13.11).
- Connexion, Mot de passe oublié, Inscription : aucune phrase sous le titre ; « Se connecter » une seule fois par page (dans l'en-tête sur Inscription) ; liens de l'en-tête à 44 px de haut sur téléphone (14.12).
- Bouton principal plein : bleu (`--primary`, texte `--on-primary`), jamais noir, aussi dans la remise ORP en pile et les premiers pas ; sur le fond bleu de l'accueil des premiers pas, plein inversé (fond clair, texte bleu) (14.12).
- Orange d'action : #B4631F (sombre #F2B98E) ; « À creuser » en orange de note, jamais pour décorer (2.11, 18.11).
- Grille de 4 : une valeur de planche hors de la grille (par exemple 14 px) s'arrondit sur la grille (16 px) et se signale comme écart dans la PR ; aucune exemption dans l'audit de grille (10.11).
- Pastille neutre posée sur le fond beige (`--bg`) : fond `--pill-on-bg` et trait `--card-line` (16.11).
- Une section n'est pas une carte : posée sur `--bg`, séparée par un trait `--line` et 24 px ; une carte (`--surface`, trait 1,5 px `--line-strong`, rayon `--radius-sm`) est cliquable en entier ; une information importante peut être dans une carte (résumé du mois ORP, en-tête et note d'une offre) (9.11).
- Dans une carte cliquable, jamais de bouton ni de pastille d'action ; une information seule n'a pas de cadre, lignes séparées par `--line-soft` (8.11).
- Une ligne à flèche est cliquable en entier ; toute liste en carte : carte en `padding: 0 12px`, ligne en `padding: 12px 4px`, flèche › à 16 px (8.11, 9.11, 19.11).
- Une ligne de liste qui mène ailleurs a une seule hauteur : pas de phrase grise sous le titre, l'aperçu va dans une pastille à droite (5.11).
- Un trait sur un seul côté reste droit, sans coin arrondi (5.11).
- Noms d'entreprise : un nom tout en capitales s'affiche en casse normale, affichage seul (`companyName`, frontend/src/lib/format/companyName.ts) ; sigles de frontend/src/lib/format/sigles.ts gardés en capitales, formes juridiques dans leur écriture (SA, AG, Sàrl, Sagl, GmbH, SNC, Ltd, Inc, & Cie), petits mots en minuscules à l'intérieur du nom, majuscule après un trait d'union et une élision ; un nom qui a déjà des minuscules ne change pas (9.12).
- Icônes décoratives sans fond, sauf l'icône Assistant de la barre du bas (8.11).
- Hiérarchie des actions : tout ce qui est cliquable est bleu ; niveau 1 plein, niveau 2 à contour ; au plus un bouton plein visible par écran, hors bouton central de la barre du bas et bouton Envoyer de la zone de saisie (8.11, 18.11).
- Boutons secondaires à contour gris : jeton `--button-outline` (#C9C5BA, sombre #4E473E) ; `--line-strong` reste pour les champs et séparateurs (15.11).
- Boutons tonals pâles passés en contour : 1,5 px #2445C2, fond blanc, texte #1A3496 ; sombre #7D95FF, #221E1A, #AEBDFF (18.11).
- Statut = un mot coloré après le titre (14 px, 700) ; sur ordinateur, dans les listes à traits, le statut reste à droite en texte coloré (8.11).
- Une pastille neutre posée sur le fond beige prend le fond de pastille de la planche, alignée sur le texte au-dessus (16.11).
- Champs à recopier : libellé 13 px, valeur 16 px 700, bouton copier de 44 px nommé « Copier <libellé> », annonce « Copié » (8.11).
- Zone de saisie unique (Composer) pour tout message libre, un seul contour comme l'Assistant ; les champs de formulaire restent des champs (8.11, 30.11).
- Date et heure : déclencheurs en pilule, sélecteur qui remplace le formulaire (plein écran sur téléphone), icône calendrier (CalendarDate) qui contient la date (8.11, 15.11).
- Choix exclusifs (Permis, Disponibilité, Préavis, Rôle, Comment…) : `role="radiogroup"` et `role="radio"` avec `aria-checked`, jamais `aria-pressed` (17.11, 18.11).
- Mode sombre : ce qui est devant est plus clair ; voile derrière les panneaux et feuilles en panneau : noir à 60 % en sombre (8.11, 16.11).
- Feuille du bas (BottomSheet), téléphone et tablette (≤ 820 px) : collée aux bords gauche, droit et bas, coins de 28 px en haut seulement, zone de sécurité du bas sous les actions ; remplace l'îlot du 17.11 (14.12).
- Panneaux latéraux non modaux sur ordinateur (cloche, compte, Assistant) : 420 px (Assistant 480 px) ; un clic à l'extérieur ferme (8.11).
- Note d'une offre : échelle unique 50 / 75 / 85 ; vert (#17734A) dès 75 « Proche », 85 et plus « Très proche », orange de 50 à 74 « À creuser », gris sous 50 « Loin » ; le chiffre est dans la tuile de note (ScoreTile, « score sobre ») et reste la seule couleur forte de la carte (5.11, 17.11, 1.12).
- Initiales d'entreprise : une seule tuile beige, téléphone et ordinateur, jamais une autre couleur (`--logo-tile-bg`, `--logo-tile-fg` : #F1EEE7, lettres #3D4250 ; sombre #2C2722, #D9D2C7 ; contraste ≥ 4,5:1) ; 44 px, coins 12 (téléphone) ou 10 (ordinateur), lettres 15 px 700 ; dans le tri du jour sur téléphone lettres #1B1F2A (sombre #F3EEE6) 17 px 800 ; un vrai logo prend la place de la tuile, sans cadre ni fond (4.12).
- Une information une fois par carte (CLAUDE.md §2) : pas de pastille « Pas de note » à côté du carré « ? » (le carré garde le nom pour le lecteur d'écran) ; elle reste sur la fiche d'une offre écartée (3.12).
- Textes : on comprend l'écran en 3 secondes, aucune phrase ne répète le titre ou l'image, un texte absent de la planche est retiré (18.11).
- Bandeaux « Annuler » : une seule durée pour toute l'app, `UNDO_MS` dans useUndo.ts (6 s) ; le compte s'arrête au survol et quand le bandeau a le focus ; une action annulable a aussi un équivalent permanent ailleurs (WCAG 2.2.1) ; sur téléphone le bandeau se pose au-dessus du bouton central (18.11, 19.11, 9.12).
- Chargement (règle générale : docs/regles-ui-ergonomie.md §4) : écrans pleins de chargement seulement quand l'attente bloque déjà l'écran (ChargementCV aux premiers pas ; écran de lancement seulement au démarrage à froid, tant que le code de l'application se charge, jamais à une navigation interne, sans durée minimale, puis le squelette pour les données, Kevin 18.12) ; au-delà de la durée habituelle + 50 %, « Ça prend un peu plus de temps » (17.11, 3.12).
- Changement d'onglet : la page déjà affichée reste visible jusqu'à l'arrivée de la suivante, jamais de page vide (30.11).
- Pied de page (ordinateur seulement, docs/regles-ui-ergonomie.md §8) : collé en bas par le gabarit commun (`min-height: 100dvh`) (15.11, 2.12).
- Barre du bas d'action du téléphone (`BottomBar`, bottom-bar.css) : la même partout, une ligne, padding 12 px 16 px plus la zone de sécurité ; icône Assistant au trait, disque actif à l'encre (17.11, 19.11, 30.11).
- Onglets des vues au téléphone (Candidatures, Bilan, étapes de Ma candidature) : barre de pastilles de même largeur, 4 px de marge intérieure et entre elles, coins de 24 et 20, pastilles de 40 px dans une zone de 44 ; choisie sur --surface avec ombre (sombre : --surface-muted cerclée de --tile-dash, barre --bg cerclée de --line), autres en --text-tertiary ; l'ordinateur garde les onglets en dossier (paquet listes-pile, 18.12).
- Barre d'onglets du téléphone : le creux autour du rond actif laisse voir ce qui passe derrière (bloc de l'Accueil, carte), sans fond ni trait gris le long du creux (14.12).
- Filtres : toute fermeture de la feuille applique (la croix aussi) ; « Afficher N offres » donne le nombre ; un choix ne s'annule pas par le retour du navigateur ; les filtres des Offres restent jusqu'à la fermeture de l'onglet ; pastilles des filtres sur ordinateur à 36 px ; nombre sous un choix 12 px, 500, #596070 ; plus de phrase d'aide sous la note ni le type de note ; pastille choisie (Contrat compris) teintée --primary-soft, le plein réservé à « Afficher N offres » ; sous « Masquer les offres écartées » : « Éteins ce réglage pour les voir dans la liste » (16.11, 17.11, 18.11, 3.12, 16.12).
- Feuille Filtres du téléphone (Offres et Envoyées, paquet listes-pile, 18.12) : choix en grille de pastilles de 44 px, sans « Toutes » ; toucher de nouveau la pastille choisie la retire ; Contrat à choix multiples ; Distance : « Partout » choisie par défaut ; réglages en lignes séparées par un trait ; « Tout effacer » en bouton à contour.
- Messages : règle des messages du 1.12 (format, place et ton des messages d'erreur et de confirmation), appliquée par l'audit de libellés ; toast noir 5 s partout, 8 s pour une erreur (1.12, 9.12).
- Connexion perdue : la fenêtre « jobA1 se met à jour » ne s'ouvre que si l'API ou Caddy répond « en maintenance », ou si /api/maintenance l'annonce ; un serveur qui ne répond pas, ou un 502/504 sans maintenance, laisse la page montrer son erreur (« Pas de connexion ») (14.12).

## 2. Accueil (téléphone) et Aujourd'hui (ordinateur)

- Accueil téléphone d'après AccueilV2 : titre écrit à la main, ordre À faire → ORP → Top du jour → offres à trier, barre « Mois ORP », feuille « Top du jour » ; scène des 4 personnages à la place du rond orange (17.11, 18.11).
- Une tâche bloquante ou en retard a un rond orange #B4631F sans numéro (18.11).
- Pile de l'Accueil téléphone : en bas de page, chaque bloc est collé 56 px sous le précédent (selon les blocs affichés) et le dernier se voit en entier ; il reçoit la hauteur qui l'amène à sa place collée, sans contenu ajouté ; sous 740 px de haut, un dernier bloc trop haut pour sa place recouvre le titre du bloc précédent pour se lire en entier, au-dessus de 740 px chaque titre reste visible (test e2e/accueil-pile.e2e.ts, 14.12).
- Lignes « À faire » : « Envoyer N candidatures · Lettres et CV déjà prêts » seulement si N ont lettre et CV prêts ; « Préparer M candidatures » pour le reste du rythme ; « Trier N offres · Pas encore vues » compte les offres pas encore triées de la liste du jour (§7) et disparaît quand elle est finie ; le titre utilise les mêmes nombres ; sur ordinateur, le bloc « N offres à trier » disparaît à 0 et la numérotation se suit (3.12, 9.12).
- Barre ORP : « 10 candidatures d'ici le 5 … » à 0, « Encore N d'ici … » ensuite, état « Objectif atteint » à 0 restante, texte commun `orpLeftLine` (1.12, 8.12).
- Titre : la fin manuscrite n'a jamais de point final, téléphone et ordinateur (« 1 candidature à envoyer », « Jour de repos ») ; aucune phrase sous le titre, sans exception (18.11, 14.12).
- Ligne « Trier » : « Pas encore vues » sur les deux appareils ; « Garder » de l'éventail en bouton bleu plein, paire « Écarter » à contour + « Garder » plein comme Trier (14.12).
- Jour de repos : ne bloque jamais une action, change seulement le ton et coupe rappels et notifications, sauf les rappels d'échéance obligatoires (`orp_due`, `orp_meeting`), jamais coupés : ils partent si l'échéance tombe avant le prochain jour normal, sinon ils sont décalés (15.11).
- Aujourd'hui ordinateur : l'éventail (OfferFan) remplace le livre ; notes de l'éventail sur une ligne avec « … » (15.11, 16.11).
- Premiers pas d'Aujourd'hui : cinq lignes « N sur 5 », un seul composant de ligne ; croix « Masquer les premiers pas » 44 × 44 px avec bandeau « Annuler » (15.11).
- Nouveau compte sans offre : carte « Des offres pour toi, en attendant » (Google Emplois) tant qu'aucune offre n'est arrivée (15.11).
- Carte « Première candidature notée » : ligne « {Entreprise} · {date courte} », ne se ferme jamais seule (17.11).
- Rappel des justificatifs en haut de l'Accueil : îlot avec les jetons des feuilles en îlot (17.11).
- Compte changé dans un autre onglet : barre noire persistante « Recharger » / « Se reconnecter », role="alert", jamais avec un autre message (2.12).
- Masquer les premiers pas et la carte Google Emplois : un InlineConfirm bleu à la place de la carte (« … pour de bon ? », « Masquer » / « Garder »), puis la carte part tout de suite, retenue pour le compte, et un toast de 5 s le dit, sans bandeau « Annuler » (planches AccueilConfirmer et GoogleEmploisConfirmer, 18.12).

## 3. Candidatures › Offres

- Liste téléphone : pas de phrase « n offres à traiter » au-dessus ni de « Il te manque » sur la carte ; pas de compteur au-dessus de la liste sur ordinateur (5.11, 18.11).
- Pastille de l'onglet Offres : partout, sur tous les onglets de Candidatures, dès qu'une offre n'est pas encore vue ; rien à 0 (8.12).
- États vides : alertes créées sans offre = planche CandidaturesVideAlertes (remplace « Tes alertes sont prêtes » du 15.11), titre « Tes offres arrivent ce soir à 18 h » / « demain à 7 h » / « bientôt », sans heure inventée ; « Collecter maintenant » : « Collecte en cours… », barre noire « Aucune nouvelle offre pour l'instant » ou « La collecte n'a pas abouti » + « Réessayer » (15.11, 2.12).
- Ordinateur : rien d'ouvert à l'arrivée, la colonne de droite montre la scène « Choisis une offre » (16.11).
- Liaison carte → détail sur ordinateur : rail de 504 px, cartes de 480, jetons `--linked-line` et `--linked-selected-bg`, gardée même si une planche dessine autrement (15.11, 8.12).
- Une offre qui change d'état reste à sa place avec sa pastille jusqu'au changement de liste ; « Écarter » la retire tout de suite (17.11, 19.11).
- Offre renotée hors des filtres : reste ouverte, en tête, avec la pastille de sa nouvelle note (16.11).
- Offre ajoutée à la main : notée comme les autres, quel que soit son statut (15.11).
- Offre écartée par les critères et sans note : pas d'anneau, pastille neutre « Écartée » (16.11).
- Offres sans note : « Pas encore notée » tant que la lecture de l'annonce est prévue ; à l'arrivée du texte la notation reprend (8.12).
- Doublons : une offre déjà postulée n'encombre plus le fil, sans jamais cacher une vraie nouvelle offre (sûr / probable) (16.11).
- Ajouter une offre : « Coller » et « Capture ou PDF » dans la barre du champ, téléphone et ordinateur ; une offre déjà là n'est pas recréée : message sous le champ avec icône info et « Annuler » (17.11, 18.11).
- Agences de placement : détection sans IA (liste connue, phrases « pour notre client »), ligne « Agence de placement » seule sur la fiche, « C'est une agence de placement » dans le menu ⋯, phrase courte de la planche « Client non nommé : demande-le avant d'envoyer, pour ne pas postuler deux fois. » + « Ce n'est pas une agence » (16.11, 8.12).
- Sélection multiple : lien « Sélectionner » d'après les planches §72q (19.11) ; au téléphone, « Sélectionner » est en haut à droite de la ligne du titre, à la place d'« Alertes », le × de la sélection au même endroit, et la barre du bas n'a plus que « Écarter N offres » sur toute la largeur (paquet listes-80, Kevin, 18.12).
- Filtres actifs, Offres du téléphone (CandidaturesFiltre, listes-80, 18.12) : chaque puce est un bouton de 36 px qui retire son filtre (nom lu « Retirer le filtre … »), à 14 px des onglets et 16 px de l'onglet de la section ; « Tout effacer » seulement à partir de 2 filtres ; le bouton des filtres se lit « Filtres, N actif(s) ». « Alertes » n'est plus dans l'en-tête de Candidatures au téléphone : la page est dans Compte › Recherche et outils › Alertes e-mail.
- Feuille « Actions sur une offre » : les 3 lignes en plus de la planche restent ; « Remettre dans Nouvelles » seulement pour une offre gardée ou écartée (17.11).
- Filtres Contrat et Distance : Contrat d'abord, Distance depuis le NPA (numéros postaux GeoNames, CC BY 4.0), « Toutes » par défaut et après « Tout effacer » sur ordinateur, « Partout » au téléphone (18.11, 18.12).
- Aucune offre avec ces filtres, ordinateur (AucuneOffreOrdinateur du 2.12) : scène de 400 px, titre 28/34, les filtres actifs en pastilles retirables sous le titre (plus de rangée au-dessus de la recherche ni de phrase), boutons de 52 px ; sous « Tout effacer » et « Modifier les filtres », le lien « Voir aussi les offres à creuser (N) » quand la note minimale dépasse 50 : N = offres notées de 50 à la note minimale avec les autres filtres (facets.scores), le lien met la note minimale à 50 ; puis la candidature spontanée (11.12).
- Libellés des filtres : « Note minimale » 50 / 75 / 85 et +, « Type de note » Définitives / Provisoires, « Taux d'activité » ; seuils de « M'avertir dès » 85 / 75 / 50 (16.11, 17.11).
- Relecture des alertes (`jobbot reparse`) : une valeur remplie (titre, entreprise, lieu) n'est jamais remplacée par du vide, ce que `fill` a complété reste ; canton et coordonnées ne changent que si le lieu change, l'empreinte que si sa clé change (18.12).
- Titre d'une carte de la liste : une ligne, coupé par « … », la carte ne grandit pas ; un titre abîmé par l'encodage (« â€“ », « Â ») est réparé à l'import, dans l'e-mail d'alerte comme sur la page de l'offre (backend/src/jobbot/core/encoding.py) ; les tests prennent un titre inventé (18.12).
- Cartes de la liste : « Gardée » = signet 11 × 14 px en `--icon-peach` juste après le titre ; offre d'agence : ligne « Agence Adecco · Lieu », le mot « Agence » devant le nom de l'agence pour que « … » ne le coupe jamais, sans le répéter si le nom le porte déjà, « Agence · Lieu » sans nom (11.12) ; « Provisoire » = carré de la note à contour de 2 px sans fond, de la couleur du chiffre, lu « …, provisoire » ; ni pastille pour ces trois états ni « Ajoutée par toi » ; téléphone : rayon 20, 16 px de marge trait compris, tuile d'initiales `--logo-tile-compact` (32 px) (9.12, 10.12).
- Carte d'offre, téléphone : 80 px visibles fixes (listes-80, 18.12), deux lignes (titre, puis « entreprise · lieu »), aucun retour à la ligne ne l'agrandit ; taux, contrat, télétravail et « Reçue le » seulement dans « L'offre en bref » de la fiche (14.12, 17.12).
- Place du lieu sur la carte du téléphone : une seule information, la première de cet ordre : Arnaque possible, Retirée, Déjà postulé, Écartée, À vérifier, Hors de tes filtres, raison d'un filtre, Profil à compléter, Spontanée, sinon le lieu ; « Arnaque possible » et « Retirée » en --warning avec icône, les autres neutres ; le nom lu dit l'information et le lieu (lib/offers/offerNotice.ts, 14.12, 17.12).
- Offres du téléphone en pile (paquet listes-pile du 18.12) : un seul bloc « Les plus proches », sans nombre, trié par note (les offres pas encore notées à la fin), plus de blocs par jour ni de choix de tri ; chaque offre est une feuille de 100 px (20 en haut et sur les côtés, 16 en bas), coins de 28 en haut, qui recouvre la précédente de 20 px (80 visibles, paquet listes-80 du 18.12) ; logo de 28 px sans cadre, initiales dans la tuile compacte de 32 px aux coins de 8 ; la dernière feuille porte « Afficher N offres de plus » ; « Autres offres » est une section à part, en lignes séparées par des traits.
- Sections repliables du téléphone (Kevin, 18.12, paquet listes-onglets) : chaque section des listes (Offres : Les plus proches, avec son nombre, et Autres offres ; Envoyées et Rendez-vous avec leur pile) a un onglet, bouton dans son titre (aria-expanded, aria-controls) ; toucher l'onglet replie ou rouvre la section, tout est déplié à l'ouverture et rien n'est enregistré ; repliée, il reste l'onglet et une bande de 16 px ; replier en --motion-close, déplier en --motion-open, courbe --ease-soft, fondu de 150 ms en mouvement réduit, un toucher pendant le mouvement est ignoré ; au chargement, les onglets sans nombre. Ordinateur : attend ses planches.
- Glisser pour écarter, Offres du téléphone (Kevin, 18.12) : jamais sans le mode « Sélectionner », son équivalent permanent ; la feuille suit le doigt vers la gauche sur « ✕ Écarter » (--swipe-discard), seuil à 35 % de la largeur (libellé à 108 %) ; lâchée après, elle sort en 300 ms, la pile se resserre en 350 ms et l'offre est écartée avec « Annuler » ; avant, elle revient en 200 ms. Indice une seule fois (112 px et retour avec rebond), jamais après un premier glisser ni en mouvement réduit. Feuille cochée : --linked-selected-bg et trait --action de 1,5 px en haut.
- Encart « alerte illisible », Offres du téléphone (Kevin, 18.12, 22 h 31) : sous les onglets, encart --warning-box-* de 52 px qui mène à Alertes reçues, seulement si une alerte a son dernier e-mail, de moins de 7 jours, illisible ; il part quand un e-mail plus récent est lu, après 7 jours ou si la relecture réussit, jamais à l'ouverture de la page ; la page ne reçoit que le nombre (GET /api/searches/unreadable).
- Ordinateur : la carte d'offre ne change pas ; badge de l'onglet Offres plafonné à « 99+ » (nombre exact au lecteur d'écran) et titre du jour collé en haut de la liste, sur les deux appareils (14.12, 17.12).
- En-tête de Candidatures : titre, onglets, « Mes alertes e-mail » et « Ajouter » affichés dès le chargement, seules les pastilles attendent leurs nombres ; pas de « N recherches suivies » à côté de « Mes alertes e-mail » (14.12).
- Sous 360 px seulement : titre de page à 22 px (`--font-section`), exemple du champ « Rechercher », nom lu du champ d'Offres « Rechercher un poste, une entreprise, un lieu » ; au-dessus, rien ne change (14.12).
- Volet Filtres de l'ordinateur (Offres et Envoyées) : titre « Filtres » à gauche, « Retour à la liste » à droite ; dans tous les groupes, le nombre sous le libellé du choix, jamais « · n » sur la ligne (14.12).

## 4. Fiche d'une offre

- Les quatre écrans Offre, OffreNonNotee, OffreExpiree, OffreAdresseTrouvee refaits d'après la planche Offre (18.11).
- OffreNonNotee : anneau pointillé, « Pas encore notée », « Noter maintenant › » en ligne lien, pastille « Environ 10 secondes · compte dans ta formule » dessous (18.11).
- « Voir la compatibilité » en bleu partout, offre provisoire comprise (16.11).
- Offre provisoire, téléphone (planche OffreProvisoire du 1.12) : ni grille Taux · Contrat · Télétravail ni date sur la ligne de l'entreprise, la seule pastille « Reçue le … » ; sous « Le poste », « Extrait de l'alerte » en 15/700 foncé ; la ligne « ! » de ce qui manque reste dans la carte de la note, et alors la pastille « Provisoire » est retirée (une information une fois), le carré de la note garde son nom « …, provisoire » (9.12, 13.12).
- Logo d'entreprise de la fiche : sans cadre ni fond (4.12) ; exception, la zone sombre du haut de la fiche du téléphone : tuile blanche de 44 px, coins de 12, logo de 28 px, logo en mots de 20 px de haut sur une tuile élargie (8 px de chaque côté, 96 px au plus), nom lu « Logo de … » ; en chargement, un bloc #ECE9E1 de 28 px (18.12).
- Fiche teintée par le logo (téléphone, 18.12) : la couleur de l'entreprise est la couleur vive la plus présente du logo (saturation sous 45 % ou luminosité sous 35 % ignorées), calculée une fois par le serveur au téléchargement du logo et gardée avec l'entreprise (`company_logos.color`, vide sans couleur vive) ; la teinte (18 % au plus, --hero-tint-max, baissée par paliers de 2 % tant que le blanc, #ABA398 ou un lien n'ont pas 4,5:1 ou une note 3:1) vient de l'API, le navigateur ne calcule rien ; elle teint la zone du haut et la barre compacte, posée une fois le logo affiché, en fondu de 200 ms (coupé si moins d'animations) ; sans logo ou logo en erreur : tuile d'initiales et zone noire ; « Compatibilité » sur un voile blanc de 10 %.
- « Modifier l'adresse » : la ligne de la carte « L'entreprise » et la dernière entrée du menu ⋯ de la fiche, téléphone et ordinateur ; plus dans le titre « L'entreprise » (13.12).
- Un seul lien vers l'annonce : « Voir l'annonce complète » déplie sur place (« Masquer l'annonce ») ; ⋯ › « Ouvrir l'annonce sur le site » ↗ ; exception : OffreProvisoire Indeed garde « Voir l'annonce sur Indeed » (19.11).
- « Refaire la note » : roue d'attente pendant le traitement ; accepte un PDF, PNG ou JPG, un seul, compté dans la formule (16.11, 17.11).
- Titres d'offres lisibles, sans capitales criées (17.11).
- Offre écartée, notée ou non, téléphone et ordinateur : « Écartée le 12 nov. » et « Remettre dans le tri » en bouton à contour, toujours visible dans la carte de la note (l'équivalent durable du bandeau « Annuler »), et dans le menu ⋯ ; en bas, « Préparer ma candidature » plein, sans « Écarter » ; préparer une offre écartée la retire des écartées, sans message (16.11, 14.12). Marque-page « Garder pour plus tard » en haut de toutes les fiches sauf une candidature envoyée (14.12).
- Adresse du registre IDE copiée seulement dans un champ vide (17.11).
- « Autres offres chez … » et la feuille de compatibilité chargés à part (18.11).
- Fiche d'une offre, téléphone et ordinateur (14.12) : Taux, Contrat et Télétravail tous inconnus, ni grille ni lignes Contrat et Taux dans « L'offre en bref » ; un ou deux inconnus, « Non précisé ». Annonce sans texte : un seul message, « Annonce illisible » (--text), « [Site] bloque la lecture : jobA1 ne peut pas la noter. », puis « Donner l'annonce » à contour, « Ouvrir sur [site] ↗ » et « Chercher sur le site de [entreprise] ↗ » ; lisible mais trop courte : « Annonce trop courte » et « Donner l'annonce » ; plus de « Note impossible ». « Le poste » sans extrait ne s'affiche pas, ni « Voir l'annonce sur [site] » à côté d'« Annonce illisible ». Menu ⋯ du téléphone : sans « Écarter l'offre » quand la barre du bas l'a, à l'encre sinon ; séparateurs d'un trait de 1 px --line ; feuille collée aux bords, coins arrondis en haut seulement.

## 5. Candidatures › Envoyées et détail d'une candidature

- Relance dans la démo : aucun brouillon demandé au serveur ni message gardé ; le message d'exemple (le modèle simple du serveur, sans signature quand le profil n'a pas de nom, 16.12) s'affiche et se modifie sur place, sans erreur 403 (14.12).
- Filtres : Toutes, À relancer, Envoyée, Réponse reçue, Entretien, Refusée ; « Envoyée » regroupe les candidatures sans réponse (18.11).
- Tri : « À relancer d'abord » (défaut) et « Plus récentes d'abord », le même sur les deux appareils, contrôle segmenté sur téléphone ; un ancien « Plus anciennes d'abord » revient au défaut sans message (8.12).
- Vide : « Aucune candidature envoyée » (8.12).
- Détail téléphone d'après EnvoyeeDetail : plus de carte « Pour l'ORP », l'état ORP est sur la ligne d'état de la carte du haut, à trois états (déclarée, à déclarer, infos à compléter) (18.11).
- Une candidature ouverte a sa propre adresse (`?candidature=ID`) ; le retour ramène à la liste à la même position ; bouton rond flottant d'après la planche (17.11).
- Relance : la carte « Relance conseillée » du détail fait foi ; « Relancer » depuis Aujourd'hui ou une notification ouvre Envoyées sur la plus ancienne candidature en attente (8.12).
- Réponses des entreprises : transférées à la main vers l'adresse d'alertes ; sur téléphone, seule une invitation à un entretien notifie, une fois, même un jour de repos ; une réponse ne change jamais le statut toute seule, la notification fait choisir : les planches EnvoyeesStatut et CandidaturesOrdinateurStatut (et leurs versions sombres) ont tort, leur bandeau n'est pas codé (16.11, 10.12).
- Envoyées, téléphone et ordinateur : plus de carte « Objectif ORP » en haut (elle reste sur l'Accueil et dans le Bilan) ; dans « À relancer », ni pastille ni colonne « Sans réponse », le nom lu de la carte garde le statut ; la date en date de liste (« 12 sept. », jamais « il y a 93 j ») à la fin de la ligne de l'entreprise, sans puce (3.12, appliqué le 14.12).
- « Supprimer » une candidature (⋯ du détail ou du panneau) : un InlineConfirm rouge en bloc sous l'en-tête (« Supprimer cette candidature ? », la phrase dit le mois ORP qu'elle quitte), puis la suppression tout de suite et un toast de 5 s, sans bandeau « Annuler ». « Supprimer ce retour » d'un retour d'entretien : le même bloc sous les boutons du formulaire (« Supprimer le retour « Entretien technique · 19 nov. » ? »). « Classée sans réponse » garde son bandeau, « Changer le statut » du ⋯ en est l'équivalent permanent (planches CandidatureConfirmer et RetourEntretienConfirmer, 18.12).
- Contacts d'une candidature : « Retirer » (⋯ d'un contact) ouvre la confirmation sur place à la place de la ligne, « Retirer <nom> des contacts ? » et « Ta note sur ce contact part avec lui. », puis un toast « <nom> retiré des contacts », sans « Annuler » (planches ContactsConfirmer, 18.12).

## 6. Candidatures › Rendez-vous et entretiens

- Pas de bouton Filtres ; groupes « À venir » et « Passés » (18.11).
- Aucun rendez-vous à venir, mais des rendez-vous passés ou à noter, ordinateur : « À venir » sans nombre et une seule ligne « Aucun rendez-vous à venir » / « jobA1 prépare ta feuille la veille. », sans bouton (« + Ajouter » est dans l'en-tête) (paquet rendez-vous du 18.12).
- Cartes sur deux lignes au plus : titre et pastille, puis délai ; pastille de l'entretien « À préparer » (16.11).
- « À noter » : rendez-vous ORP passés sans note et entretiens passés sans point fait ; la pastille de l'onglet compte les rendez-vous à noter, partout, rien à 0 (19.11, 8.12).
- Carte épinglée : même icône calendrier que les cartes de la liste (15.11).
- Faire le point : page entière sur téléphone (`/entretien/<candidature>/faire-le-point`), panneau droit de Rendez-vous sur ordinateur ; « Voir le retour » ouvre le même panneau (18.11, 19.11).
- Ajouter un entretien : panneau droit sur ordinateur, feuille du bas sur téléphone ; deux entretiens restent séparés (19.11).
- « J'ai contacté quelqu'un » : Rôle et Comment en pastilles (18.11).
- Rendez-vous, téléphone : titres de rubrique alignés sur le bord des cartes ; dans la carte du dernier rendez-vous ORP, « Objectif », « Mesure », « Prochain » et « Modifier » partent de la colonne du titre, et la marge sous « Modifier » est celle de la carte ; « Ajouter » de « Aucun rendez-vous à venir » à contour ; plus de phrase sur les entretiens d'embauche sous cette carte (14.12).
- Rendez-vous, ordinateur : un titre de groupe (« Passés », « À noter ») a 24 px au-dessus quand une carte le précède et 12 px sous lui, au lieu des 14 et 8 px de la planche RendezVousOrdinateurOuvert (audit des espacements du 17.12, n° 11).
- « Supprimer » une question au conseiller (⋯ d'une question à toi, téléphone et ordinateur) : un InlineConfirm rouge à la place de la ligne (« Supprimer la question « … » ? »), puis la liste part tout de suite et un toast de 5 s le dit, sans bandeau « Annuler ». « Retirer » une question proposée et vider le champ gardent leur bandeau de 6 s (planche QuestionsEntretienConfirmer, 18.12).
- Rendez-vous ORP : « Supprimer » (⋯ du rendez-vous) ouvre la confirmation en bloc, à la place de la carte au téléphone, sous l'en-tête du rendez-vous ouvert sur ordinateur et sur la feuille, « Supprimer le rendez-vous ORP du <date> ? » et « Tes questions et tes notes de préparation sont effacées aussi. », puis un toast « Rendez-vous ORP supprimé », sans « Annuler » (planches RendezVousOrpConfirmer, 18.12).
- S'entraîner : « Supprimer cet entraînement » (⋯ de l'en-tête) ouvre la confirmation en bloc sous l'en-tête, « Supprimer cet entraînement ? » et « Ses réponses et ses retours seront effacés. » ; puis la page se ferme et le toast « Entraînement supprimé » s'affiche sur la page d'arrivée, sans « Annuler » (planches EntrainementConfirmer, 18.12 ; la liste « Entraînements faits » de la planche n'existe pas dans l'app).

## 7. Trier

- Tri du jour : 3 offres au plus, même en retard ORP, les mieux notées encore à examiner, fixées par le serveur à la première ouverture du jour (minuit à minuit, heure de Zurich, `GET /api/triage`) ; la même liste sur téléphone et ordinateur, offres « Top du jour » comprises ; une offre retirée ou expirée sort sans être remplacée ; une offre triée reste dans la liste et le tri reprend à la suivante ; les autres offres non vues restent dans Candidatures › Offres et le badge (9.12).
- Ordinateur : l'éventail remplace le livre ; chaque carte est un bouton (`aria-pressed`), focus 2 px décalé de 3 px (15.11).
- Ordinateur, mode sombre : la tuile de note de la carte bleue de devant a le fond des cartes sombres et le chiffre en bleu des notes, jamais de fond blanc (14.12).
- Téléphone : planches TrierOffresV3 : fond plein --trier-bg, « 1 sur N » dans l'en-tête, paquet de cartes (la carte et deux cartes tournées de -3° et +5° derrière, une par offre restante) ; plus d'intercalaires ni de barre à glisser ; « Écarter » (contour) et « Garder » (plein, signet) toujours en bas, l'équivalent du geste (WCAG 2.5.7) ; « Annuler » reste ; pas de « Lire toute l'annonce » (17.12).
- Téléphone, geste : la carte glisse et s'incline (10°, 16° en 3D) ; vague --swipe-discard à gauche, --swipe-keep à droite, pleine au seuil de 35 % de la largeur de l'écran ou d'un geste rapide ; lâchée avant, elle revient (200 ms) ; balancement et chevrons à la première ouverture du jour ; mouvement réduit : ni balancement ni inclinaison, vague en fondu (17.12).
- Téléphone, carte : entreprise · lieu et note en haut, la note lue avec son mot (« proche de ton profil ») ; « Pour toi » et ses raisons avant la citation (3 lignes, trait de 3 px, surlignage jamais coupé en fin de ligne) ; titre sur 2 lignes au plus avec « … » ; lieu sans canton quand la ville suffit (« Genève ») ; jamais « il y a » ; pastilles contrat · taux · télétravail, chacune seulement si l'offre a la donnée ; citation = la phrase de l'annonce qui contient le plus de compétences du profil, 200 caractères au plus, ces mots surlignés, sinon pas de citation ; raisons sur une ligne, 32 caractères au plus (consigne de l'IA), « … » en dernier recours à 320 px ; troisième pastille : télétravail (aucune offre n'a de trajet) ; signet de « Garder » plein (14.12).

## 8. Préparer (lettre, CV, Postuler)

- Étapes Lettre / CV / Postuler : barre de pastilles au téléphone (comme les autres onglets, 18.12), onglets dossier sur ordinateur ; langue de la lettre en contrôle segmenté FR / DE / EN ; titres de Postuler en minuscules (8.12).
- CV adapté préparé avec la première lettre ; la lettre s'affiche sans attendre le CV ; étape CV chargée à son ouverture (préchargée au survol ou au repos), squelette après 300 ms (17.11, 8.12).
- Écriture de la lettre (ChargementLettre) : sans carte ni en-tête pendant l'écriture, sous-ligne et étapes vraies (19.11).
- Champ de demande : 56 px, bouton « ↑ » de 40 px à 8 px des bords, zone tactile de 48 px (16.11).
- « Avant ta lettre » préremplie depuis le CV, sans IA, seulement si la lecture est sûre ; coordonnées demandées seulement s'il en manque une (16.11, 30.11).
- Carte « Ce CV » : « N changements, à vérifier » en orange `--warning` (15.11).
- Ligne « Pourquoi » du CV : prompt cv-v1 en service, cv-v2 seulement pour `make mesure-pourquoi` (16.11).
- Modèles : Classique en Georgia, bandeau pêche #F3B08A (15.11).
- Postuler : coche verte sur Lettre.pdf et CV.pdf après le téléchargement (16.11).
- CV traduit en entier dans sa langue ; demande vide sur le CV refusée, sans version ni décompte (30.11).
- Panneau « Adapté pour cette offre » : « Annuler ce changement » aussi sur Profil ; titre d'une expérience déplacée = l'entreprise, sinon « Expériences » (19.11, 30.11).
- Ma candidature › CV sur téléphone : planches MaCandidatureCV, MaCandidatureCVPourquoi, MaCandidatureCVRecherche (16.11).
- Lettre sur téléphone posée sur le fond, sans carte ni cadre autour ; feuille blanche en sombre comme sur ordinateur (exception « papier ») ; bandeau Démo sous la tête « ← Ma candidature » (14.12).
- « Je n'ai pas postulé » (Candidature envoyée et « C'est fait ! ») : un InlineConfirm rouge sous les boutons (« Retirer cette candidature ? », « Retirer » / « Garder »), puis la candidature est effacée tout de suite, l'offre revient en préparation et un toast de 5 s le dit, sans bandeau « Annuler » (planche PreparerConfirmer, 18.12). La phrase retirée de la lettre garde son bandeau de 6 s.

## 9. Bilan (ORP, Résultats, Formations)

- Bilan ordinateur : planches du paquet du 16.11 (menus ouverts, mois déplié, fiche sombre) ; tâches à cocher et bandeau pêche des justificatifs, « Exporter le PDF » plein (16.11, 17.11).
- Bilan › ORP téléphone : carte « Mois ORP · novembre · 7 sur 10 » qui déplie le mois ; cartes de recherche sur deux lignes (16.11).
- « À déclarer à l'ORP · N » : les trois premières, puis « Voir l'autre » ou « Voir les N autres » qui montre la suite sur place, sur téléphone comme sur ordinateur ; aucune phrase sous un titre de section du Bilan (14.12, remplace « pas de Afficher l'autre » du 16.11).
- Sans réseau, le Bilan dit « Pas de connexion » (NetworkError) sur les deux appareils ; « Bilan indisponible » reste pour une autre erreur (14.12).
- Bilan › ORP reprend les fonctions de l'ancien « Suivi ORP » (redirigé) ; « Exporter » et « + Ajouter une recherche » sous la carte du mois ; mois ancien : encart orange « Pas encore remis à l'ORP » avec « Déjà remis » (1.12, 2.12).
- « + Ajouter une recherche » sur téléphone : formulaire de candidature (Entreprise, Poste, « Envoyée le »), retour au Bilan ; « Exporter le formulaire (PDF) » porté par « Exporter » (2.12).
- Remise ORP en pile : « Remettre octobre », trois étapes (exporter, envoyer, confirmer la date), écran poussé sur téléphone, volet de 440 px sur ordinateur ; seule l'étape 3 enregistre (2.12).
- Justificatifs remis : « Annuler » (10 s dans l'app, 6 s décidé le 9.12, voir a-appliquer), puis « Mois précédents » (1.12).
- États du Bilan téléphone : BilanTropTot, BilanErreur, BilanFormationsVide ; Résultats en chargement par LoadingBlocks (16.11).
- Accueil du Bilan, téléphone : la feuille Formations, la dernière de la pile, prend la hauteur de son contenu, 90 % de l'écran au plus, avec défilement intérieur au-delà ; elle ne remplit plus l'écran (Kevin, 17.12).
- Formations : « Mes formations » d'abord, catalogue derrière « Voir le catalogue » ; plus de « Module terminé » ; « Noter l'avancement » sur toutes les formations en cours ; catalogue vide pour « Mon domaine » : titre « Rien dans le catalogue pour {domaine} » ; formations en soins avec diplômes acceptés et liens vérifiés (15.11, 16.11).
- « Ton nom sur la feuille » : page à part, nom, conseiller ORP, office, enregistrés dans le compte (18.11).
- Fiche « Pour l'ORP » : casse normale sur les deux formats, titres de section compris ; au téléphone, planche OrpFiche du 18.11 (§72) : consigne en pastille, valeurs dans une carte, boutons copier au contour bleu (9.12, 10.12).
- Résultats sur téléphone : « Le mois en bref » puis « Ce qui bloque » comme la planche BilanResultats (mêmes données que l'ordinateur), puis les blocs de l'app ; aucune phrase hors carte, la période est dite dans « Réponses en 3 mois » (14.12). Puis « Le carnet » : les rendez-vous ORP passés à noter (masqué sans rendez-vous à noter) ; « Noter ce qui a été convenu » mène à /candidatures/rendez-vous-orp?convenu=<id>, qui ouvre la feuille de ce rendez-vous au-dessus de la page Rendez-vous (Kevin, 14.12).

## 10. Profil et premiers pas

- Démo : un CV fictif déposé (« CV Camille Exemple.txt », écrit depuis les blocs du profil, qui y sont rattachés) ; jamais « Aucun CV déposé » à côté de compétences trouvées (14.12).
- Premiers pas téléphone : 6 questions puis l'alerte, puis l'Accueil ; ni tri des premières offres ni écran « Tout est prêt » (le tri se fait depuis la ligne « Garder tes premières offres » des Premiers pas) ; une fenêtre d'ordinateur rétrécie sous 1 024 px aux premières offres finit sur l'Accueil (2.12, appliqué le 17.12).
- Premiers pas téléphone : en-tête et barre du bas des planches du 1.12, logo juste après la flèche de retour, marges de la barre comme la planche (1.12).
- Premiers pas téléphone, question des postes : sans poste proposé (CV illisible ou pas de CV), « Écris-en un ou plusieurs. » et le champ « Ex. DevOps, Développeur web » déjà ouvert ; dès qu'il y a un poste, « 3 postes au plus. » et les pastilles ; l'écran « Complétons ton profil » reste avant les questions (planche PremiersPas1PostesSansCV du 2.12, 9.12).
- Premiers pas ordinateur, lecture du CV : la barre seule dans la carte du fichier, sans les étapes de ChargementCV (restées sur le téléphone) ; après 30 s, « Ça prend un peu plus de temps. » devant « Tu peux continuer, on termine en fond. » (planche OnboardingOrdinateurLecture du 2.12, remplace sur ce point la décision du 17.11, 9.12).
- Premiers pas ordinateur, « Complétons ton profil » : pas de sous-titre sous le titre ; CV pas lu : « jobA1 n'a pas pu lire ton CV » en tête de l'encart orange du fichier, au-dessus du formulaire ; « (facultatif) » dans le libellé de chaque champ sauf « Prénom et nom » ; l'encart « À quoi ça sert » reste, sans personnage (écran de formulaire) (Kevin, 11.12).
- Premiers pas ordinateur : indicateur d'étapes en points reliés (OnboardingSteps.vue), étapes à venir en point gris 12 px #DCD8CE (sombre #4A443C) et trait pointillé (2.12).
- Mon profil, téléphone : une sous-page, la barre « ← Mon profil » seule, sans l'en-tête de l'app au logo (planche ProfilTel, 14.12).
- Taux : un seul choix parmi « Tous, Dès 50 %… 100 % » ; CV pas lu : pastille orange « Ton CV n'a pas pu être lu » (17.11).
- L'ORP n'est jamais choisi d'avance (1.12).
- Recherche préparée : le 1er poste tel qu'écrit, recalculée tant qu'aucune alerte n'existe (1.12).
- Langues : « Courant (C1-C2) », « Intermédiaire (B1-B2) », « Notions (A1-A2) », lues dans le CV (1.12, 2.12).
- Coordonnées trouvées dans le CV : bloc « Tes coordonnées » en tête de la relecture du CV (16.11).
- Remplacer ton CV : feuille (téléphone) ou fenêtre de 480 px (ordinateur), sans croix ; l'ancien document n'est effacé qu'après la lecture réussie du nouveau ; les ajouts manuels restent (2.12).
- Ligne « Suivi ORP » du profil : « Inscrit · objectif » ou « Pas inscrit » (2.12).
- « Ce que je cherche » commence par « Postes » : les postes des premiers pas (trois au plus), modifiables ici, alors marqués choisis par la personne (14.12). Liens de « Mon parcours » : zone de clic de 24 px au moins sur ordinateur (14.12).
- Mon profil › Parcours : « Supprimer ce document » (⋯ du document) ferme le panneau et ouvre la confirmation sur place à la place de la ligne du document, « Supprimer « <fichier> » ? » et « jobA1 ne s'en servira plus pour tes lettres. » ; la corbeille d'un élément ouvre la même confirmation à sa place dans le formulaire ; puis un toast « « <nom> » supprimé », sans « Annuler » (planches ParcoursConfirmer, 18.12).

## 11. Alertes et extension

- Une alerte n'est « créée » qu'à la réception d'un e-mail du site (18.11).
- Carte d'alerte sur téléphone : chaque ligne (lieux, « site · état ») tient sur une ligne, coupée par « … », même à 320 px (14.12).
- Adresse d'alerte : `nom-code@joba1.ch` pour tous les sites, l'ancien `alertes+nom-code` reste accepté (2.12).
- Code d'inscription : affiché dans l'étape Alertes et dans « Messages des sites » ; relevé partagé de la boîte tant qu'une page attend (10 min au plus) ; trajet du code en 3 points, boîte aux lettres sur ordinateur (15.11, 16.11).
- Alerte en pile : étape atteinte gardée côté serveur (1 à 3, ne baisse pas, effacée à la validation) ; poignée du téléphone absente à l'étape 1, glisser de 80 px ramène en arrière ; code expiré : OnboardingAlertePile3Expire ; après « J'ai validé l'alerte », Accueil (AccueilAlerteCreee) ; reprise par « Reprendre · étape N sur 3 » ; plus de pastille « Reçu à … » ni de carte « Terminer mon accueil » (2.12).
- Ta recherche : un seul écran (planches AlertesOrdinateurVide et AlertesOrdinateurSite), une seule source, les critères du Profil (17.11).
- Tes critères ont changé : encart orange et « Mettre à jour (les alertes) » ; une alerte déjà créée n'est jamais effacée (2.12).
- Alertes reçues : page à part depuis Mes alertes e-mail (ligne « Alertes reçues › »), « 2 sur 10 », « Aucune offre lue », « Pas pu être lu » + « Réessayer » (ordinateur) ; ni filtres ni « Collecter maintenant » sur cette page ; aucun résumé des alertes (pastille ou phrase) sur Mes alertes (2.12, 8.12).
- Alerte jobup : analyseur dédié `jobup-2` sans IA, relecture `jobbot reparse` (à blanc d'abord), `jobbot alertes-sans-offre` pour l'exploitant (2.12).
- E-mails d'une recherche retirée : la ligne reste marquée retirée, l'alerte reste au journal sans donner d'offre (17.11).
- « + Ajouter une recherche » d'alerte sur téléphone d'après la planche (2.12).
- Extension : fenêtre sur « Créer une alerte » de jobup (4 règles du §42), choix « Avec l'extension / À la main » sur ordinateur, « Toute la Suisse » quand le lieu est vide, remplissage de Job-Room (ExtJobRoom) (16.11, 17.11, 1.12).
- Alertes, tableau des recherches (« Modifier » des alertes) : « Supprimer » (⋯ d'une recherche) ouvre la confirmation sur place à la place de la ligne, « Supprimer l'alerte « <mots> » ? » et « Tu ne recevras plus ses offres. Celles déjà reçues restent. », puis un toast « Alerte « <mots> » supprimée », sans « Annuler » ; « Ne plus suivre » garde le bandeau « Annuler » de 6 s (planches AlertesConfirmer, 18.12).

## 12. Compte, Réglages et administration

- Réglages ordinateur rangés comme ReglagesOutils ; « Retour aux réglages » au-dessus du titre ; formule sans limite affichée (17.11, 30.11).
- Objectif ORP et sites : référence = message de Kevin du 16.11 (en-tête, cartes) (16.11).
- Rythme et pause : « Dès qu'elles arrivent » en premier ; pause sur ordinateur dans une fenêtre centrée de 760 px, deux mois, flèches ‹ › de 44 px (18.11).
- Apparence sur ordinateur : sélecteur « Clair / Sombre / Auto » dans la ligne (`role="radiogroup"`) (2.12).
- Accord avant la première dictée : encart doux dans la zone de saisie, « Annuler » puis « Dicter » (2.12).
- Liens légaux : téléphone, Compte › Confidentialité et aide (Mes données, L'IA et tes données, Protection des données, À propos de jobA1, Aide) ; « Données personnelles » devient « Protection des données » ; pages sans connexion : seul ce lien en bas ; page À propos (Conditions, Accessibilité, Version, mention GeoNames) (2.12).
- Menu du compte sur ordinateur : « Tes droits » seul (1.12).
- Entrée sur invitation seulement pour la phase de test : demandes de compte fermées par défaut, seul l'exploitant invite, bouton « Copier » sans « Partager » ni invitation par les membres (2.11).
- Administration : page `/administration` à 4 onglets (Comptes, Invitations, Suivi, Plateforme), tout calculé dans le navigateur ; Plateforme : « Responsable du traitement » (obligatoire) et « Contact affiché » (repli sur le responsable), modifiés dans la ligne (champ de 440 px) ; vide « Non renseigné » ; ligne « Onglets désynchronisés » ; Suivi garde les vrais noms des étapes de l'app, la planche a tort (2.12, 9.12).
- Administration, Test utilisateurs : une étape jamais atteinte montre un tiret court « – » en `--text-secondary`, lu « pas encore » ; « en cours » seulement si l'étape d'avant est atteinte (la première étape, sans date, reste « pas encore ») ; sur téléphone, « en cours » finit par « … » s'il ne tient pas ; aucune cellule vide sans nom lu ; rien ne déborde à 320 px : sous 600 px le compte passe sur sa ligne et les quatre étapes se partagent la largeur (16.12).
- Page Compte : en-tête logo + titre à 30 px comme tous les onglets ; titres de groupe à 18 px extra-gras, couleur du texte, sans capitales ; le libellé d'une ligne n'est jamais coupé, à 320 px c'est la valeur à droite qui finit par « … » ; « CV et lettres » compte les CV déposés (sans les certificats), les lettres et les CV adaptés, une offre comptée une fois par sorte (14.12).
- Compte › Recherche et outils : ligne « Alertes e-mail » (enveloppe bleue au téléphone) entre « Objectif ORP et sites » et « Rythme », vers la page Alertes e-mail, qui contient Alertes reçues ; c'est là que se trouvent les alertes quand « Alertes » quitte l'en-tête de Candidatures (paquet listes-80, Kevin, 18.12).
- Extension dans Réglages : aucune adresse technique dans les phrases ; « Relier l’extension » a un bouton « Copier l’adresse ». Interrupteurs : nommés par le titre de leur ligne, zone de clic de 44 px (14.12).
- Tes droits : page dans Compte › Mon parcours et le menu ordinateur, export PDF, « Une question » vers l'Assistant (19.11, 1.12).
- Langues de la plateforme : fonction maison `t()`, catalogues par page, français = texte du code, une langue reste « Bientôt » tant qu'elle n'est pas relue ; langue de l'interface et langue des documents séparées (17.11).
- État du service : sans jargon pour un compte (« Elle ne note pas les offres sur cette plateforme. », « une partie du service ne répond pas pour l'instant ») ; le renvoi au README reste pour l'exploitant (14.12).
- Liens texte des pages sans connexion (À propos, Protection des données) : zone de clic de 44 px sur téléphone ; « Annuler » de Relier ce navigateur : 44 px aussi sur ordinateur (14.12).
- La plateforme (page publique) : les maquettes de l'app dessinées sur la page gardent les couleurs pleines des jetons (pas d'opacité qui baisse le contraste sous 4,5:1) et aucun texte sous 12 px (14.12).
- Réglages, abonnement d'agenda et navigateurs reliés de l'extension : « Révoquer » ouvre un InlineConfirm rouge à la place de la ligne (« Révoquer le lien de l'agenda ? », « Révoquer Firefox sur Mac ? »), puis révoque tout de suite avec un toast de 5 s, sans bandeau « Annuler » ; « Créer l'abonnement » et « Relier » restent l'équivalent permanent (planches ReglagesAgendaConfirmer et ReglagesExtensionConfirmer, 18.12).
- Profils de recherche (Réglages) : « Supprimer » (⋯ d'un profil, jamais le principal) ouvre la confirmation sur place à la place de la ligne, « Supprimer le profil « <nom> » ? » et « Les offres déjà notées gardent leur note. », puis un toast « Profil « <nom> » supprimé », sans « Annuler » (planches ProfilsRechercheConfirmer, 18.12).

## 13. Notifications et Assistant

- Démo sans IA, téléphone : la barre du bas garde ses 5 onglets ; Assistant ouvre une page simple « L'assistant n'est pas disponible dans la démo. », sans redirection vers l'Accueil (14.12).
- Notifications sur deux lignes (précisions du 1.12) ; les « relances à faire » sont remplacées par le lien vers Envoyées (1.12, 8.12).
- Notifications du téléphone : une pile de feuilles, une par notification, comme les offres ; les jours (Aujourd'hui, Hier, Plus tôt) sont les onglets repliables des listes, tout déplié à l'ouverture ; non lue : bord du haut de 1,5 px (#2445C2, sombre #7D95FF), fond bleuté, titre en gras, « Non lue » au lecteur d'écran, ni point ni trait ; titre et sous-titre sur une ligne, coupés par « … » ; « Toutes » / « Non lues » : la barre d'onglets de l'app, nombre de non lues en pastille bleue absente à 0 ; dès 2 notifications du même type dans un jour (Relances, Nouvelles offres), une feuille avec le nombre et un chevron qui ouvre la page du groupe (/notifications/relances, /notifications/offres), où chaque notification ouvre sa page (une relance, Envoyées) ; « Choisir mes notifications » ferme la pile (paquet notifications du 18.12, Kevin 21.12).
- Notifications du téléphone, actions : « ⋯ » de 44 px et appui long ouvrent la feuille Archiver / Marquer comme lu ; glisser à gauche découvre une bande foncée « Archiver » (pas un bouton) et archive au lâcher au-delà de 40 % de la largeur (sortie 220 ms, place refermée en 300 ms, fondu de 150 ms en mouvement réduit) ; archivée, elle quitte la liste et « Non lues » sans être lue, « Annuler » 6 s ; indice à la première visite (écart de 44 px, anneau de 48 px), rien en mouvement réduit ; ordinateur sans « ⋯ » ni pile (18.12, 21.12).
- Page Notifications, « Tout marquer lu » (téléphone) et « Tout marquer comme lu » (ordinateur) : un InlineConfirm bleu sous l'en-tête (« Tout marquer comme lu ? », le nombre de non lues, « Tout marquer » / « Garder »), puis tout est lu tout de suite et un toast de 5 s le dit, sans bandeau « Annuler » (planche NotificationsConfirmer, 18.12 : seule sa confirmation fait foi, pas son décor). Le panneau de la cloche, pas dessiné, garde son « Annuler » de 6 s.
- Assistant chargé à la demande : le bouton reste dans le socle, le panneau se charge à l'ouverture (17.11).
- Réponses de l'Assistant (consigne `llm/prompts/assistant-v24.md`) : jamais de tiret cadratin ; noms d'entreprise selon la règle des sigles (« LIGENTEC » → « Ligentec », comme `companyName.ts`) ; seulement les termes de sa liste « Termes exacts de la plateforme », chacun vérifié dans l'interface par `test_assistant_consigne.py` ; ses propositions d'action reprennent le libellé du bouton (« Garder … pour plus tard », « Écarter … », « Remettre … dans Nouvelles ») (20.12).
- Panneau de l'Assistant sur ordinateur : il s'ouvre comme la page du téléphone, sur la bulle de bienvenue et les pastilles d'action (lettre, relances, rendez-vous ORP), avec « Nouvelle » et la croix ronde ; l'illustration et les questions générales seulement s'il n'y a rien à proposer (planche AssistantOrdinateur du 1.12, 9.12).

## 14. Poids et CI

- Limites de JS et de CSS par page, fixées une fois et jamais relevées ; une PR qui dépasse compense sur sa page ou attend ; exceptions déjà accordées : `js-bienvenue-etapes` +200 o (16.11, 17.11).
- Le poids de chaque PR est contrôlé en CI avant la fusion (job « Interface ») (19.11).
- Quand main dépasse déjà une limite, une PR dont la mesure baisse ou reste égale passe ; seule une PR qui ajoute du poids reste bloquée (16.11).
- Pages traduites : la page compte avec son catalogue le plus lourd (17.11).
- Blocs chargés à part mesurés un à un sous la limite de leur page (fiche d'une offre) (18.11).
