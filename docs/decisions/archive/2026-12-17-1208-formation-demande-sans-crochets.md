## Demande de prise en charge d'une formation sans crochets (Kevin, 17.12.2026, 12 h 03 et 12 h 08)

Suite de [2026-12-17-1128-relance-sans-crochets.md](2026-12-17-1128-relance-sans-crochets.md) : la demande à l'ORP de la page Formations gardait « [nom du conseiller] », « [montant] », « [durée] » et « [ton prénom et nom] ».

Ligne de docs/decisions/a-appliquer.md, telle qu'écrite :

> 2026-12-17 · Bilan › Formations, demande de prise en charge · Aucun texte entre crochets : « Bonjour Madame X, » ou « Bonjour Monsieur X, » si la civilité du conseiller ORP est écrite (« Mme », « Madame », « M. », « Monsieur »), sinon « Bonjour, » ; coût et durée repris de la fiche ou de deux champs facultatifs, la phrase ne garde que les valeurs connues, sans ponctuation orpheline ; signature du profil, sinon « Ton prénom et nom » obligatoire avant la demande. Test de tous les cas. Annonce acceptée par Kevin le 17.12.

Réponse de Kevin (12 h 03) : même règle que la relance, PR à part ; aucun texte entre crochets ne doit jamais apparaître ni partir.

1. Salutation : « Bonjour, » par défaut ; « Bonjour Monsieur X, » ou « Bonjour Madame X, » si le profil ORP a le nom du conseiller et que la civilité est connue.
2. Coût et durée : repris de la fiche s'ils sont connus ; sinon la phrase est retirée, pas remplacée. Deux champs facultatifs, « Coût (facultatif) » et « Durée (facultatif) » ; remplis, la phrase revient.
3. Signature : prénom et nom du profil ; s'ils manquent, champ « Ton prénom et nom » dans l'écran, l'envoi attend. Pas de lettre sans signature.
4. Test : jamais « [ » ni « ] », dans tous les cas.

Accord sur l'annonce (12 h 08), avec deux précisions :

1. Civilité : « M. » et « Monsieur » comme « Mme » et « Madame » ; nom seul sans civilité : « Bonjour, », jamais « Bonjour Nom, ».
2. Coût et durée : une seule valeur connue, la phrase ne garde qu'elle, sans vide ni ponctuation orpheline ; cas ajouté au test.
3. Planche au prochain paquet de maquette : la PR liste le bloc comme « planche à venir, composants existants ».

Règle : docs/regles-lettre.md n° 19.
