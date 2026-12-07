# Paquet jobA1_maquette_2026-12-02_accueil_preparer

À ranger dans docs/maquette/2026-12-02/. Planches :

- téléphone : AccueilV2 et AccueilV2Sombre ;
- ordinateur : AujourdhuiOrdinateurV2 et AujourdhuiOrdinateurV2Sombre.

Toutes ont un nouvel état e = rien. Les captures sont dans captures/ (`_rien` et `_accueil`).

## La règle des lignes de « À faire » (candidatures)

Chaque ligne n'apparaît que si elle mène à quelque chose de faisable :

1. **« Envoyer N candidatures · Lettres et CV déjà prêts »** : N est le nombre de candidatures dont la lettre et le CV sont prêts. La ligne ouvre la première d'entre elles.
2. **« Préparer N candidatures »** : il en reste à faire pour atteindre le rythme, et rien n'est prêt à envoyer.
   - S'il y a des offres gardées : « Tu as N offres gardées ». La ligne ouvre Candidatures, avec le filtre « Gardées ».
   - Sinon : « Choisis tes offres dans Candidatures ». La ligne ouvre Candidatures › Offres. C'est l'état e = rien.
3. **« Trier N offres · Pas encore vues »** : s'il y a des offres non vues.

Les lignes 1 et 2 peuvent apparaître ensemble, par exemple 1 prête à envoyer et 1 à préparer. Le titre et « À faire » doivent toujours dire la même chose : si le titre parle de candidatures, une ligne de « À faire » y mène.

## Ordinateur, état e = rien

- « Préparer 2 candidatures · Choisis tes offres dans Candidatures », avec l'action « Choisir » à droite.
- Le bloc « 3 offres à trier » de la colonne de droite disparaît quand il n'y a rien à trier.
- La numérotation des lignes se suit : le rendez-vous ORP passe de 4 à 3.

## Valeurs

Même composant de ligne qu'aujourd'hui, sans nouveau style :

- pastille numérotée de 32 px sur téléphone, 36 px sur ordinateur ;
- titre en gras : « Préparer », puis le nombre en 600 ;
- sous-titre en gris, #596070 en clair et #ABA398 en sombre.
