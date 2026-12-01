# Mot de passe oublié, maquette du 01.12.2026

Version de la maquette : 1796124216-a267.

- `maquettes/` : planches HTML. Elles font foi pour les valeurs exactes (couleurs, tailles, espacements, textes). Ouvrir avec `support.js` dans le même dossier.
- `captures/` : rendu de chaque planche (390×844 et 1440×900), seulement pour comparer.

Écrans :
- Connexion : lien « Mot de passe oublié ? » sous le mot de passe (Connexion, ConnexionSombre, ConnexionOrdinateur, ConnexionOrdinateurSombre nouvelle).
- MotDePasseOublie : « Identifiant ou e-mail », bouton « Recevoir le lien ».
- MotDePasseEnvoye : « Regarde tes e-mails », message identique que le compte existe ou non.
- MotDePasseNouveau : 15 caractères au moins, compteur, « Enregistrer » désactivé avant 15.
- MotDePasseExpire : « Recevoir un nouveau lien ».

Chaque écran existe en téléphone et ordinateur, clair et sombre.
Absent : l'écran « Confirme ton adresse » dans Coordonnées. S'arrêter et le demander.

Ajout (paquet jobA1_maquette_2026-12-01_logo_fuite, version 1796130324-8310) :
- MotDePasseNouveauFuite : mot de passe présent dans des fuites connues. Bordure du champ en rouge, aria-invalid, message role="alert" : « Ce mot de passe circule déjà dans des fuites connues. Choisis-en un autre. » (téléphone et ordinateur, clair et sombre). Les planches PremiersPas du même paquet vont avec l'onboarding.
