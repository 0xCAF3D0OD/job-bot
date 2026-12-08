# Conformité de l'Accueil (audit D0b, zone 4)

Suite de [conformite-preparer-d0b.md](conformite-preparer-d0b.md). Même format et même méthode : la planche la plus récente à gauche, l'app à droite, le clair en haut, le sombre en bas. Démo locale sur `main` au commit `38724af`.

Cette zone couvre `/aujourdhui`, téléphone et ordinateur, pour les planches que D0a n'a pas comparées (10 écrans, 20 planches avec les sombres) :
- les six planches marquées « à capturer » ou « à faire » dans [maquette-map.md](maquette-map.md) : AccueilJustificatif, AccueilNouveau, AujourdhuiOrdinateurNouveau, AccueilPremiereCandidature, AujourdhuiOrdinateurPremiereCandidature, BarreOrpEtats ;
- l'état « rien » d'AccueilV2 et d'AujourdhuiOrdinateurV2 (paquet accueil-preparer du 2.12 ; D0a n'a comparé que l'état « accueil ») ;
- AccueilCompteChange et AujourdhuiOrdinateurCompteChange (lot 3 du 2.12, bug 7).

Planches les plus récentes : le paquet « score sobre » du 1.12 (`docs/maquette/2026-12-01/score-sobre/`) pour les états justificatif, nouveau compte et première candidature ; le paquet du 2.12 (`docs/maquette/2026-12-02/`) pour l'état « rien » et le compte changé ; le paquet §71 du 18.11 pour BarreOrpEtats. Les planches de l'état « rien » sont les captures livrées avec le paquet (`accueil-preparer/captures/*_rien.png`).

Méthode propre à cette zone, en plus de celle de conformite.md :
- **Réponse `/api/today` modifiée dans le navigateur**, rien n'arrive dans la base. La démo est au 8 décembre : le mois ORP affiché est décembre, le mois en retard novembre (planches : novembre et octobre). Les écarts de dates et de nombres qui en viennent ne sont pas listés.
- **Justificatif en retard** (justificatif, « rien », première candidature) : `orp_due_month` 2026-11, échéance le 5 décembre. Pour rapprocher la liste « À faire » de la planche, la démo est aussi privée de son alerte à vérifier et de ses relances (`alerts_waiting`, `to_follow_up` à 0).
- **État « rien »** : rien de prêt, aucune offre gardée, et la liste `/api/offers` vidée (sinon « Trier 3 offres » reste). Sur téléphone, le rappel du haut est fermé avant la capture : la planche « rien » ne le dessine pas.
- **Nouveau compte** : premiers pas 1 et 2 faits, 3 à 5 à faire, résumé « 12 compétences · DevOps · Lausanne · Dès 80 % », aucune offre, mois à 0.
- **Première candidature notée** : `first_steps_finished` et `first_application` (Logitech, 12 nov.) inventés.
- **Compte changé** : `/api/auth/me` rend un compte « a » au chargement, puis « b » ; un message `connexion` est envoyé sur le canal `joba1-compte`, comme le ferait un autre onglet.
- **BarreOrpEtats** est une planche de composant. L'image de droite assemble la barre de l'Accueil du téléphone dans les quatre états (7, 10, 11 et 1 sur 10), carte « Objectif du mois atteint » fermée.

| # | Écran | Planche | Planche du | Taille | Classement |
|---|---|---|---|---|---|
| 1 | Rappel des justificatifs | AccueilJustificatif | 1.12 (score sobre) | 390 | écarts mineurs |
| 2 | Barre ORP, les états | BarreOrpEtats | 18.11 (§71) | 390 | écarts mineurs |
| 3 | Rien de prêt, rien à trier | AccueilV2, état rien | 2.12 (accueil-preparer) | 390 | conforme |
| 4 | Rien de prêt, rien à trier | AujourdhuiOrdinateurV2, état rien | 2.12 (accueil-preparer) | 1440 | écarts mineurs |
| 5 | Nouveau compte | AccueilNouveau | 1.12 (score sobre) | 390 | écarts mineurs |
| 6 | Nouveau compte | AujourdhuiOrdinateurNouveau | 1.12 (score sobre) | 1440 | écarts mineurs |
| 7 | Première candidature notée | AccueilPremiereCandidature | 1.12 (score sobre) | 390 | écarts mineurs |
| 8 | Première candidature notée | AujourdhuiOrdinateurPremiereCandidature | 1.12 (score sobre) | 1440 | conforme |
| 9 | Compte changé dans un autre onglet | AccueilCompteChange | 2.12 (lot 3) | 390 | conforme |
| 10 | Compte changé dans un autre onglet | AujourdhuiOrdinateurCompteChange | 2.12 (lot 3) | 1440 | conforme |

