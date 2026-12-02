## Justificatifs remis : « Annuler · 10 s », puis « Mois précédents » (Kevin, 01.12.2026, 16 h 46)

Planches OrpRemisV2 et OrpRemisV2Sombre (maquette 1796139499-715e) ; accord de Kevin sur l'annonce en 5 lignes.

- « Déjà remis » (ordinateur) ou le cercle de la tâche (téléphone) enregistre la remise tout de suite, comme avant.
- Le bandeau « <mois> est remis ! » montre « Annuler · N s », de 10 à 1 (le « 8 s » de la planche est une image prise
  pendant le décompte), et une barre de 4 px en bas qui se vide en 10 s (#1F7A4D à 55 % ; sombre #62D497).
- Le compte à rebours se met en pause pendant le survol ou le focus (WCAG 2.2.1).
- Une seule annonce, à l'apparition (role="status") : « <Mois> remis. Annuler disponible 10 secondes. »
- À 0, le bandeau se replie (sans animation si prefers-reduced-motion) et le mois passe dans « Mois précédents »,
  marqué « Remis le <date> ». Un mois remis ne revient plus en tête de Bilan › ORP.
- L'annulation reste possible ensuite : « Mois précédents › <mois> › Annuler la remise », le même appel qu'« Annuler ».
