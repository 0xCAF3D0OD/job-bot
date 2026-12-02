# Paquet jobA1_maquette_2026-12-02_lot6

À ranger dans docs/maquette/2026-12-02/. Toutes les planches existent en clair et en sombre, et ont leur capture dans captures/.

## 1. Administration › Plateforme : modifier un champ (AdministrationOrdinateurPlateformeModifier)

- « Modifier » remplace la valeur par un champ de 440 px, dans la ligne.
- À droite du champ : « Annuler » à contour, puis « Enregistrer » plein, de la largeur de leur texte.
- La ligne garde sa hauteur de 60 px.
- Un seul champ peut être ouvert à la fois.
- AdministrationOrdinateurPlateforme est joint comme référence pour l'état fermé.

## 2. Alertes reçues (AlertesRecues, AlertesRecuesOrdinateur)

- **Moins d'offres lues qu'annoncées :**
  - téléphone : « 2 sur 10 · 2 nouvelles » ;
  - ordinateur : « 2 sur 10 » dans la colonne Offres, avec « sur 10 » en gris.
- **Reçue, aucune offre lue :**
  - téléphone : texte neutre « Aucune offre lue » ;
  - ordinateur : pastille neutre et lien « Ouvrir jobup ↗ ».
- Si le nombre annoncé est inconnu, l'affichage ne change pas.

## 3. Adresse d'alerte sans « + »

- L'adresse affichée devient kevin-0mwdr89t@joba1.ch.
- Planches : OnboardingAlertePile2, OnboardingOrdinateurAlertePile2, AlertesOrdinateurSite.

## 4. Poignée de la pile

OnboardingAlertePile1 n'a plus de poignée visible. L'élément garde sa place, en `visibility:hidden` et `aria-hidden`.

## 5. Lien « Protection des données » sur les pages sans connexion (téléphone)

- Planches : MotDePasseOublie, MotDePasseEnvoye, MotDePasseExpire, MotDePasseNouveau, MotDePasseNouveauFuite, AdresseConfirmee, AdresseLienExpire.
- Même lien que sur Connexion, en dernier dans la colonne :
  - 4 px sous un lien ;
  - 14 px sous un bouton.
