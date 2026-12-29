# Premiers pas en 4 étapes et alerte jobup en 3 parties (29.12.2026)

Planches demandées par docs/onboarding-alertes-proposition.md §4 et la liste « Planches à dessiner : premiers pas et alerte jobup » du 29.12 (décision de Kevin du 29.12.2026, 11 h 33). Le comportement, les textes et les délais viennent de la proposition §4 ; ce paquet en donne le dessin. Chaque planche existe en téléphone (390 × 844) et en ordinateur (1440 × 900) quand l'écran existe sur les deux, en clair et en Sombre (suffixe Sombre).

Avant/après : `avant-apres_etape4_telephone.png`, `avant-apres_compteur_aujourdhui_acces.png`, `avant-apres_ordinateur.png` (zones changées en rouge ; un cadre rouge entier quand tout l'écran change).

## Planches

Nouvelles (76, dont 38 en Sombre) :

| Planche (clair) | Écran, route | Appareil | Ce qu'elle montre |
|---|---|---|---|
| OnboardingAlerte4AFaire, OnboardingAlerte4OrdinateurAFaire | Étape 4 sur 4, `/bienvenue` | Téléphone, Ordinateur | Partie 1 à faire, l'adresse en entier, « Copier l'adresse et ouvrir jobup » |
| OnboardingAlerte4Attente, …OrdinateurAttente | idem | idem | Partie 1 faite, partie 2 « En attente de jobup » depuis 40 s, « Rouvrir jobup » à contour, « Passer pour l'instant » |
| OnboardingAlerte4AttenteLongue, …OrdinateurAttenteLongue | idem | idem | À 2 min : encart « Toujours rien ? », l'adresse avec « Copier » dans le champ |
| OnboardingAlerte4Recu, …OrdinateurRecu | idem | idem | Code affiché, partie 2 « Reçu », « Copier le code » en bouton principal |
| OnboardingAlerte4RecuCopie, …OrdinateurRecuCopie | idem | idem | Après la copie : « Copié » sous le code, partie 3 ouverte, « C'est validé sur jobup » (état ajouté, voir question 1) |
| OnboardingAlerte4Erreur, …OrdinateurErreur | idem | idem | À 5 min sans code : partie 2 « Erreur », « Recommencer », « Passer pour l'instant » |
| OnboardingAlerte4CodeExpire, …OrdinateurCodeExpire | idem | idem | Code expiré : cases vides, encart orange, « Rouvrir jobup » |
| OnboardingAlerte4BoiteMuette, …OrdinateurBoiteMuette | idem | idem | Boîte jobA1 muette : encart orange, l'attente continue, aucune action |
| OnboardingAlerte4Confirmer, …OrdinateurConfirmer | idem | idem | jobup demande de confirmer : « Ouvrir sur jobup » (la personne clique, jamais jobA1) |
| OnboardingCestPret, OnboardingCestPretOrdinateur | Fin des premiers pas | idem | « C'est prêt », les 4 étapes et leur état, ce qui va se passer, « Voir mon accueil » |
| OnboardingCVAFaire, OnboardingCVEnCours, OnboardingCVLu, OnboardingCVErreur | Étape 2 sur 4, `/bienvenue` | Téléphone | La page bleue devient l'en-tête de « Ton CV » ; états À faire, En cours (« Import en cours » dans le bouton), Lu, Erreur |
| PremiersPasCompteur | Étape 3 sur 4, question 2 | Téléphone | Le compteur unique « Étape 3 sur 4 » et le sous-compteur « Question 2 sur 6 » (exemple pour les 6 questions) |
| AujourdhuiCarteAlerte, AujourdhuiOrdinateurCarteAlerte | Aujourd'hui, `/aujourdhui` | Téléphone, Ordinateur | Carte « Ton alerte jobup » après « Passer pour l'instant » : la partie gardée et son état, « Reprendre » |
| AujourdhuiAlerteValidation, AujourdhuiOrdinateurAlerteValidation | idem | idem | Code reçu, pas encore validé : « Partie 3 sur 3 : en attente de ta validation » (question 5) |
| AujourdhuiAlertePremierEnvoi, AujourdhuiOrdinateurAlertePremierEnvoi | idem | idem | Validée sur jobup : « En attente du premier envoi », sans bouton (question 5) |
| AujourdhuiAlerteMuette, AujourdhuiAlerteMuette48h et leurs versions Ordinateur | idem | idem | 24 h puis 2 jours sans alerte reçue : encart orange, « Refaire l'alerte », « Ouvrir mes alertes jobup » |
| AccesChargement, AccesOrdinateurChargement | Invitation, `/acces/:token` | Téléphone, Ordinateur | Blocs gris à la place du formulaire ; compteur « Étape 1 sur 4 » |
| OffresOrdinateurAlerteIllisible | Offres, `/candidatures` | Ordinateur | Encart « 1 alerte jobup n'a pas pu être lue. Ouvre-la pour réessayer. » avec « Voir l'alerte » |

Remplacées :

- OnboardingAlertePile1, 2, 3, 3Expire (et Sombre) du 2.12, téléphone : remplacées par OnboardingAlerte4*.
- OnboardingOrdinateurAlertePile1, 2, 3, 3Expire (et Sombre) : remplacées par OnboardingAlerte4Ordinateur*.
- OnboardingOrdinateurAlerteExt*, OnboardingOrdinateurAlerteExtPile* et ExtAlerte* : retirées par la décision du 29.12 (plus de choix « Avec l'extension / À la main »), sans remplaçante.
- OnboardingOrdinateurEtape3 (« Tes premières offres ») : remplacée par OnboardingCestPretOrdinateur.
- AccueilReprendreAlerte (et Sombre) : remplacée par AujourdhuiCarteAlerte.
- AccueilAlerteCreee (« Ta première alerte est créée » sur le seul code) : remplacée par les trois états AujourdhuiAlerteValidation, AujourdhuiAlertePremierEnvoi et « Fait » quand la première alerte est reçue (question 5 ; l'état « Fait » garde le dessin actuel de la ligne).

Inchangées mais à mettre au compteur unique (texte seulement, même dessin) : PremiersPas1Postes à PremiersPas6Langues et PremiersPas1PostesSansCV (téléphone), le CV et les critères sur ordinateur (OnboardingOrdinateur, OnboardingOrdinateurCV, OnboardingOrdinateurLecture, OnboardingOrdinateurCoupure, PremiersPasOrdinateur1 à 6). Le compteur est celui de PremiersPasCompteur : 4 points, « Étape N sur 4 » ; le sous-compteur « Question N sur 6 » en sur-titre de 13 px au-dessus de la question. Sur ordinateur, le CV devient l'étape 2 et les critères l'étape 3.

## Ce qui change, et pourquoi

1. **Un seul compteur** « Étape N sur 4 » (Ton compte, Ton CV, Ce que tu cherches, Ton alerte jobup), le même en haut de chaque écran, téléphone et ordinateur ; les sous-parties disent « Question 2 sur 6 » ou « Partie 1 sur 3 », jamais un second « Étape ». Points faits en bleu, point courant pêche avec halo, points à venir gris reliés en pointillé (dessin actuel). Baymard, indicateur d'étapes d'un tunnel.
2. **Étape 4 en liste numérotée, les 3 parties visibles d'un coup** (NN/g heuristique 6), dans une seule carte, parties séparées par un trait. Chaque partie : rond (numéro, ✓, rond qui tourne ou !), titre, état écrit à droite (« À faire », « Fait », « En attente de jobup », « Reçu », « Erreur ») : le mot et l'icône, jamais la couleur seule (WCAG 1.4.1). La partie en cours est ouverte et son titre en gras ; les autres restent fermées.
3. **Un seul bouton principal**, en bas (téléphone) ou à droite (ordinateur), qui dit ce qui se passe : « Copier l'adresse et ouvrir jobup », « Copier le code », « C'est validé sur jobup », « Recommencer », « Ouvrir sur jobup ». Pendant l'attente du code, pas de bouton principal : « Rouvrir jobup » à contour.
4. **« Passer pour l'instant »** sous le bouton (téléphone) ou à sa gauche (ordinateur), sur tous les états de l'étape 4 ; « Passer » disparaît de l'en-tête à l'étape 4. Le même mot sur les deux appareils (remplace « Plus tard »).
5. **La phrase d'ouverture** est en haut de la feuille blanche, pas posée sur le fond (règle : un texte hors carte n'est qu'un titre ou un lien).
6. **L'adresse jobA1 en entier**, jamais coupée : elle passe à la ligne si besoin (AttenteLongue). « Copier » est dans le champ, à droite.
7. **Les messages qui durent** (Toujours rien ?, code expiré, boîte muette, rien reçu depuis 24 h) sont des encarts orange (--warning-box-*) ; chacun dit quoi faire.
8. **Téléphone, étape 2** : la page bleue devient l'en-tête de « Ton CV » (même titre « Moins chercher, plus vivre. », même phrase), la carte « Ton CV » dessous avec son état ; la phrase sur la vie privée passe dans la carte. Pendant l'import : « Import en cours » écrit dans le bouton, au lieu d'un bouton gris muet. La lecture garde l'écran ChargementCV actuel.
9. **Fin** : « C'est prêt » remplace « Tes premières offres » sur ordinateur et ferme aussi le téléphone ; il dit ce qui va se passer et quand.

## Annonces et accessibilité (pour Code)

- Chaque changement d'état de l'étape 4 s'annonce dans une zone `role="status"` (WCAG 4.1.3), seulement après un geste ou une arrivée attendue ; le texte annoncé est dans chaque planche (paragraphe masqué à l'écran).
- Le rond qui tourne a le nom « En cours » ; il s'arrête avec prefers-reduced-motion (le mot reste).
- Les 6 cases du code forment un groupe nommé « Code de jobup ». Le lecteur d'écran lit le code chiffre par chiffre.
- Après « Copier l'adresse et ouvrir jobup », le bouton dit « Adresse copiée ✓ » pendant 2 s ; après « Copier le code », « Copié ✓ » (planche RecuCopie pour l'état qui suit).

## Composants

Existants : AppHeader (en-tête des premiers pas), bottom-bar, BottomNav, GroupedList (lignes à trait), Card, encart orange, encart doux, toast. Nouveau composant : **StepList**, liste numérotée d'étapes avec état écrit (rond, titre, état, détail de la partie ouverte), pour l'étape 4 et « C'est prêt ». Aucun existant ne convient : StepProgress montre « 1 sur 5 » sans liste, StepTabs est une barre d'onglets.

Jetons : tous de docs/consignes-maquette.md. Pas de nouveau jeton.

## Fonctions de l'app gardées ou retirées

- « Modifier » sur la partie 1 faite (pile actuelle) : remplacé par « Rouvrir jobup » (attente) et « Recommencer » (erreur). À confirmer, question 2.
- Lien « Créer un compte jobup » de la partie 1 : pas dessiné, en attente de la question 10 de la proposition. S'il reste, il va sous la consigne, en lien.
- « Choisir un fichier », « Pas de CV à jour ? » (Assistant), « Changer » le CV : gardés.

## Contrôle

Script controle.py lancé le 29.12.2026 à 12:24 sur les 76 planches :

| Contrôle | Planches en écart | Occurrences |
|---|---|---|
| couleur hors jeton | 22 | 734 |
| espacement hors grille | 52 | 1662 |
| rayon hors jeton | 26 | 1432 |
| taille hors échelle | 72 | 292 |
| tiret cadratin | 0 | 0 |
| date relative | 0 | 0 |
| contraste | 0 | 0 |
| cible téléphone | 8 | 8 |
| cible ordinateur | 0 | 0 |
| sans nom lu | 0 | 0 |
| police | 0 | 0 |
| texte sous 12 px | 0 | 0 |
| débordement | 0 | 0 |
| texte sombre sur fond sombre | 0 | 0 |
| fond clair en sombre | 0 | 0 |

Détail :
- Planches dessinées pour ce paquet (Onboarding*, 48) : 0 couleur hors jeton, 0 rayon hors jeton ; restent la marge -10 px de la flèche retour (celle de l'app, pour garder la cible de 44 px alignée sur le bord), les tailles 34, 44 et 52 px du manuscrit (Caveat Brush, déjà utilisées par les premiers pas), et la cible « En savoir plus » (lien dans une phrase, exception « Inline » de WCAG 2.5.8, comme dans l'app).
- Planches reprises d'existantes (Aujourd’hui, Accès, Offres, Premiers pas, 28) : les écarts de couleur, d'espacement et de rayon viennent des planches de départ, inchangés.
- Contraste, débordement, police, texte sombre sur fond sombre : 0.
- Contrôle à l'œil : les 76 captures relues, plus les alignements (titres des parties au même bord, état à droite au même bord, boutons pleine largeur).

## Questions

1. **Après « Copier le code »** : la liste demandait seulement « Copié ✓ » dans le bouton. J'ai ajouté l'état suivant (RecuCopie) : « Copié » reste sous le code, la partie 3 s'ouvre et le bouton principal devient « C'est validé sur jobup ». Je recommande de le garder : sans lui, deux boutons principaux se suivent au même endroit.
2. **« Modifier » sur la partie 1** disparaît (la pile actuelle l'avait) ; « Rouvrir jobup » et « Recommencer » couvrent les cas. Je recommande de le retirer.
3. **Compteur sur la page d'invitation** : j'ai mis « Étape 1 sur 4 » sur AccesChargement ; la page Accès chargée doit l'avoir aussi. Je recommande oui, même dessin.
4. **Fond crème** : ces écrans gardent le fond des premiers pas actuels (--bg). Le passage au fond blanc ou gris décidé le 22.12 pour Candidatures et Compte viendra avec le paquet Accueil et ordinateur. Je recommande de ne pas le mélanger à ce lot.
5. **Délai réel des codes** : la requête delai-codes-jobup.sql (lecture seule, durées seulement) donne la médiane et le p90 ; si le p90 dépasse 2 min, je recommande de décaler « Toujours rien ? » au p90 et l'état Erreur à 2 fois le p90.
