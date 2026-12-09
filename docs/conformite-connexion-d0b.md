# Conformité de la connexion, du mot de passe et des accès (audit D0b, zone 9)

Suite de conformite-premiers-pas-d0b.md (PR #1120). Même format et même méthode : la planche la plus récente à gauche, l'app à droite, le clair en haut, le sombre en bas. Démo locale sur `main` au commit `202d780`.

Cette zone couvre les pages sans connexion :
- Connexion (téléphone et ordinateur) ;
- Mot de passe oublié : formulaire, « Regarde tes e-mails », nouveau mot de passe, mot de passe trouvé dans des fuites, lien expiré ;
- Accès (lien d'invitation : choisir son identifiant et son mot de passe) ;
- Confirmation de l'adresse e-mail : adresse confirmée, lien expiré.

18 écrans, 36 planches avec les sombres. Les planches Connexion et ConnexionOrdinateur du 13.11 et du 18.11 (maquette-map.md) sont remplacées par celles du 2.12 ; les planches Acces du paquet acces-coordonnees (1.12) par celles du paquet etats-email-v2 (1.12).

Planches les plus récentes :
- téléphone : `docs/maquette/2026-12-02/maquettes/` (lot 2 et lot 6 du 2.12 : « Protection des données » en bas des pages sans connexion) pour Connexion, MotDePasseOublie, …Envoye, …Nouveau, …NouveauFuite, …Expire, AdresseConfirmee et AdresseLienExpire ; `docs/maquette/2026-12-01/etats-email-v2/` pour Acces ;
- ordinateur : `docs/maquette/2026-12-02/maquettes/` pour ConnexionOrdinateur ; `docs/maquette/2026-12-01/mot-de-passe/` pour MotDePasseOublie, …Envoye et …Expire ; `etats-email-v2` pour MotDePasseNouveauOrdinateur et AccesOrdinateur ; `logo-fuite` pour MotDePasseNouveauFuiteOrdinateur ; `confirmation-adresse` pour AdresseConfirmeeOrdinateur et AdresseLienExpireOrdinateur.

Méthode propre à cette zone, en plus de celle de conformite.md :
- **Déconnecté** : `/api/auth/me` répond 401.
- **Connexion** : deux captures. Celle de la démo (aucun fournisseur Apple, Google, Microsoft configuré, demande de compte fermée : « Pas encore de compte ? L'accès se fait sur invitation. ») et celle de la planche, avec `/api/auth/providers` qui annonce les trois fournisseurs et `/api/auth/signup` ouvert.
- **Regarde tes e-mails** : identifiant saisi, `/api/auth/password/forgot` répond 200.
- **Nouveau mot de passe** : `/api/auth/links/abc` répond un lien de réinitialisation ; « motdepasse » saisi (10 sur 15, comme la planche).
- **Fuite** : « motdepasse12345 » saisi puis « Enregistrer » ; le serveur répond 422 avec son vrai message (`PWNED_REFUSAL`).
- **Lien expiré** : `/api/auth/links/abc` répond 404.
- **Accès** : lien d'invitation valable jusqu'au 8 décembre.
- **Adresse** : `/api/auth/email/confirm/abc` répond 200 (confirmée) ou 410 (expiré).

| # | Écran | Planche | Planche du | Taille | Classement |
|---|---|---|---|---|---|
| 1 | Connexion | Connexion | 2.12 | 390 | écarts mineurs |
| 2 | Mot de passe oublié | MotDePasseOublie | 2.12 | 390 | conforme |
| 3 | Regarde tes e-mails | MotDePasseEnvoye | 2.12 | 390 | conforme |
| 4 | Nouveau mot de passe | MotDePasseNouveau | 2.12 | 390 | conforme |
| 5 | Mot de passe dans des fuites | MotDePasseNouveauFuite | 2.12 | 390 | conforme |
| 6 | Lien expiré | MotDePasseExpire | 2.12 | 390 | conforme |
| 7 | Accès, choisir ses identifiants | Acces | 1.12 (etats-email-v2) | 390 | conforme |
| 8 | Adresse confirmée | AdresseConfirmee | 2.12 | 390 | conforme |
| 9 | Lien de confirmation expiré | AdresseLienExpire | 2.12 | 390 | conforme |
| 10 | Connexion | ConnexionOrdinateur | 2.12 | 1440 | écarts mineurs |
| 11 | Mot de passe oublié | MotDePasseOublieOrdinateur | 1.12 | 1440 | conforme |
| 12 | Regarde tes e-mails | MotDePasseEnvoyeOrdinateur | 1.12 | 1440 | conforme |
| 13 | Nouveau mot de passe | MotDePasseNouveauOrdinateur | 1.12 (etats-email-v2) | 1440 | conforme |
| 14 | Mot de passe dans des fuites | MotDePasseNouveauFuiteOrdinateur | 1.12 (logo-fuite) | 1440 | conforme |
| 15 | Lien expiré | MotDePasseExpireOrdinateur | 1.12 | 1440 | conforme |
| 16 | Accès, choisir ses identifiants | AccesOrdinateur | 1.12 (etats-email-v2) | 1440 | conforme |
| 17 | Adresse confirmée | AdresseConfirmeeOrdinateur | 1.12 | 1440 | conforme |
| 18 | Lien de confirmation expiré | AdresseLienExpireOrdinateur | 1.12 | 1440 | conforme |

Total : 16 conformes, 2 avec écarts mineurs, aucun à refaire, aucune question.

**Écarts communs**, pas répétés écran par écran :
- **Bordure des champs** plus foncée que sur les planches : voulu, règle « Champ (apparence) » de docs/regles-ui-ergonomie.md (`--field-border`, 3:1 au moins, WCAG 1.4.11).
- **Icône de l'horloge** (liens expirés) en orange `#B4631F` au lieu du rouge orangé des planches : voulu, décision du 18.11 (orange `#B4631F` partout).
- **Illustration en sombre** (ordinateur, moitié gauche) : les bras, les jambes et les traits autour des personnages sont lilas clair dans l'app, bleu nuit sur les planches. C'est la variante sombre de l'image de la scène « groupe » (TroupeScene). Écart mineur, pas répété dans le classement.
- Sur ordinateur, la scène est un peu plus petite et la phrase du dessous 12 px plus haut.

Aucune nouvelle question de maquette dans cette zone.

## Téléphone

### 1. Connexion (390) · écarts mineurs
![Connexion, planche](maquette/2026-12-09/conformite/d0b-connexion/ct-connexion-sso.png)
- Avec les trois fournisseurs et la demande de compte ouverte (état de la planche) : bandeau illustré, « Content de te revoir. », Apple en noir, Google et Microsoft à contour, « ou avec ton identifiant », champs, « Mot de passe oublié ? », « Se connecter ».
- Espacements un peu plus grands à chaque bloc : le formulaire finit environ 30 px plus bas que la planche, et la ligne « Pas encore de compte ? Créer un compte » passe sous le bas de l'écran de 844 px (il faut défiler pour la voir).
- Œil du mot de passe : œil ouvert (« Afficher ») dans l'app, œil barré sur la planche.
- Dans la démo (aucun fournisseur, comptes sur invitation, capture [ct-connexion](maquette/2026-12-09/conformite/d0b-connexion/ct-connexion.png)) : pas de boutons de fournisseur ni de séparateur, et « Pas encore de compte ? L'accès se fait sur invitation. » avec « Protection des données ». État non dessiné, cohérent avec la planche.

### 2. Mot de passe oublié (390) · conforme
![Mot de passe oublié](maquette/2026-12-09/conformite/d0b-connexion/ct-oublie.png)
- Flèche, logo, titre, phrase, « Identifiant ou e-mail », « Recevoir le lien », « Retour à la connexion », « Protection des données ». La planche montre le champ rempli.

### 3. Regarde tes e-mails (390) · conforme
![Regarde tes e-mails](maquette/2026-12-09/conformite/d0b-connexion/ct-envoye.png)

### 4. Nouveau mot de passe (390) · conforme
![Nouveau mot de passe](maquette/2026-12-09/conformite/d0b-connexion/ct-nouveau.png)
- Pastille « Tes autres appareils seront déconnectés », compteur « 10 sur 15 » et barre, « Enregistrer » éteint. Le champ a le contour du focus (curseur dedans).

### 5. Mot de passe dans des fuites (390) · conforme
![Fuite](maquette/2026-12-09/conformite/d0b-connexion/ct-fuite.png)
- Sans la pastille, champ au contour rouge, encart rouge « Ce mot de passe circule déjà dans des fuites connues. Choisis-en un autre. », « Enregistrer » allumé.

### 6. Lien expiré (390) · conforme
![Lien expiré](maquette/2026-12-09/conformite/d0b-connexion/ct-expire.png)

### 7. Accès, choisir ses identifiants (390) · conforme
![Accès](maquette/2026-12-09/conformite/d0b-connexion/ct-acces.png)
- « Ton compte jobA1 », pastille « Lien valable jusqu'au 8 décembre », deux champs, compteur « 0 sur 15 », « Créer mon compte » éteint, « Ce que jobA1 garde sur toi ».

### 8. Adresse confirmée (390) · conforme
![Adresse confirmée](maquette/2026-12-09/conformite/d0b-connexion/ct-adresse-ok.png)

### 9. Lien de confirmation expiré (390) · conforme
![Lien de confirmation expiré](maquette/2026-12-09/conformite/d0b-connexion/ct-adresse-expire.png)

## Ordinateur

### 10. Connexion (1440) · écarts mineurs
![Connexion, planche](maquette/2026-12-09/conformite/d0b-connexion/co-connexion-sso.png)
- Deux moitiés : scène et phrase à gauche, formulaire à droite avec les mêmes éléments que le téléphone et le sous-titre « Tes offres, tes candidatures et tes justificatifs ORP, au même endroit. ».
- Bloc du formulaire environ 20 px plus haut que la planche.
- « Créer un compte » en gras bleu sans soulignement (souligné sur la planche) ; œil ouvert au lieu de l'œil barré (comme le n° 1).
- Dans la démo : [co-connexion](maquette/2026-12-09/conformite/d0b-connexion/co-connexion.png), sans fournisseurs, comptes sur invitation.

### 11. Mot de passe oublié (1440) · conforme
![Mot de passe oublié](maquette/2026-12-09/conformite/d0b-connexion/co-oublie.png)

### 12. Regarde tes e-mails (1440) · conforme
![Regarde tes e-mails](maquette/2026-12-09/conformite/d0b-connexion/co-envoye.png)

### 13. Nouveau mot de passe (1440) · conforme
![Nouveau mot de passe](maquette/2026-12-09/conformite/d0b-connexion/co-nouveau.png)

### 14. Mot de passe dans des fuites (1440) · conforme
![Fuite](maquette/2026-12-09/conformite/d0b-connexion/co-fuite.png)

### 15. Lien expiré (1440) · conforme
![Lien expiré](maquette/2026-12-09/conformite/d0b-connexion/co-expire.png)

### 16. Accès, choisir ses identifiants (1440) · conforme
![Accès](maquette/2026-12-09/conformite/d0b-connexion/co-acces.png)

### 17. Adresse confirmée (1440) · conforme
![Adresse confirmée](maquette/2026-12-09/conformite/d0b-connexion/co-adresse-ok.png)

### 18. Lien de confirmation expiré (1440) · conforme
![Lien de confirmation expiré](maquette/2026-12-09/conformite/d0b-connexion/co-adresse-expire.png)
