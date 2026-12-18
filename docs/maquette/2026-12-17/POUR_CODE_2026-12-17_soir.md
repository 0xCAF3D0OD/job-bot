# Pour Code · planches du 17.12.2026 (après-midi et soir)

Sept paquets à appliquer, dans cet ordre. Chaque paquet a son LISEZMOI planche par planche (écran, route, composants, ce qui change, « remplace … »).

1. `jobA1_maquette_2026-12-17_p1_bloquants.zip` : 102 planches
2. `jobA1_maquette_2026-12-17_p2_importants.zip` : 185 planches
3. `jobA1_maquette_2026-12-17_ma-candidature-chargement.zip` : 2 nouvelles, 2 modifiées
4. `jobA1_maquette_2026-12-17_sans-crochets.zip` : 14 modifiées (règle 19)
5. `jobA1_maquette_2026-12-17_fiche-offre-telephone.zip` : fiche d’une offre au téléphone, nouveau style « zone sombre + feuille » (7 états × 2 thèmes, plus OffreDefilee pour le défilement ; poignée retirée, un seul défilement de page, barre du haut compacte une fois défilée)
6. `jobA1_maquette_2026-12-17_trier-telephone.zip` : tri des offres du jour au téléphone, nouveau style (carte à glisser, vague de couleur, boutons gardés) ; l’ordinateur ne change pas
7. `jobA1_maquette_2026-12-17_listes-pile.zip` : listes de Candidatures en pile de feuilles (Offres triées par note, Envoyées, Rendez-vous), sélection, glisser, chargement, indice, filtres refaits, et onglets en pastilles sur 53 autres planches du téléphone. Quatre changements de comportement à annoncer avant de coder (LISEZMOI §3)

Règles qui tiennent pour tout ce qui suit : CLAUDE.md §2 et §3 (une page, une branche, une PR ; captures planche | app en 390×844 et 1440×900, clair et sombre ; « J’ai comparé chaque écran à sa planche »). Aucune donnée tirée d’une planche n’entre dans le code, les tests ou les captures si ce n’est pas « Camille Exemple » ou une valeur fictive.

## A. Données fictives : ton paquet 1 est livré

- Les planches ne contiennent plus le nom réel de Kevin. Seule exception : le crédit de l’auteur sur À propos (APropos, AProposSombre). Kevin doit trancher (question n° 1 du paquet 1).
- Adresse d’alerte d’AlertesOrdinateurSite : camille-7xq2k4@joba1.ch, fictive.
- Corrigés aujourd’hui : CV_Lea_Martin.pdf et lea.martin@exemple.ch (OnboardingOrdinateurProfil et sa version sombre), qui deviennent CV_Camille_Exemple.pdf et camille.exemple@exemple.ch ; « M. Favre » (FeuilleNom), qui devient « M. Exemple » ; « Madame Rochat » (DemandeFinancement), qui devient « Bonjour, » (règle 19).
- Recherche faite sur toutes les planches : aucun autre prénom suivi d’un nom, aucun téléphone ni e-mail réel. Les villes (Renens, Lausanne) et les entreprises des offres sont des données d’annonce, pas des données personnelles.

La règle du 14.12 est donc levée : les données des planches peuvent entrer dans le code et les tests.

## B. À coder

### B.1 Notifications, téléphone (`/notifications`)
1. Ajouter un bouton « ⋯ » (MoreMenu) au bout de chaque notification :
   - 44 × 44 px, couleur --text-secondary ;
   - nom lu « Plus d’actions : » suivi du titre de la notification ;
   - il ouvre la feuille Archiver / Marquer comme lu, la même que l’appui long.
2. Le « ⋯ » prend la place du chevron › sur ces lignes.
3. Le glisser et l’appui long restent.
4. Indice de l’appui long, à la première visite seulement :
   - après l’écart de 44 px de la 1re ligne, un anneau de 48 px (trait 3 px, --action) apparaît deux fois au centre de la ligne ;
   - 0,9 s chacun, à partir de 2,2 s ;
   - rien en prefers-reduced-motion.
5. Les têtes de groupe (Relances, Nouvelles offres) n’ont pas de « ⋯ ».

### B.2 Mode sombre
1. La carte d’offre de la fiche reste --surface quand la feuille d’actions est ouverte. Elle était #FFFFFF sur les planches ActionsOffreSombre et ActionsOffreGardeeSombre.
2. Aperçu du CV au téléphone : feuille blanche, texte #1B1F2A, comme la lettre. L’attribut data-papier des planches marque ces feuilles. Il sert au script de contrôle et ne se code pas.

### B.3 Couleurs et contrastes
1. Carré « ? » d’une offre non notée : chiffre en --text-secondary.
2. Puce de filtre choisie, Contrat compris : --primary-soft et --primary-text, plus jamais d’encre pleine.
3. Pastille de nombre orange (onglet Rendez-vous) : --warning ; chiffre blanc en clair, #171411 en sombre.
4. « Offre expirée » : --warning sur --warning-box-bg.
5. Étapes à venir des écrans de chargement (ChargementCV, ChargementLettre) : --text-secondary.
6. Curseur de Trier : le côté non visé (« Écarter » ou « Garder ») en --text-secondary pendant le glissement.
7. « Terminer et effacer » (Administration › Suivi) : bouton à contour --danger.
8. Tuiles d’initiales de l’éventail : déjà beiges dans OfferFan, rien à faire.

