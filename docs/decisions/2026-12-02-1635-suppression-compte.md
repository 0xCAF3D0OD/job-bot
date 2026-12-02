## Suppression de compte : ce qui ne doit plus rester (Kevin, 02.12.2026, 16 h 35)

Suite au constat du 2.12 (ce qui reste après la suppression d'un compte). Chaque PR cite les règles de
docs/regles-securite-donnees.md qu'elle touche (R-1).

1. **Tout de suite, script de copie seulement** : les copies des sauvegardes sur le Mac
   (`make prod-sauvegardes`) sont élaguées au-delà de 6 mois, comme sur le serveur. Vérifier qu'elles sont
   chiffrées ; sinon, le dire dans la PR. Test : une copie de plus de 6 mois est effacée, une plus récente reste.
2. **Tout de suite, en priorité** : une restauration ne fait jamais revenir un compte supprimé.
   - Une liste des suppressions : le numéro du compte et la date, sans donnée personnelle, gardée au moins
     aussi longtemps que la plus vieille sauvegarde (6 mois).
   - Après toute restauration, ces suppressions sont rejouées automatiquement, avant de rouvrir l'app.
   - Test : supprimer un compte, restaurer une sauvegarde plus ancienne ; le compte et toutes ses données
     sont absents.
   - Le mode d'emploi de la restauration est mis à jour.
3. **Plus tard, après la planche** : un rappel à 90 jours de suspension dans Administration, pour Kevin
   seulement. Pas de suppression automatique.
4. **Plus tard, après la planche** : pas de désabonnement automatique chez les sites (jobA1 n'a pas les accès
   et ne doit pas les avoir). Quand l'utilisateur supprime son compte, l'écran de confirmation liste ses
   alertes avec un lien vers chaque site. Les e-mails reçus après la suppression restent rejetés et effacés
   sans rien garder, comme aujourd'hui.

Vérifier aussi que la page « Protection des données » annonce les sauvegardes (6 mois au plus) et les
journaux qui ne gardent que le numéro du compte.

### Précision : page « Protection des données » (Kevin, 02.12.2026, 20 h 56)

Option A, correction de texte seule, sans changer la structure de la page :

- la phrase « il ne revient que si toute la plateforme est restaurée » devient « Un compte supprimé reste dans les
  sauvegardes jusqu'à 6 mois, mais il ne revient jamais, même si la plateforme est restaurée. Pour cela, jobA1 note
  seulement le numéro du compte et la date de suppression, pendant 7 mois. » ;
- au même endroit que les autres durées de conservation : « Les journaux ne gardent que le numéro de ton compte,
  jamais tes données. » À vérifier dans le code ; un écart va au §14 de docs/regles-securite-donnees.md.
- À fusionner avec la PR #1044 (ou après), jamais avant : la phrase sur la restauration n'est vraie qu'avec elle.
