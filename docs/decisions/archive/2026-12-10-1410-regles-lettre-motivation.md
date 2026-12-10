## Règles de la lettre de motivation (Kevin, 10.12.2026, 14 h 10)

Critique d'une lettre générée (offre Pictet, DevOps), chaque critique devient une règle appliquée par le générateur (prompt et contrôles après génération), en français et en anglais (et en allemand) :

- pas de paragraphe d'écarts ou de limites ; un manque détecté sert à choisir quoi mettre en avant, pas à l'écrire ;
- première phrase autonome, sans démonstratif renvoyant hors du texte ;
- phrase 1 = « I am applying for [titre] ([référence]) », avec un emplacement optionnel pour un référent ;
- paragraphes ouverts sur une réalisation, pas sur une catégorie d'exigence ;
- logistique (nationalité, domicile, mobilité) en une courte proposition en fin de lettre, et seulement si l'annonce la mentionne ;
- jamais d'auto-étiquette de séniorité (« junior ») ;
- une phrase de motivation liée à un élément précis de l'annonce, formulée comme un intérêt ;
- métriques = chaînes figées du profil insérées telles quelles, jamais reformulées ni arrondies, avec un contrôle qui le vérifie ;
- 4 paragraphes au plus et une limite de noms de technologies par phrase ;
- si le PDF est produit par jobA1 : pas de bloc expéditeur dupliqué et un vrai bloc destinataire.

Appliqué : docs/regles-lettre.md (prompt letter-v4, relecture letter-review-v3, llm/letter_rules.py). La mise en page du PDF (nom en double, bloc destinataire) suit dans une PR à part, avec l'écran de Préparer.
