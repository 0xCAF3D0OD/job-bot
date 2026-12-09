## Alerte en pile : l'étape atteinte est gardée côté serveur (Kevin, 2.12.2026, 11 h 40)

- Champ nullable, entier de 1 à 3 : l'étape la plus avancée atteinte dans la pile de l'alerte jobup. Revenir en arrière ou toucher « Modifier » sur une bande ne le fait pas baisser.
- Effacé (null) quand « J'ai validé l'alerte » réussit. Inchangé quand la personne touche « Passer ».
- « Reprendre · étape N sur 3 » rouvre la pile à N. Si N = 3 et que le code a expiré, ouvrir l'état OnboardingAlertePile3Expire.
- Effacé avec le compte. La PR cite les règles de docs/regles-securite-donnees.md (R-1).
- Tests : avancer de 1 à 3 ; « Modifier » ne fait pas baisser la valeur ; « Passer » garde la valeur ; la validation efface la valeur ; reprise avec un code expiré.
