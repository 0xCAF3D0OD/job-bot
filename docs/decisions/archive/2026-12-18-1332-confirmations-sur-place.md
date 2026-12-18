## Confirmations sur place à la place du bandeau « Annuler » (Kevin, 17.12.2026, 17 h 02, et 18.12.2026, 13 h 32)

Suite de la ligne du 9.12 de docs/decisions/a-appliquer.md (« Actions rares qui détruisent ») et du point 3 du contrôle de conformité du 17.12 : six suppressions passaient par le bandeau seul, sans moyen de revenir en arrière après 6 s (WCAG 2.2.1).

Ligne de docs/decisions/a-appliquer.md, telle qu'écrite le 9.12 :

> 2026-12-09 · Actions rares qui détruisent · Confirmation sur place avec InlineConfirm avant l'action (pas de fenêtre par-dessus l'écran) et plus de bandeau « Annuler » : suppressions (profil, recherche d'alerte, « Tu ne suis plus », contact, document et bloc du parcours, question, entraînement, rendez-vous ORP, candidature, retour d'entretien), révocation de l'extension et de l'agenda, carte Google Emplois masquée, premiers pas masqués, phrase retirée de la lettre, notifications marquées comme lues ; à vérifier : candidature retirée (Préparer), « Classée sans réponse », informations ajoutées à l'offre. Changement de comportement accordé par Kevin (9.12) : la PR l'annonce en 5 lignes avec la liste. Le bandeau reste pour les actions fréquentes qui ont un équivalent permanent (écarter une offre → « Remettre dans le tri »). Fil des corrections d'interface.

Réponse de Kevin du 17.12 (17 h 02), option A d'une question à deux voies (décision du 9.12 ou corbeille de 30 jours) :

1. On applique la décision du 9.12 : InlineConfirm avant chaque suppression rare, sans bandeau « Annuler », sans minuteur, sans migration.
2. Pas de corbeille, pas de « Supprimés récemment », pas de migration.
3. Les deux clés d'accès (agenda, extension) gardent « Relier de nouveau » comme équivalent permanent.
4. Une PR par page, qui retire sa ligne de a-appliquer.md et écrit la règle dans docs/regles-ecrans.md.
5. Une page sans planche qui dessine son InlineConfirm : s'arrêter et demander la planche.

Paquet de Maquette du 18.12 (« confirmations », 60 planches, 15 écrans au téléphone et sur ordinateur, clair et sombre ; LISEZMOI dans docs/maquette/2026-12-18/confirmations/). Annonce en 5 lignes acceptée par Kevin le 18.12 (13 h 32), avec ces réponses :

1. Annonce acceptée : 15 écrans (avec RetourEntretienConfirmer et GoogleEmploisConfirmer).
2. Retour d'entretien : InlineConfirm rouge. Carte Google Emplois : InlineConfirm bleu. « Tu ne suis plus » et « phrase retirée de la lettre » gardent le bandeau « Annuler » de 6 s pour de bon (actions fréquentes qu'on peut refaire, règle du 9.12).
3. « Classée sans réponse » et informations ajoutées à l'offre : bandeau gardé, avec un équivalent permanent dans « ⋯ » (à vérifier qu'il existe). Vérifié le 18.12 : « Classée sans réponse » a « Changer le statut » dans le ⋯ de la candidature ; les informations ajoutées à l'offre n'ont pas d'équivalent (seul « Modifier l'adresse »), question posée.
4. Bouton bleu pour « Masquer » et « Tout marquer » : oui. Toasts au passé, avec le nom de l'objet quand il tient : oui.
