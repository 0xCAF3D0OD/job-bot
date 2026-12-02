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

### Ajouts de Kevin à la PR #1020 (02.12.2026, 11 h 49)

1. **Nombre d'offres annoncé** : « N nouvelles offres » extrait de l'e-mail jobup et gardé à côté des offres lues
   (`searches.announced_count`, null si l'e-mail n'annonce rien). Il sert à l'état « 2 sur 10 » de la planche
   AlertesRecues. La section « A ne pas manquer » reste ignorée.
2. **Planches AlertesRecues** (téléphone et ordinateur, clair et sombre) : lues < annoncées, « 2 sur 10 · 2
   nouvelles » au téléphone, « 2 sur 10 » avec « sur 10 » en gris (#596070, sombre #ABA398) à l'ordinateur ;
   « Aucune offre lue » en texte neutre au téléphone, pastille neutre (#ECEEF2 / #596070, sombre #2E2A26 / #ABA398)
   et « Ouvrir jobup ↗ » à la place du chevron à l'ordinateur ; annoncées inconnu : affichage actuel. PR
   d'interface à part, après la fusion de #1020.
3. **Relecture sur tous les comptes** : l'essai n'affiche qu'un numéro de compte et des chiffres (alertes, offres
   trouvées, offres déjà présentes), jamais d'adresse ni de nom (R-1) ; `--appliquer` refuse de tourner sans
   sauvegarde de moins de 24 h.
4. **Administration** : l'annonce à part explique pourquoi il faut une migration plutôt qu'une requête réservée à
   l'administrateur.

### Administration, « aucune offre lue » (Kevin, 02.12.2026, 12 h 06)

Option 2 : une commande, sans migration et sans écran. `jobbot alertes-sans-offre` affiche, sur 14 jours, le
nombre d'alertes reçues sans offre lue par site, puis par compte avec son numéro. Seulement des chiffres (C-3,
R-1). Si on en a besoin souvent, on passera à l'option 1 (fonction de base et écran), avec une planche d'abord.
