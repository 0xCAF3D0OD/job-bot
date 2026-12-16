## Retirer les signes d'écriture IA (16.12.2026, 10 h 53 et 11 h 21)

Demande : appliquer docs/audit-2026-12/LISEZMOI-signes-ia.md (branche audit-2026-12) dans l'ordre : §0, PR 1, PR 2 après la PR 1, PR 3, et les points du §5 dans les PR de leur page. Ce document vaut accord pour les changements de comportement qu'il décrit.

Ligne de docs/decisions/a-appliquer.md, telle qu'écrite :

> 2026-12-16 · Textes générés et interface · Retirer les signes d'écriture IA (docs/audit-2026-12/LISEZMOI-signes-ia.md) · PR 2 à 4 (PR 1, textes envoyés aux employeurs : règle 18 de docs/regles-lettre.md). Réponses de Kevin du 16.12 : slogan « Moins chercher, plus vivre. » gardé ; second appel à l'IA gardé, un seul, compté dans le plafond ; objet de la relance « Relance : candidature [poste] » (espace insécable), « Nachfassen: Bewerbung als [poste] », « Follow-up: application for [poste] » (PR 1) ; lettre de démo : élision par la règle de letter_rules.opening_sentence, casse du titre inchangée, élision devant a, e, i, o, u, y et voyelles accentuées, jamais devant « h » (« de Head of Platform ») (PR 3) ; message de contact sans crochets : « Bonjour, », sans signature de l'IA, le prénom du profil ajouté par le code, rien sans prénom ; surlignage du §5 annulé (PR 1) ; relance sans nom : pas de signature, contrôle des signes avant la signature (PR 1).

Réponses de Kevin (11 h 21) :

1. Slogan « Moins chercher, plus vivre. » : gardé.
2. Second appel à l'IA : gardé, un seul, compté dans le plafond mensuel.
3. Objet de la relance : « Relance : candidature [poste] » (espace insécable avant le deux-points), « Nachfassen: Bewerbung als [poste] », « Follow-up: application for [poste] ».
4. Lettre de démo : élision par la règle de letter_rules.opening_sentence (variable `de`), pas une seconde fonction ; casse du titre inchangée ; élision devant a, e, i, o, u, y et voyelles accentuées, jamais devant « h ».
5. Message de contact : plus de crochets ; contact-v2.md commence par « Bonjour, » et ne signe pas ; le code ajoute le prénom du profil (jamais envoyé à l'IA, règle X-5) ; sans prénom, pas de signature. Le surlignage du §5 (ContactsPanel) est annulé.
6. Relance sans nom : pas de signature ; le contrôle des signes passe avant la signature.

Administration, Test utilisateurs (12 h 08) : [2026-12-16-1208-administration-test-utilisateurs.md](2026-12-16-1208-administration-test-utilisateurs.md).

Appliqué par #1197 (textes, llm/style.py), #1198 (serveur et lettre de démo), #1199 à #1203 (pages), #1204 (Administration), #1205 (extension), #1206 (test de la lettre de démo) et la PR de fin (contrôle du tiret cadratin dans frontend/scripts/regles.py). Règles : docs/regles-lettre.md n° 18, docs/regles-ecrans.md §1 et §12.
