# Conformité des Premiers pas (audit D0b, zone 8)

Suite de conformite-alertes-d0b.md (PR #1119). Même format et même méthode : la planche la plus récente à gauche, l'app à droite, le clair en haut, le sombre en bas. Démo locale sur `main` au commit `202d780`.

Cette zone couvre les planches « à faire » des Premiers pas dans maquette-map.md, hors alerte :
- téléphone : ChargementCV, PremiersPas1Postes, PremiersPas1PostesSansCV, PremiersPas2Lieu à PremiersPas6Langues ;
- ordinateur : OnboardingOrdinateur, …Lecture, …CV, …Coupure, …Profil, …Etape2, …Etape2OrpOui, …Etape3.

L'alerte des Premiers pas (la pile) est comparée dans la zone 7 (conformite-alertes-d0b.md, PR #1119). Les anciennes planches de l'alerte (OnboardingAlerteDebut, Code, CodeRecu, CodeExpire et leurs équivalents OnboardingOrdinateurAlerte…) sont retirées par le LISEZMOI du paquet alerte-pile : à marquer « remplacée » dans maquette-map.md, pas comparées.

17 écrans, 29 planches en cours avec les sombres (les cinq planches d'ordinateur OnboardingOrdinateur, …Lecture, …CV, …Coupure et …Etape3 n'ont pas de sombre ; l'app est capturée en sombre quand même), plus la planche remplacée OnboardingProfil, montrée au n° 4 parce que l'app affiche encore cet écran.

Planches les plus récentes : le paquet alerte-pile du 2.12 (`docs/maquette/2026-12-02/alerte-pile/maquettes/`) pour toutes les planches PremiersPas* et OnboardingOrdinateur* ; le paquet §71 du 18.11 pour ChargementCV ; le paquet §72 du 18.11 pour OnboardingProfil (remplacée).

Méthode propre à cette zone, en plus de celle de conformite.md :
- **Compte pas encore accueilli** : `/api/auth/me` avec `welcome: pending`, `/api/welcome` fixé à l'étape voulue (CV, questions, critères, offres).
- **CV envoyé** : un fichier PDF de 212 Ko est déposé dans le champ d'envoi, `/api/documents` répond par un document lisible.
- **Lecture du CV** : `/api/documents/99/understand` répond avec 3 postes, 14 compétences et 3 langues (lu), reste sans réponse (en cours), échoue en 422 (CV illisible) ou est coupé par une erreur réseau (coupure).
- Les langues et le sous-titre « Repris de ton CV » n'existent que si le CV a été lu pendant la même visite : les écrans 9 et 15 sont donc capturés en enchaînant envoi, lecture et « Continuer ». L'écran 16 (ORP) est capturé directement à l'étape 2, sans lecture : ses langues sont absentes pour cette raison, pas par écart.
- Écritures simulées. Le bandeau « Dans la démo, rien n'est enregistré » vient de la démo, pas de l'app.

| # | Écran | Planche | Planche du | Taille | Classement |
|---|---|---|---|---|---|
| 1 | Lecture du CV en cours | ChargementCV | 18.11 (§71) | 390 | conforme |
| 2 | Postes, CV lu | PremiersPas1Postes | 2.12 | 390 | conforme |
| 3 | Postes, CV illisible | PremiersPas1PostesSansCV | 2.12 | 390 | question (Q7) |
| 4 | Complétons ton profil (téléphone) | OnboardingProfil (remplacée) | 18.11 (§72) | 390 | question (Q7) |
| 5 | Lieu | PremiersPas2Lieu | 2.12 | 390 | conforme |
| 6 | Taux | PremiersPas3Taux | 2.12 | 390 | conforme |
| 7 | Suivi par un ORP | PremiersPas4Orp | 2.12 | 390 | conforme |
| 8 | Recherches par mois | PremiersPas5Objectif | 2.12 | 390 | écarts mineurs |
| 9 | Langues | PremiersPas6Langues | 2.12 | 390 | conforme |
| 10 | Étape 1, sans CV | OnboardingOrdinateur | 2.12 | 1440 | écarts mineurs |
| 11 | Étape 1, lecture du CV | OnboardingOrdinateurLecture | 2.12 | 1440 | question (Q8) |
| 12 | Étape 1, CV lu | OnboardingOrdinateurCV | 2.12 | 1440 | écarts mineurs |
| 13 | Étape 1, connexion interrompue | OnboardingOrdinateurCoupure | 2.12 | 1440 | conforme |
| 14 | CV illisible, compléter le profil | OnboardingOrdinateurProfil | 2.12 | 1440 | à refaire |
| 15 | Étape 2, critères | OnboardingOrdinateurEtape2 | 2.12 | 1440 | écarts mineurs |
| 16 | Étape 2, inscrit à l'ORP | OnboardingOrdinateurEtape2OrpOui | 2.12 | 1440 | écarts mineurs |
| 17 | Étape 4, premières offres | OnboardingOrdinateurEtape3 | 2.12 | 1440 | conforme |

Total : 8 conformes, 5 avec écarts mineurs, 1 à refaire, 3 en question (deux questions, Q7 et Q8).

**À refaire, en résumé**
- **Compléter le profil, ordinateur** (n° 14) : champs à libellé flottant dans le cadre (planche) au lieu d'un libellé au-dessus et d'un exemple sous chaque champ ; niveaux de langue dans une liste étroite calée à droite (planche) au lieu d'une liste qui prend toute la ligne ; illustration à droite (planche) au lieu de l'encart « À quoi ça sert » ; sous-titre plus long que la planche.

**Écarts communs**, pas répétés écran par écran : aucun. La frise, l'en-tête (flèche, logo, « Passer ») et le bouton « Continuer » du téléphone sont identiques à la planche sur les sept questions.

## Questions de maquette

**Q7. Téléphone, CV illisible : quel parcours ?**
- Écran : Premiers pas du téléphone, après un CV qui n'a pas pu être lu (n° 3 et 4).
- Planche A : PremiersPas1PostesSansCV (2.12) : on arrive directement sur la question 1, sous-titre « Écris-en un ou plusieurs. », pastille « Ton CV n'a pas pu être lu », champ « Ex. DevOps, Développeur web » déjà ouvert.
- Planche B : OnboardingProfil (18.11), notée « ancienne étape 2, remplacée par Premiers pas 1 à 6 ». L'app montre encore cet écran « Complétons ton profil » (frise « 1 sur 3 », expériences, langues, coordonnées) avant les questions ; « Plus tard » mène ensuite à la question 1, avec le sous-titre « 3 postes au plus. » et la pastille « + Autre poste » fermée.
- Différence : un écran de plus sur le téléphone, avec une frise qui ne suit pas celle des Premiers pas, et la question 1 sans champ ouvert.
- Proposition : suivre la planche du 2.12 pour la question 1 (sous-titre « Écris-en un ou plusieurs. » et champ ouvert quand aucun poste n'est proposé ; « 3 postes au plus. » et les pastilles dès qu'il y en a). Garder l'écran « Complétons ton profil » (c'est une fonction de main, et le seul endroit où remplir ses expériences quand le CV est illisible), mais demander à la session Maquette une planche de téléphone qui le place dans la frise à 7 étapes, sur le modèle de OnboardingOrdinateurProfil.

**Q8. Ordinateur, lecture du CV : barre seule ou liste des étapes ?**
- Écran : Premiers pas de l'ordinateur pendant la lecture du CV (n° 11).
- Planche A : OnboardingOrdinateurLecture (2.12) : la carte du fichier avec « Lecture… », une barre de progression et « Tu peux continuer, on termine en fond. ».
- Décision B : docs/decisions/2026-11-17-1203-ecrans-de-chargement.md (Kevin, 17.11) : sur ordinateur, on peut continuer pendant la lecture, « avec le style seul » de la planche ChargementCV. L'app place donc dans la carte le titre manuscrit « Je lis ton CV, environ 20 secondes », la barre et les quatre étapes (Coordonnées, Expériences, Compétences, Langues). La carte est deux fois plus haute que la planche et pousse « Continuer » vers le bas.
- Différence : la planche du 2.12, plus récente, ne reprend pas la liste des étapes.
- Proposition : suivre la planche du 2.12 (carte compacte, barre seule) : on peut continuer pendant la lecture, la liste n'aide donc pas à attendre, et l'écran plein ChargementCV reste sur le téléphone, où l'on attend vraiment. La décision du 17.11 serait alors remplacée sur ce point.

## Téléphone

### 1. Lecture du CV en cours (390) · conforme
![Lecture du CV](maquette/2026-12-09/conformite/d0b-premiers-pas/pp-chargement.png)
- Logo, titre manuscrit sur deux lignes (bleu puis brun), barre, quatre étapes avec leur rond, la première en cours. Sombre conforme.
- La capture est prise au début de la lecture : la planche montre deux étapes faites et les compétences trouvées, un moment plus tard du même écran.

### 2. Postes, CV lu (390) · conforme
![Postes](maquette/2026-12-09/conformite/d0b-premiers-pas/pp-1.png)
- Frise à 7 étapes, « Étape 1 sur 7 », titre, « 3 postes au plus. », pastille « Depuis ton CV », trois pastilles cochées.
- La pastille « SRE » non cochée de la planche n'apparaît pas : le CV de la démo ne propose que trois postes (données). Avec trois postes cochés, « + Autre poste » est caché, comme le veut la décision du 1.12.

### 3. Postes, CV illisible (390) · question (Q7)
![Postes sans CV](maquette/2026-12-09/conformite/d0b-premiers-pas/pp-1sanscv.png)
- Pastille « Ton CV n'a pas pu être lu » conforme (orange, icône d'info).
- Sous-titre « 3 postes au plus. » au lieu de « Écris-en un ou plusieurs. ».
- Pastille « + Autre poste » au lieu du champ « Ex. DevOps, Développeur web » déjà ouvert.

