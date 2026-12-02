# Paquet jobA1_maquette_2026-12-02_remise_orp

À ranger dans docs/maquette/2026-12-02/. La remise ORP en pile, validée par Kevin le 2 décembre 2026.

## Téléphone

- **OrpMoisAncien** (avec sa version Sombre) : dans l'encart « Pas encore remis à l'ORP », « Exporter (PDF) » devient « Remettre octobre ». « Déjà remis » ne change pas.
- **OrpRemisePile** (avec sa version Sombre) : une seule planche, avec les états e = 1, 2 et 3. Elle reprend le même composant que la pile de l'alerte jobup.

## Ordinateur

- **Bannière du Bilan :** « Exporter le PDF » devient « Remettre octobre ». Le changement touche les 20 planches BilanOrdinateur*.
- **Volet de 440 px à droite**, comme celui de la relance. Il est dessiné dans BilanOrdinateur et BilanOrdinateurSombre, avec les états remise = 1, 2 et 3. Par défaut, le volet est fermé.
  - En-tête : « Remettre octobre » et le bouton de fermeture.
  - Corps : la pile, avec les bandes et la carte de l'étape en cours.
  - Pied : le bouton bleu sur toute la largeur.

## Les 3 étapes, identiques sur téléphone et sur ordinateur

1. **« Exporte le formulaire »** : bouton « Exporter (PDF) ».
2. **« Envoie-le à l'ORP »** : aide « Ouvrir Job-Room ↗ », bouton « Je l'ai envoyé ».
3. **« Confirme la date d'envoi »** : la date avec « Changer », bouton « Octobre est remis ».

Ensuite :
- téléphone : l'écran OrpRemisV2 ;
- ordinateur : l'état remis actuel.

« Annuler la remise » ne change pas.

Les captures des états sont dans captures/ (e1 à e3, remise1 à remise3).
