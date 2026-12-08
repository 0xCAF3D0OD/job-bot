# Conformité de Préparer ma candidature (audit D0b, zone 3)

Suite de [conformite-candidatures-d0b.md](conformite-candidatures-d0b.md) et [conformite-candidatures-d0b-2.md](conformite-candidatures-d0b-2.md). Même format et même méthode : la planche la plus récente à gauche, l'app à droite, le clair en haut, le sombre en bas. Démo locale sur `main` au commit `38724af`.

Cette zone couvre la page `/candidatures/offres/:id/preparer` (22 planches et leurs versions sombres) :
- les 19 planches marquées « à faire » dans [maquette-map.md](maquette-map.md) ;
- `PreparerOrdinateurCoordonnees`, `PreparerRendezVous` et `PreparerRendezVousQuestion`.

Planches les plus récentes :
- pour l'ordinateur, le paquet « score sobre » du 1.12 (`docs/maquette/2026-12-01/score-sobre/`) ;
- pour le téléphone, le paquet §71 du 18.11.

Méthode propre à cette zone, en plus de celle de conformite.md :
- **Offres de la démo.** L'offre 63 (Senior Platform Engineer, lettre et CV prêts) sert pour les états prêts. L'offre 69 (sans lettre) sert pour l'écriture et ses échecs.
- **Lettre en cours d'écriture.** La requête d'écriture est retenue dans le navigateur et ne répond jamais.
- **Échec de la lettre ou du CV.** Elle répond par une erreur 500. Le bandeau rouge montre alors le texte simulé « Erreur simulée. ».
- **Tes coordonnées.** Les coordonnées de la démo sont vidées dans le navigateur, puis on lance « Générer la lettre ».
- **Relecture.** La démo n'a pas de relecture : les sept critères sont ajoutés dans le navigateur, avec les libellés de la planche.
- **Candidature envoyée et C'est fait !** « J'ai déjà postulé » reçoit une réponse inventée (rien n'arrive dans la base). Le mois ORP est à 7 sur 10 pour la candidature envoyée, à 10 sur 10 pour C'est fait !. Ces trois planches n'ont pas de version sombre : la planche claire est répétée en bas de l'image.

| # | Écran | Planche | Planche du | Taille | Classement |
|---|---|---|---|---|---|
| 1 | Lettre prête | PreparerOrdinateur | 1.12 (score sobre) | 1440 | écarts mineurs |
| 2 | Lettre en cours d'écriture | PreparerOrdinateurGeneration | 1.12 (score sobre) | 1440 | écarts mineurs |
| 3 | La lettre n'a pas pu être écrite | PreparerOrdinateurLettreVide | 1.12 (score sobre) | 1440 | écarts mineurs |
| 4 | Tes coordonnées | PreparerOrdinateurCoordonnees | 1.12 (score sobre) | 1440 | écarts mineurs |
| 5 | Relecture | PreparerOrdinateurRelecture | 1.12 (score sobre) | 1440 | conforme |
| 6 | Le CV adapté n'a pas pu être préparé | PreparerOrdinateurCV | 1.12 (score sobre) | 1440 | écarts mineurs |
| 7 | CV prêt | PreparerOrdinateurCVPret | 1.12 (score sobre) | 1440 | écarts mineurs |
| 8 | Adapté pour cette offre | PreparerOrdinateurCVChangements | 1.12 (score sobre) | 1440 | conforme |
| 9 | Voir les changements | PreparerOrdinateurCVChangementsVus | 1.12 (score sobre) | 1440 | conforme |
| 10 | Chercher dans le CV | PreparerOrdinateurCVRecherche | 1.12 (score sobre) | 1440 | conforme |
| 11 | Postuler | PreparerOrdinateurPostuler | 1.12 (score sobre) | 1440 | écarts mineurs |
| 12 | Candidature envoyée | CandidatureEnvoyeeOrdinateur | 18.11 (§71) | 1440 | écarts mineurs |
| 13 | C'est fait ! | ObjectifAtteintOrdinateur | 18.11 (§71) | 1440 | écarts mineurs |
| 14 | Ma candidature, lettre | MaCandidatureV2 | 18.11 (§71) | 390 | écarts mineurs |
| 15 | Mise en page et langue | PreparerMiseEnPage | 1.12 (score sobre) | 390 | écarts mineurs |
| 16 | Écriture de la lettre | ChargementLettre | 18.11 (§71) | 390 | écarts mineurs |
| 17 | Ma candidature, CV | MaCandidatureCV | 18.11 (§71) | 390 | conforme |
| 18 | Un changement du CV | MaCandidatureCVPourquoi | 18.11 (§71) | 390 | conforme |
| 19 | Chercher dans le CV | MaCandidatureCVRecherche | 18.11 (§71) | 390 | conforme |
| 20 | Préparer le rendez-vous | PreparerRendezVous | 18.11 (§72) | 390 | conforme |
| 21 | Préparer le rendez-vous, ajouter une question | PreparerRendezVousQuestion | 18.11 (§72) | 390 | conforme |
| 22 | C'est fait ! | ObjectifAtteint | 18.11 (§71) | 390 | écarts mineurs |

Total : 9 conformes, 13 avec écarts mineurs, aucun à refaire.

**États absents de la démo**, à ajouter sans les coder dans ce lot :
- Une relecture avec un point « à renforcer » : la ligne « Relecture » de « Ta candidature » n'apparaît qu'avec une relecture.
- Les passages surlignés « Repris de l'annonce · n points » dans la lettre.
- Un changement du CV avec sa raison : la ligne « Pourquoi », et les mots de l'annonce surlignés. Les changements de la démo n'ont pas de raison (`reasons` vide).
- Une preuve ORP reçue par e-mail : la ligne « Preuve pour l'ORP gardée » de la candidature envoyée.

**Questions de maquette** (réponses groupées à la fin du lot)

Les trois premières viennent du paquet « score sobre » du 1.12. D'après son LISEZMOI, il ne change que la note, mais ses planches de Préparer ont aussi changé ce qui suit par rapport au 14.11 (`docs/maquette/2026-11-14/`). L'app suit le 14.11.

1. **Étapes Lettre, CV, Postuler (ordinateur).**
   - Planche A, PreparerOrdinateur et suivantes (14.11) : « 1. Lettre · 2. CV · 3. Postuler » en sélecteur à droite, à côté de la note.
   - Planche B, les mêmes (1.12) : des onglets en dossier sous le titre, à gauche, avec une pastille numérotée ou cochée.
   - Ce qui diffère : la place et la forme des étapes, d'où une en-tête différente.
   - Proposition : les onglets en dossier du 1.12, comme sur le téléphone (MaCandidatureV2) et dans Candidatures.
2. **Langue de la lettre et du CV.**
   - Planche A, PreparerOrdinateur, PreparerOrdinateurCVPret et PreparerMiseEnPage (14.11) : trois boutons (FR · DE · EN, ou Français · Deutsch · English dans la feuille).
   - Planche B, les mêmes (1.12) : un menu « Français ⌄ », et une ligne « Langue de la lettre · Français › » dans la feuille.
   - Ce qui diffère : le sélecteur ouvert ou le menu.
   - Proposition : le menu du 1.12, qui reste lisible avec les 7 langues de l'app.
3. **Titres des cartes de Postuler (ordinateur).**
   - Planche A, PreparerOrdinateurPostuler (14.11) : « OÙ POSTULER », « ENTREPRISE », « APRÈS L'ENVOI » en petites capitales grises.
   - Planche B, la même (1.12) : « Où postuler », « Entreprise », « Après l'envoi » en minuscules.
   - Ce qui diffère : la casse des titres.
   - Proposition : les minuscules du 1.12, comme les autres cartes de la page.
4. **CV adapté pendant l'écriture de la lettre.**
   - Planche A, PreparerOrdinateurGeneration (1.12) et ChargementLettre (18.11) : le CV se prépare en même temps que la lettre (« Le CV adapté se prépare en même temps », étape « CV adapté »).
   - Planche B : l'app (main). Le CV ne se prépare qu'à l'étape 2 (« À préparer à l'étape 2 »), sans étape « CV adapté » sur le téléphone.
   - Ce qui diffère : le moment où le CV adapté est lancé. C'est un comportement, pas seulement un dessin.
   - Proposition : à trancher avant de coder. Si le CV doit partir avec la lettre, l'annonce suivra en cinq lignes (appel à l'IA en plus, compté dans la formule).

