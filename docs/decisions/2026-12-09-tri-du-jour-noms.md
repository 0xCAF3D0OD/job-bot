## Tri du jour à 3 offres fixées par le serveur, noms d'entreprise en capitales (Kevin, 09.12.2026)

Remplace la règle du 22.10.2026 (docs/124 §D, « 3 offres, jusqu'à 5 quand le mois est à rattraper »). À appliquer après la fin de l'audit D0b (règle de Kevin du 9.12 : aucune modification d'interface d'ici là).

Constat qui a mené à la décision (Aujourd'hui sur ordinateur, 9.12) : l'éventail affichait « 5 offres à trier · 2 sur 5 » alors que la planche AujourdhuiOrdinateurV2 et le téléphone (TrierOffresV2) en ont 3. Le 5 venait de `DOSE_CATCH_UP`, pris quand le mois ORP est en retard. D'autres offres revenaient après le tri : la sélection n'était enregistrée nulle part, elle était recalculée à chaque chargement (les meilleures offres encore à examiner), et l'éventail recréé (passage de la fenêtre en largeur téléphone puis retour, page recréée) repartait sur les suivantes. La page « Trier les offres » ne regardait pas non plus si le tri du jour était fait.

1. Tri du jour : toujours 3 offres au plus, même quand le mois ORP est en retard. Titre « N offres à trier », compteur « K sur N », N ≤ 3. L'éventail garde au plus 3 cartes, puis 2, puis 1 (planches TrierOffresOrdinateurV2Deux et V2Une).
2. Le serveur fixe les 3 offres du jour (migration acceptée) ; le téléphone et l'ordinateur lisent cette même liste.
   - Jour = de minuit à minuit, heure de Zurich. La liste est fixée à la première ouverture du jour, sur l'un ou l'autre appareil, et ne change plus jusqu'au lendemain.
   - Une offre retirée ou expirée en cours de journée sort de la liste sans être remplacée.
   - Après les 3 tris, rien ne revient (page « Trier les offres » comprise) et la ligne « Trier » de l'Accueil disparaît. Les offres non vues hors de la sélection restent dans Candidatures › Offres et dans le badge de l'onglet ; elles n'entrent pas dans le tri du jour.
   - Tests : 7 offres non vues donnent un tri du jour de 3 ; même liste sur les deux appareils ; rechargement de l'ordinateur, même liste ; changement de jour, nouvelle liste ; offre expirée, tri à 2 ; après 3 tris, plus de ligne « Trier » sur l'Accueil.
3. Le téléphone garde les offres « Top du jour » dans le tri : même liste que l'ordinateur.
4. Noms d'entreprise reçus tout en capitales : seul l'affichage change, les données enregistrées restent telles quelles. Première lettre de chaque mot en capitale, le reste en minuscules.
   - Restent en capitales : SA, AG, Sàrl, Sagl, GmbH, SNC, Ltd, Inc, « & Cie », et un nom d'un seul mot de 4 lettres ou moins (UBS, CERN, CICR).
   - Un nom qui contient déjà des minuscules ne change pas (« kDrive »).
   - Tests : « INFOMANIAK NETWORK SA » → « Infomaniak Network SA » ; « LA POSTE » → « La Poste » ; « UBS » → « UBS » ; « kDrive » → « kDrive ».

Les points 1 à 3 changent le comportement : la PR qui les applique les annonce en cinq lignes ; Kevin a donné son accord le 9.12.
