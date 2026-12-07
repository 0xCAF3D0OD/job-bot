# Conformité de Candidatures : planches jamais comparées (audit D0b, zone 1)

Suite de [conformite.md](conformite.md), même format et même méthode (planche la plus récente à gauche, app à droite, clair en haut, sombre en bas ; démo locale, `main` au commit `f09e5f5`). Cette zone couvre les planches de Candidatures marquées « à faire » dans [maquette-map.md](maquette-map.md) : Trier, Aucune offre, Relance et Alertes e-mail (24 planches).

Méthode propre à cette zone, en plus de celle de conformite.md :
- Les nombres d'offres à trier (2, 1, 0) sont simulés en raccourcissant la liste `/api/offers` dans le navigateur ; la fin du tri est obtenue en gardant ou écartant la dernière offre, avec les écritures simulées (rien n'arrive dans la base).
- Le brouillon de relance est simulé (la démo n'a pas de clé IA).
- « Aucune offre avec ces filtres » : filtres passés dans l'adresse (`?note=75&contrat=cdi&distance=15`).

| # | Écran | Planche | Planche du | Taille | Classement |
|---|---|---|---|---|---|
| 1 | Trier, 3 offres | TrierOffresV2 | 1.12 (dépôt) | 390 | **à refaire** |
| 2 | Trier, carte glissée | TrierOffresCurseurDroite | 1.12 (dépôt) | 390 | **à refaire** |
| 3 | Trier, 3 offres ou plus | TrierOffresOrdinateurV2 | 1.12 (dépôt) | 1440 | écarts mineurs |
| 4 | Trier, 1 offre | TrierOffresOrdinateurV2Une | 1.12 (dépôt) | 1440 | écarts mineurs |
| 5 | Rien à trier | TrierRien | 18.11 (§72–§72k) | 390 | écarts mineurs |
| 6 | Rien à trier | TrierOrdinateurRien | 18.11 (§71) | 1440 | écarts mineurs |
| 7 | Fin du tri | FinDuTri | 18.11 (§71) | 390 | écarts mineurs |
| 8 | Fin du tri | FinDuTriOrdinateur | 18.11 (§72–§72k) | 1440 | écarts mineurs |
| 9 | Aucune offre avec ces filtres | AucuneOffre | 18.11 (§71) | 390 | écarts mineurs |
| 10 | Aucune offre avec ces filtres | AucuneOffreOrdinateur | 2.12 (dépôt) | 1440 | **à refaire** |
| 11 | Relance | RelanceV2 | 18.11 (§71) | 390 | écarts mineurs |
| 12 | Relance | RelanceOrdinateurV2 | 2.12 (dépôt) | 1440 | **à refaire** |
| 13 | Alertes, liste | AlertesTel | 18.11 (§72–§72k) | 390 | écarts mineurs |
| 14 | Alertes, une alerte ouverte | AlertesTelAlerte | 18.11 (§72–§72k) | 390 | écarts mineurs |
| 15 | Alertes, liste | AlertesOrdinateur | 18.11 (§72–§72k) | 1440 | écarts mineurs |
| 16 | Alertes, créer une alerte | AlertesOrdinateurSite | 2.12 (dépôt) | 1440 | écarts mineurs |
| 17 | Alertes, compte sans alerte | AlertesOrdinateurVide | 18.11 (§72–§72k) | 1440 | **à refaire** |

Total : aucun conforme, 12 avec écarts mineurs, 5 à refaire.

**Couvertes sans image à part** (même gabarit qu'un écran de la table, mêmes écarts) : `TrierOffresOrdinateurV2Deux` (comme n° 3 et 4), `TrierOffresCurseurGauche` (comme n° 2), `FinDuTriAucune` et `FinDuTriAucuneOrdinateur` (comme n° 7 et 8).

**Pas comparées, état absent de la démo** (à ajouter, sans le coder dans ce lot) :
- `AlertesTelConfirmer` : une alerte « à confirmer » (Indeed, confirmation demandée par e-mail) ; la démo n'en a aucune.
- `AlertesTelNePlusSuivre` : le toast après « Ne plus suivre cette recherche » ; demande une écriture (à simuler).
- `AlertesOrdinateurRecherche` : modifier « Ta recherche » ; la carte « Ta recherche » de la planche du n° 17, que l’app ne montre pas.

**Questions pour Kevin**
1. Relance sur ordinateur (n° 12) : panneau à droite par-dessus Candidatures (RelanceOrdinateurV2) ou carte « Relance conseillée » dans Envoyées (CandidaturesOrdinateurEpinglee, 2.12) ? Les deux planches se contredisent.
2. Trier sur téléphone (n° 1, 2) : la planche du 1.12 (intercalaires, curseur « Écarter ‹› Garder ») remplace-t-elle l'écran actuel (cartes empilées, deux boutons) ? C'est un changement de comportement (le geste), donc à valider avant de refaire.

## Trier

### 1. Trier, 3 offres (390) · à refaire
![Trier, 3 offres](maquette/2026-12-07/conformite/d0b-candidatures/tri-tel.png)
- Structure différente.
- Planche : intercalaires « Offre 1 sur 3 · 2 · 3 » au-dessus de la carte, note dans une ligne « Proche de ton profil · Selon ton profil… », trait, extrait entre guillemets, trait, trois points (deux ✓ et un « ? à vérifier »), « Voir l'offre complète › » en bas de la carte ; en bas de page, un curseur « × Écarter ‹› Garder » dans une pilule.
- App : cartes empilées sans intercalaires avec un ruban orange à étoile, note « 76 Proche », extrait sur fond jaune avec « Lire toute l'annonce », points sans « à vérifier », compteur « 1 sur 3 » à points, deux boutons « Écarter » et « Garder ».

### 2. Trier, carte glissée (390) · à refaire
![Trier, carte glissée](maquette/2026-12-07/conformite/d0b-candidatures/tri-tel-droite.png)
- Le geste n'est pas comparable : la planche dessine le curseur du bas glissé à droite (« Lâche pour garder »), l'app n'a pas ce curseur (deux boutons) ; glisser la carte à la souris sélectionne le texte.
- Même écart de structure qu'au-dessus.
- TrierOffresCurseurGauche : même constat, pas d'image.

### 3. Trier, 3 offres ou plus (1440) · écarts mineurs
![Trier, 3 offres ou plus](maquette/2026-12-07/conformite/d0b-candidatures/tri-ordi.png)
- Même éventail, même titre, mêmes boutons et même compteur.
- Fond quadrillé sur la planche, uni dans l'app.
- Pastilles de la carte sur deux lignes (TÉLÉTRAVAIL 2 J plus long que « 15 MIN ») ; le texte manuscrit de la carte reprend les points de la démo.
- Bouton flottant « Assistant » en plus (fonction de main, gardée).

### 4. Trier, 1 offre (1440) · écarts mineurs
![Trier, 1 offre](maquette/2026-12-07/conformite/d0b-candidatures/tri-ordi-une.png)
- Mêmes écarts qu'en 3 offres ou plus.
- TrierOffresOrdinateurV2Deux : même état avec deux cartes, mêmes écarts (image non reprise).

### 5. Rien à trier (390) · écarts mineurs
![Rien à trier](maquette/2026-12-07/conformite/d0b-candidatures/tri-tel-rien.png)
- En-tête différent : app « ← Trier les offres », planche le logo jobA1 seul.
- Les boutons « Voir mes candidatures » et « Gérer mes alertes » suivent le texte au milieu de la page ; sur la planche, ils sont collés en bas.
- TrierOrdinateurRien : comparé en même temps, voir plus bas.

### 6. Rien à trier (1440) · écarts mineurs
![Rien à trier](maquette/2026-12-07/conformite/d0b-candidatures/tri-ordi-rien.png)
- Illustration, titre et pastille au même endroit ; les boutons « Voir mes candidatures » et « Gérer mes alertes » : planche deux boutons côte à côte (plein et bordé), app un bouton plein et un lien.
- Tout est 120 px plus haut que sur la planche (planche centrée verticalement).

### 7. Fin du tri (390) · écarts mineurs
![Fin du tri](maquette/2026-12-07/conformite/d0b-candidatures/tri-tel-fin.png)
- Même écran (logo, illustration, « C'est trié ! », liste « Préparer », deux boutons en bas).
- Avec une seule offre simulée, l'app dit « 1 offre gardée. » (planche : « 2 offres gardées, 1 écartée. »).
- Tout le bloc est 35 px plus bas que sur la planche.
- Initiales en tuile beige (décision du 4.12).
- FinDuTriAucune : même gabarit, image non reprise.

### 8. Fin du tri (1440) · écarts mineurs
![Fin du tri](maquette/2026-12-07/conformite/d0b-candidatures/tri-ordi-fin.png)
- Même écran (illustration, « C'est trié ! », liste « Préparer », « Retour à l'accueil » et « Préparer la première »).
- Le toast « Offre gardée dans tes candidatures · Annuler » vient du geste qui vient d'avoir lieu (fonction de main, gardée).
- Avec une offre simulée, « 1 offre gardée. » ; le bloc est 15 px plus bas que sur la planche.
- FinDuTriAucuneOrdinateur : même gabarit, image non reprise.

## Offres

### 9. Aucune offre avec ces filtres (390) · écarts mineurs
![Aucune offre avec ces filtres](maquette/2026-12-07/conformite/d0b-candidatures/offres-aucune-tel.png)
- Même écran.
- Les puces disent « Contrat : CDI » et « Distance : 15 km » (planche : « CDI », « 15 km »), donc elles passent sur deux lignes.
- Bouton « + » rond à côté de la recherche et pastille « 3 » sur l'icône des filtres en plus.
- Pas de planche sombre pour cet état.

### 10. Aucune offre avec ces filtres (1440) · à refaire
![Aucune offre avec ces filtres](maquette/2026-12-07/conformite/d0b-candidatures/offres-aucune-ordi.png)
- Les filtres actifs sont une rangée de puces avec « Tout effacer » au-dessus de la recherche (planche : sous le titre de l'état vide, à leur place) ; l'app ajoute la phrase « Note 75 et +, Contrat : CDI, … Élargis un critère pour voir plus d'offres. » et, plus bas, « Tu vises une entreprise précise, même sans offre ? Faire une candidature spontanée › » ; la planche a à la place le lien « Élargir à « À creuser et + » : 38 offres › ».
- Illustration plus grande que sur la planche.
- Pas de planche sombre.

## Relance

### 11. Relance (390) · écarts mineurs
![Relance](maquette/2026-12-07/conformite/d0b-candidatures/relance-tel.png)
- Après « Relancer » dans la file « À relancer », l'app ouvre une feuille « Relancer » avec le même contenu que la planche (titre, « c'est le moment de relancer », message encadré).
- La planche est une page entière (« ← Sword Services ») ; l'app une feuille par-dessus la file.
- Boutons différents : app « Copier », « Objet », « Modifier le message », « Marquer comme relancée » ; planche « Relancer par e-mail » et « Modifier le message » (le contact de la démo n'a pas d'adresse e-mail, d'où « Copier »).
- Ligne « Objet Ma candidature » en plus en tête du message.
- Brouillon simulé (pas de clé IA).

### 12. Relance (1440) · à refaire
![Relance](maquette/2026-12-07/conformite/d0b-candidatures/relance-ordi.png)
- La planche ouvre un panneau à droite par-dessus Candidatures (« Sword Services », message, « Relancer par e-mail ») ; l'app montre la relance dans la carte « Relance conseillée » de la colonne de droite d'Envoyées, comme la planche CandidaturesOrdinateurEpinglee du 2.12.
- Les deux planches se contredisent : **question** pour Kevin, laquelle garder.
- Pastille « Message prêt » en plus (brouillon simulé).

## Alertes e-mail

### 13. Alertes, liste (390) · écarts mineurs
![Alertes, liste](maquette/2026-12-07/conformite/d0b-candidatures/alertes-tel.png)
- Même structure (« À confirmer », « Actives », « À créer », lignes avec chevron), mais chaque alerte est une carte à part sur trois lignes (recherche, lieux, « site · reçue … ») ; la planche groupe les lignes d'une section dans une seule carte, sur deux lignes (« site · lieux »).
- Le résumé est une phrase grise (planche : pastille « 5 recherches suivies · dernière le 7 nov. »).
- Une ligne par site dans l'app (DevOps trois fois) ; la planche, une ligne par recherche.
- La démo n'a rien « à confirmer ».

### 14. Alertes, une alerte ouverte (390) · écarts mineurs
![Alertes, une alerte ouverte](maquette/2026-12-07/conformite/d0b-candidatures/alertes-tel-alerte.png)
- Même feuille « Alerte » (statut vert, « La recherche », Lieux, Site, « Actions »).
- Titres de rubrique « LA RECHERCHE » et « ACTIONS » en petites capitales grises (planche : gras, casse normale).

### 15. Alertes, liste (1440) · écarts mineurs
![Alertes, liste](maquette/2026-12-07/conformite/d0b-candidatures/alertes-ordi.png)
- Même page.
- Résumé en phrase (planche : pastille) ; les lignes d'une section sont des cartes séparées (planche : une carte avec des traits) ; même ligne par site qu'au téléphone.
- Pas de section « À confirmer » (données) ; la phrase « jobA1 lit seulement les e-mails d'alerte… » est sous le bas de la capture.

### 16. Alertes, créer une alerte (1440) · écarts mineurs
![Alertes, créer une alerte](maquette/2026-12-07/conformite/d0b-candidatures/alertes-ordi-site.png)
- Même panneau à droite « Site n sur 5 · Alerte … » avec étapes numérotées et « Plus tard » / « J'ai créé l'alerte ».
- La planche montre jobup en quatre étapes (adresse destinataire à copier, code à 6 chiffres reçu) ; la capture ouvre LinkedIn, qui n'a que deux étapes (pas d'adresse ni de code) : autre site, pas un écart.

### 17. Alertes, compte sans alerte (1440) · à refaire
![Alertes, compte sans alerte](maquette/2026-12-07/conformite/d0b-candidatures/alertes-ordi-vide.png)
- Compte sans alerte.
- Planche : carte « Ta recherche » (métiers, « Toute la Suisse », Modifier) puis « À créer · 5 sites » avec une ligne par site (jobup, LinkedIn, jobs.ch, Indeed, Job-Room, « À créer »).
- App : étape « Offres à recevoir » (champs Mots et Lieu, « Continuer ») avec un personnage à côté du titre.
- Simulé en vidant la liste des recherches.
