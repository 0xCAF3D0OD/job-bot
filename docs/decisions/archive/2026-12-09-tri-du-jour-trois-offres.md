## Tri du jour à 3 offres fixées par le serveur (Kevin, 09.12.2026, appliqué le 13.12)

Remplace la règle du 22.10.2026 (docs/124 §D, « 3 offres, jusqu'à 5 quand le mois est à rattraper ») et, pour la ligne « Trier », la règle des lignes « À faire » du 3.12 (2026-12-03-1245-accueil-lignes, « compte toutes les non vues »).

Constat (Aujourd'hui sur ordinateur, 9.12) : l'éventail affichait « 5 offres à trier · 2 sur 5 » alors que la planche AujourdhuiOrdinateurV2 et le téléphone (TrierOffresV2) en ont 3. Le 5 venait de `DOSE_CATCH_UP`, pris quand le mois ORP est en retard. D'autres offres revenaient après le tri : la sélection n'était enregistrée nulle part, elle était recalculée à chaque chargement, et l'éventail recréé (fenêtre réduite en largeur téléphone puis agrandie) repartait sur les suivantes. La page « Trier les offres » ne regardait pas si le tri du jour était fait, et le tri fini n'était noté que sur l'appareil (localStorage).

1. Tri du jour : toujours 3 offres au plus, même quand le mois ORP est en retard. Titre « N offres à trier », compteur « K sur N », N ≤ 3. L'éventail garde au plus 3 cartes, puis 2, puis 1 (planches TrierOffresOrdinateurV2Deux et V2Une).
2. Le serveur fixe les 3 offres du jour (migration acceptée) ; le téléphone et l'ordinateur lisent cette même liste.
   - Jour = de minuit à minuit, heure de Zurich. La liste est fixée à la première ouverture du jour, sur l'un ou l'autre appareil, et ne change plus jusqu'au lendemain.
   - Une offre retirée ou expirée en cours de journée sort de la liste sans être remplacée.
   - Les offres non vues hors de la sélection restent dans Candidatures › Offres et dans le badge de l'onglet ; elles n'entrent pas dans le tri du jour.
3. Le téléphone garde les offres « Top du jour » dans le tri : même liste que l'ordinateur.
4. (13.12) La ligne « Trier » de l'Accueil et d'Aujourd'hui lit cette même liste : elle compte les offres non triées de la liste du jour et disparaît quand la liste est finie.
5. Tests : 7 offres non vues donnent un tri de 3 ; même liste sur les deux appareils ; rechargement, même liste ; changement de jour, nouvelle liste ; offre expirée, tri à 2 ; ligne « Trier » à 0, absente.

Application (13.12) : `GET /api/triage` (backend/src/jobbot/triage/service.py) ; la liste est gardée dans les réglages du compte (`settings`, clé `triage_day`), sans migration ; une liste vide n'est pas fixée (la première offre notée de la journée remplit le tri) ; la démo publique, en lecture seule, calcule la liste sans l'écrire. Une offre triée reste dans la liste avec son statut, et le tri reprend à la suivante sur les deux appareils.
