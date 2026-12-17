## Administration, Test utilisateurs : étape jamais atteinte et étape en cours (16.12.2026, 12 h 08)

Réponse de Kevin à la question du fil « Retirer les signes d'écriture IA » (le tiret cadratin des cases vides du tableau) :

- Étape jamais atteinte : tiret court « – » (U+2013, pas de tiret cadratin) en `--text-secondary`, nom lu « pas encore ».
- « en cours » seulement si l'étape a commencé sans être terminée ; sur téléphone, coupé par « … » s'il ne tient pas, avec le texte complet dans le nom lu.
- Aucune cellule vide sans nom lu. Rien ne déborde à 320 px.
- Captures à 390×844 et 1440×900, en clair et en sombre, avec un compte qui n'a pas commencé, un compte en cours et un compte qui a fini.

Application : une étape « a commencé » quand l'étape d'avant est atteinte ; la première (Alerte) n'a pas d'étape d'avant, elle reste « pas encore » tant qu'elle n'a pas de date (le serveur ne donne que les dates des étapes).
