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

Appliqué : docs/regles-lettre.md (prompt letter-v4, relecture letter-review-v3, llm/letter_rules.py, letters/pdf.py, letters/document.py). L'écran de Préparer (nom en double) suit dans une PR à part.

Réponses de Kevin du même jour (15 h 34) aux six questions :

1. Les règles vont dans docs/regles-lettre.md, cité dans CLAUDE.md. Le fichier sépare les contraintes dures des préférences de style, et donne les sorties cassées de la lettre Pictet en contre-exemples (« That product-oriented view… », le paragraphe d'aveu). Les cinq règles y figurent explicitement : pas de paragraphe d'écarts, pas de démonstratif orphelin en phrase 1, pas d'ouverture de paragraphe sur une catégorie d'exigence, pas d'auto-étiquette de séniorité, une phrase de motivation liée à l'annonce.
2. Technologies : trois au plus dans une phrase narrative, sans limite dans une énumération explicite introduite par deux points ou une parenthèse (« Lambda, API Gateway, S3, CloudFront » décrit une pile cohérente).
3. Référent en phrase 1 s'il est dans la consigne, sans nouveau champ. Le nom est inséré tel qu'il apparaît, jamais reformaté ; une recommandation sans nom complet donne « referred by a member of your team ».
4. Bloc destinataire par défaut : entreprise, « Ressources humaines », localité. La localité vient du champ lieu de l'offre, jamais d'une déduction ; sans lieu, la ligne est supprimée.
5. Nom en double : PDF dans la PR des règles, écran de Préparer dans une PR à part.
6. Métriques : les nombres sont immuables ; l'unité, le connecteur d'intervalle et le séparateur décimal suivent la langue de la lettre (« 1-3 min » → « 1 à 3 min », virgule décimale en français, point en anglais).
