## Lignes « À faire » de l'Accueil (Kevin, 03.12.2026, 12 h 45)

Référence : paquet `docs/maquette/2026-12-02/accueil-preparer/` (planches AccueilV2 et AujourdhuiOrdinateurV2, clair et
sombre, nouvel état e = rien). Accord de Kevin sur les quatre points annoncés le 3.12 à 11 h 36, plus deux précisions
pour l'ordinateur.

1. « Envoyer N candidatures · Lettres et CV déjà prêts » n'apparaît que si N candidatures ont leur lettre et leur CV
   prêts (le serveur le dit dans `/api/today`). La ligne ouvre la première d'entre elles.
2. « Préparer M candidatures » pour le reste du rythme : M = rythme du jour − N. Sous-titre « Tu as K offres gardées »
   (ouvre Candidatures, filtre Gardées), ou « Choisis tes offres dans Candidatures » s'il n'y a aucune offre gardée
   (ouvre Candidatures › Offres). « Envoyer » et « Préparer » peuvent apparaître ensemble.
3. « Trier N offres · Pas encore vues » compte toutes les offres non vues, même celles qui ne sont pas encore notées.
   Sur téléphone, « Top du jour » ne les retire plus de ce compte. S'il y a des offres non vues et que « Trier » manque,
   c'est un bug.
4. Le titre de l'Accueil est calculé avec les mêmes nombres que les lignes : le titre et « À faire » disent toujours la
   même chose, sur téléphone et sur ordinateur.
5. Ordinateur : le bloc « N offres à trier » de la colonne de droite disparaît quand N = 0, et la numérotation des
   lignes de « À faire » se suit sans trou (le rendez-vous ORP passe de 4 à 3 quand une ligne manque).
