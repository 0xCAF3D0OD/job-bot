# États et messages, maquette du 01.12.2026 (v2)

Version de la maquette : 1796131736-970b. Remplace le paquet etats_email du même jour.

Règle des messages (décision de Kevin, 01.12) :
1. Dans le champ : état ou action à droite du champ, seulement si l'action et la valeur tiennent sans être coupées.
2. Encart doux (fond beige, icône info dedans) : information neutre qui reste, par exemple « Pré-rempli depuis ton CV · Vérifie avant d'enregistrer. ».
3. Encart orange (fond orange pâle, bordure) : avertissement qui reste tant que la situation dure, par exemple « Limite d'envoi atteinte. Nouvel essai possible dans 1 heure. ».
4. Toast noir : confirmation courte d'une action qu'on vient de faire (« Lien envoyé · Regarde tes e-mails »), role="status", 4 s. Jamais pour une information qu'il faut lire pour continuer.
Pas de ligne « icône + phrase » posée seule sous un champ.

Écrans :
- Coordonnées (téléphone et ordinateur, clair et sombre, tous les états) : encart doux en haut à la place de la pastille « Repris de ton CV ».
  Sur ordinateur, « Prénom et nom » et « E-mail » prennent toute la largeur, pour que l'état tienne dans le champ.
  États de l'e-mail : « Confirmer », « Renvoyer » plus le toast, encart orange de limite (plus de bouton grisé), « ✓ Confirmée ».
- Acces et MotDePasseNouveau : pastilles inchangées par rapport au paquet etats_email.
