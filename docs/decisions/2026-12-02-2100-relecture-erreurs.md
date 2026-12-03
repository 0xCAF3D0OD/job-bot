## Alertes reçues : retraits et relecture des alertes en erreur (Kevin, 02.12.2026, 21 h)

Réponses de Kevin aux questions de la PR #1046 (page « Alertes reçues »,
docs/decisions/2026-12-02-1630-alertes-recues.md).

1. **Éléments absents de la planche** :
   - les filtres Site et Analyse sont retirés ;
   - « Collecter maintenant » est retiré de cette page. Il reste dans les Réglages et sur Offres vide ;
   - « Afficher plus » reste seulement en bas de « Plus tôt », pour charger les alertes plus anciennes, et
     seulement s'il en reste à afficher.
   La PR liste ces retraits avec une capture avant | après.
2. **« Réessayer » sur téléphone** : il ira dans le détail de l'alerte. Sa planche est à venir, donc rien n'est
   ajouté avant. La ligne garde « Pas pu être lu ».
3. **La relecture s'étend aux alertes en erreur** (changement de comportement, accord de Kevin) :
   - « Réessayer » relit une alerte « Pas pu être lu » (non reconnue ou en échec d'analyse), avec la même relecture
     que `jobbot reparse` ;
   - mêmes garde-fous : pas de doublon, sans effet si on la relance, et la relecture ne compte pas dans la limite
     de la personne ;
   - pendant la relecture, le bouton affiche « Relecture… » et il est désactivé. Ensuite, la ligne prend son
     nouvel état. Si l'échec persiste, la barre noire « Toujours illisible » s'affiche ;
   - tests : une alerte en erreur relue avec succès, un échec qui persiste, aucun doublon après deux relectures ;
   - la PR cite R-1.

Application : `POST /api/searches/{id}/reread` appelle `reparse(search_id=…)`, la relecture de `jobbot reparse`
limitée à une alerte. Une alerte déjà lue répond 409. Une lecture par l'IA (site lu par l'IA) est comptée comme
une lecture d'alerte de la collecte (`purpose="alert"`) : elle reste dans le plafond de la plateforme, hors des
limites de la formule.
