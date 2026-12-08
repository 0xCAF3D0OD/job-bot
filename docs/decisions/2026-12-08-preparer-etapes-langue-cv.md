## Préparer : étapes, langue de la lettre, titres de Postuler, CV adapté (Kevin, 08.12.2026, 12 h 08)

Réponses aux questions 1 à 4 de l'audit de conformité de Préparer (D0b, `docs/conformite-preparer-d0b.md`). À appliquer après la fin de l'audit du code.

1. Étapes Lettre / CV / Postuler : onglets en dossier, planche du 1.12 (paquet « score sobre »). Même modèle que les intercalaires de Trier.
2. Langue de la lettre : trois options FR / DE / EN dans le contrôle segmenté des filtres (règle du 2.12 : un seul choix parmi peu d'options = contrôle segmenté). Piste #ECE9E1 en clair, #2C2722 en sombre ; option choisie #FFFFFF en clair, #3A342D en sombre, en gras 700 ; `role="radiogroup"`, chaque option en `role="radio"` avec `aria-checked`. Pas de menu « Français ⌄ » : la règle du 2.12 l'emporte sur la planche du 1.12 pour ce point.
3. Titres de Postuler : en minuscules, seulement une majuscule au début (planche du 1.12). Pas de capitales, pas de `text-transform: uppercase`.
4. CV adapté : préparé en même temps que la lettre, comme sur les planches. C'est un changement de comportement, annoncé en cinq lignes dans la PR. Kevin donne son accord, avec ces conditions :
   - la lettre s'affiche dès qu'elle est prête, sans attendre le CV ;
   - si le CV n'est pas prêt quand on ouvre l'étape 2, l'étape affiche l'état de chargement existant ;
   - les deux appels passent par le compteur du budget de l'IA ; si le plafond du mois est atteint, le CV n'est préparé qu'à l'ouverture de l'étape 2 ;
   - tests : lettre affichée avant le CV ; étape 2 ouverte trop tôt → chargement ; plafond atteint → aucun appel pour le CV avant l'étape 2.

Captures planche | app à 390×844 et 1440×900, en clair et en sombre.
