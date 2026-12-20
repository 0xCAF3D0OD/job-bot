## Aucune erreur technique à l'écran (Kevin, 20.12.2026, 14 h 23 et 14 h 26)

- Règle absolue, dans CLAUDE.md : aucune erreur technique ne s'affiche jamais à l'utilisateur. Ni message de serveur, ni nom de variable, ni nom de fournisseur (Anthropic…), ni code HTTP, ni trace, ni texte d'exception.
- Constat : dans l'Assistant, une clé refusée a affiché « clé API Anthropic refusée : vérifier JOBBOT_ANTHROPIC_API_KEY », en rouge, dans la conversation.
- Audit : tous les endroits où un texte venant du serveur ou d'une exception peut arriver à l'écran, en tableau (fichier, ligne, ce qui peut s'afficher).
- Serveur : les réponses d'erreur ne renvoient qu'un code d'erreur connu (« assistant_indisponible », « reseau », « inconnu »…), jamais le texte interne. Le détail technique part dans les journaux, sans donnée personnelle.
- Interface : chaque code a un message écrit pour l'utilisateur, qui dit ce qu'il peut faire. Pour l'Assistant : « L'Assistant est indisponible pour le moment. » avec un bouton « Réessayer ». Un code inconnu affiche un message générique, jamais le texte reçu.
- Format selon la règle des messages : dans la conversation pour l'Assistant, état d'erreur de la page pour un chargement, toast noir pour une action qui échoue.
- Une clé d'IA refusée ou un quota dépassé prévient l'exploitant : journal et notification à l'administration, pas à l'utilisateur.
- Tests : chaque appel en échec (clé refusée, délai dépassé, erreur 500, réponse illisible), sans texte technique à l'écran. Un contrôle en CI qui échoue si un err.message ou un detail de réponse est affiché directement.
- Réponses aux questions (14 h 26) :
  1. Les quelque 130 messages du serveur deviennent tous des codes, même ceux déjà lisibles ; leurs phrases passent dans l'interface.
  2. Un message avec un nombre : le code et le nombre seul, la phrase écrite dans l'interface.
  3. Alerte à l'exploitant (cloche et téléphone, lien vers Administration) : la première dès la première erreur, pas à heure fixe ; ensuite au plus une par jour tant que le problème dure ; un message « rétabli » quand il est réglé. Aucune partie de la clé dans l'alerte.
  4. Pas de bouton à contour seul (réservé à l'action secondaire d'une paire) : « Réessayer » est l'action principale, bouton bleu plein. Une ligne dans a-appliquer.md pour que Maquette dessine l'état d'erreur de l'Assistant (téléphone et ordinateur, clair et sombre), puis l'app s'aligne sur la planche.