Total : 4 conformes, 6 avec écarts mineurs, aucun à refaire.

**États absents de la démo**, à ajouter sans les coder dans ce lot :
- Un justificatif en retard (`orp_due_month` d'un mois dont l'échéance est passée) : il manque déjà à l'état « accueil » comparé en D0a.
- Un rendez-vous ORP du jour (ligne « Préparer le rendez-vous ORP » des planches ordinateur).
- Un nouveau compte (premiers pas ouverts) et la carte « Première candidature notée ».

**Pas comparés, fil en pause** : AccueilAlerteCreee, AccueilReprendreAlerte et les six planches PremiersPas du paquet alerte-pile du 2.12. La pile d'alerte n'est pas dans le code (fil « alerte en pile » en pause) ; ces planches seront comparées quand il reprendra.

**Questions de maquette** (réponses groupées à la fin du lot)

| # | Écran | Planche A | Planche B | Ce qui diffère | Proposition |
|---|---|---|---|---|---|
| 1 | Barre ORP à 0 | AujourdhuiOrdinateurNouveau (1.12) : « 10 candidatures d'ici le 5 décembre » | BarreOrpEtats (18.11) : « Encore 3 d'ici le 5 décembre », même tournure à tous les nombres, comme l'app (« Encore 10 d'ici le 5 janvier ») | La planche du nouveau compte nomme les candidatures et retire « Encore » quand rien n'est fait. | « 10 candidatures d'ici le 5 … » quand le mois est à 0, « Encore N d'ici … » ensuite : la planche la plus récente pour 0, la planche du composant pour le reste. |

## Accueil du téléphone

