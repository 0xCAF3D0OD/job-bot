## Alerte jobup sans offre lue (Kevin, 02.12.2026, 11 h 15)

Constat (compte d'essai, 2.12) : la vraie « Job Alerte » jobup arrivait bien, mais l'analyseur, écrit sur les
« Suggestions d'offres », n'y lisait aucune offre. L'alerte s'affichait « Active · reçue hier » avec une liste vide.
Accord de Kevin, avec ses conditions :

1. **Secours IA quand l'analyseur jobup ne trouve aucune offre** : seulement pour un e-mail jobup avec 0 offre
   extraite ; avant l'appel, retirer l'adresse jobA1, le nom, les liens de désinscription et tout identifiant
   personnel (« Tes coordonnées ne partent jamais à l'IA ») ; hors du plafond IA de la personne, dans le plafond
   total de la plateforme ; retiré quand l'analyseur dédié (3) est en place.
2. **Commande de relecture** : à blanc d'abord (affiche les offres trouvées, n'écrit rien), puis application.
   Idempotente : aucun doublon si on la relance.
3. **Analyseur dédié aux alertes jobup, sans IA**, écrit sur une alerte transférée en .eml. L'exemple rangé dans les
   tests est anonymisé (nom, adresse, liens personnels).
4. **Un e-mail sans aucune offre lue ne compte plus comme « reçue »** : nouvel état « Reçue, aucune offre lue »,
   visible dans Alertes et dans Administration. Planche à venir : l'affichage n'est pas inventé, l'état est gardé
   côté serveur en attendant.

Application (PR « Lire les vraies alertes jobup ») : 3 livré (analyseur `jobup-2`, exemple `jobup-3.eml`
anonymisé) ; 1 donc sans objet, l'analyseur dédié étant en place dès cette PR ; 2 livré (`jobbot reparse` à blanc
par défaut, `--appliquer` pour écrire, dans chaque compte) ; 4 côté serveur pour Alertes (`offers_read` de chaque
site d'une alerte, `empty` des sites suivis), l'Administration (tous les comptes) attend une fonction de base, donc
une migration, à annoncer à part.
