# Conformité de Tes droits (audit D0b, zone 12)

Suite de conformite-assistant-d0b.md (PR #1123). Même format et même méthode : la planche la plus récente à gauche, l'app à droite, le clair en haut, le sombre en bas. Démo locale sur `main` au commit `202d780`.

11 écrans, 22 planches du paquet §72m (19.11, planches_72l_72q) : Droits, DroitsVacances, DroitsFormation, DroitsGain, DroitsFrais, DroitsMaladie, DroitsOpposition, DroitsSituation, DroitsExport, AssistantDroits et DroitsOrdinateur, chacune avec sa version sombre. Aucun paquet plus récent ne les remplace.

Méthode propre à cette zone :
- Les pages de détail sont ouvertes par leur adresse (`/compte/droits/<sujet>`), la feuille d'export par l'icône de téléchargement.
- Sur ordinateur, la page est capturée en entier ; le détail Vacances s'ouvre dans l'îlot à droite (décision du 19.11, 13 h 07, sans planche) et il est comparé à la page DroitsOrdinateur.
- Les chiffres de la démo (5 jours de vacances acquis, 6 recherches sur 10, rendez-vous du 15 décembre) ne sont pas des écarts.
- AssistantDroits (réponse de l'Assistant sur les droits) n'est pas comparée : elle demande une réponse de l'IA, absente de la démo.

Écarts voulus, communs à tous les écrans, qui ne comptent pas :
- Lignes des listes en carte plus hautes (padding 12 px 4px, carte 0 12px) : règle de la flèche à 16 px (19.11), qui prime sur les planches.
- Sous-titre de Maladie « Jusqu'à 30 jours, avec un certificat » et date « vérifié le 19 nov. 2026 » ou « 19.11.2026 » selon la source : textes de docs/droits/regles.md, qui fait foi pour le contenu juridique (décision Tes droits du 19.11).

| # | Écran | Planche | Taille | Classement |
|---|---|---|---|---|
| 1 | Tes droits | Droits | 390 | écarts mineurs |
| 2 | Vacances | DroitsVacances | 390 | écarts mineurs |
| 3 | Formation payée | DroitsFormation | 390 | écarts mineurs |
| 4 | Gain intermédiaire | DroitsGain | 390 | écarts mineurs |
| 5 | Frais de déplacement | DroitsFrais | 390 | écarts mineurs |
| 6 | Maladie | DroitsMaladie | 390 | écarts mineurs |
| 7 | Faire opposition | DroitsOpposition | 390 | écarts mineurs |
| 8 | Ta situation | DroitsSituation | 390 | écarts mineurs |
| 9 | Exporter tes droits | DroitsExport | 390 | écarts mineurs |
| 10 | Tes droits | DroitsOrdinateur | 1440 | écarts mineurs |
| 11 | Vacances (îlot) | DroitsOrdinateur + décision 19.11 | 1440 | conforme |
| – | Réponse sur les droits | AssistantDroits | 390 | non comparée (IA) |

Total : 1 conforme, 10 avec écarts mineurs, 0 à refaire, 0 question. 1 planche non comparée.

Écart commun aux pages de détail (n° 2 à 7) : le grand titre (« Payée », « 30 jours »…) est un peu plus grand que sur la planche (environ 40 px au lieu de 36), et l'espace entre le sous-titre et « Comment ça marche » est plus grand d'environ 8 px.

## Téléphone

### 1. Tes droits (390) · écarts mineurs
![Tes droits](maquette/2026-12-09/conformite/d0b-droits/dr-page.png)
- En-tête avec flèche et téléchargement, carte des jours avec barre, Montant et Fin estimée, lien « Ta situation », listes « Ce que tu peux avoir » et « Ce que tu dois faire », champ « Pose ta question » en bas : conforme, clair et sombre.
- Carte du haut plus haute (environ 16 px) : plus d'espace entre la barre et Montant, et autour de « Ta situation ».

### 2. Vacances (390) · écarts mineurs
![Vacances](maquette/2026-12-09/conformite/d0b-droits/dr-vacances.png)
- « 5 jours acquis / Complète Ta situation pour le solde exact » au lieu de « 10 jours disponibles maintenant » : voulu, les jours pris ne sont pas remplis (décision du 19.11, 14 h 02).
- Barre du bas « Une question » à contour, « Annoncer mes vacances » plein : conforme. Écart commun du titre.

### 3. Formation payée (390) · écarts mineurs
![Formation payée](maquette/2026-12-09/conformite/d0b-droits/dr-formation.png)
- Contenu et boutons conformes. Écart commun du titre.

### 4. Gain intermédiaire (390) · écarts mineurs
![Gain intermédiaire](maquette/2026-12-09/conformite/d0b-droits/dr-gain.png)
- « Déclarer un gain » s'affiche en lien texte bleu au lieu du bouton plein : c'est un lien vers Job-Room (formulaire IPA, décision du 19.11), et le style du bouton plein ne s'applique pas au lien. À corriger : même bouton plein que les autres pages.
- Troisième ligne « Sur le formulaire IPA, avec l'attestation de gain intermédiaire, à ta caisse » sur deux lignes : texte de docs/droits (voulu). Écart commun du titre.

### 5. Frais de déplacement (390) · écarts mineurs
![Frais de déplacement](maquette/2026-12-09/conformite/d0b-droits/dr-frais.png)
- « Ajouter un justificatif » absent : la fonction attend le feu vert de Kevin (docs/decisions/a-appliquer.md, ligne du 19.11). « Une question » reste seul à gauche.
- Écart commun du titre.

### 6. Maladie (390) · écarts mineurs
![Maladie](maquette/2026-12-09/conformite/d0b-droits/dr-maladie.png)
- Contenu et boutons conformes. Écart commun du titre.

### 7. Faire opposition (390) · écarts mineurs
![Faire opposition](maquette/2026-12-09/conformite/d0b-droits/dr-opposition.png)
- Contenu et boutons conformes. Écart commun du titre.

### 8. Ta situation (390) · écarts mineurs
![Ta situation](maquette/2026-12-09/conformite/d0b-droits/dr-situation.png)
- Pastille « Gardé dans ton compte · jamais envoyé à l'IA », choix en pastilles, champs à étiquette flottante, « Enregistrer » plein : conforme.
- Date d'inscription : champ date du navigateur (« 04/01/2026 » avec l'icône calendrier) au lieu de « 3 novembre 2026 » écrit en toutes lettres.
- « Jours de vacances déjà pris · facultatif » : texte d'attente dans le champ au lieu de l'étiquette flottante, et l'aide « Depuis ton inscription » manque.
- Aide « La date exacte est sur la décision de ta caisse » sous la date : voulu (décision du 19.11).

### 9. Exporter tes droits (390) · écarts mineurs
![Exporter tes droits](maquette/2026-12-09/conformite/d0b-droits/dr-export.png)
- Titre, croix ronde, trois cases, « Masquer les montants », pastille verte « Créé sur ton appareil · jamais envoyé », « Exporter en PDF » plein : conforme.
- Fond de la feuille blanc en clair au lieu du beige de la planche ; sombre conforme.

## Ordinateur

### 10. Tes droits (1440) · écarts mineurs
![Tes droits ordinateur](maquette/2026-12-09/conformite/d0b-droits/dro-page.png)
- Deux colonnes, « Mon profil » en retour, « Exporter en PDF » à contour, colonnes « Ce que tu peux avoir » et « Ce que tu dois faire », opposition, question, source, bouton « Assistant » flottant : conforme.
- Ligne « Ta situation » en plus dans la carte du haut : elle vient de la planche du téléphone ; la planche ordinateur ne la dessine pas et ne dit pas où ouvrir Ta situation. Garder (fonction de main).
- Pied de page avec les liens légaux : voulu (liens légaux sur ordinateur, 2.12).
- Carte du haut et lignes un peu plus hautes, comme sur le téléphone.

### 11. Vacances dans l'îlot (1440) · conforme
![Vacances ordinateur](maquette/2026-12-09/conformite/d0b-droits/dro-vacances.png)
- Le détail s'ouvre dans l'îlot à droite, la page reste derrière, voilée (décision du 19.11, 13 h 07, sans planche). Contenu et barre d'actions identiques au téléphone, clair et sombre.