### 4. Complétons ton profil, téléphone (390) · question (Q7)
![Complétons ton profil](maquette/2026-12-09/conformite/d0b-premiers-pas/pp-profil-tel.png)
- Écran dessiné seulement par une planche remplacée (OnboardingProfil). Frise « 1 sur 3 » propre à cet écran, « TON PARCOURS » en capitales (planche « Ton parcours »), sous-titre plus long, champs vides à libellé intérieur, barre du bas « Plus tard » / « Continuer » bleue (les questions ont un bouton noir).

### 5. Lieu (390) · conforme
![Lieu](maquette/2026-12-09/conformite/d0b-premiers-pas/pp-2.png)
- Champ « Ville ou région », pastilles cochées en bleu. La démo a VD et GE en lieux : « Toute la Suisse » est donc proposée non cochée (la planche montre un compte sans lieu).

### 6. Taux (390) · conforme
![Taux](maquette/2026-12-09/conformite/d0b-premiers-pas/pp-3.png)
- Sept pastilles sur trois lignes, « Dès 80 % » coché. Sombre conforme.

### 7. Suivi par un ORP (390) · conforme
![ORP](maquette/2026-12-09/conformite/d0b-premiers-pas/pp-4.png)
- Deux cartes « Oui » / « Non » avec leur phrase, « Continuer » éteint tant que rien n'est choisi.

