# Conformité des paquets du 30.11 au 3.12 (audit D0b, zone 15)

Suite de conformite-systeme-d0b.md (PR #1126). Même format : la planche à gauche, l'app à droite, le clair en haut, le sombre en bas. Démo locale sur `main` au commit `202d780`.

## Ce que contiennent ces paquets

- 30.11 : aucune planche dans le dépôt (docs/maquette/2026-11-30/ ne contient que des captures de conformité). Aucun zip du 30.11 ni du 3.12 n'a été déposé dans les fichiers du projet à ce jour.
- 1.12 et 2.12 : 186 planches (sans compter les sombres). Chaque zone de D0a et D0b a comparé la planche la plus récente de son écran, donc la plupart de ces planches sont déjà dans les rapports par zone : Bilan, Profil et Réglages, Alertes et pile (#1119), Premiers pas (#1120), Connexion, mot de passe et Coordonnées (#1121), Notifications (#1122), Assistant (#1123), Extension (#1125).
- Remplacées, non comparées (LISEZMOI_lot3 et alerte-pile du 2.12) : OnboardingAlerteDebut, OnboardingAlerteCode, OnboardingAlerteCodeRecu, OnboardingAlerteCodeExpire, OnboardingAlerteCompte*, OnboardingOrdinateurAlerteCode, …CodeRecu, …CodeExpire, …Ext, …ExtInstaller, …ExtSuivi, OnboardingOrdinateurAlerteCompte*. À marquer « remplacée » dans maquette-map.md.
- Systeme (1.12) : planche de référence des règles communes, pas un écran.

Restaient 8 écrans qu'aucune zone ne couvrait : l'Administration sur ordinateur (6 planches du paquet admin du 2.12), Candidatures vides sans alerte et Faire le point sur ordinateur. Ils sont comparés ici.

Méthode propre à cette zone :
- Administration : `/administration?onglet=…`, avec `/api/platform` et `/api/privacy` fixés sur les données des planches (comptes, 2 demandes, 3 invitations, sauvegarde à jour, suivi 18 sur 42, 3 profils d'essai). « Connexion désactivée » : la même réponse avec `auth_enabled` faux. « Modifier » : le premier bouton de la page Protection des données.
- Candidatures vides : aucune offre (`/api/offers` vidé) et aucune recherche suivie (`/api/alert-searches` vidé).
- Faire le point : une candidature en entretien passé depuis la veille, ouverte par `?rdv=point-111`.
- Les nombres de la démo (8 comptes au lieu de 132, noms, dates) ne sont pas des écarts.

| # | Écran | Planche | Taille | Classement |
|---|---|---|---|---|
| 1 | Administration, Comptes | AdministrationOrdinateur | 1440 | conforme |
| 2 | Administration, Invitations | AdministrationOrdinateurInvitations | 1440 | écart mineur |
| 3 | Administration, Suivi | AdministrationOrdinateurSuivi | 1440 | question (Q10) |
| 4 | Administration, Plateforme | AdministrationOrdinateurPlateforme | 1440 | écarts mineurs |
| 5 | Administration, Modifier une mention | AdministrationOrdinateurPlateformeModifier | 1440 | conforme |
| 6 | Administration, connexion désactivée | AdministrationOrdinateurSansConnexion | 1440 | conforme |
| 7 | Candidatures vides, aucune alerte | CandidaturesOrdinateurVide | 1440 | écart mineur |
| 8 | Faire le point | FairePointOrdinateur | 1440 | conforme |

Total : 4 conformes, 3 avec écarts mineurs, 0 à refaire, 1 question (Q10).

## Question de maquette

**Q10. Administration › Suivi : quels noms pour les étapes où les comptes se sont arrêtés ?**
- Écran : onglet Suivi, carte « Premiers pas » (n° 3).
- Planche A : AdministrationOrdinateurSuivi (2.12) : « Étape 1 · Alerte », « Étape 2 · Offre », « Étape 3 · Candidature », « Étape 4 · Justificatifs », les mêmes mots que les colonnes du tableau « Test utilisateurs ».
- App B : les vrais noms des étapes des premiers pas : « Étape 1 · Critères et CV », « Étape 2 · Alertes sur les sites d'emploi », « Étape 3 · Première offre gardée », « Étape 4 · Lettre et CV pour l'offre ».
- Différence : la planche ne suit pas l'ordre réel des premiers pas (l'étape 1 réelle est le CV, pas l'alerte) ; afficher ses mots dirait que des comptes se sont arrêtés à une étape qui n'est pas la leur.
- Proposition : garder les noms réels de l'app, et laisser les colonnes du tableau comme sur la planche (ce sont des jalons, pas des étapes).

## Administration

### 1. Comptes · conforme
![Comptes](maquette/2026-12-09/conformite/d0b-paquets/adm-comptes.png)
- Titre, onglets avec les nombres, demandes en attente avec le mot pour l'exploitant, recherche, filtres en pastilles, tri, tableau avec formule et plafond modifiables, « … » : conforme, clair et sombre.

### 2. Invitations · écart mineur
![Invitations](maquette/2026-12-09/conformite/d0b-paquets/adm-invit.png)
- Interrupteur « Accepter les demandes de compte », « Créer un lien », invitations en cours avec « Retirer » : conforme.
- L'interrupteur est plus petit (environ 32 × 18 px au lieu de 40 × 24).
- La ligne du lien créé (« app.joba1.ch/acces/… · Copier le lien ») n'apparaît qu'après « Créer un lien » : non capturée (création réelle d'un lien).

### 3. Suivi · question (Q10)
![Suivi](maquette/2026-12-09/conformite/d0b-paquets/adm-suivi.png)
- « 18 sur 42 », « Arrêtés à », tableau des profils d'essai, « Terminer et effacer » à contour orange : conforme.
- Noms des étapes : voir Q10.
- « 24 h » au lieu de « 1 j » pour un jalon atteint au bout d'un jour.

### 4. Plateforme · écarts mineurs
![Plateforme](maquette/2026-12-09/conformite/d0b-paquets/adm-plateforme.png)
- Sauvegardes, IA, page Protection des données, valeurs en vert, champ CHF, « Modifier » à contour : conforme.
- Fonctions de main absentes de la planche, gardées (CLAUDE.md §2) : le détail sous « Dernière sauvegarde » (taille, nombre, dossier), la ligne « Onglets désynchronisés · 0 refus », l'aide « Au-delà, l'IA s'arrête pour tous jusqu'au mois suivant » et le lien « Voir la page ↗ ».
- « aujourd'hui à 3 h » au lieu de « cette nuit, 03:00 ».

### 5. Modifier une mention · conforme
![Modifier](maquette/2026-12-09/conformite/d0b-paquets/adm-modifier.png)
- La valeur devient un champ dans la ligne, puis « Annuler » à contour et « Enregistrer » plein : conforme (la planche modifie « Responsable du traitement », la capture « Contact affiché », même composant). Mêmes lignes en plus qu'au n° 4.

### 6. Connexion désactivée · conforme
![Sans connexion](maquette/2026-12-09/conformite/d0b-paquets/adm-sansconnexion.png)
- Encart orange « Connexion désactivée » entre le titre et les onglets : conforme, clair et sombre.

## Candidatures et Rendez-vous

### 7. Candidatures vides, aucune alerte · écart mineur
![Candidatures vides](maquette/2026-12-09/conformite/d0b-paquets/cand-ordi-vide.png)
- Scène de la pêche, « Pas encore d'offre », pastille « Offres collectées chaque jour », « Créer mes alertes » plein, « Autres pistes » avec Google Emplois et candidature spontanée, « Aucune recherche suivie » en haut : conforme.
- Le bloc est environ 50 px plus haut que sur la planche.
- Pastille « 5 » sur l'onglet Offres : nombre de la démo (offres du jour), pas un écart de l'écran.

### 8. Faire le point (1440) · conforme
![Faire le point](maquette/2026-12-09/conformite/d0b-paquets/rdvo-point.png)
- La planche se rend mal (sa liste et son panneau tombent sous la fenêtre, défaut de la planche) : comparée sur son contenu.
- Liste À venir, À noter (ligne choisie surlignée), Passés ; panneau « Faire le point » avec la tuile de date orange, « Comment ça s'est passé ? » en trois pastilles, « La suite » en liste à choix, « Tes notes », « Enregistrer » plein : conforme, clair et sombre.
- La ligne choisie a une pointe vers le panneau ; la planche n'a qu'un contour bleu : voulu, la liaison carte vers détail reste (réponse 2 du 8.12, malgré les planches du 2.12).
- La capture montre le formulaire vide, la planche un formulaire rempli (« Moyen », « J'attends une réponse », pastille « Relance conseillée… ») : même écran, autre moment.
- Date du sous-titre différente de celle de la ligne : la capture ne change la date que dans la liste (données de la capture).
