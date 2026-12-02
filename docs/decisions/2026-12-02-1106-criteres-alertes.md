## Tes critères ont changé : « Mettre à jour » les alertes (bug 9, 2.12.2026)

Accord de Kevin du 2.12.2026, 11 h 06, sur les cinq points annoncés.

1. La page Alertes sait quand les critères ont changé : une alerte existe, et les postes ou les lieux ne donnent plus les recherches proposées la dernière fois.
2. Les planches AlertesTelCriteres et AlertesOrdinateurCriteres montrent alors l'encart orange « Tes critères ont changé, pas encore tes alertes. » :
   - téléphone : bouton « Mettre à jour » ;
   - ordinateur : bouton « Mettre à jour les alertes ».
3. « Mettre à jour » réutilise exactement la règle de génération des recherches de la première alerte, sans nouvelle combinaison de poste et de lieu. Les nouvelles recherches passent « À créer ».
4. Une recherche dont l'alerte est déjà créée ou reçue sur un site n'est jamais effacée. Une proposition jamais créée est retirée. Une recherche ajoutée ou modifiée par la personne reste.
5. L'encart disparaît, puis revient au changement suivant.

Tests demandés : une alerte déjà créée n'est jamais effacée ; une proposition jamais créée est retirée ; un ajout manuel est gardé ; l'encart orange disparaît, puis revient au changement suivant. La PR cite R-1.
