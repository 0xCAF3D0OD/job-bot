## Onglets en pastilles au téléphone : largeur au texte (Kevin, 21.12.2026, 10 h 56)

Suite de la question du 18.12 (T5, [2026-12-18-1918-animations-telephone.md](2026-12-18-1918-animations-telephone.md)) : « Rendez-vous » ne tenait pas avec 8 px de marge intérieure à 320 et 360 px.

- Ne pas passer à 6 px (hors grille, et ça ne suffit pas). Remplace les « 8 px quelle que soit la police » du 18.12.
- Chaque onglet prend la largeur de son texte : `flex: 1 1 auto` au lieu de `flex: 1 1 0`.
- Marge intérieure des onglets : 4 px au téléphone.
- Sous 360 px seulement : texte des onglets en 13 px.
- Contrôle en capture à 320, 360 et 390 px, en clair et en sombre : pastille entière, aucun texte coupé, cible d'au moins 24 × 24 px.