### B.4 Accessibilité
1. Interrupteurs : nom lu = libellé de leur ligne (aria-labelledby), sur Réglages ordinateur, l’étape 2 de l’inscription et Administration › Invitations.
2. Cibles : 44 px au téléphone, 24 × 24 px sur ordinateur, sans changer l’aspect (padding ou pseudo-élément). Les éléments concernés portent `data-cible` dans les planches :
   - onglets en dossier (42 px) ;
   - « Marquer comme fait » ;
   - « + Ajouter » ;
   - puces de Formations ;
   - « Modifier », « En savoir plus », « Rouvrir » ;
   - les liens de l’extension et de Protection des données ;
   - « Envoyer », « Recharger », etc. (liste exacte par planche dans le LISEZMOI du paquet 2).

### B.5 Posés sur le fond (plus de carte dans une carte)
1. Erreur de préparation du CV ou de la lettre (ordinateur) : message et « Réessayer » dans la zone d’aperçu, sans feuille squelette ni carte, à la même hauteur que la feuille (pas de saut).
2. Inscription › Profil (ordinateur) : formulaires Expériences et Coordonnées posés sur le fond. Retirer le sous-titre et les phrases sous les titres de section.
3. Réglages › Pause (ordinateur) : la plage choisie sans cadre.
4. Assistant (ordinateur) : le lien « Lettre de motivation · Relire » sans cadre.

### B.6 Textes
1. Bilan › fiche d’une recherche (ordinateur) : retirer la phrase sous « Marquer comme déclarée ».
2. Accueil, bandeau des justificatifs (téléphone) : une ligne, « Justificatifs d’octobre », Exporter, fermer. Pas d’échéance (elle est dans la carte À faire), icône sans rond de fond.

### B.7 Ma candidature, chargement (téléphone) : à refaire
Ce que l’app montre aujourd’hui ne suit pas la règle §3.2 :
- grands blocs arrondis qui sortent à droite ;
- en-tête seul ;
- rien qui ressemble à la page chargée.

Suivre MaCandidatureChargement et MaCandidatureChargementSombre :
1. Déjà là : en-tête, ligne de l’offre, onglets Lettre / CV / Postuler.
2. Blocs à la place exacte : la ligne du modèle et « Changer », la légende, puis dans la feuille le nom, le sous-titre et les lignes de la lettre (hauteur 24 px).
3. La feuille garde son blanc et son trait bleu, aussi en sombre.
4. La feuille va de 240 à 746 px, comme l’état chargé : rien ne bouge à l’arrivée des données.
5. Le champ de l’IA et « J’ai relu, continuer » sont désactivés.
6. Blocs : --surface-muted (#ECE9E1 / #2C2722), forme pilule, reflet de 1,4 s, coupé en mouvement réduit.
7. Marges : 24 px à gauche et à droite, comme la page chargée. Aucun bloc ne touche le bord.
8. Le titre « Ma candidature » est en 20 px 800 comme sur la planche. L’app l’affiche moins gras.

## C. Ton message : ce qui est fait, ce qui reste

1. **Crochets : réglé.** Les planches suivent la règle 19 (PR 1222). La demande de financement commence par « Bonjour, ». « Commune [nom] » devient « Commune de Nyon ». Voir `jobA1_maquette_2026-12-17_sans-crochets.zip`.
2. Ton paquet 2 :
   - 2.1 (cibles) : fait, voir B.4. Je n’ai trouvé ni lien « Préparer l’entretien » de 21 px ni case de 20 px dans BilanResultats : donne-moi la capture si l’app les a encore.
   - 2.3 (« il y a ») : il n’en reste aucun dans les planches.
   - 2.4 (Filtres) : fait (pastille teintée, plus d’onglet Suivi, phrase présente).
   - 2.2, 2.5 à 2.15 : pas encore faits. Paquet suivant (paquet 3 : jetons, grille, feuilles du bas, carte fine de 72 px).
3. Tes paquets 3 et 4 (planches manquantes, illustrations) : pas encore faits.
4. Ce qui reste comme tu l’as demandé :
   - gouttière, espace entre cartes, feuille Formations : rien touché ;
   - toast : dessin actuel gardé.

## D. Décisions en attente de Kevin (ne pas coder avant)

1. Crédit « Kevin Di Nocera » sur À propos : le garder ou mettre un texte neutre.
2. « ⋯ » aussi sur les notifications de l’ordinateur (l’archive se fait aujourd’hui au survol).
3. Carrés de note blancs de l’éventail en sombre : garder le dessin de l’app.
4. Exception « une ligne avec ⋯ n’a pas de › » à écrire dans la règle des listes.