## Lettre (ordinateur)

### 1. Lettre prête (1440) · écarts mineurs
![Lettre prête](maquette/2026-12-08/conformite/d0b-preparer/ordi.png)
- Même page : « ‹ Retour à l'offre », initiales, titre et entreprise, note, la lettre au centre, puis « Mise en page » et « Ta candidature » à droite, « J'ai relu, continuer ».
- Étapes en sélecteur à droite (question 1), langue en trois boutons (question 2).
- Pas de ligne « Relecture » ni de passages surlignés (états absents de la démo).
- Pas d'icône de micro dans « Demander une modification de la lettre ». Le bouton d'envoi est gris tant que le champ est vide (planche : bleu).
- Initiales en tuile beige (décision du 4.12 ; planche : tuile noire).

### 2. Lettre en cours d'écriture (1440) · écarts mineurs
![Lettre en cours d'écriture](maquette/2026-12-08/conformite/d0b-preparer/ordi-ecriture.png)
- Même bandeau bleu « J'écris ta lettre… environ 20 secondes », mêmes puces grisées, même bouton « J'ai relu, continuer » inactif.
- À droite du bandeau, « Le CV adapté se prépare en même temps » manque. Dans « Ta candidature », le CV dit « À préparer à l'étape 2 » avec une flèche, au lieu de « En préparation » avec la roue (question 4).
- La lettre reste en lignes grises : la planche montre le début du texte déjà écrit. C'est un état plus avancé.

### 3. La lettre n'a pas pu être écrite (1440) · écarts mineurs
![La lettre n'a pas pu être écrite](maquette/2026-12-08/conformite/d0b-preparer/ordi-lettre-echec.png)
- Même carte au milieu de la lettre vide, avec « La lettre n'a pas pu être écrite » et « Réessayer ».
- Texte différent. App : « L'écriture a été interrompue. Rien n'est perdu : jobA1 reprend avec ton CV et l'annonce. », suivi du lien « Ce qui part à l'IA › ». Planche : « La connexion a coupé. Rien n'est perdu. ».
- L'erreur apparaît deux fois : un bandeau rouge au-dessus de la lettre redit le message du serveur (ici le texte simulé).
- À droite, la carte « Ta candidature · Apparaît quand la lettre est écrite » et la phrase « La lettre suivra ce modèle. » sous les modèles manquent.

### 4. Tes coordonnées (1440) · écarts mineurs
![Tes coordonnées](maquette/2026-12-08/conformite/d0b-preparer/ordi-coordonnees.png)
- Même panneau à droite : « Tes coordonnées · Pour l'en-tête de ta lettre. », les mêmes champs, « Celui de ton compte », « Enregistrer » et « Annuler ».
- Champs vides. App : le libellé est dans le champ. Planche : il est posé sur le bord du champ, comme pour un champ rempli.
- Derrière le panneau, l'app montre « Pas encore de lettre » (le panneau s'ouvre avant l'écriture) ; la planche montre une lettre.

### 5. Relecture (1440) · conforme
![Relecture](maquette/2026-12-08/conformite/d0b-preparer/ordi-relecture.png)
- Même panneau : « 7 sur 7, rien à renforcer », « Relue le … », « Vérifié · 7 » et sept lignes cochées en vert. La relecture est simulée.

## CV (ordinateur)

### 6. Le CV adapté n'a pas pu être préparé (1440) · écarts mineurs
![Le CV adapté n'a pas pu être préparé](maquette/2026-12-08/conformite/d0b-preparer/ordi-cv-echec.png)
- Même carte et mêmes textes (« La préparation a été interrompue. Ton CV d'origine ne change pas. », « Réessayer »). Même carte « Ce CV » à droite.
- Le bandeau rouge redit l'erreur, comme au n° 3.
- Le squelette du CV n'a pas le rond de la photo.

### 7. CV prêt (1440) · écarts mineurs
![CV prêt](maquette/2026-12-08/conformite/d0b-preparer/ordi-cv.png)
- Même page : loupe, « Voir les changements · n », le CV, puis « Ce CV » (Adapté pour cette offre, Versions, CV d'origine).
- Langue en trois boutons (question 2).
- Pas de photo ronde dans l'en-tête du CV : le compte de démo n'en a pas.

### 8. Adapté pour cette offre (1440) · conforme
![Adapté pour cette offre](maquette/2026-12-08/conformite/d0b-preparer/ordi-cv-adapte.png)
- Même panneau : « Ajusté pour … Rien n'est inventé. », puis pour chaque changement « Avant », « Maintenant » et « Annuler ce changement ».
- Pas de ligne « Pourquoi » (absente de la démo). « Ton CV d'origine ne change pas. » est ajouté en bas.

### 9. Voir les changements (1440) · conforme
![Voir les changements](maquette/2026-12-08/conformite/d0b-preparer/ordi-cv-vus.png)
- Même bouton actif, même passage surligné en bleu dans le CV.

### 10. Chercher dans le CV (1440) · conforme
![Chercher dans le CV](maquette/2026-12-08/conformite/d0b-preparer/ordi-cv-recherche.png)
- Même barre de recherche sous les outils : le mot, « n sur n », ⌃, ⌄ et ×. Les occurrences sont surlignées et l'occurrence choisie est cerclée d'orange.

## Postuler et après (ordinateur)

### 11. Postuler (1440) · écarts mineurs
![Postuler](maquette/2026-12-08/conformite/d0b-preparer/ordi-postuler.png)
- Même page : « Où postuler », « À joindre » et « Tout télécharger », le bouton principal et « J'ai déjà postulé », « À recopier sur le formulaire », puis « Entreprise », « Contacts » et « Après l'envoi » à droite.
- Titres en petites capitales (question 3).
- En plus : la pièce jointe « Certificat … » et la ligne « Pas encore « … » : à faire corriger d'abord » (fonctions de main, gardées).

### 12. Candidature envoyée (1440) · écarts mineurs
![Candidature envoyée](maquette/2026-12-08/conformite/d0b-preparer/ordi-envoyee.png)
- Même écran : illustration, « Candidature envoyée. », la carte du mois ORP avec la barre, « Encore n d'ici le … », « Relance prévue le … », puis « Voir mes candidatures » et « Préparer la prochaine ».
- Lien « Je n'ai pas postulé » en plus sous les boutons (fonction de main, gardée).
- Pas de ligne « Preuve pour l'ORP gardée » (état absent de la démo).

### 13. C'est fait ! (1440) · écarts mineurs
![C'est fait !](maquette/2026-12-08/conformite/d0b-preparer/ordi-objectif.png)
- Même écran : illustration, « C'est fait ! », phrase, « Retour à l'accueil » et « Exporter ma feuille ORP ».
- Lien « Je n'ai pas postulé » en plus (fonction de main, gardée).

## Téléphone

### 14. Ma candidature, lettre (390) · écarts mineurs
![Ma candidature, lettre](maquette/2026-12-08/conformite/d0b-preparer/tel.png)
- Même page : « ← Ma candidature », poste et entreprise, onglets 1 Lettre, 2 CV, 3 Postuler, « Moderne · Français » et « Changer », la lettre, puis le champ de retouche.
- La lettre est dans une carte « Lettre de motivation » (planche : sans carte ni titre).
- « ⋯ » en plus dans l'en-tête, « J'ai relu, continuer » en bas (fonctions de main, gardées).
- Champ « Que changer ? » au lieu de « Demander un changement à l'IA ».
- Initiales en tuile beige (décision du 4.12).

### 15. Mise en page et langue (390) · écarts mineurs
![Mise en page et langue](maquette/2026-12-08/conformite/d0b-preparer/tel-mise-en-page.png)
- Même feuille : « Mise en page et langue », quatre modèles en deux colonnes, « Tient sur une page A4. ».
- Phrase « Le même modèle s'applique à ta lettre et à ton CV. » en plus sous le titre.
- Langue en trois boutons au lieu de la ligne « Langue de la lettre · Français › » (question 2).
- Pas de ligne « Retoucher dans Canva » : elle attend la connexion Canva (commentaire de LayoutSheetLink).

### 16. Écriture de la lettre (390) · écarts mineurs
![Écriture de la lettre](maquette/2026-12-08/conformite/d0b-preparer/tel-ecriture.png)
- Même écran : logo, titre manuscrit, barre, puis les étapes « Annonce lue », « Lettre » et « Relecture ».
- Titre « J'écris ta lettre, environ 30 secondes » au lieu de « J'écris ta lettre, puis j'adapte ton CV ». Pas d'étape « CV adapté » (question 4).
- Sous « Lettre » : « D'après ton CV et l'annonce » (planche : « Ton exemple Nagra en avant », un exemple tiré du profil).

### 17. Ma candidature, CV (390) · conforme
![Ma candidature, CV](maquette/2026-12-08/conformite/d0b-preparer/tel-cv.png)
- Mêmes outils (« Changements · n » actif, loupe, « Modèle ») et même passage surligné.

### 18. Un changement du CV (390) · conforme
![Un changement du CV](maquette/2026-12-08/conformite/d0b-preparer/tel-cv-pourquoi.png)
- Même feuille : « Changement n sur n », titre, « Avant », « Maintenant », « Annuler ce changement », ‹ et ›.
- Pas de ligne « Pourquoi » (absente de la démo).

### 19. Chercher dans le CV (390) · conforme
![Chercher dans le CV](maquette/2026-12-08/conformite/d0b-preparer/tel-cv-recherche.png)
- Même barre (le mot, « n sur n », ⌃, ⌄ et ×) et mêmes occurrences surlignées.

### 20. Préparer le rendez-vous (390) · conforme
![Préparer le rendez-vous](maquette/2026-12-08/conformite/d0b-preparer/rdv-tel.png)
- Même page que RendezVousPreparer (D0a, n° 13) : le rendez-vous, « Où tu en es », « Tes questions au conseiller · n cochées », « + Ajouter une question », « La feuille ».
- « Où tu en es » n'a que « Ton mois » (données de la démo).

### 21. Préparer le rendez-vous, ajouter une question (390) · conforme
![Ajouter une question](maquette/2026-12-08/conformite/d0b-preparer/rdv-tel-question.png)
- Même champ à bord bleu sous la dernière question. Ses boutons « Annuler » et « Ajouter » sont sous le bas de la capture.

### 22. C'est fait ! (390) · écarts mineurs
![C'est fait !](maquette/2026-12-08/conformite/d0b-preparer/tel-objectif.png)
- Même écran : ×, illustration, « n recherches à faire » barré, « C'est fait ! », phrase, « Exporter ma feuille ORP », « Retour à l'accueil ».
- Lien « Je n'ai pas postulé » en plus (fonction de main, gardée).

## Suite

Dernière zone de D0b : Accueil.
