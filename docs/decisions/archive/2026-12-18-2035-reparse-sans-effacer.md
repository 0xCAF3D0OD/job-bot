## Relecture des alertes sans effacer (Kevin, 18.12.2026, 20 h 35)

- Oui pour `jobbot reparse --appliquer`, après une petite PR : dans `_correct_offers`, ne jamais remplacer une valeur non vide par une valeur vide (titre, entreprise, lieu), et ne recalculer canton, coordonnées et empreinte que si le lieu change vraiment. Raison : `fill` complète des champs vides après l'import ; la relecture les effacerait.
- Test avec des données inventées : offre importée sans entreprise, complétée par `fill`, puis reparse : l'entreprise reste. Citer R-1 dans la PR.
- Ensuite : reparse à blanc (chiffres par compte, sans nom ni adresse ; s'arrêter si « à corriger » dépasse nettement le nombre de titres abîmés), sauvegarde manuelle, `--appliquer`, vérifier le titre sur la fiche.
