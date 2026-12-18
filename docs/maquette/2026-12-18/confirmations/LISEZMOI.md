# Paquet du 18.12.2026 : confirmations sur place (InlineConfirm)

Décision de Kevin du 9.12 : une action rare qui détruit ou qu'on ne refait pas se confirme sur place, avant d'agir, sans bandeau « Annuler » ni minuteur.

Ce paquet dessine cette confirmation sur 15 écrans, au téléphone et sur ordinateur, en clair et en sombre : 60 planches, toutes nouvelles (version du 18.12, 13 h 30 : ajout de RetourEntretien et GoogleEmplois).

- Dossier `planches/` : les 60 planches.
- Dossier `captures/` : une image par planche (390 × 844 ou 1440 × 900, animations coupées).
- `controle.md` : le résultat du script de contrôle.

Les planches montrent seulement la zone concernée (en-tête, rubrique, lignes). Le reste de la page ne change pas : il reste celui de sa planche actuelle.

## 1. Le composant (le même partout)

**Où il apparaît :** à la place de la ligne, ou de la tête de carte, d'où part l'action (souvent l'entrée du menu « ⋯ »).
- Dans une carte, il prend la place de la ligne, sans cadre en plus (pas de carte dans une carte).
- Pour une action de page (Tout marquer comme lu) ou de tête de carte (Supprimer cette candidature, Masquer les premiers pas), c'est un bloc posé sous l'en-tête : fond --surface, contour de 1,5 px (--danger si l'action détruit, --action sinon), coins de 18 (--radius-card).

**Ce qu'il contient :**
1. La question, 16 px 700 --text, qui nomme l'objet : « Supprimer l'alerte « Cloud Engineer » ? ».
2. Si elle aide, une phrase sur ce qui se passe : 14 px --text-secondary.
3. Deux boutons à contour, côte à côte, 12 px d'écart :
   - **l'action** : « Supprimer », « Retirer », « Révoquer » en --danger (contour et texte). Pour une action qui ne détruit pas (Masquer, Tout marquer), elle est en --action et --primary-text, jamais pleine ;
   - **« Garder »**, en --action et --primary-text.

**Tailles :** boutons de 44 px au téléphone (--target-min), de 40 px sur ordinateur (--btn-compact), en pilule, 20 px de marge intérieure. Le bloc a 16 px de marge intérieure.

**Comportement** (celui d'InlineConfirm.vue, inchangé) :
- Le focus va sur « Garder », pour qu'Entrée ne détruise rien par mégarde. Les planches le montrent avec un anneau de 2 px --action, décalé de 2 px.
- Échap = Garder.
- `role="group"`, avec la question comme nom lu.
- « Garder » remet la ligne telle qu'elle était.
- L'action agit tout de suite, sans bandeau « Annuler » ni minuteur. Un toast noir de 5 s confirme ce qui est fait (« Alerte supprimée »).

**Mouvement :** --motion-enter à l'ouverture, --motion-exit à la fermeture ; un fondu de 150 ms si le téléphone demande moins d'animations.

## 2. Planche par planche

Pour chaque écran : 4 planches, nommées `<Écran>Confirmer`, `…Sombre`, `…ConfirmerOrdinateur` et `…ConfirmerOrdinateurSombre`.

| Écran (planches) | Route, composant | Action | Question, phrase | Bouton |
|---|---|---|---|---|
| ContactsConfirmer | Candidature › contacts, ContactsPanel | « Retirer » du ⋯ d'un contact | Retirer Marc Exemple des contacts ? Ta note sur ce contact part avec lui. | Retirer |
| ProfilsRechercheConfirmer | Réglages › Profils de recherche, ProfilesPanel | « Supprimer » du ⋯ d'un profil (jamais le principal) | Supprimer le profil « Cloud Azure » ? Les offres déjà notées gardent leur note. | Supprimer |
| ParcoursConfirmer | Mon profil › Parcours, ProfileParcours | « Supprimer » d'un document ou d'une étape | Supprimer « Attestation_stage.pdf » ? jobA1 ne s'en servira plus pour tes lettres. | Supprimer |
| AlertesConfirmer | /alertes, AlertsPanel | « Supprimer » du ⋯ d'une alerte | Supprimer l'alerte « Cloud Engineer » ? Tu ne recevras plus ses offres. Celles déjà reçues restent. | Supprimer |
| EntrainementConfirmer | S'entraîner, PracticeView | « Supprimer cet entraînement » | Supprimer cet entraînement ? Ses réponses et ses retours seront effacés. | Supprimer |
| RendezVousOrpConfirmer | Rendez-vous ORP, OrpMeetingView | « Supprimer » du ⋯ d'un rendez-vous | Supprimer le rendez-vous ORP du 8 décembre ? Tes questions et tes notes de préparation sont effacées aussi. | Supprimer |
| QuestionsEntretienConfirmer | Préparer le rendez-vous, MeetingPrepSheet | « Supprimer » du ⋯ d'une question | Supprimer la question « … » ? | Supprimer |
| CandidatureConfirmer | Envoyée, SentDetail et ApplicationPanel | « Supprimer » du ⋯ de la candidature (bloc sous l'en-tête) | Supprimer cette candidature ? Elle sort de tes recherches ORP de novembre et de ton bilan. | Supprimer |
| AccueilConfirmer | Accueil et Aujourd'hui, TodayView | « Masquer » les premiers pas (bloc à la place de la carte) | Masquer les premiers pas pour de bon ? Tu les retrouves dans Compte › Aide. | Masquer (bleu) |
| PreparerConfirmer | Ma candidature › Postuler, PreparationView | « Je n'ai pas postulé » | Retirer cette candidature ? L'offre revient en préparation et sort de tes recherches ORP. | Retirer |
| NotificationsConfirmer | Notifications, NotificationsView | « Tout marquer comme lu » (bloc sous l'en-tête) | Tout marquer comme lu ? Tes 14 notifications non lues passent en lues. | Tout marquer (bleu) |
| ReglagesAgendaConfirmer | Réglages › Agenda, AgendaPanel | « Révoquer » le lien | Révoquer le lien de l'agenda ? Ton agenda ne recevra plus tes rendez-vous. Il faudra créer un nouveau lien. | Révoquer |
| RetourEntretienConfirmer | Candidature › retours d'entretien, InterviewForm | « Supprimer ce retour » | Supprimer le retour « Entretien technique · 19 nov. » ? Tes notes sur cet entretien seront effacées. | Supprimer |
| GoogleEmploisConfirmer | Accueil et Aujourd'hui, TodayView | « Masquer » la carte Google Emplois (bloc à la place de la carte) | Masquer la carte Google Emplois pour de bon ? Le lien reste dans Candidatures quand la liste est vide. | Masquer (bleu) |
| ReglagesExtensionConfirmer | Réglages › Extension, ExtensionPanel | « Révoquer » un navigateur | Révoquer Firefox sur Windows ? L'extension de ce navigateur est déconnectée. Il faudra la relier à nouveau. | Révoquer |

Changements de comportement pour Code (à annoncer avant de coder, §2 de CLAUDE.md) :

- Ces actions passent aujourd'hui par un bandeau « Annuler » de 6 s (offerUndo dans OrpMeetingView, PracticeView, PreparationView, TodayView, ContactsPanel, ProfilesPanel, ProfileParcours, AlertsPanel, MeetingPrepSheet, AgendaPanel, ExtensionPanel).
- Elles passent à InlineConfirm, puis au toast de 5 s, sans « Annuler ».
- « Tout marquer comme lu » agit aujourd'hui sans rien demander. « Supprimer » d'une candidature (SentDetail, ApplicationPanel) remonte l'événement `remove` à la page qui le traite : Code vérifie ce qui s'y passe aujourd'hui.

## 3. Contrôle (script controle.py, 18.12 12:29)

Sur les 60 planches (52 à 12 h 29, 8 à 13 h 25), 0 écart dans les 15 contrôles :

- couleur hors jeton, espacement hors grille, rayon hors jeton, taille hors échelle, tiret cadratin, date relative ;
- contraste, cible téléphone, cible ordinateur, nom lu, police, texte sous 12 px, débordement, texte sombre sur fond sombre, fond clair en sombre.

Le détail est dans `controle.md`. Le premier passage avait trouvé 24 espacements de 6 px dans le lien de retour sur ordinateur, ramenés à 8 px.

**Contrôles faits à l'œil :** les 26 premières captures du téléphone, les 2 nouvelles du téléphone en clair, et 6 des 30 captures de l'ordinateur.

## 4. Questions (chacune avec ma recommandation)

1. **La toile est pleine** (512 fichiers maximum), donc ces 52 planches ne sont pas sur la toile de la maquette, seulement dans ce paquet. Recommandation : une deuxième toile « jobA1 · 2 » pour les paquets à partir du 18.12, plutôt que de retirer des planches d'historique.
2. **« Masquer les premiers pas » et « Tout marquer comme lu »** ne détruisent rien, mais Kevin les a mis dans la liste : confirmées sur place, avec un bouton bleu et non rouge. Recommandation : garder ainsi.
3. **Le texte du toast après chaque action** (« Alerte supprimée », « Contact retiré », « Lien révoqué »…) n'est pas dessiné : il suit la règle des messages du 1.12. Recommandation : Code les écrit au passé, avec le nom de l'objet quand il tient.
