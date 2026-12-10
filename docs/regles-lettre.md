# Règles de la lettre de motivation

Ce que le générateur de lettres doit respecter, en français, en anglais et en allemand. Le prompt est [letter-v4.md](../backend/src/jobbot/llm/prompts/letter-v4.md), la relecture [letter-review-v3.md](../backend/src/jobbot/llm/prompts/letter-review-v3.md) ; ce qu'un code peut vérifier l'est sans l'IA dans [letter_rules.py](../backend/src/jobbot/llm/letter_rules.py) et [claims.py](../backend/src/jobbot/llm/claims.py), à chaque relecture : une phrase qui enfreint une règle part à la correction automatique, puis ce qui reste est retiré ou laisse « Règles » à revoir. Décision de Kevin du 10.12.2026 (critique de la lettre Pictet).

## Contenu

1. Jamais de paragraphe ni de phrase d'écarts ou de limites (expérience, niveau de langue) : la comparaison profil / annonce sert à choisir quoi mettre en avant, pas à l'écrire. Contrôle : la phrase est retirée.
2. La première phrase tient seule : aucun démonstratif (That, This, Such, Cette, Ce, Dies…) qui renvoie hors du texte. Contrôle : « Règles » à revoir.
3. Phrase 1 : « I am applying for the [titre] position ([référence]) », « Je postule au poste de [titre] ([référence]) », « Hiermit bewerbe ich mich um die Stelle als [titre] ([référence]) ». La référence est relevée par l'IA et gardée seulement si l'annonce la contient mot pour mot. Un référent, s'il est donné dans la consigne ou un bloc, ouvre la phrase (« On the recommendation of … »). Candidature spontanée : « Je vous adresse ma candidature spontanée pour un poste de … ».
4. Chaque paragraphe s'ouvre sur une réalisation, jamais sur une rubrique de l'annonce (« On infrastructure as code, … », « En matière de … »). Contrôle : « Règles » à revoir.
5. Logistique (nationalité, domicile, permis, mobilité) : seulement si l'annonce en parle, une proposition courte dans le dernier paragraphe. Contrôle : ailleurs ou non demandée, la phrase est retirée.
6. Jamais d'auto-étiquette de séniorité (junior, débutant, entry-level, Einsteiger), objet compris ; le titre exact de l'annonce se cite tel quel. Contrôle : le mot est retiré.
7. Une phrase de motivation reliée à un élément précis de l'annonce, formulée comme un intérêt. Contrôle : critère « Accroche » de la relecture par l'IA.
8. Les métriques (un nombre ou un intervalle suivi d'une unité : « 1-3 min », « 2-5 secondes », « 99,9 % ») sont des chaînes figées du profil, données à la rédaction dans `<metriques>` et recopiées telles quelles : mêmes nombres, seule l'unité se traduit, jamais arrondies ni adoucies (« roughly », « environ »). Contrôle : « Aucune invention » à revoir, puis la phrase est retirée.
9. 4 paragraphes au plus (au-delà, les derniers sont regroupés avec le quatrième) et 3 noms de technologies au plus par phrase (« Règles » à revoir).

## Ce qui ne change pas

- La lettre tient sur une page A4, mesurée sur le PDF réel ([fit.py](../backend/src/jobbot/letters/fit.py)).
- Uniquement des faits des blocs du profil, jamais grossis ; jamais de tiret cadratin.
