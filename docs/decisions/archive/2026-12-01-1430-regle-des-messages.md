## Règle des messages (Kevin, 1.12.2026)

Décision de Kevin du 1.12.2026, avec le paquet jobA1_maquette_2026-12-01_etats_email_v2 (version 1796131736-970b,
docs/maquette/2026-12-01/etats-email-v2/). Elle remplace la règle de 14 h 20.

1. Dans le champ : l'état ou l'action va à droite dans le champ, seulement si la valeur et l'action tiennent sans être coupées.
2. Encart doux (fond beige #EDE6D6, texte #5E5341, icône info dedans ; sombre #2C2722 / #CFC6B8) : une information neutre qui reste.
3. Encart orange (fond #FBF0DF, bordure #EBCB9A, texte #8A4B0F ; sombre #3A281E / #6B4526 / #FFB08A) : un avertissement qui reste tant que la situation dure.
4. Toast noir : la confirmation courte d'une action qu'on vient de faire, role="status", 4 s. Jamais pour une information qu'il faut lire pour continuer.

Pas de ligne « icône + phrase » posée seule sous un champ.

Coordonnées (téléphone et ordinateur, clair et sombre, tous les états) :
- en haut, la pastille « Repris de ton CV · vérifie puis enregistre » devient l'encart doux « Pré-rempli depuis ton CV · Vérifie avant d'enregistrer. » ;
- sur ordinateur, « Prénom et nom » et « E-mail » prennent toute la largeur ;
- e-mail à confirmer : « Confirmer » dans le champ ;
- lien envoyé : « Renvoyer » dans le champ, et le toast « Lien envoyé · Regarde tes e-mails » ;
- limite atteinte : plus de bouton dans le champ, encart orange sous le champ « Limite d'envoi atteinte. Nouvel essai possible dans 1 heure. » (role="status") ;
- confirmée : « ✓ Confirmée » en vert dans le champ.

Acces et MotDePasseNouveau : pastilles inchangées par rapport au paquet précédent.
