# Conformité de l'app à la maquette

Règle de Kevin (18.11.2026) : la maquette est la référence pour **tout** l'affichage. Un écran qui diffère de sa planche est un bug, même sans section du LISEZMOI qui en parle. La table planche → route → composant → état est dans [maquette-map.md](maquette-map.md).

Ce rapport ne corrige rien. Chaque écran est classé :
- **conforme** : rien à reprendre ;
- **écarts mineurs** : style seul (taille, espacement, couleur, icône), la structure est celle de la planche ;
- **à refaire** : la structure diffère (élément manquant, en plus ou à un autre endroit). Une PR « rendre <écran> conforme à <planche> » repartira de la planche.

**Recomparaison du 7.12.2026 (audit, lot D0a).** Les 35 écrans comparés le 18.11 sont recomparés à la planche **la plus récente** de chacun. Les tables gardent le classement du 18.11 à côté de celui du 7.12 ; les images et le texte du 18.11 restent dans l'historique git de ce fichier et dans `docs/maquette/2026-11-18/conformite/`. Résultat : 2 conformes, 31 avec écarts mineurs, 2 à refaire (le 18.11 : 5, 22 et 8). Six écrans « à refaire » sont passés en écarts mineurs : Envoyées (4), Détail d'une candidature (7), Fiche d'une offre (23), Offre pas encore notée (26), Offre expirée (28), Adresse trouvée (29). Restent à refaire : Envoyées, filtres (5) et Rendez-vous, liste (11).

## Comment les images sont faites

- **Planches** : pour chaque écran, la planche la plus récente qui le couvre, dans cet ordre : paquets datés du dépôt (`docs/maquette/2026-12-02/`, puis `docs/maquette/2026-12-01/score-sobre/`), puis les paquets reçus dans la conversation (planches §72l–§72q du 19.11, §72–§72k du 18.11 au soir, §71 du 18.11). La colonne « Planche du » des tables dit laquelle a servi. Elles sont ouvertes dans Chromium à leur taille (390 × 844 ou 1440 × 900) avec le moteur `support.js` de `docs/maquette/2026-12-01/score-sobre/maquettes/` et la police Caveat Brush de l'app.
- **App** : `main` au commit `f09e5f5`, démo locale (`jobbot demo-seed`), Playwright à la même taille, en clair et en sombre, animations réduites.
  - Le bandeau « Démo » est masqué : il n'existe pas en production.
  - L'Assistant est déclaré disponible, comme en production. La démo locale n'a pas de clé IA : les messages que l'IA écrit (relance conseillée) s'affichent en « Le message n'a pas pu être écrit · Réessayer ». C'est l'environnement, pas l'écran.
  - Les états vides (aucune candidature, aucun rendez-vous) sont simulés en vidant les réponses de l'API dans le navigateur. Les états agence, expirée et adresse trouvée sont simulés en modifiant l'offre dans la réponse de la liste `/api/offers`, d'où la fiche lit l'offre. Rien n'est changé dans la base.
- Chaque image montre la planche à gauche et l'app à droite ; en haut le clair, en bas le sombre. Les images ordinateur sont réduites aux deux tiers.

**Planches défectueuses.** Les planches ordinateur d'Envoyées et de Rendez-vous écrivent toujours le contenu de leur onglet **hors du cadre** de 900 px (`CandidaturesOrdinateurEpinglee`, `EnvoyeesOrdinateurAucuneOuverte`, `EnvoyeesOrdinateurVide`, `RendezVousOrdinateurAucunOuvert`, `RendezVousOrdinateurVide` et leurs versions sombres, y compris dans le paquet du 2.12). Comme le 18.11, l'en-tête et le contenu ont été remis bout à bout. En sombre, ces planches dessinent un fond **blanc** sous la colonne de droite et un titre presque invisible : c'est la planche qui est fausse, pas l'app.

## Écarts communs

Les cinq écarts communs du téléphone notés le 18.11 sont réglés, sauf le dernier :

