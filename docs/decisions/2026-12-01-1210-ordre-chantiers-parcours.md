## Ordre des chantiers du parcours et « Mot de passe oublié » (Kevin, 1.12.2026, 12 h 10)

Suite de l'audit de l'onboarding du 1.12 (profil de 56 ans bloqué faute de récupération du mot de passe).

1. Ordre des chantiers : 2, puis 1, puis 3. Un chantier à la fois ; pas de chantier « 4 ».
2. Chantier 2 : « Mot de passe oublié » par un lien envoyé par e-mail. On garde le mot de passe ; pas de connexion par lien sans mot de passe pour l'instant.
   - C'est un changement de comportement : il est annoncé en 5 lignes au plus et attend l'accord de Kevin avant le code.
   - Sécurité (docs/regles-securite-donnees.md, citée dans la PR) :
     - jeton aléatoire à usage unique, valable 30 minutes, enregistré haché ;
     - même message que le compte existe ou non ;
     - limite de demandes par adresse e-mail et par adresse IP ;
     - toutes les sessions ouvertes sont fermées après le changement de mot de passe ;
     - jamais de jeton ni d'adresse e-mail dans les journaux.
   - Interface : pas encore de planche (lien sur Connexion, écran « e-mail envoyé », écran du nouveau mot de passe, lien expiré). La partie serveur peut se préparer après l'accord ; aucun écran avant les planches.
3. Postes (premiers pas) : la décision du 1.12 au matin s'applique. « + Autre poste » disparaît au 3e poste coché. La planche est corrigée (maquette version 1796123428-0bc5, PremiersPas1Postes et PremiersPas1PostesSombre) : pas d'écart à signaler. Le sous-titre reste « 3 postes au plus. ».
