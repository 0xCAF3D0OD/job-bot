# Conformité de Profil, Compte et Réglages (audit D0b, zone 6)

Suite de [conformite-bilan-d0b.md](conformite-bilan-d0b.md). Même format et même méthode : la planche la plus récente à gauche, l'app à droite, le clair en haut, le sombre en bas. Démo locale sur `main` au commit `202d780`.

Cette zone couvre `/compte`, `/profil` (Mon profil, Coordonnées), `/reglages` et À propos, téléphone et ordinateur. Soit les 20 planches marquées « à faire » dans [maquette-map.md](maquette-map.md) pour cette zone (sauf OnboardingOrdinateurProfil, comparée avec les Premiers pas), plus 13 planches du 1.12 et du 2.12 qui n'y figurent pas encore : ProfilTelOrp, ProfilTelRemplacerCV, ProfilOrdinateurOrp, ProfilOrdinateurRemplacerCV, APropos et les huit états de l'adresse e-mail dans Coordonnées. 33 écrans, 65 planches avec les sombres (CompteImage n'a pas de version sombre).

Planches les plus récentes : le lot du 2.12 (`docs/maquette/2026-12-02/maquettes/`) pour ReglagesOrdinateur, APropos, ProfilOrdinateurOrp et les deux fenêtres « Remplacer ton CV » ; le paquet etats-email-v2 du 1.12 (`docs/maquette/2026-12-01/etats-email-v2/`) pour Coordonnées, qui remplace les paquets confirmation-adresse et acces-coordonnees du même jour ; le paquet §72 du 18.11 pour le reste du profil et Recherche et outils ; le paquet §71 du 18.11 pour Compte et les Réglages du téléphone.

Méthode propre à cette zone, en plus de celle de conformite.md :
- **Réponses de l'API modifiées dans le navigateur**, rien n'arrive dans la base. Les écarts de noms, de dates et de nombres qui viennent de la démo (Camille Exemple au lieu de Kevin Di Nocera, 10 jours au lieu de 7, etc.) ne sont pas listés.
- **CV** : la démo n'en a pas. Un CV `CV_Kevin_DiNocera.pdf` déposé le 2 novembre est ajouté à `/api/documents`, lu (12 éléments) ou pas encore lu selon la planche.
- **Coordonnées reprises du CV** : rue, NPA, localité et téléphone vidés de `/api/identity`, CV lisible ajouté, réponse du repérage d'adresse (`/api/identity/from-document/…`) fixée aux valeurs de la planche.
- **États de l'adresse e-mail** : `email_status` à `confirmed` pour « Confirmée » ; envoi du lien simulé pour « Lien envoyé » ; réponse 429 pour la limite.
- **Recherche et outils** : compte exploitant hors démo (sinon « Collecter maintenant » et « Administration » sont masqués, comme prévu par SettingsTools.vue).
- **Pause** : plage choisie au clic (14 → 27 décembre) pour que le rendez-vous ORP de la démo (15 décembre) tombe dedans.
- **Remplacer ton CV** : un fichier choisi dans le champ de dépôt, l'envoi simulé.
- Les planches de Réglages du téléphone défilent à l'intérieur : leur bas a été lu sur la planche défilée.

| # | Écran | Planche | Planche du | Taille | Classement |
|---|---|---|---|---|---|
| 1 | Compte | Compte | 18.11 (§71) | 390 | écarts mineurs |
| 2 | Ton image | CompteImage | 18.11 (§71) | 390 | écarts mineurs |
| 3 | À propos de jobA1 | APropos | 2.12 | 390 | conforme |
| 4 | Mon profil, CV à relire | ProfilTel | 18.11 (§72) | 390 | à refaire |
| 5 | Mon profil, Suivi ORP | ProfilTelOrp | 2.12 | 390 | à refaire |
| 6 | Objectif du mois | ProfilTelObjectif | 18.11 (§72) | 390 | à refaire |
| 7 | Objectif du mois, maximum | ProfilTelObjectifMax | 18.11 (§72) | 390 | à refaire |
| 8 | Remplacer ton CV | ProfilTelRemplacerCV | 2.12 | 390 | écarts mineurs |
| 9 | Coordonnées reprises du CV | CoordonneesTel | 1.12 (v2) | 390 | écarts mineurs |
| 10 | Coordonnées, e-mail à confirmer | CoordonneesTelAConfirmer | 1.12 | 390 | conforme (planche remplacée) |
| 11 | Coordonnées, lien envoyé | CoordonneesTelLienEnvoye | 1.12 | 390 | conforme (planche remplacée) |
| 12 | Coordonnées, limite d'envoi | CoordonneesTelLienLimite | 1.12 | 390 | conforme (planche remplacée) |
| 13 | Coordonnées, e-mail confirmé | CoordonneesTelConfirmee | 1.12 | 390 | conforme (planche remplacée) |
| 14 | Réglages | Reglages | 18.11 (§71) | 390 | à refaire |
| 15 | Langue de jobA1 | ReglagesLangue | 18.11 (§71) | 390 | conforme |
| 16 | Recherche et outils | ReglagesOutils | 18.11 (§72) | 390 | écarts mineurs |
| 17 | Rythme | ReglagesRythme | 18.11 (§71) | 390 | écarts mineurs |
| 18 | Rythme, pause | ReglagesRythmePause | 18.11 (§71) | 390 | écarts mineurs |
| 19 | Connexions (Get'emAll) | ReglagesConnexions | 18.11 (§72) | 390 | à refaire |
| 20 | Retirer l'accès de Get'emAll | ReglagesRetirer | 18.11 (§72) | 390 | écarts mineurs |
| 21 | Mon profil | ProfilOrdinateur | 18.11 (§72) | 1440 | à refaire |
| 22 | Mon profil, CV à relire | ProfilOrdinateurCV | 18.11 (§72) | 1440 | à refaire |
| 23 | Mon profil, Suivi ORP | ProfilOrdinateurOrp | 2.12 | 1440 | à refaire |
| 24 | Objectif du mois (panneau) | ProfilOrdinateurObjectif | 18.11 (§72) | 1440 | à refaire |
| 25 | Remplacer ton CV | ProfilOrdinateurRemplacerCV | 2.12 | 1440 | écarts mineurs |
| 26 | Coordonnées reprises du CV | CoordonneesOrdinateur | 1.12 (v2) | 1440 | conforme |
| 27 | Coordonnées, e-mail à confirmer | CoordonneesOrdinateurAConfirmer | 1.12 | 1440 | conforme (planche remplacée) |
| 28 | Coordonnées, lien envoyé | CoordonneesOrdinateurLienEnvoye | 1.12 | 1440 | conforme (planche remplacée) |
| 29 | Coordonnées, limite d'envoi | CoordonneesOrdinateurLienLimite | 1.12 | 1440 | conforme (planche remplacée) |
| 30 | Coordonnées, e-mail confirmé | CoordonneesOrdinateurConfirmee | 1.12 | 1440 | conforme (planche remplacée) |
| 31 | Réglages | ReglagesOrdinateur | 2.12 | 1440 | à refaire |
| 32 | Réglages, page entière | ReglagesOrdinateurComplet | 18.11 (§71) | 1440 | à refaire |
| 33 | Réglages, pause | ReglagesOrdinateurPause | 18.11 (§72) | 1440 | écarts mineurs |

Total : 12 conformes (dont 8 sur une planche remplacée), 10 avec écarts mineurs, 11 à refaire. Les 11 « à refaire » sont trois corrections : la page Mon profil (n° 4, 5, 21, 22, 23 : question 3), l'objectif du mois (n° 6, 7, 24 : question 4) et la page Réglages (n° 14, 19, 31, 32 : questions 5 et 6).

**À refaire, en résumé**
- **Mon profil**, téléphone et ordinateur : la planche a une carte CV d'une ligne, une carte « À faire » pour faire lire le CV, des puces de compétences, « Ce que je cherche » avec Postes, Lieux, Taux et contrat, Langues, Suivi ORP, et (ordinateur) un bouton « Changer d'image ». L'app a une jauge « Profil · 2 sur 5 », un grand encart pêche dans la carte CV, des groupes « Compétences trouvées », pas de Postes, d'autres critères (Télétravail, Types d'offres exclus), et des blocs absents des planches : « Effet des critères », « Écartées surtout pour », « Mon parcours ». Question 3.
- **Objectif du mois** : la planche ouvre une feuille (téléphone) ou un panneau (ordinateur) avec − 10 + ; l'app envoie vers la page « Objectif ORP et sites » des Réglages. C'est un parcours, pas un style : question 4.
- **Réglages** : liste des notifications (question 5) et place des connexions et de l'extension (question 6). Sur ordinateur, les lignes sont aussi plus basses que sur la planche (≈ 45 px au lieu de 60).

**Planches remplacées, à marquer dans maquette-map.md** : les huit états de l'e-mail du paquet confirmation-adresse et acces-coordonnees (n° 10 à 13, 27 à 30) dessinent la pastille « Repris de ton CV » et une ligne « icône + phrase » sous le champ. Le paquet etats-email-v2 du même jour les remplace (règle des messages : état ou action dans le champ, encart doux, encart orange, toast). L'app suit la v2 ; ces planches ne sont plus à comparer.

**Bug vu pendant la comparaison** (à corriger avec l'écran, aucune modification dans ce lot)
- Ton image, téléphone (n° 2) : la rangée des choix déborde à droite, « Lunettes » et « Ma photo » sont coupés (ronds de 64 px au lieu de 56).

**Écarts communs**, pas répétés écran par écran : sur le téléphone, la barre du logo au-dessus du titre est voulue (règle de l'en-tête des pages d'onglet, docs/regles-ecrans.md) ; les titres de section sont en petites capitales grises au lieu du gras 15 px noir des planches (Compte, Mon profil, Recherche et outils, Rythme, Réglages). La règle des capitales (docs/design/regles.md §4) ne vise que les feuilles et les panneaux : même question que la question 2 du Bilan, une réponse vaut pour les deux. Sur ordinateur, le pied de page légal est voulu (règle des liens légaux du 2.12).

**Questions de maquette** (réponses groupées à la fin du lot ; la numérotation suit celle du Bilan)

| # | Écran | Planche A | Planche B | Ce qui diffère | Proposition |
|---|---|---|---|---|---|
| 3 | Mon profil, téléphone et ordinateur | ProfilTel, ProfilOrdinateur, ProfilOrdinateurCV (18.11) et ProfilTelOrp, ProfilOrdinateurOrp (2.12) : carte CV d'une ligne, carte « À faire », puces de compétences, Postes, Taux et contrat | L'app : jauge « Profil · 2 sur 5 », encart pêche du CV non lu, « Compétences trouvées », Télétravail et Types d'offres exclus, « Effet des critères », « Écartées surtout pour », « Mon parcours » | Les planches du 2.12 gardent la structure du 18.11 ; les blocs de l'app sont des fonctions de main absentes de toutes les planches. | Refaire la page d'après les planches, et garder sous « Mon parcours » les blocs de l'app absents des planches jusqu'à ce que tu dises lesquels retirer. |
| 4 | Objectif du mois | ProfilTelObjectif, ProfilTelObjectifMax, ProfilOrdinateurObjectif (18.11) : feuille ou panneau − 10 +, maximum 99, « S'applique dès novembre » | L'app : la ligne Suivi ORP mène à la page « Objectif ORP et sites » (objectif, date limite, sites suivis) | Changement de parcours (nouvelle feuille, enregistrement depuis le profil). | Faire la feuille et le panneau de la planche, en gardant la page « Objectif ORP et sites » des Réglages pour la date limite et les sites. |
| 5 | Réglages, notifications | Reglages (18.11), ReglagesOrdinateur (2.12) et docs/design/regles.md : 4 interrupteurs dont « E-mail en plus des notifications (Résumé du lundi) », puis « Notification de test » | L'app : 3 interrupteurs, puis « Recevoir sur mon téléphone » (ntfy) ; « Notification de test » seulement une fois relié | Aucun résumé par e-mail n'existe dans le code ; la règle dit aussi « pas de réglage pour un envoi qui n'existe pas ». | Garder l'app (pas d'interrupteur e-mail tant que le résumé n'existe pas) et faire corriger la planche et la règle ; « M'avertir dès » en 2e ligne partout, comme la planche du 2.12. |
| 6 | Réglages, connexions et extension | Reglages, ReglagesConnexions (18.11), ReglagesOrdinateurComplet (18.11) : sections « Connexions » (Gmail, Canva, Get'emAll) et « Extension du navigateur » (navigateurs reliés, « Tout retirer ») dans la page Réglages | L'app : page à part « Connexions » sur téléphone ; sur ordinateur une section Connexions avec l'extension ; Gmail et Canva n'existent pas | La planche ajoute deux connexions sans fonction et met tout sur une seule page. | Une seule page Réglages comme la planche, sections Connexions (Get'emAll seul) puis Extension du navigateur ; ne pas dessiner Gmail et Canva tant qu'ils n'existent pas. |

## Compte et Profil du téléphone

### 1. Compte (390) · écarts mineurs
![Compte](maquette/2026-12-09/conformite/d0b-profil/compte.png)
- Même ordre et mêmes lignes : carte du profil, « Mon parcours », « Préférences », « Confidentialité et aide », clair et sombre.
- Titres de section en capitales ; carte du profil plus haute (avatar 40 px au lieu de 32, carte 72 px au lieu de 56).
- Voulu : section « Recherche et outils » (Objectif ORP et sites, Rythme, Agenda, Formule) absente de la planche, fonction de main gardée.

### 2. Ton image (390) · écarts mineurs
![Ton image](maquette/2026-12-09/conformite/d0b-profil/compte-image.png)
- Même feuille : titre, « Visible seulement dans jobA1. », croix ronde, dix choix, choix actif cerclé de bleu, « Enregistrer ». La planche n'a pas de version sombre et ses images de personnages manquent au paquet.
- Ronds de 64 px au lieu de 56 : la rangée déborde et coupe « Lunettes » et « Ma photo » (bug) ; bouton à coins de 12 px au lieu d'une pilule.

### 3. À propos de jobA1 (390) · conforme
![À propos](maquette/2026-12-09/conformite/d0b-profil/a-propos.png)
- Même ordre et mêmes textes, encart GeoNames compris. « dev » au lieu de « 1.0 » vient de la version de développement.

### 4. Mon profil, CV à relire (390) · à refaire
![Mon profil](maquette/2026-12-09/conformite/d0b-profil/profil-tel.png)
- Planche : carte CV d'une ligne, carte « À faire 1 · Faire lire ton CV · 30 s », « Compétences » avec « + Ajouter » et « Viendront de ton CV », « Ce que je cherche » (Postes, Lieux, Taux et contrat, Langues, Suivi ORP), « Mon parcours ».
- App : jauge « Profil · 2 sur 5 » et « Ajouter une expérience », grand encart pêche dans la carte CV, pas de Postes, Télétravail et Types d'offres exclus en plus, sections « Effet des critères » et « Écartées surtout pour ». Question 3.

### 5. Mon profil, Suivi ORP (390) · à refaire
![Mon profil, Suivi ORP](maquette/2026-12-09/conformite/d0b-profil/profil-tel-orp.png)
- Même page que le n° 4. La ligne « Suivi ORP · Inscrit · 10 recherches par mois » suit le texte de la planche.

### 6. Objectif du mois (390) · à refaire
![Objectif du mois](maquette/2026-12-09/conformite/d0b-profil/profil-tel-objectif.png)
- La feuille « Objectif du mois » (− 10 +, encart bleu, Annuler / Enregistrer) n'existe pas : la ligne mène à la page « Objectif ORP et sites ». Question 4.

### 7. Objectif du mois, maximum (390) · à refaire
![Objectif au maximum](maquette/2026-12-09/conformite/d0b-profil/profil-tel-objectif-max.png)
- Même raison ; la page « Objectif ORP et sites » a un champ libre.

### 8. Remplacer ton CV (390) · écarts mineurs
![Remplacer ton CV](maquette/2026-12-09/conformite/d0b-profil/profil-tel-remplacer.png)
- Même feuille : titre, pastille du fichier, « Remplacer » plein, « Annuler » à contour.
- Texte plus long : « jobA1 lit le nouveau CV, puis efface l'ancien et refait la note de tes offres. Ce que tu as ajouté ou modifié reste ; … ». Il suit la règle du 2.12 (l'ancien CV n'est effacé qu'après une lecture réussie, les ajouts restent) : voulu tant que la planche n'est pas mise à jour.

### 9. Coordonnées reprises du CV (390) · écarts mineurs
![Coordonnées](maquette/2026-12-09/conformite/d0b-profil/coord-tel.png)
- Même ordre et mêmes textes : encart doux « Pré-rempli depuis ton CV », champs, « Pour les formulaires de candidature » avec jauge et liste.
- Sombre : segments pleins de la jauge en vert vif (planche : vert foncé), segments vides foncés (planche : beige clair), trait au-dessus de « Pour les formulaires » absent.

### 10 à 13. Coordonnées, états de l'e-mail (390) · conformes (planches remplacées)
![À confirmer](maquette/2026-12-09/conformite/d0b-profil/coord-tel-aconfirmer.png)
![Lien envoyé](maquette/2026-12-09/conformite/d0b-profil/coord-tel-envoye.png)
![Limite d'envoi](maquette/2026-12-09/conformite/d0b-profil/coord-tel-limite.png)
![Confirmée](maquette/2026-12-09/conformite/d0b-profil/coord-tel-confirmee.png)
- L'app suit etats-email-v2 : « Confirmer », « Renvoyer » plus le toast « Lien envoyé · Regarde tes e-mails », encart orange « Limite d'envoi atteinte. Nouvel essai possible dans 1 heure. », « ✓ Confirmée » dans le champ. Les planches comparées (ligne sous le champ, pastille « Repris de ton CV ») sont remplacées.

## Réglages du téléphone

### 14. Réglages (390) · à refaire
![Réglages](maquette/2026-12-09/conformite/d0b-profil/reglages.png)
- Notifications : pas d'« E-mail en plus » ni de « Notification de test » ; carte ntfy à la place ; « M'avertir dès » en 2e ligne ; texte « Quand une offre te correspond, selon le seuil ci-dessous » (planche : « Quand une offre atteint le niveau choisi »). Question 5.
- Pas de sections « Extension du navigateur » ni « Connexions » sur la page (question 6) ; sections « Recherche », « Données personnelles » et « Connexion » en plus (fonctions de main).

### 15. Langue de jobA1 (390) · conforme
![Langue](maquette/2026-12-09/conformite/d0b-profil/reglages-langue.png)
- Même feuille. Deutsch « Bientôt » dans l'app : voulu (décision du 1.12, seul le français est actif).

### 16. Recherche et outils (390) · écarts mineurs
![Recherche et outils](maquette/2026-12-09/conformite/d0b-profil/reglages-outils.png)
- Mêmes lignes, même ordre, bouton à contour « Lancer ».
- Sous-titre de « Collecter maintenant » : « Relever tout de suite les offres des sites suivis » (planche : « Dernière collecte il y a 2 h ») ; lignes ≈ 70 px au lieu de 64.

### 17. Rythme (390) · écarts mineurs
![Rythme](maquette/2026-12-09/conformite/d0b-profil/reglages-rythme.png)
- Mêmes blocs et textes. Ronds des jours un peu plus grands et sans espace entre eux.

### 18. Rythme, pause (390) · écarts mineurs
![Pause](maquette/2026-12-09/conformite/d0b-profil/reglages-rythme-pause.png)
- Même feuille : champ de plage avec le nombre de jours, plage bleu pâle, encart du rendez-vous ORP, Effacer / Enregistrer.
- Titre « Pause » aligné à gauche (planche : centré).

### 19. Connexions, Get'emAll (390) · à refaire
![Connexions](maquette/2026-12-09/conformite/d0b-profil/reglages-connexions.png)
- La planche met Get'emAll dans une section de la page Réglages ; l'app en fait une page à part avec l'extension et les comptes liés. Le bloc Get'emAll lui-même est identique. Question 6.

### 20. Retirer l'accès de Get'emAll (390) · écarts mineurs
![Retirer l'accès](maquette/2026-12-09/conformite/d0b-profil/reglages-retirer.png)
- Même fenêtre, mêmes textes et boutons. Seule la page derrière diffère (n° 19).

## Profil et Réglages de l'ordinateur

### 21. Mon profil (1440) · à refaire
![Mon profil](maquette/2026-12-09/conformite/d0b-profil/profil-ordi.png)
- Pas de bouton « Changer d'image », groupes de compétences au lieu des puces, pas de Postes ni de Contrat, colonne « Effet des critères » et « Mon parcours » en plus. Fond de page beige plus foncé que la planche. Question 3.

### 22. Mon profil, CV à relire (1440) · à refaire
![CV à relire](maquette/2026-12-09/conformite/d0b-profil/profil-ordi-cv.png)
- Planche : carte « À faire 1 · Faire lire ton CV ». App : jauge et grand encart dans la carte CV. Question 3.

### 23. Mon profil, Suivi ORP (1440) · à refaire
![Suivi ORP](maquette/2026-12-09/conformite/d0b-profil/profil-ordi-orp.png)
- Même page que le n° 21 ; la ligne Suivi ORP suit la planche.

### 24. Objectif du mois, panneau (1440) · à refaire
![Objectif du mois](maquette/2026-12-09/conformite/d0b-profil/profil-ordi-objectif.png)
- Le panneau droit de la planche n'existe pas : l'app ouvre la page « Objectif ORP et sites ». Question 4.

### 25. Remplacer ton CV (1440) · écarts mineurs
![Remplacer ton CV](maquette/2026-12-09/conformite/d0b-profil/profil-ordi-remplacer.png)
- Fenêtre de 480 px conforme ; texte plus long, même raison que le n° 8.

### 26. Coordonnées reprises du CV (1440) · conforme
![Coordonnées](maquette/2026-12-09/conformite/d0b-profil/coord-ordi.png)
- Même page, champs pleine largeur, clair et sombre.

### 27 à 30. Coordonnées, états de l'e-mail (1440) · conformes (planches remplacées)
![À confirmer](maquette/2026-12-09/conformite/d0b-profil/coord-ordi-aconfirmer.png)
![Lien envoyé](maquette/2026-12-09/conformite/d0b-profil/coord-ordi-envoye.png)
![Limite d'envoi](maquette/2026-12-09/conformite/d0b-profil/coord-ordi-limite.png)
![Confirmée](maquette/2026-12-09/conformite/d0b-profil/coord-ordi-confirmee.png)
- Comme les n° 10 à 13 ; la v2 met aussi « Prénom et nom » et « E-mail » sur toute la largeur, et l'app la suit.

### 31. Réglages (1440) · à refaire
![Réglages](maquette/2026-12-09/conformite/d0b-profil/reglages-ordi.png)
- Ligne ntfy à la place de « E-mail en plus » et « Notification de test » (question 5) ; lignes ≈ 45 px au lieu de 60. Sélecteur Clair / Sombre / Auto conforme.

### 32. Réglages, page entière (1440) · à refaire
![Réglages, page entière](maquette/2026-12-09/conformite/d0b-profil/reglages-ordi-complet.png)
- Connexions : pas de Gmail ni de Canva (absents du code) ; Extension sans liste de navigateurs (aucun navigateur relié dans la démo) ; sections Recherche et Outils, « Données personnelles » et « Connexion » en plus. Question 6.

### 33. Réglages, pause (1440) · écarts mineurs
![Pause](maquette/2026-12-09/conformite/d0b-profil/reglages-ordi-pause.png)
- Fenêtre sur deux mois conforme. La page derrière est la rubrique Rythme au lieu de la page Réglages ; l'encart du rendez-vous est collé en bas de la fenêtre (espace vide au-dessus).
