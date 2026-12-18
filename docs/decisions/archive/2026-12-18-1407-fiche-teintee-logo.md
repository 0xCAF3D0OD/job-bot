## Fiche teintée par le logo (Kevin, 18.12.2026, 14 h 07)

Paquet fiche-logo-teinte du 18.12 (docs/maquette/2026-12-18/fiche-logo-teinte/), accord avec une correction :

- La couleur de l'entreprise n'est pas calculée sur le téléphone. Elle est calculée une seule fois par entreprise, au moment où le logo est récupéré, puis enregistrée avec l'entreprise : une couleur hexadécimale, ou vide si le logo n'a pas de couleur vive.
- Le téléphone et l'ordinateur lisent cette valeur. Aucun calcul dans le navigateur.
- Règle de calcul : LISEZMOI du paquet, §3 (couleur vive la plus présente ; saturation sous 45 % ou luminosité sous 35 % ignorées ; mélange à 18 % au plus, baissé par paliers de 2 % si un contraste n'est pas tenu).
- Orange et rouge gardés. Jeton --hero-tint-max 18 % accepté.
- Exception à la règle du 4.12 (logo sans cadre ni fond) : dans la zone sombre du haut de la fiche seulement, le logo garde une tuile blanche, sinon un logo noir disparaîtrait. Partout ailleurs, il reste sans cadre ni fond.
- C'est un changement de données : la PR cite les règles de docs/regles-securite-donnees.md concernées.
