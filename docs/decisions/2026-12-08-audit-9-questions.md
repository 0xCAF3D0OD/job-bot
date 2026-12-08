## Réponses aux 9 questions de maquette de D0b (Kevin, 08.12.2026, 12 h 08)

Questions des rapports `docs/conformite-candidatures-d0b-2.md` (1 à 4), `docs/conformite-preparer-d0b.md` (5 à 8) et `docs/conformite-accueil-d0b.md` (9), numérotées comme dans le message groupé du 8.12. À appliquer après la fin de l'audit du code.

Acceptées telles que proposées : 1, 2, 5, 7, 9.

1. Pastille de l'onglet Rendez-vous : partout, téléphone et ordinateur, dès qu'un rendez-vous est à préparer ; rien à 0 (comme l'onglet Offres, décision du 8.12).
2. Carte ouverte d'une liste sur ordinateur : la liaison vers le détail reste (décision du 15.11), malgré la planche RendezVousOrdinateurOuvert du 2.12.
3. Résumé des alertes : aucun, ni pastille ni phrase. Le lot « pastilles » du 3.12 a retiré « N recherches suivies · dernière le … » partout, téléphone et ordinateur.
4. Ligne d'une alerte sur téléphone (lot alertes_telephone du 2.12) :
   - ligne 1 : le nom de la recherche ;
   - ligne 2 : les lieux en gris ; dans « À vérifier », le site en défaut à la place, en orange et en gras ;
   - à droite, une case de 26 px par site (J, in, i, jc), contour orange sur le site en défaut ;
   - « Reçue hier » seulement dans le détail de l'alerte.
5. Étapes Lettre / CV / Postuler : onglets en dossier (planche du 1.12). Détail dans `2026-12-08-preparer-etapes-langue-cv.md`.
6. Langue de la lettre : contrôle segmenté FR / DE / EN (règle des filtres du 2.12), pas de menu « Français ⌄ ». Détail dans `2026-12-08-preparer-etapes-langue-cv.md`.
7. Titres de Postuler : en minuscules (planche du 1.12).
8. CV adapté : préparé avec la lettre, comme sur les planches. Kevin donne son accord pour ce changement de comportement, avec les conditions de `2026-12-08-preparer-etapes-langue-cv.md` (lettre affichée sans attendre le CV, chargement si l'étape 2 est ouverte trop tôt, budget de l'IA respecté, tests). Annoncé en cinq lignes dans la PR.
9. Barre ORP : « 10 candidatures d'ici le 5 … » quand le mois est à 0, « Encore N d'ici … » ensuite. Quand il reste 0 candidature, la barre passe à l'état « Objectif atteint » (planche ObjectifAtteint) : jamais « Encore 0 d'ici … ».

Point 1 corrigé le 8.12 : la pastille compte les rendez-vous à noter, pas à préparer.
