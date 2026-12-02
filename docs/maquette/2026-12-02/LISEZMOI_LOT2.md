# Paquet jobA1_maquette_2026-12-02_lot2

À ranger dans docs/maquette/2026-12-02/, à côté du paquet « alerte_pile ».

## 1. Liens légaux sur téléphone (décidé le 2 décembre 2026)

- **Compte › « Confidentialité et aide »**, dans cet ordre :
  - Mes données
  - L'IA et tes données
  - Protection des données
  - À propos de jobA1
  - Aide
- **Planches :** Compte, CompteSombre, CompteImage.
- **« Se déconnecter » :** même largeur (20 à 370 px), même arrondi (18 px) et même bordure que les autres cartes. L'icône fait 22 px et est alignée sur celles de la liste.
- **APropos et AProposSombre (/a-propos, page existante), dans cet ordre :**
  1. Carte « Conditions d'utilisation › / Accessibilité › / Version ».
  2. « Pourquoi jobA1 », dans une carte.
  3. « Ce que jobA1 promet », une carte avec une ligne par promesse, séparées par des traits.
  4. « Qui est derrière », une carte : le texte, puis « Voir le code ↗ ».
  5. La mention GeoNames et CC BY 4.0 dans un encart doux, tout en bas. Elle est obligatoire pour la licence et doit rester visible.
- **Libellé :** « Données personnelles » devient « Protection des données » partout, téléphone et ordinateur. Planches : Connexion, ConnexionSombre, ConnexionOrdinateur, ConnexionOrdinateurSombre.
- **Pages sans connexion sur téléphone :** seul le lien « Protection des données » reste en bas.

## 2. Alerte avec l'extension en pile (ordinateur)

- **Planches :** OnboardingOrdinateurAlerteExtPileInstaller, OnboardingOrdinateurAlerteExtPile et OnboardingOrdinateurAlerteExtPileSuivi, avec leur version Sombre.
- **Même modèle que la pile « à la main » :** l'action principale est dans le pied de page.
- **Suivi :** l'avancement est une liste à traits, avec l'état à droite de chaque ligne : une coche, ou un rond qui tourne. Il n'y a pas de bouton principal.

## 3. Apparence (ordinateur)

- La petite fenêtre « Auto › » est remplacée par un sélecteur « Clair / Sombre / Auto » dans la ligne. Il est sémantiquement un groupe de boutons radio, `role="radiogroup"`.
- **Référence :** ReglagesOrdinateur et ReglagesOrdinateurSombre. Le même composant est appliqué au panneau « Mon compte » des 137 écrans d'ordinateur de la maquette.

## 4. Administration (ordinateur)

- **Planches :** AdministrationOrdinateur et AdministrationOrdinateurSombre. Seul l'onglet « Comptes » est dessiné.
- **Onglets :** Comptes, Invitations, Suivi, Plateforme. Toutes les sections actuelles de PlatformPanel y sont réparties, rien n'est retiré.
  - Comptes : demandes en attente et comptes.
  - Invitations : inviter quelqu'un et les invitations en cours.
  - Suivi : premiers pas et test utilisateurs.
  - Plateforme : sauvegardes, plafond total de l'IA, dépense du mois, mentions de « Protection des données », accès à la base.
- **Comptes :**
  - Les demandes en attente sont en haut.
  - Recherche, filtres (Tous, Essentiel, Plus, Suspendus), tri par dernière connexion, pages de 25 comptes.
  - Tableau d'une ligne de 60 px par compte : compte et date de création, dernière connexion, IA ce mois, offres, formule, plafond IA, puis « ⋯ » (lien de nouveau mot de passe, suspendre ou réactiver, supprimer).
  - L'IA du mois passe en orange au-delà de 80 % du plafond.
  - Un compte suspendu affiche une pastille neutre « Suspendu ».
- **Pas encore dessiné (s'arrêter et demander) :** les onglets Invitations, Suivi et Plateforme.

## 5. Accord avant la première dictée

- **Planches :** AssistantDictee, AssistantDicteeSombre, AssistantOrdinateurDictee.
- **Encart doux dans la zone de saisie,** jamais une carte dans la carte. Il contient une icône de micro et un texte court.
- **Boutons :** « Annuler » à contour, puis « Dicter » plein, chacun de la largeur de son texte. Ils sont arrondis à 20 px, comme les autres boutons de l'app.
- **Ordre des boutons :** le même que celui de la demande du navigateur qui suit (« Bloquer », puis « Autoriser »).
- **Fréquence :** l'encart ne s'affiche qu'avant la première dictée. Ensuite, c'est seulement la demande du navigateur.
- **Pas encore dessiné :** l'ordinateur en sombre (il n'existe pas de planche AssistantOrdinateurSombre).
