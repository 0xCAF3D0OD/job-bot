# Paquet jobA1_maquette_2026-12-02_code_attente

À ranger dans docs/maquette/2026-12-02/.

## Planches

OnboardingAlertePile3Expire et OnboardingOrdinateurAlertePile3Expire, avec leur version Sombre. Elles ont maintenant deux états :

- **e = expire** (par défaut) : l'état déjà connu, avec l'encart orange.
- **e = attente** : le code n'est pas encore arrivé.

## L'état « attente »

- C'est le même écran que l'état « expire », sans l'encart orange.
- Les 6 cases sont vides, en pointillés.
- « Rouvrir jobup » est à contour.
- « J'ai validé l'alerte » est désactivé jusqu'à l'arrivée du code.
- Un message invisible, `role="status"`, est lu par les lecteurs d'écran : « En attente du code de jobup. »
- Quand le code arrive, les cases se remplissent et l'écran passe à OnboardingAlertePile3, avec « Copier et rouvrir jobup ».
