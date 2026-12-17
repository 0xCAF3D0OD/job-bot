## Premiers pas sur téléphone sans « Tout est prêt » ni tri (Kevin, 2.12.2026, feu vert le 17.12.2026)

Ligne de docs/decisions/a-appliquer.md, telle qu'écrite :

> 2026-12-02 · Premiers pas, téléphone · Retirer l'écran « Tout est prêt » (doublon de l'Accueil « C'est prêt ») et l'entrée du tri d'onboarding (le composant reste, la ligne « Garder tes premières offres » y mène) ; retirer la ligne des valeurs par défaut seulement si Compte affiche chacune d'elles. À annoncer en 5 lignes, captures avant | après à 390×844.

Condition de Kevin (17.12) : seulement si la planche du téléphone n'a plus cet écran ; lister dans la PR ce que l'écran contenait et où chaque information ou action se retrouve ; s'arrêter si quelque chose disparaissait sans équivalent.

Vérifié : le paquet alerte_pile_complet du 2.12 (docs/maquette/2026-12-02/alerte-pile/LISEZMOI.md) dessine sur téléphone 6 questions, l'alerte en pile (« Étape 7 sur 7 »), puis l'Accueil (AccueilAlerteCreee) ; ni tri ni « Tout est prêt ». Chaque élément de l'écran a son équivalent (liste dans la PR) : rien ne disparaît.

Règle : docs/regles-ecrans.md §10.