### 8. Recherches par mois (390) · écarts mineurs
![Objectif](maquette/2026-12-09/conformite/d0b-premiers-pas/pp-5.png)
- Compteur « − 10 + » 7 px plus bas que la planche (marge au-dessus plus grande).

### 9. Langues (390) · conforme
![Langues](maquette/2026-12-09/conformite/d0b-premiers-pas/pp-6cv.png)
- Avec un CV lu (français maternel, allemand courant, anglais intermédiaire) : pastille « Depuis ton CV », les langues renseignées d'abord, « Italien · Non renseigné » en dernier, « + Ajouter une langue ». Identique à la planche.
- Sans CV lu, les quatre langues « Non renseigné » dans l'ordre habituel et sans pastille (capture [pp-6](maquette/2026-12-09/conformite/d0b-premiers-pas/pp-6.png)) : état non dessiné, cohérent avec la planche.

## Ordinateur

### 10. Étape 1, sans CV (1440) · écarts mineurs
![Étape 1](maquette/2026-12-09/conformite/d0b-premiers-pas/ppo-1.png)
- En-tête « Étape 1 sur 4 », « Premiers pas », titre avec « plus vivre. » manuscrit, zone de dépôt en pointillés, « Choisir un fichier », mention du CV privé, illustration.
- Les deux liens du bas (« Pas de CV à jour ? … » et « Continuer sans CV ») sont 13 px plus haut que sur la planche ; le titre est 4 px plus bas.

### 11. Étape 1, lecture du CV (1440) · question (Q8)
![Lecture](maquette/2026-12-09/conformite/d0b-premiers-pas/ppo-lecture.png)
- Carte du fichier avec « Lecture… » conforme, mais elle contient en plus le titre manuscrit et les quatre étapes de ChargementCV (décision du 17.11). « Continuer » descend d'autant.

