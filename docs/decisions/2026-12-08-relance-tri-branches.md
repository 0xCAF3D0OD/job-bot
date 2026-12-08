## Relance sur ordinateur et tri du jour sur téléphone (Kevin, 08.12.2026)

Réponses aux questions 4 et 5 de l'audit de conformité (D0b, `docs/conformite-candidatures-d0b.md`). À appliquer après la fin de l'audit du code.

4. Relance sur ordinateur : la carte « Relance conseillée » dans le détail de la candidature (Envoyées) fait foi. Le panneau de droite de `RelanceOrdinateurV2` est retiré. « Relancer » depuis Aujourd'hui ou depuis une notification ouvre Envoyées sur cette candidature, carte visible. Kevin donne son accord pour retirer le panneau s'il existe dans main ; la PR liste ce qui disparaît.
5. Trier sur téléphone : la planche du 1.12 (`TrierOffresV2`, `TrierOffresCurseurGauche`, `TrierOffresCurseurDroite` et leurs versions Sombre) remplace les cartes empilées. Intercalaires 1, 2, 3, curseur central Écarter <> Garder, sans « 1 sur 3 » au-dessus ni « Lire toute l'annonce ». Le visuel de l'écran est refait d'après la planche ; les stores, les routes et les tests ne changent pas.
