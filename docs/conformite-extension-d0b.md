# Conformité de l'extension (audit D0b, zone 13)

Suite de conformite-droits-d0b.md (PR #1124). Même format : la planche à gauche, l'app à droite, le clair en haut, le sombre en bas.

10 états de la fenêtre de l'extension, 20 planches : ExtNonConnecte, ExtAutreSite, ExtAnnonce, ExtAlerte, ExtAlerteCodeSecours, ExtJobRoom et ExtJobRoomFin (paquet du 1.12 au soir, docs/maquette/2026-12-01/soir), ExtAlerteCodeAttente, ExtAlerteCodeColle et ExtAlerteTerminee (§71, 18.11), chacune avec sa version sombre.

Méthode propre à cette zone :
- L'extension n'est pas l'app web : la fenêtre (dossier extension/) est ouverte telle quelle dans Chromium, à sa taille réelle de 360 × 480 px, avec un faux `chrome.*` copié du banc de test frontend/src/extensionPopup.test.ts (mêmes données que les tests : onglet, réponses de la plateforme, état de l'alerte suivie). Les formats 390 et 1440 ne s'appliquent pas.
- Le sombre suit le navigateur (`prefers-color-scheme`) ; la planche est recadrée à la fenêtre (360 × 480).
- Les données des tests (Lausanne, Octobre, Beta SA, 3 recherches) ne sont pas des écarts.

| # | État | Planche | Classement |
|---|---|---|---|
| 1 | Non connectée | ExtNonConnecte | écart mineur |
| 2 | Rien à faire sur cette page | ExtAutreSite | conforme |
| 3 | Envoyer une annonce | ExtAnnonce | écart mineur |
| 4 | Alerte jobup, formulaire rempli | ExtAlerte | conforme |
| 5 | Alerte jobup, code en attente | ExtAlerteCodeAttente | conforme |
| 6 | Alerte jobup, code collé | ExtAlerteCodeColle | conforme |
| 7 | Alerte jobup, code à coller soi-même | ExtAlerteCodeSecours | conforme |
| 8 | Alerte jobup créée | ExtAlerteTerminee | conforme |
| 9 | Job-Room, recherche remplie | ExtJobRoom | conforme |
| 10 | Job-Room, toutes remplies | ExtJobRoomFin | conforme |

Total : 8 conformes, 2 avec écarts mineurs, 0 à refaire, 0 question.

États de la fenêtre sans planche à jour, non comparés : alerte jobs.ch et LinkedIn (« Adresse jobA1 remplie », section `alerte`), Gmail, réglages (roue dentée), formulaire de candidature d'un employeur, codes reçus. Leurs planches du 6 et du 8.11 sont remplacées par le paquet du 1.12 pour jobup ; rien n'est demandé tant que Kevin ne veut pas les redessiner.

## 1. Non connectée · écart mineur
![Non connectée](maquette/2026-12-09/conformite/d0b-extension/ext-nonconnecte.png)
- En-tête, mascotte, titre, trois coches vertes, « Se connecter à jobA1 » plein, « Comment ça marche » en lien : conforme, clair et sombre.
- Mascotte et titre environ 6 px plus bas que sur la planche ; les coches sont un peu plus serrées.

## 2. Rien à faire sur cette page · conforme
![Autre site](maquette/2026-12-09/conformite/d0b-extension/ext-autresite.png)

## 3. Envoyer une annonce · écart mineur
![Annonce](maquette/2026-12-09/conformite/d0b-extension/ext-annonce.png)
- Pastille du site, carte « Annonce sur cette page », trait, phrase, « Envoyer à jobA1 » plein en bas : conforme.
- Carte environ 10 px plus haute : titre « DevOps Engineer » un peu plus grand (environ 18 px au lieu de 17) et marges intérieures plus grandes.

## 4. Alerte jobup, formulaire rempli · conforme
![Alerte](maquette/2026-12-09/conformite/d0b-extension/ext-alerte.png)
- Liste en 4 étapes, étape 2 en cours, lien « Copier l'adresse jobA1 » : conforme. « Lausanne » au lieu de « Toute la Suisse » : données du test.

## 5. Code en attente · conforme
![Code en attente](maquette/2026-12-09/conformite/d0b-extension/ext-codeattente.png)
- Le cercle d'attente est figé par la capture (animations coupées).

## 6. Code collé · conforme
![Code collé](maquette/2026-12-09/conformite/d0b-extension/ext-codecolle.png)
- « Adresse jobA1 » sous « Formulaire rempli » : l'état du test n'a pas de recherche gardée (données).

## 7. Code à coller soi-même · conforme
![Code de secours](maquette/2026-12-09/conformite/d0b-extension/ext-codesecours.png)

## 8. Alerte créée · conforme
![Alerte créée](maquette/2026-12-09/conformite/d0b-extension/ext-terminee.png)

## 9. Job-Room, recherche remplie · conforme
![Job-Room](maquette/2026-12-09/conformite/d0b-extension/ext-jobroom.png)
- Mois, rapport, barre, « 1 remplie · Voir », ligne en cours surlignée avec le filet bleu, « Remplir la suivante · … » plein : conforme.
- « Vérifie puis clique « Sauvegarder » sur Job-Room » au lieu de « Enregistrer » : voulu, c'est le libellé réel de Job-Room (règle Extension Job-Room du 1.12).

## 10. Job-Room, toutes remplies · conforme
![Job-Room fin](maquette/2026-12-09/conformite/d0b-extension/ext-jobroomfin.png)
- « Il reste à sauvegarder et envoyer dans Job-Room. » au lieu de « Il reste à envoyer le formulaire dans Job-Room. » : voulu (même règle du 1.12).
