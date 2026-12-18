## Glisser pour écarter et indice, liste Offres du téléphone (Kevin, 18.12.2026, 18 h 22)

Paquet listes-pile du 18.12 (docs/maquette/2026-12-17/listes-pile/, LISEZMOI §3), planches CandidaturesSelection, CandidaturesGlisser et CandidaturesIndice du paquet listes-onglets du 18.12 ; les quatre changements de la pile acceptés par Kevin le 18.12 à 13 h 32 (dont l'indice) :

- Glisser pour écarter sur les cartes fines : ne pas le livrer sans le mode « Sélectionner », qui sert d'équivalent permanent.
- La feuille suit le doigt et découvre « ✕ Écarter » (--swipe-discard). Seuil : 35 % de la largeur (le même que le tri du jour) ; au seuil, le libellé passe à 108 %.
- Lâchée après le seuil : la feuille sort en 300 ms, la pile se resserre (350 ms), puis le message « Offre écartée · Annuler ». Lâchée avant : elle revient en 200 ms.
- Indice : une seule fois, la feuille du haut glisse de 112 px puis revient avec un petit rebond ; plus jamais après le premier vrai glisser ; jamais si le téléphone demande moins d'animations.
- Sélection : la feuille cochée prend --linked-selected-bg et un trait --action de 1,5 px en haut.

Remplace la ligne de a-appliquer.md du 10.12 (seuil d'environ 40 %, « Écarter » dans un menu ⋯ de la carte, que les feuilles de la pile n'ont plus) :

- 2026-12-10 · Liste Offres, téléphone · Glisser une carte pour l'écarter (planche CandidaturesGlisser) : seuil d'environ 40 % de la largeur de la carte, sinon elle revient en place ; équivalent sans geste « Écarter » dans le menu ⋯ de la carte et dans le détail de l'offre (WCAG 2.5.1) ; bandeau « Remettre dans le tri » 6 s, en pause au survol et au focus. Tests : sous le seuil rien, au-delà écartée et bandeau, « Remettre » remet l'offre à sa place. Changement de comportement accordé : annonce en 5 lignes dans la PR. Fil des corrections d'interface.
