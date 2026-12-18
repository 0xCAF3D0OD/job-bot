## Animations au téléphone : réponses au contrôle du 18.12 (Kevin, 18.12.2026, 19 h 18 et 19 h 22)

Rapport : fichier du projet animations-telephone-1812/RAPPORT.md (T1 à T6, film image par image à 390 px).

- T1, T2, T3 : accord ; la liste Offres sur les jetons du mouvement (#1263).
- T4 : l'écran de lancement (§53, #847) reste, uniquement au démarrage à froid tant que le code de l'application se charge ; jamais lors d'une navigation interne ; pas de durée minimale. Le squelette prend le relais pour les données.
- T5 : Figtree hébergée par l'application et préchargée ; chaque segment du sélecteur garde au moins 8 px de marge intérieure, quelle que soit la police.
- T6 : fil à part pour l'encodage à l'import ; d'ici là, un titre trop long ou abîmé se coupe avec « … » sur une ligne, sans faire grandir la carte ; un titre inventé dans les tests, jamais de données réelles.
- Feuille du bas : alignée sur consignes-maquette.md §2 (entrée --motion-sheet, 24 px et 300 ms ; sortie 200 ms ; fond assombri en fondu de 200 ms ; plus de courbe en dur), dans une PR à part. Les durées du repli des sections (--motion-open 500 ms, --motion-close 350 ms) ne changent pas.
- Fiche d'une offre : --motion-enter à l'ouverture, --motion-exit au retour, au lieu du fondu de 200 ms et du glissé de 250 ms en dur.
- Trier, mouvement réduit : accord (#1267).
- Glisser pour écarter sur les cartes fines : pas livré sans le mode « Sélectionner », qui sert d'équivalent permanent.
- Prochain contrôle filmé : ajouter le repli des sections (#1256) et le glisser pour archiver des notifications, une fois codés.
