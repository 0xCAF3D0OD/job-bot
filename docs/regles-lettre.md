# Règles de la lettre de motivation

Ce que le générateur de lettres respecte, en français, en anglais et en allemand. Décision de Kevin du 10.12.2026, après la critique de la lettre Pictet (DevOps) : chaque critique est devenue une règle. Le prompt est [letter-v5.md](../backend/src/jobbot/llm/prompts/letter-v5.md), la relecture [letter-review-v4.md](../backend/src/jobbot/llm/prompts/letter-review-v4.md). Ce qu'un code peut vérifier l'est sans l'IA dès la rédaction et à chaque relecture (l'écran peut sauter la relecture sur une erreur : la lettre Auterion du 11.12 l'a montré), dans [letter_rules.py](../backend/src/jobbot/llm/letter_rules.py) et [claims.py](../backend/src/jobbot/llm/claims.py) : une phrase en faute part à la correction automatique, puis le code règle ce qui reste.

Les contre-exemples sont les phrases réelles de la lettre Pictet. Les tests ([test_letter_rules.py](../backend/tests/test_letter_rules.py)) vérifient que chacune est refusée.

## Contraintes dures

Une lettre affichée ne les enfreint jamais. Si la correction n'a pas suffi, le code retire la phrase ou le mot ; sinon « Règles » reste à revoir.

1. **Aucun paragraphe ni phrase d'écarts ou de limites** (expérience, niveau de langue). La comparaison profil / annonce sert à choisir quoi mettre en avant, pas à l'écrire ; les écarts se traitent à l'oral. Code : la phrase est retirée.
   Contre-exemples : « To be transparent: my experience consists of two internships… » (Auterion, 11.12) ; « My experience comes mainly from internships and my own production platform rather than three years in a single role, and my English is at B2 level. »
2. **Première phrase autonome**, sans démonstratif (That, This, Such, Cette, Ce, Dies…) qui renvoie hors du texte. Code : « Règles » à revoir.
   Contre-exemple : « That product-oriented view of a platform is exactly the kind of work I have been doing. »