1. Pastille sur le disque Candidatures : retirée.
2. Icône Bilan : la planche récente dessine la même flèche ↗ que l'app.
3. Encoche de la barre du bas : le fond est plein autour du disque, comme la planche.
4. Logo d'initiales : tuile beige, comme la planche (décision du 4.12, docs/decisions/archive/2026-12-04-initiales-tuile-beige.md).
5. **Pastille de l'onglet Rendez-vous** (orange « 1 ») : toujours absente. Tous les rendez-vous passés de la démo ont déjà leur compte rendu, donc rien n'est « à noter ». État à ajouter à la démo pour la vérifier (même cause que l'absence de la section « À noter » en 11 et 21).

Nouveaux écarts communs :

- **Onglet Offres** : l'app affiche le nombre d'offres (« 5 ») sur l'onglet, y compris quand Envoyées ou Rendez-vous est ouvert. Certaines planches le dessinent (CandidaturesOrdinateurB, Agence, Écartée), d'autres non (les écrans vides, AucuneOuverte). À trancher : garder le nombre partout ou seulement sur l'onglet ouvert.
- **Cartes de la liste d'offres** : la ligne de pastilles montre taux, contrat, télétravail ; les planches montrent les pastilles d'état (« Gardée », « Provisoire », « Reçue hier », « Top du jour »).
- **Ordinateur** : la ligne « 8 offres » a disparu. Les zones de texte de plusieurs lignes (Ajouter, Candidature spontanée) sont toujours deux fois moins hautes que sur la planche.
- **Fiche d'une offre** : « Voir la compatibilité » commence au bord gauche de la carte ; sur les planches, il est aligné sur le texte, après la note.

## Candidatures : bilan

| # | Écran | Planche | Planche du | Taille | 18.11 | 7.12 |
|---|---|---|---|---|---|---|
| 1 | Offres, liste | Candidatures | 2.12 (dépôt) | 390 | écarts mineurs | écarts mineurs |
| 2 | Offres, filtres | Filtres | 2.12 (dépôt) | 390 | écarts mineurs | écarts mineurs |
| 3 | Ajouter une offre | AjouterOffreTel | 1.12 (dépôt) | 390 | conforme | écarts mineurs |
| 4 | Envoyées, liste | Envoyees | 1.12 (dépôt) | 390 | **à refaire** | écarts mineurs |
| 5 | Envoyées, filtres | FiltresEnvoyees | 18.11 (§71) | 390 | **à refaire** | **à refaire** |
| 6 | Envoyées, vide | EnvoyeesVide | 2.12 (dépôt) | 390 | écarts mineurs | écarts mineurs |
| 7 | Détail d'une candidature | EnvoyeeDetail | 18.11 (§72–§72k) | 390 | **à refaire** | écarts mineurs |
| 8 | Détail, Ce que tu as envoyé | EnvoyeeDetailDocuments | 18.11 (§72–§72k) | 390 | écarts mineurs | écarts mineurs |
| 9 | Détail, Trouver un contact | EnvoyeeDetailContacts | 18.11 (§72–§72k) | 390 | écarts mineurs | écarts mineurs |
| 10 | Détail, J'ai contacté quelqu'un | EnvoyeeDetailContacte | 18.11 (§72–§72k) | 390 | écarts mineurs | conforme |
| 11 | Rendez-vous, liste | RendezVous | 18.11 (§72–§72k) | 390 | **à refaire** | **à refaire** |
| 12 | Rendez-vous, vide | RendezVousVide | 18.11 (§71) | 390 | écarts mineurs | écarts mineurs |
| 13 | Préparer le rendez-vous | RendezVousPreparer | 18.11 (§72–§72k) | 390 | écarts mineurs | écarts mineurs |
| 14 | Offres, une offre ouverte | CandidaturesOrdinateurB | 2.12 (dépôt) | 1440 | écarts mineurs | écarts mineurs |
| 15 | Offres, aucune ouverte | CandidaturesOrdinateurAucuneOuverte | 2.12 (dépôt) | 1440 | écarts mineurs | écarts mineurs |
| 16 | Ajouter (panneau) | CandidaturesOrdinateurAjouter | 2.12 (dépôt) | 1440 | écarts mineurs | écarts mineurs |
| 17 | Candidature spontanée (panneau) | CandidaturesOrdinateurSpontanee | 2.12 (dépôt) | 1440 | écarts mineurs | écarts mineurs |
| 18 | Envoyées, une candidature ouverte | CandidaturesOrdinateurEpinglee | 2.12 (dépôt) | 1440 | écarts mineurs | écarts mineurs |
| 19 | Envoyées, aucune ouverte | EnvoyeesOrdinateurAucuneOuverte | 2.12 (dépôt) | 1440 | conforme | écarts mineurs |
| 20 | Envoyées, vide | EnvoyeesOrdinateurVide | 2.12 (dépôt) | 1440 | conforme | écarts mineurs |
| 21 | Rendez-vous, aucun ouvert | RendezVousOrdinateurAucunOuvert | 2.12 (dépôt) | 1440 | écarts mineurs | écarts mineurs |
| 22 | Rendez-vous, vide | RendezVousOrdinateurVide | 2.12 (dépôt) | 1440 | conforme | conforme |

Total : 2 conformes, 18 avec écarts mineurs, 2 à refaire. (18.11 : 5, 13 et 4.)

**Toujours pas comparés, état absent de la démo** (à ajouter à `demo-seed` ou à simuler ; liste reprise par le lot D0b) : `CandidaturesAgence`, `CandidaturesGlisser`, `CandidaturesVide`, `CandidaturesVideAlertes` et leurs versions ordinateur, `EnvoyeesStatut` et `CandidaturesOrdinateurStatut`, `RendezVousFeuilleV2` et `RendezVousFeuilleOrdinateurV2`.

**Écran de l'app sans planche** (inchangé) : sur ordinateur, Rendez-vous avec un rendez-vous ouvert (colonne de droite « Voir ma feuille », « Ce que tu apportes », questions).

## Téléphone

### 1. Offres, liste · écarts mineurs
![Offres, liste](maquette/2026-12-07/conformite/candidatures/tel-offres.png)
- Corrigés depuis le 18.11 : pastille du disque, logos (tuile beige).
- Reste : cartes sans pastilles « Top du jour » / « Gardée » ; liste ouverte sur « En préparation » (fonction de main, gardée) ; pastille orange de l'onglet Rendez-vous absente (état de démo).

### 2. Offres, filtres · écarts mineurs
![Offres, filtres](maquette/2026-12-07/conformite/candidatures/tel-offres-filtres.png)
- Corrigé : rubrique Contrat présente.
- Reste : titres de rubrique en petites capitales grises (planche : « Statut » en gras, casse normale) ; choix segmentés bordés (planche : sans bordure) ; nombres sur les puces Contrat (planche : sans) ; « Afficher n offres » colle au bord droit de la feuille (planche : marge de 20 px).

### 3. Ajouter une offre · écarts mineurs
![Ajouter une offre](maquette/2026-12-07/conformite/candidatures/tel-ajouter-offre.png)
- « Coller » et « Capture ou PDF » sont serrés à droite près de la flèche (planche : à gauche, sous le texte) ; bord du champ plus foncé que sur la planche.

### 4. Envoyées, liste · écarts mineurs
![Envoyées, liste](maquette/2026-12-07/conformite/candidatures/tel-envoyees.png)
- La carte suit maintenant la planche (statut en pastille à droite du titre, « entreprise · il y a 12 j », plus de 3e ligne).
- Reste : le nombre à côté des titres de groupe (« 3 candidatures ») est plus grand que sur la planche.

### 5. Envoyées, filtres · à refaire
![Envoyées, filtres](maquette/2026-12-07/conformite/candidatures/tel-envoyees-filtres.png)
- Statuts différents : app « À relancer, Envoyée, Entretien, Refusée », planche « Sans réponse, Réponse reçue, Entretien » (décision du 18.11 : « Réponse reçue ») ; « Trier » en trois puces empilées (planche : choix segmenté à deux options, sans « Plus anciennes d'abord ») ; la feuille est plus haute que la planche.

### 6. Envoyées, vide · écarts mineurs
![Envoyées, vide](maquette/2026-12-07/conformite/candidatures/tel-envoyees-vide.png)
- Toujours la place de la recherche masquée : onglets et contenu descendent d'environ 60 px.
- L'onglet Offres porte un nombre (5), absent de la planche.

### 7. Détail d'une candidature · écarts mineurs
![Détail d'une candidature](maquette/2026-12-07/conformite/candidatures/tel-detail.png)
- La structure suit maintenant la planche (carte « Relance conseillée » entre l'en-tête et « Ce que tu as envoyé »).
- La démo locale n'a pas de clé IA : la carte montre « Le message n'a pas pu être écrit · Réessayer » au lieu de « Ton message est prêt · Voir et envoyer », c'est l'environnement, pas l'écran.
- « Déclarée à l'ORP » manque parce que cette candidature de la démo n'est pas déclarée.

### 8. Détail, Ce que tu as envoyé · écarts mineurs
![Détail, Ce que tu as envoyé](maquette/2026-12-07/conformite/candidatures/tel-detail-documents.png)
- Même feuille que la planche ; la candidature de la démo n'a ni lettre ni CV, d'où une seule ligne.
- Rien à reprendre dans la structure.

### 9. Détail, Trouver un contact · écarts mineurs
![Détail, Trouver un contact](maquette/2026-12-07/conformite/candidatures/tel-detail-contacts.png)
- L'app ajoute une 4e piste « Site de l'employeur » (fonction de main, gardée) ; la 1re ligne prend un fond bleu à l'ouverture (focus posé dessus), la planche n'en a pas.

### 10. Détail, J'ai contacté quelqu'un · conforme
![Détail, J'ai contacté quelqu'un](maquette/2026-12-07/conformite/candidatures/tel-detail-contacte.png)
- Même feuille ; la planche montre « Autre » choisi avec le champ « Précise », l'app l'état de départ.

### 11. Rendez-vous, liste · à refaire
![Rendez-vous, liste](maquette/2026-12-07/conformite/candidatures/tel-rdv.png)
- Le bouton de filtres de l'en-tête a disparu des deux côtés (décision du 18.11).
- Reste : pas de section « À noter » (carte compacte « ORP du 13 octobre · À noter ») : tous les rendez-vous passés de la démo ont déjà leur compte rendu (état à ajouter) ; « Derniers rendez-vous ORP » en grande carte « Ce qui a été convenu » (Objectif, Mesure, Prochain, Modifier) au lieu de la liste compacte de la planche.

### 12. Rendez-vous, vide · écarts mineurs
![Rendez-vous, vide](maquette/2026-12-07/conformite/candidatures/tel-rdv-vide.png)
- Même place gardée pour la recherche qu'en 6 : tout descend d'environ 60 px.
- Nombre sur l'onglet Offres en plus.

### 13. Préparer le rendez-vous · écarts mineurs
![Préparer le rendez-vous](maquette/2026-12-07/conformite/candidatures/tel-rdv-preparer.png)
- Corrigés : titres de section en gras et casse normale, cases pleines de 24 px.
- Nouveaux écarts : l'app met l'en-tête, « Où tu en es » et les questions dans des cartes blanches bordées, la planche est une liste à plat avec des traits ; « ⋯ » sur chaque question et « + Ajouter une question » (fonctions de main, décision du 18.11) ; le lien « Imprimer ou télécharger en PDF » est sous le bas de la capture.
- « Ce qui bloque » et « Ce qui te manque » toujours absents (données de la démo).

## Ordinateur

### 14. Offres, une offre ouverte · écarts mineurs
![Offres, une offre ouverte](maquette/2026-12-07/conformite/candidatures/ordi-offres.png)
- Corrigé : la ligne « 8 offres » a disparu.
- Reste : les cartes montrent taux, contrat et télétravail (planche : pastilles « Gardée », « Provisoire », « Reçue hier ») ; lien « Sélectionner » en plus au-dessus de la liste (sélection multiple, planches §72q) ; la planche ouvre une offre Indeed « Annonce illisible », l'app une offre lisible (autre état, pas un écart) ; pastille du nombre sur l'onglet Rendez-vous absente (données de la démo).

### 15. Offres, aucune ouverte · écarts mineurs
![Offres, aucune ouverte](maquette/2026-12-07/conformite/candidatures/ordi-offres-aucune.png)
- Corrigés : ligne « 8 offres », taille de l'illustration.
- Reste : mêmes cartes qu'en 14 (taux, contrat, télétravail au lieu des pastilles) ; l'onglet Offres porte un nombre (5), absent de cette planche mais présent sur CandidaturesOrdinateurB.

### 16. Ajouter (panneau) · écarts mineurs
![Ajouter (panneau)](maquette/2026-12-07/conformite/candidatures/ordi-ajouter.png)
- La zone « Lien ou texte de l'annonce » fait toujours environ 40 px (planche : 70 px).
- Nouveau sur la planche : bouton « Importer le PDF de l'annonce » sous la phrase « Tu peux encore en ajouter 20 aujourd'hui » ; l'app a deux liens « Coller » et « Capture ou PDF » au-dessus de la phrase, à droite.
- Cette planche ajoute aussi « À creuser » sous la note de chaque carte, absent de l'app et des autres planches de la liste.

### 17. Candidature spontanée (panneau) · écarts mineurs
![Candidature spontanée (panneau)](maquette/2026-12-07/conformite/candidatures/ordi-spontanee.png)
- La zone « Pourquoi cette entreprise ? » fait toujours environ 40 px (planche : 85 px).
- Le reste suit la planche.

### 18. Envoyées, une candidature ouverte · écarts mineurs
![Envoyées, une candidature ouverte](maquette/2026-12-07/conformite/candidatures/ordi-envoyees-ouverte.png)
- La carte choisie (SRE junior) est visible dans la liste, donc l'app ne l'épingle pas ; la planche montre l'état épinglé en haut (chevron, « Sélection affichée »), l'état de l'app n'est pas comparable.
- La frise garde sa cinquième étape « Réponse en attente ».
- La carte « Relance conseillée » montre « Le message n'a pas pu être écrit · Réessayer » faute de clé IA dans la démo (environnement, comme en 7).
- Le bandeau « Dans la démo, rien n'est enregistré » est propre à la démo.
- Sur la planche sombre, le blanc à droite vient de la recomposition (planche hors cadre), pas du dessin.

### 19. Envoyées, aucune ouverte · écarts mineurs
![Envoyées, aucune ouverte](maquette/2026-12-07/conformite/candidatures/ordi-envoyees-aucune.png)
- Nouveau sur la planche : une pastille « ← Suivi, relances et documents s'affichent ici » sous « Choisis une candidature », absente de l'app.
- Le reste suit (groupes « À relancer », « Entretiens » selon les données de la démo).
- Même réserve sur le blanc de la planche sombre.

### 20. Envoyées, vide · écarts mineurs
![Envoyées, vide](maquette/2026-12-07/conformite/candidatures/ordi-envoyees-vide.png)
- Titre différent : planche « Pas encore de candidature envoyée », app « Aucune candidature envoyée » (le téléphone dit « Aucune candidature envoyée » sur sa planche).
- Illustration centrée dans la page, en haut sur la planche (planche hors cadre, position peu fiable).

### 21. Rendez-vous, aucun ouvert · écarts mineurs
![Rendez-vous, aucun ouvert](maquette/2026-12-07/conformite/candidatures/ordi-rdv-aucun.png)
- Toujours pas de section « À noter » (mêmes données qu'en 11).
- Nouveau sur la planche : pastille « ← Préparation et feuille ORP s'affichent ici » sous « Choisis un rendez-vous », absente de l'app.
- L'app ajoute la pastille « À préparer » sur l'entretien à venir (état réel de la démo).
- Même réserve sur le blanc de la planche sombre.

### 22. Rendez-vous, vide · conforme
![Rendez-vous, vide](maquette/2026-12-07/conformite/candidatures/ordi-rdv-vide.png)
- Illustration centrée dans la page, en haut sur la planche (même réserve qu'en 20).

## Fiche d'une offre : bilan

Offre 65 de la démo (DevOps Engineer, Prototype Fintech SA), 71 (écartée), 74 (pas encore notée), 69 (gardée). Les états agence, expirée et adresse trouvée sont simulés (voir plus haut).

| # | Écran | Planche | Planche du | Taille | 18.11 | 7.12 |
|---|---|---|---|---|---|---|
| 23 | Fiche d'une offre | Offre | 1.12 (dépôt) | 390 | **à refaire** | écarts mineurs |
| 24 | Compatibilité | OffreCompatibilite | 1.12 (dépôt) | 390 | écarts mineurs | écarts mineurs |
| 25 | Offre écartée | OffreEcartee | 1.12 (dépôt) | 390 | écarts mineurs | écarts mineurs |
| 26 | Offre pas encore notée | OffreNonNotee | 1.12 (dépôt) | 390 | **à refaire** | écarts mineurs |
| 27 | Offre d'agence | OffreAgence | 1.12 (dépôt) | 390 | écarts mineurs | écarts mineurs |
| 28 | Offre expirée | OffreExpiree | 1.12 (dépôt) | 390 | **à refaire** | écarts mineurs |
| 29 | Adresse trouvée | OffreAdresseTrouvee | 19.11 (§72l–§72q) | 390 | **à refaire** | écarts mineurs |
| 30 | Actions d'une offre | ActionsOffre | 1.12 (dépôt) | 390 | écarts mineurs | écarts mineurs |
| 31 | Actions d'une offre gardée | ActionsOffreGardee | 1.12 (dépôt) | 390 | écarts mineurs | écarts mineurs |
| 32 | Écartées (ordinateur) | CandidaturesOrdinateurEcartee | 2.12 (dépôt) | 1440 | écarts mineurs | écarts mineurs |
| 33 | Offre d'agence (ordinateur) | CandidaturesOrdinateurAgence | 2.12 (dépôt) | 1440 | écarts mineurs | écarts mineurs |

Total : 0 conformes, 11 avec écarts mineurs, 0 à refaire. (18.11 : 0, 7 et 4.)

### 23. Fiche d'une offre · écarts mineurs
![Fiche d'une offre](maquette/2026-12-07/conformite/fiche-offre/tel-offre.png)
- Corrigés : grille Taux · Contrat · Télétravail, passages surlignés dans « Le poste », carte « Autres offres chez … », un seul lien vers l'annonce.
- Reste : « Voir la compatibilité » commence au bord de la carte (planche : aligné sur le texte, après la note) ; initiales en tuile beige au lieu du logo (décision du 4.12) ; le nombre « · 2 » après « Autres offres chez … » n'apparaît pas dans la capture (titre coupé par la barre du bas, à vérifier).

### 24. Compatibilité · écarts mineurs
![Compatibilité](maquette/2026-12-07/conformite/fiche-offre/tel-offre-compat.png)
- « POINTS FORTS » toujours en petites capitales grises (planche : « Points forts · 2 » en gras, casse normale).
- Chaque point a la compétence en libellé et la preuve en valeur (planche : libellé « Compétences » ou « Trajet », valeur courte).
- Pas de bloc « À vérifier » (données de la démo).

### 25. Offre écartée · écarts mineurs
![Offre écartée](maquette/2026-12-07/conformite/fiche-offre/tel-offre-ecartee.png)
- Toujours pas d'anneau pointillé « ? » à gauche de « Écartée le … », ni de signet dans l'en-tête.
- « Le poste » sans passages surlignés ni « Voir l'annonce complète » (l'offre écartée de la démo n'a que le résumé, à vérifier).
- La raison du filtre (« Lieu : Zürich, ZH n'est pas dans tes lieux acceptés ») et la carte « Autres offres chez … » sont en plus (fonctions de main, gardées) ; dans cette carte, « · 3 » passe seul à la ligne.

### 26. Offre pas encore notée · écarts mineurs
![Offre pas encore notée](maquette/2026-12-07/conformite/fiche-offre/tel-offre-nonnotee.png)
- Corrigé : anneau pointillé « ? », « Noter maintenant › » et la pastille « Environ 10 secondes · compte dans ta formule » sous la ligne, comme la planche et la décision du 18.11.
- Reste : la section « L'entreprise · Modifier l'adresse » sous « Le poste » (fonction de main, gardée) ; l'en-tête commun (initiales, n° 23).

### 27. Offre d'agence · écarts mineurs
![Offre d'agence](maquette/2026-12-07/conformite/fiche-offre/tel-offre-agence.png)
- Le bloc « Agence de placement » est à sa place, dans la carte d'en-tête.
- Sa phrase est plus longue que sur la planche : app « Prototype Fintech SA recrute pour un client dont le nom n'est pas donné.
- Demande-le avant d'envoyer : tu évites de postuler deux fois au même poste. », planche « Client non nommé : demande-le avant d'envoyer, pour ne pas postuler deux fois. »
- Reste l'en-tête commun (n° 23).

### 28. Offre expirée · écarts mineurs
![Offre expirée](maquette/2026-12-07/conformite/fiche-offre/tel-offre-expiree.png)
- Corrigé : carte « Offre expirée · L'annonce n'est plus en ligne · Vérifiée le 17 nov. sur … » et bouton « Écrire quand même », comme la planche.
- Reste : l'app garde « Le poste » sous la compatibilité, absent de la planche ; l'en-tête commun (n° 23).

### 29. Adresse trouvée · écarts mineurs
![Adresse trouvée](maquette/2026-12-07/conformite/fiche-offre/tel-offre-adresse.png)
- Corrigé : titre « L'entreprise » en casse normale, carte Nom / Adresse, pastille « Trouvée au registre du commerce », ligne « Modifier l'adresse », carte « Site de l'entreprise ».
- Reste : boutons copier sur le nom et l'adresse, « ⋯ » à côté de « L'entreprise » et ligne « Contacts » (fonctions de main, gardées) ; l'adresse tient sur une ligne parce que la donnée simulée a une virgule (planche : rue et ville sur deux lignes).

### 30. Actions d'une offre · écarts mineurs
![Actions d'une offre](maquette/2026-12-07/conformite/fiche-offre/tel-actions.png)
- Corrigés : ordre des lignes, icône immeuble pour l'agence.
- Reste : icône de « Demander à l'assistant » (carré avec un point orange ; planche : bulle avec une étincelle).

### 31. Actions d'une offre gardée · écarts mineurs
![Actions d'une offre gardée](maquette/2026-12-07/conformite/fiche-offre/tel-actions-gardee.png)
- Corrigés : ordre, icône de l'agence, flèche de « Remettre dans Nouvelles ».
- Reste : même icône de l'assistant qu'en 30.

### 32. Écartées (ordinateur) · écarts mineurs
![Écartées (ordinateur)](maquette/2026-12-07/conformite/fiche-offre/ordi-ecartee.png)
- Corrigé : plus de ligne « 8 offres ».
- La planche montre la liste filtrée « Écartées 45 » ; la capture ouvre l'offre écartée depuis la liste normale, donc la carte est épinglée en haut, au-dessus de « En préparation » (autre état).
- Sur cette carte, la rangée de pastilles est trop longue et coupée à droite (« C… ») : la pastille de raison du filtre (fonction de main, gardée) prend la place de « Reçue hier ».
- Pas d'anneau pointillé « ? » à la place de la note (planche : anneau).
- « Annonce illisible » : pas dans les données de la démo.

### 33. Offre d'agence (ordinateur) · écarts mineurs
![Offre d'agence (ordinateur)](maquette/2026-12-07/conformite/fiche-offre/ordi-agence.png)
- Bloc « Agence de placement » et pastille « Agence » sur la carte comme la planche ; même phrase plus longue qu'en 27.
- La planche ouvre une offre « Annonce illisible », l'app une offre lisible (autre état).

## Accueil : bilan

| # | Écran | Planche | Planche du | Taille | 18.11 | 7.12 |
|---|---|---|---|---|---|---|
| 34 | Accueil | AccueilV2 | 2.12 (dépôt) | 390 | écarts mineurs | écarts mineurs |
| 35 | Aujourd'hui | AujourdhuiOrdinateurV2 | 2.12 (dépôt) | 1440 | écarts mineurs | écarts mineurs |

Total : 0 conformes, 2 avec écarts mineurs, 0 à refaire. (18.11 : 0, 2 et 0.)

### 34. Accueil · écarts mineurs
![Accueil](maquette/2026-12-07/conformite/accueil/tel-accueil.png)
- Titre « 2 candidatures à envoyer. » (Figtree et manuscrit) et « Relancer » dans « À faire » : écarts validés le 18.11 (docs/decisions/archive/2026-11-18-0844-accueil-telephone.md).
- La démo n'a pas de justificatif en retard (état à ajouter).
- Rien de nouveau.

### 35. Aujourd'hui · écarts mineurs
![Aujourd'hui](maquette/2026-12-07/conformite/accueil/ordi-aujourdhui.png)
- Question du 18.11 réglée : le titre est maintenant entièrement manuscrit, comme les variantes de la planche.
- Plus de lien vert.
- Reste : la démo n'a ni justificatif en retard ni rendez-vous ORP du jour (la planche a 4 tâches, l'app 2 plus une relance dans « Quand tu as le temps ») ; bouton flottant « Assistant » en plus (fonction de main, gardée).

## Suite

- Corrections : une PR par écran « à refaire » (5 et 11), après le feu vert de Kevin. Les écarts communs (nombre sur l'onglet Offres, pastilles des cartes d'offres, zones de texte ordinateur, « Voir la compatibilité ») en une PR à part.
- Questions pour Kevin, nouvelles depuis le 18.11 :
  1. Onglet Offres : le nombre partout, ou seulement sur certaines planches ?
  2. Titre d'Envoyées vide sur ordinateur : « Pas encore de candidature envoyée » (planche ordinateur) ou « Aucune candidature envoyée » (app et planche téléphone) ?
  3. Phrase de l'agence : la courte de la planche, ou la longue de l'app ?
- États à ajouter à la démo pour finir l'audit : rendez-vous passé sans compte rendu (« À noter »), justificatif en retard, rendez-vous ORP le jour même ou le lendemain, compte sans offre, offre écartée avec l'annonce complète, offre « Annonce illisible ».
