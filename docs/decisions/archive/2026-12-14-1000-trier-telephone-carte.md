## Trier sur téléphone : intercalaires, rond à glisser et carte (Kevin, 14.12.2026)

Constat (captures de Kevin, 14.12, app.joba1.ch/candidatures/trier en 399 × 872) : le rond de la barre Écarter / Garder s'arrêtait à 95 px du milieu, là où la planche TrierOffresCurseurDroite le dessine, et semblait bloqué ; la carte montrait deux intercalaires au plus, le début de l'annonce (présentation de l'entreprise) au lieu des exigences, des raisons sur deux lignes, le canton après la ville et un signet vide.

1. Intercalaires (remplace la consigne précédente) : un par offre à trier, N offres donnent N intercalaires numérotés, de gauche à droite 1 (« Offre 1 sur N », devant) puis 2, 3… N. Chacun passe derrière le précédent (z-index N − index) ; l'ordre du clavier et du lecteur d'écran reste 1 → N. Une offre triée : son intercalaire disparaît, les suivants avancent d'un cran et gardent leur numéro (« Offre 2 sur N »). En 390 px, le premier fait environ 150 px, les autres environ 56 px et se chevauchent ; rien ne déborde à 320 px. Tests avec N = 5, 3 et 1.
2. Rond à glisser : il va jusqu'au bout de la barre (choix sur la carte de décision, 14.12).
3. Citation : la phrase de l'annonce qui contient le plus de compétences du profil (pas la première phrase), 200 caractères au plus, ces mots surlignés comme sur la planche. Si aucune phrase ne correspond, pas de citation.
4. Raisons : une ligne chacune, 40 caractères au plus. Règle ajoutée à la consigne de l'IA, et « … » en dernier recours.
5. Pastilles contrat · taux · trajet : affichées si l'offre a la donnée, rien sinon.
6. Titre sur 2 lignes au plus avec « … » ; lieu sans canton quand la ville suffit (« Genève », pas « Genève, GE ») ; icône de Garder pleine comme sur la planche. « il y a 2 j » sur la planche est une erreur (jamais « il y a ») : ne pas l'ajouter.

Appliqué : la citation prend les mots clés demandés que le profil couvre (`keywords_asks`, `covered`) ; la consigne des points (score-v8 et score-v9) passe de « 12 mots au plus » à « 40 caractères au plus, espaces compris » ; aucune offre n'a de temps de trajet, la pastille de trajet ne s'affiche donc jamais, et la pastille télétravail, qui marche dans main, est gardée.
