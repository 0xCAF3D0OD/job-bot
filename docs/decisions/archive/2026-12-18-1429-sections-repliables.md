## Sections repliables des listes (Kevin, 18.12.2026, 14 h 29)

Paquet listes-onglets du 18.12 (docs/maquette/2026-12-18/listes-onglets/), annonce acceptée :

- Les sections des listes de Candidatures deviennent des onglets (intercalaires) : Offres (Les plus proches, Autres offres), Envoyées (À relancer, Entretiens, Cette semaine, Plus tôt), Rendez-vous (À venir, À noter, Passés). L'onglet est un bouton dans le titre de la section, avec aria-expanded et aria-controls.
- Toucher l'onglet replie ou rouvre la section. Tout est déplié à chaque ouverture de l'écran. L'état n'est pas enregistré : ni donnée, ni appel au serveur.
- Jeton --ease-soft : cubic-bezier(.2, 0, 0, 1), dans les deux sens. Déplier en --motion-open (500 ms), replier en --motion-close (350 ms).
- Contrôle de conformité contre les 24 planches du paquet (dépliées et repliées, clair et sombre) et contre animations/*.mp4 pour le mouvement.
- Ordinateur : le repli s'applique aussi, mais rien n'est codé côté ordinateur avant les planches ordinateur de Maquette (tri, filtres, pastille Rendez-vous).
- EnvoyeesStatut : Maquette la refait (pile et onglets) dans le prochain paquet ; d'ici là, elle ne sert pas de référence.
