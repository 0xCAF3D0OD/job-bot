# Conformité de l'Assistant (audit D0b, zone 11)

Suite de conformite-notifications-d0b.md (PR #1122). Même format et même méthode : la planche la plus récente à gauche, l'app à droite, le clair en haut, le sombre en bas. Démo locale sur `main` au commit `202d780`.

4 écrans, 6 planches : Assistant et AssistantSombre (§72m, 19.11), AssistantDictee et AssistantDicteeSombre (2.12) pour le téléphone ; AssistantOrdinateur (paquet score-sobre du 1.12) et AssistantOrdinateurDictee (2.12) pour l'ordinateur, sans planche sombre (le LISEZMOI du lot 2 le note). L'Assistant dans Tes droits (AssistantDroits) est comparé avec Tes droits.

Méthode propre à cette zone :
- `/api/assistant/status` répond « disponible » (la démo n'a pas de clé IA, l'Assistant y est caché).
- La dictée est simulée par un objet `SpeechRecognition` vide (le navigateur de capture n'en a pas) ; « micro » touché une fois pour afficher l'accord avant la première dictée.
- Sur ordinateur, le panneau est ouvert par le bouton « Assistant » d'Aujourd'hui.
- Les chiffres et suggestions viennent de la démo (Camille, 3 offres, 3 relances) : les différences de données ne sont pas des écarts.

| # | Écran | Planche | Planche du | Taille | Classement |
|---|---|---|---|---|---|
| 1 | Assistant | Assistant | 19.11 (§72m) | 390 | écarts mineurs |
| 2 | Accord avant la dictée | AssistantDictee | 2.12 | 390 | écarts mineurs |
| 3 | Assistant (panneau) | AssistantOrdinateur | 1.12 | 1440 | question (Q9) |
| 4 | Accord avant la dictée | AssistantOrdinateurDictee | 2.12 | 1440 | écarts mineurs |

Total : 0 conforme, 3 avec écarts mineurs, 0 à refaire, 1 question (Q9).

## Question de maquette

**Q9. Ordinateur : par quoi s'ouvre le panneau de l'Assistant ?**
- Écran : panneau Assistant sur ordinateur, avant la première question (n° 3).
- Planche A : AssistantOrdinateur (1.12) : le panneau s'ouvre comme la page du téléphone, sur la bulle « Bonjour Kevin. 6 nouvelles offres t'attendent et 22 relances sont en retard. On commence par quoi ? » et les pastilles d'action (« Écrire la lettre pour Alpstack », « Préparer les relances », « Préparer mon rendez-vous ORP »). En-tête : « Nouvelle » en lien bleu et une croix ronde à contour.
- Règle B : l'app applique la règle des illustrations (docs/design/regles.md, état vide) : illustration, phrase « Pose une question sur tes offres, candidatures ou justificatifs ORP. Il propose, tu confirmes. » et quatre questions génériques (« Que faire aujourd'hui ? », « Qui relancer cette semaine ? », …). La bulle de bienvenue n'existe que sur la page du téléphone. En-tête sans « Nouvelle », croix simple.
- Différence : deux débuts différents selon l'appareil ; la planche les rend identiques.
- Proposition : suivre la planche, la même bulle et les mêmes pastilles d'action que sur le téléphone, avec « Nouvelle » et la croix ronde ; garder l'illustration et les questions génériques seulement quand il n'y a rien à proposer (aucune offre ni relance).

## Téléphone

### 1. Assistant (390) · écarts mineurs
![Assistant](maquette/2026-12-09/conformite/d0b-assistant/as-1.png)
- Titre avec le logo, crayon « Nouvelle discussion », bulle de bienvenue avec la mascotte, pastilles à contour alignées à droite, zone de saisie avec « + », micro et envoi, phrase « L'Assistant peut se tromper… », barre du bas avec l'onglet Assistant actif. Sombre conforme.
- Texte d'attente du champ « Demande quelque chose… » au lieu de « Demander à l'Assistant ».
- Crayon et mascotte plus petits (environ 14 et 22 px au lieu de 20 et 30 px).
- Pastille de lettre : « Préparer la lettre pour … » avec une flèche, sur deux lignes avec un nom long, au lieu de « Écrire la lettre pour … » sans flèche.
- Bord de la zone de saisie : contour net (règle Champ) au lieu de l'ombre douce de la planche.
- « Préparer mon rendez-vous ORP » absent : la démo n'a pas de rendez-vous ORP (données). La pastille « Mes droits au chômage » de la planche a une hauteur anormale (défaut de la planche) ; l'app a la hauteur normale.

### 2. Accord avant la dictée (390) · écarts mineurs
![Dictée](maquette/2026-12-09/conformite/d0b-assistant/as-dictee.png)
- Encart doux beige dans la zone de saisie, icône micro, texte exact, « Annuler » à contour puis « Dicter » plein, arrondis : conforme.
- La zone de saisie prend le contour bleu du focus (le micro vient d'être touché). Mêmes écarts que le n° 1 autour.

## Ordinateur

### 3. Assistant, panneau (1440) · question (Q9)
![Assistant ordinateur](maquette/2026-12-09/conformite/d0b-assistant/ao-1.png)
- Panneau à droite sur toute la hauteur sous la barre du haut, Aujourd'hui figé derrière : conforme.
- Début du panneau, en-tête : voir Q9.
- La planche montre aussi une conversation en cours (message bleu, réponse, carte « Lettre de motivation · Relire ›», fichier joint) : non comparée, la démo n'a pas de clé IA pour produire une réponse.

### 4. Accord avant la dictée (1440) · écarts mineurs
![Dictée ordinateur](maquette/2026-12-09/conformite/d0b-assistant/ao-dictee.png)
- Encart de dictée dans la zone de saisie, mêmes textes et boutons que le téléphone : conforme.
- Derrière, le début du panneau suit Q9.