3. **Phrase 1 dit le poste et la référence** : « I am applying for the [titre] position ([référence]) », « Je postule au poste de [titre] ([référence]) », « Hiermit bewerbe ich mich um die Stelle als [titre] ([référence]) ». La référence est relevée par l'IA et gardée seulement si l'annonce la contient mot pour mot. Un référent donné dans la consigne ou un bloc ouvre la phrase, son nom écrit tel quel, jamais reformaté ; une recommandation sans nom complet devient « referred by a member of your team », sans deviner. Code : si la lettre ne dit pas le poste, la phrase 1 (titre exact de l'annonce, référence vérifiée) est ajoutée en tête, sauf candidature spontanée. En français, « d' » devant a, e, i, o, u, y et les voyelles accentuées, « de » sinon, jamais d'élision devant « h » (« poste de Head of Platform », Kevin, 16.12) ; la casse du titre ne change pas.
   Contre-exemple : la lettre ne disait jamais pour quel poste elle était écrite ; la référence DOE/CRO/CK n'était que dans l'objet.
4. **Jamais d'auto-étiquette de séniorité** (junior, débutant, entry-level, Einsteiger), objet compris. Le titre exact de l'annonce se cite tel quel. Code : le mot est retiré.
   Contre-exemple : « … looking for a junior DevOps or platform engineering role … »
5. **Métriques immuables** : un nombre ou un intervalle suivi d'une unité (« 1-3 min », « 2-5 secondes ») est une chaîne figée du profil, donnée à la rédaction dans `<metriques>`. Les nombres ne changent jamais, ni arrondis ni adoucis (« roughly », « environ ») ; l'unité, le connecteur d'intervalle et le séparateur décimal suivent la langue de la lettre (« 1-3 min » → « 1 à 3 min », « 99,9 % » → « 99.9% »). Code : la phrase est retirée dès la rédaction, et à la relecture. La traduction d'un bloc du CV ne change pas un chiffre non plus : sinon le bloc reste dans sa langue (CV Auterion, 11.12).
   Contre-exemple : « down from one to five minutes to roughly five seconds », quand le CV dit 1-3 min vers 2-5 secondes.
6. **Logistique** (nationalité, domicile, permis, mobilité) : seulement si l'annonce en parle, en une proposition courte dans le dernier paragraphe, sans répondre à une objection que personne n'a faite. Code : ailleurs ou non demandée, la phrase est retirée.
   Contre-exemple, en première phrase : « I am a Swiss national living in Renens and looking for a junior DevOps or platform engineering role in French-speaking Switzerland, and Geneva is well within that area. »
7. **4 paragraphes au plus**. Code : au-delà, les derniers sont regroupés avec le quatrième.
8. Inchangées : uniquement des faits des blocs du profil, jamais grossis ; une page A4 mesurée sur le PDF réel ([fit.py](../backend/src/jobbot/letters/fit.py)) ; jamais de tiret cadratin.
19. **Aucun texte entre crochets dans un texte prêt à envoyer** (Kevin, 16 et 17.12 ; numérotée 19 après les règles du CV) : lettres, lettres de certificat, relances, demande de prise en charge d'une formation et exemples de la démo, jamais « [ton prénom et nom] ». Lettre de certificat sans nom dans le profil : l'écran demande « Ton nom » (obligatoire), l'enregistre dans le profil, puis la lettre est signée avec ; le serveur refuse de rédiger sans nom (409) et remplace une réponse de l'IA qui contient des crochets par le modèle simple ([certificates/letters.py](../backend/src/jobbot/certificates/letters.py), [CertificateLetter.vue](../frontend/src/components/CertificateLetter.vue)). Relance sans nom : pas de signature ; exemple de relance de la démo signé « Camille Exemple » ([followUpExample.ts](../frontend/src/lib/applications/followUpExample.ts)). Demande de prise en charge d'une formation : « Bonjour Madame X, » ou « Bonjour Monsieur X, » seulement si la civilité du conseiller ORP est écrite, sinon « Bonjour, » ; coût et durée repris de la fiche ou de deux champs facultatifs, la phrase ne garde que les valeurs connues ; signature du profil, sinon « Ton prénom et nom » obligatoire avant la demande ([fundingLetter.ts](../frontend/src/lib/trainings/fundingLetter.ts)). Tests : [fundingLetter.test.ts](../frontend/src/lib/trainings/fundingLetter.test.ts), [test_sans_crochets.py](../backend/tests/test_sans_crochets.py), test_demo.py (textes de la démo) et [sansCrochets.test.ts](../frontend/src/lib/sansCrochets.test.ts), qui refuse tout repère à compléter dans le code de l'interface. Exception : les modèles à compléter de « Tes droits » (champs entre crochets surlignés, Kevin, 19.11).

**Certifications** (Kevin, 14.12) : une certification n'apparaît comme obtenue (« certified », « certifié », « zertifiziert », « I hold ») que si le profil donne une date d'obtention ; sinon elle se dit en préparation. Code : la phrase est retirée dès la rédaction, de la lettre comme du résumé du CV ([cv_rules.py](../backend/src/jobbot/llm/cv_rules.py)).

## Préférences de style

Elles font une meilleure lettre ; une lettre qui les manque est « à revoir » dans la relecture et part à la correction, mais rien n'est retiré.

9. **Ouvrir chaque paragraphe sur une réalisation**, pas sur une rubrique de l'annonce : « I run alloremplacant.ch, a platform in production… » plutôt que la case cochée. Code : « Règles » à revoir.
   Contre-exemples : « On infrastructure as code and containers, I run… », « On programming and platform automation, my DevOps internship… »
10. **Une phrase de motivation reliée à un élément précis de l'annonce** (projet, équipe, mission), formulée comme un intérêt et non comme une affirmation sur soi. Contrôle : critère « Accroche » de la relecture par l'IA.
    Contre-exemple : rien ne disait pourquoi Pictet ni pourquoi cette équipe ; la lettre marchait pour n'importe quelle offre DevOps.
11. **Densité narrative** : 3 noms de technologies au plus dans une phrase narrative. Une énumération assumée, après un deux-points ou entre parenthèses, n'a pas de limite (« une pile AWS cohérente : Lambda, API Gateway, S3, CloudFront »). Code : « Règles » à revoir.
    Contre-exemple : la phrase du bloc Nagra qui enchaînait huit technologies.
18. **Pas de tournure de texte généré** (Kevin, 16.12 ; numérotée 18, le 16 et le 17 étant les règles du CV) : ni emphase, ni connecteur de dissertation en tête de phrase, ni participe en fin de phrase, ni « non seulement… mais », ni ouverture toute faite. Code : [style.py](../backend/src/jobbot/llm/style.py), « Règles » à revoir. Le tiret et le markdown sont corrigés par le code. La même liste vaut pour la relance, le message de contact et la réponse de formulaire de l'extension (correction automatique une fois, rien retiré).
    Contre-exemple : « Votre annonce pour un poste de [titre] chez [entreprise] a retenu toute mon attention : construire et faire vivre une plateforme fiable est exactement ce que je fais depuis cinq ans. » (première phrase de l'ancienne lettre de démo).

## Mise en page (PDF produit par jobA1)

12. Le nom n'apparaît qu'une fois en tête : dans les modèles Moderne, Bandeau et Classique, le bloc expéditeur ne le répète pas (l'écran de Préparer suit dans une PR à part).
13. Destinataire sans adresse connue : le nom de l'entreprise, « Ressources humaines » (« Human Resources », « Personalabteilung ») sauf si une personne de contact est connue, puis le champ lieu de l'offre tel qu'il est enregistré. Sans lieu, la ligne est omise : jamais de ville déduite.
   Contre-exemple : « Pictet » seul en haut à droite.
14. L'espace entre les paragraphes du corps ne se resserre jamais pour tenir sur une page (à 6 pt, ils semblaient collés : lettre Auterion, 11.12) ; seuls les blocs de l'en-tête, l'interligne, les marges et la taille bougent.
15. Un nom de projet ou d'entreprise s'écrit comme dans le profil, accents compris (« Allô Remplaçant », jamais « Allo Remplacant ») : le code remet les accents.

## CV (Kevin, 11.12, confirmé le 14.12)

16. Le titre ne dit jamais de séniorité : ni « Junior », ni un mot plus fort (« Senior », « Lead », « Expert »). Exemple : « DevOps / Platform Engineer ». Code : le mot est retiré du titre.
17. Une certification n'apparaît qu'une fois, dans Formation (« Certified Kubernetes Administrator (CKA) : en préparation, examen prévu en décembre 2026 »). Code : une phrase qui la cite dans le résumé, une expérience ou une compétence est retirée.