### 12. Étape 1, CV lu (1440) · écarts mineurs
![CV lu](maquette/2026-12-09/conformite/d0b-premiers-pas/ppo-cv.png)
- « Lu : 3 postes, 14 compétences trouvés » au lieu de « Lu : 3 postes, 14 compétences, 1 lieu trouvés » : la lecture du CV ne renvoie pas de lieu, l'app ne peut pas le compter. Le reste est conforme (« Changer », illustration avec la coche).

### 13. Étape 1, connexion interrompue (1440) · conforme
![Coupure](maquette/2026-12-09/conformite/d0b-premiers-pas/ppo-coupure.png)
- « En pause » en orange, barre orange, « Ton CV est enregistré. La lecture reprend toute seule. », toast noir « Connexion interrompue. Nouvel essai dans … secondes. » avec « Réessayer ». Le nombre de secondes est un compte à rebours.

### 14. CV illisible, compléter le profil (1440) · à refaire
![Profil](maquette/2026-12-09/conformite/d0b-premiers-pas/ppo-profil.png)
- Même ordre : fichier illisible et « Essayer un autre fichier », Expériences, Langues, Coordonnées, « Retour », « Plus tard », « Continuer ».
- Champs : libellé au-dessus (« Tâches principales ») ou dans le champ vide, et un exemple gris sous chaque champ (« Ex. : Vendeuse, électricien… », « Ex. : Mars 2021 ») ; la planche met le libellé sur le cadre et un seul exemple, sous les tâches.
- Langues : liste de niveau sur toute la largeur ; la planche la cale à droite, étroite.
- À droite : encart « À quoi ça sert » (Expériences, Langues, Coordonnées) au lieu de l'illustration. Fonction de main absente de la planche, à garder tant que Kevin ne dit pas de la retirer.
- Sous-titre : « … Ces informations suffisent pour noter les offres et écrire tes lettres sans rien inventer. Seul ton nom est obligatoire. » au lieu de « jobA1 n'a pas pu lire ton CV. Seul ton nom est obligatoire. ».

### 15. Étape 2, critères (1440) · écarts mineurs
![Étape 2](maquette/2026-12-09/conformite/d0b-premiers-pas/ppo-etape2cv.png)
- Après lecture du CV : « Repris de ton CV. Modifie-les si besoin. », carte Postes / Lieu / Taux avec « Modifier » à contour, carte ORP, Langues, « Retour » et « Continuer ».
- Langues dans l'ordre fixe (français, allemand, italien, anglais) ; la planche met d'abord les langues renseignées (anglais avant italien), comme le téléphone (n° 9).
- Niveau « Courant (C1-C2) » au lieu de « Courant ».
- Interrupteur ORP plus petit que la planche.
- « Depuis ton CV » sur le taux : le CV de la démo donne un taux (données).
- Sans lecture du CV dans la même visite (capture [ppo-etape2](maquette/2026-12-09/conformite/d0b-premiers-pas/ppo-etape2.png)), l'app écrit « Tu pourras les changer plus tard dans Profil. » et n'affiche pas les langues : état non dessiné.

### 16. Étape 2, inscrit à l'ORP (1440) · écarts mineurs
![ORP oui](maquette/2026-12-09/conformite/d0b-premiers-pas/ppo-etape2-orp.png)
- Interrupteur allumé et ligne « Recherches à faire par mois » avec « − 10 + » dans la même carte, conformes.
- Interrupteur plus petit (comme le n° 15). Langues et sous-titre absents : capture sans lecture du CV (voir la méthode).

### 17. Étape 4, premières offres (1440) · conforme
![Premières offres](maquette/2026-12-09/conformite/d0b-premiers-pas/ppo-etape3.png)
- « Étape 4 sur 4 », « Tes premières offres », « 3 offres pour toi », trois lignes avec tuile, note, « Écarter » et « Garder » à contour, phrase du bas, « Retour » et « Voir mes offres ».
- « Les meilleures offres de la semaine. Garde ou écarte. » sans chiffre (validation de Kevin du 19.11, §72k) ; initiales sur tuile beige (docs/decisions/2026-12-04-initiales-tuile-beige.md) ; couleur de la note selon le score. Voulus.