### 1. Rappel des justificatifs (390) · écarts mineurs
![Rappel des justificatifs](maquette/2026-12-08/conformite/d0b-accueil/justificatif-tel.png)
- Même rappel (icône, « Justificatifs de … à remettre », « Échéance passée le 5 … », « Exporter », ×), même accroche « 1 justificatif en retard, puis 2 candidatures », même « À faire ».
- **Place du rappel** : la planche le pose en haut de l'écran, 8 px sous le bord, par-dessus le logo et le haut de l'illustration ; l'app le pose 165 px plus bas, où il cache l'accroche entière et le début de la phrase.
- « Remettre les justificatifs de novembre » passe sur deux lignes (planche : « d'octobre » tient sur une) : c'est le mois de la démo.

### 2. Barre ORP, les états (390) · écarts mineurs
![Barre ORP, les états](maquette/2026-12-08/conformite/d0b-accueil/barre-orp-tel.png)
- Mêmes quatre états : barre bleue en cours, barre pleine verte et « Objectif atteint » à 10 sur 10, « en retard » après la phrase quand le rythme ne suit pas.
- **Objectif dépassé** : l'app écrit « Objectif atteint » à 11 sur 10 (planche : « Objectif atteint, 1 de plus »). Le commentaire d'OrpBar.vue suit encore le lot du 11.11, d'avant la planche.
- L'Accueil ajoute « · dans les temps » et la ligne « Cette semaine » à la barre (la planche les dessine sur AccueilV2) ; la planche de composant montre la barre seule sur une carte blanche.

### 3. Rien de prêt, rien à trier (390) · conforme
![Rien de prêt](maquette/2026-12-08/conformite/d0b-accueil/rien-tel.png)
- Même écran : « Remettre les justificatifs », puis « Préparer N candidatures · Choisis tes offres dans Candidatures », sans ligne « Trier », la carte ORP juste après.
- « Préparer 1 candidature » au lieu de 2 : le rythme du jour de la démo.

### 5. Nouveau compte (390) · écarts mineurs
![Nouveau compte](maquette/2026-12-08/conformite/d0b-accueil/nouveau-tel.png)
- Même écran : « Bienvenue, tes offres arrivent bientôt », « Premiers pas · 2 sur 5 », lignes faites avec « Fait », étape 3 « Créer ta première alerte · jobup : 2 minutes », étapes 4 et 5 grisées.
- « Créer mon alerte » prend toute la largeur (planche : largeur de son texte, aligné sur le titre de l'étape).
- × à côté de « 2 sur 5 » pour masquer les premiers pas (fonction de main, gardée ; les planches ne le dessinent pas).
- La carte « Premiers pas » commence 20 px plus bas que sur la planche.

### 7. Première candidature notée (390) · écarts mineurs
![Première candidature notée](maquette/2026-12-08/conformite/d0b-accueil/premiere-tel.png)
- Même carte au-dessus de la barre du bas : logo, « Première candidature notée », « Logitech · 12 nov. », dix segments (bleu, pêche, gris), « Compte pour ton mois ORP : 6 sur 10 », « Voir », ×.
- Le rappel des justificatifs s'affiche aussi et cache l'accroche (même écart qu'au n° 1 ; la planche ne dessine pas le rappel dans cet état).

### 9. Compte changé dans un autre onglet (390) · conforme
![Compte changé](maquette/2026-12-08/conformite/d0b-accueil/compte-tel.png)
- Même barre noire au-dessus des onglets : « Ton compte a changé dans un autre onglet. » et « Recharger ».
- L'Accueil derrière est l'état standard de la démo (titre « 2 candidatures à envoyer. ») ; la planche le pose sur l'état justificatif.

## Aujourd'hui sur ordinateur

### 4. Rien de prêt, rien à trier (1440) · écarts mineurs
![Rien de prêt](maquette/2026-12-08/conformite/d0b-accueil/rien-ordi.png)
- Même écran : « Préparer N candidatures · Choisis tes offres dans Candidatures » avec « Choisir », le bloc « offres à trier » de la colonne de droite disparu.
- L'accroche tient sur deux lignes (planche : trois, « 1 justificatif en / retard, / puis 2 candidatures », colonne de texte plus étroite).
- Pas de rendez-vous ORP ni de relance dans la démo : la page s'arrête après deux lignes, et le pied de page (Protection des données, Conditions d'utilisation…) remonte dans l'écran.

### 6. Nouveau compte (1440) · écarts mineurs
![Nouveau compte](maquette/2026-12-08/conformite/d0b-accueil/nouveau-ordi.png)
- Même écran : accroche, « Premiers pas · 2 sur 5 » en cartes séparées, « Créer mon alerte » à droite de l'étape 3, colonne de droite ORP à 0 sur 10 et « Rien à trier pour l'instant » en pointillé.
- Barre ORP : « Encore 10 d'ici le 5 janvier » (planche : « 10 candidatures d'ici le 5 décembre ») ; question 1.
- × à côté de « 2 sur 5 » (fonction de main, gardée).

### 8. Première candidature notée (1440) · conforme
![Première candidature notée](maquette/2026-12-08/conformite/d0b-accueil/premiere-ordi.png)
- Même carte en bas à droite, sur la colonne de l'éventail, 400 px de large.
- Le message « Dans la démo, rien n'est enregistré. » en bas à gauche vient de la démo.

### 10. Compte changé dans un autre onglet (1440) · conforme
![Compte changé](maquette/2026-12-08/conformite/d0b-accueil/compte-ordi.png)
- Même barre centrée en bas de l'écran, noire en clair et blanche en sombre, avec « Recharger ».
- Même remarque qu'au n° 9 sur l'état de la page derrière.

## Fin de D0b

Les quatre zones de D0b sont faites : [Candidatures](conformite-candidatures-d0b.md), [Candidatures, planches du 2.12](conformite-candidatures-d0b-2.md), [Préparer](conformite-preparer-d0b.md) et l'Accueil. Les questions de maquette des quatre rapports attendent la réponse groupée de Kevin.
