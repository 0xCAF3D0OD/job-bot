## Remise ORP en pile (Kevin, 02.12.2026, 12 h 15)

Planches : jobA1_maquette_2026-12-02_remise_orp (OrpRemisePile, OrpMoisAncien, BilanOrdinateur états remise = 1, 2, 3,
avec leur version Sombre). Accord sur les quatre points annoncés : date d'envoi enregistrée par le serveur, écran poussé
avec sa propre adresse sur téléphone, étapes 1 et 2 sans enregistrement, volet de 440 px sur ordinateur.

Téléphone

1. Entrée : dans l'encart « Pas encore remis à l'ORP » (OrpMoisAncien), « Exporter (PDF) » devient « Remettre octobre »
   (le mois concerné). Texte de l'encart : « Trois étapes : exporter, envoyer, confirmer. » « Déjà remis » ne change pas.
2. « Remettre octobre » ouvre un écran poussé avec sa propre adresse : le bouton retour du téléphone et la flèche de
   l'en-tête ramènent au Bilan. Titre « Remettre octobre », le mois en écriture manuscrite comme sur la planche.
3. Pile, même composant que l'alerte jobup (bandes, « Modifier », pas de poignée à l'étape 1, bouton noir en bas) :
   1. « Exporte le formulaire » : « Exporter (PDF) » lance l'export existant, puis passe à 2.
   2. « Envoie-le à l'ORP » : aide « Ouvrir Job-Room ↗ » (nouvel onglet), bouton « Je l'ai envoyé ».
   3. « Confirme la date d'envoi » : aujourd'hui par défaut. « Changer » ouvre le sélecteur de date existant, limité
      entre le 1er du mois remis et aujourd'hui. « Octobre est remis » enregistre la remise avec cette date, puis
      affiche OrpRemisV2 (« Annuler · 8 s » ne change pas).
4. Les étapes 1 et 2 n'enregistrent rien. Rouvrir la pile repart de l'étape 1.

Ordinateur

5. Bannière du Bilan : « Exporter le PDF » devient « Remettre octobre ». « Déjà remis » ne change pas.
6. Volet de 440 px, même composant que la relance : fond assombri, Échap et la croix ferment, focus piégé, retour du
   focus sur « Remettre octobre » à la fermeture. Même pile et mêmes libellés. Bouton bleu dans le pied du volet.

Pour les deux

7. Ne rien retirer : l'export PDF, « Déjà remis » et « Annuler la remise » restent.
8. La date d'envoi enregistrée est une donnée de l'utilisateur : la PR cite les règles de
   docs/regles-securite-donnees.md concernées (R-1).
9. Tests : passage de 1 à 3 ; « Modifier » revient à l'étape ; date par défaut = aujourd'hui ; date hors limites
   refusée ; rien n'est enregistré si on ferme avant l'étape 3 ; « Déjà remis » marche toujours ; le retour du téléphone
   ramène au Bilan.
10. Attendre que le composant de pile de l'onboarding soit sur main. Une PR pour le téléphone, une pour l'ordinateur.
    Captures planche | app à 390×844 et 1440×900, en clair et en sombre, pour l'entrée et chaque étape.
