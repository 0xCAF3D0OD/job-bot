## Fin des premiers pas : code expiré dans la pile, Accueil après l'alerte, reprise après « Passer » (Kevin, 2.12.2026, 11 h 25)

Paquet jobA1_maquette_2026-12-02_lot4, repris dans jobA1_maquette_2026-12-02_alerte_pile_complet (docs/maquette/2026-12-02/alerte-pile/, lire LISEZMOI.md d'abord).

1. Code expiré dans la pile : OnboardingAlertePile3Expire et OnboardingOrdinateurAlertePile3Expire (+ Sombre). Cases vides en pointillés, encart orange, « Rouvrir jobup », « J'ai validé l'alerte » désactivé jusqu'au nouveau code. Remplace les anciens CodeExpire. Changement de style seul.
2. Après « J'ai validé l'alerte » : redirection vers l'Accueil, état `v = 'alerte'` (déjà prévu dans AccueilNouveau). Planche AccueilAlerteCreee : titre « C'est prêt, … », « Dès la prochaine collecte ».
3. Reprise après « Passer » : AccueilReprendreAlerte. Le bouton « Reprendre · étape N sur 3 » rouvre la pile à l'étape enregistrée (voir 2026-12-02-1140-etape-pile-alerte.md).
4. Langues : PremiersPas6Langues avec « Courant (C1-C2) », « Intermédiaire (B1-B2) », « Notions (A1-A2) ». Remet l'option Intermédiaire retirée dans la PR 1006, avec ce libellé. Changement de style seul.
5. AjouterRechercheOrpTel : version corrigée (formulaire de candidature), elle remplace celle du lot3.

Les points 2 et 3 vont dans la PR de l'alerte en pile.
