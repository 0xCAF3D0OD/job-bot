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

### Précisions de Kevin sur « Mot de passe oublié » (1.12.2026, 12 h 28)

Le plan annoncé est accepté avec ces changements.

1. Adresse d'envoi : jamais l'e-mail lu dans le CV tant qu'il n'est pas confirmé (risque de prise de compte, OWASP « Forgot Password Cheat Sheet »).
   - Confirmation de l'adresse du profil : lien « Confirme ton adresse », à usage unique, valable 24 heures, jeton enregistré haché, envoyé quand l'adresse est enregistrée ou modifiée dans Coordonnées.
   - Le lien de réinitialisation ne part qu'à une adresse confirmée. Adresse non confirmée : rien ne part, et le message affiché est le même.
   - Champ de la demande : « Identifiant ou e-mail ». On cherche l'identifiant, ou une adresse confirmée.
   - C'est un ajout de comportement : il est annoncé en 5 lignes avant d'être codé.
2. Mot de passe (NIST SP 800-63B) : 15 caractères au moins, 64 au plus au minimum, collage autorisé, aucune règle de composition, refus des mots de passe connus comme fuités (liste locale ou API k-anonyme de Have I Been Pwned). Les mots de passe existants restent valables jusqu'au prochain changement.
3. Reste du plan validé : message identique, lien de 30 minutes à usage unique, jeton haché, 3 demandes par heure par adresse et 10 par adresse IP, sessions fermées après le changement, ni jeton ni adresse dans les journaux, lien de 24 heures de l'exploitant inchangé.
4. E-mail : Kevin crée noreply@joba1.ch chez Infomaniak (SPF, DKIM, DMARC) et met le mot de passe SMTP dans jobbot.env, jamais dans le dépôt. L'envoi est derrière une variable de configuration. Tant que SMTP n'est pas configuré : aucune erreur visible, le même message, et une ligne de journal sans adresse ni jeton.
5. Planches : maquette version 1796124216-a267, rangée dans docs/maquette/2026-12-01/mot-de-passe/. Les planches HTML de maquettes/ font foi pour les valeurs ; les captures servent seulement à comparer.
   - Téléphone : Connexion, MotDePasseOublie, MotDePasseEnvoye, MotDePasseNouveau, MotDePasseExpire, chacune avec sa version Sombre.
   - Ordinateur : ConnexionOrdinateur, ConnexionOrdinateurSombre (nouvelle), MotDePasseOublieOrdinateur, MotDePasseEnvoyeOrdinateur, MotDePasseNouveauOrdinateur, MotDePasseExpireOrdinateur, chacune avec sa version Sombre.
   - Lien « Mot de passe oublié ? » sous le champ Mot de passe, aligné à droite, cible de 44 px.
   - Nouveau mot de passe : compteur « 10 sur 15 » avec barre, « Enregistrer » désactivé avant 15 caractères, mention « Tes autres appareils seront déconnectés. ».
   - E-mail envoyé : bouton plein « Retour à la connexion », lien « Renvoyer le lien » (soumis à la limite de demandes).
   - Lien expiré : bouton plein « Recevoir un nouveau lien », lien « Retour à la connexion ».
   - Pas de planche pour l'écran « Confirme ton adresse » dans Coordonnées : s'arrêter et la demander avant de coder cet écran.

### Confirmation de l'adresse e-mail (Kevin, 1.12.2026, 12 h 35)

Plan accepté : un e-mail « Confirme ton adresse » part quand l'adresse est enregistrée ou modifiée dans Coordonnées ; lien à usage unique de 24 heures, jeton enregistré haché ; l'adresse redevient non confirmée si elle change ; migration 0100 avec l'adresse confirmée et sa date sur le compte ; aucune adresse confirmée d'office. En plus :

1. Pas de commande d'envoi groupé. Les adresses viennent des CV et peuvent être fausses : un e-mail de jobA1 envoyé à un inconnu révèle une recherche d'emploi et un suivi ORP (nLPD art. 5, données sensibles). À la place :
   - une notification dans l'app « Confirme ton adresse e-mail » pour les comptes qui ont une adresse non confirmée ; elle ouvre Coordonnées ;
   - l'envoi part seulement quand la personne touche « Envoyer le lien ».
   La notification reprend le modèle de ligne de la planche Notifications existante : aucun nouvel élément.
2. Quand une adresse confirmée est remplacée, un e-mail part à l'ancienne adresse : « Ton adresse jobA1 a été changée », sans lien d'action (OWASP).
3. « Envoyer le lien » : 3 envois par heure et par compte au plus. Jeton enregistré haché. Ni l'adresse ni le jeton dans les journaux.
4. Planches : maquette version 1796124827-1375, rangée dans docs/maquette/2026-12-01/confirmation-adresse/.
   - CoordonneesTelAConfirmer, CoordonneesTelConfirmee, CoordonneesOrdinateurAConfirmer, CoordonneesOrdinateurConfirmee, chacune avec sa version Sombre. Sous le champ E-mail : « Pas encore confirmée » (orange) avec le lien « Envoyer le lien », ou « Confirmée » (vert). Sur ordinateur, la ligne est sous la colonne E-mail. Le reste de la page ne change pas.
   - AdresseConfirmee et AdresseLienExpire, en téléphone et ordinateur, clair et sombre.
5. L'envoi SMTP et la règle du mot de passe peuvent se préparer tout de suite.
