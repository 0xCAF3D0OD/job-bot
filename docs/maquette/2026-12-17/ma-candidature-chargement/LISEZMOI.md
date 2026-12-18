# jobA1 · Ma candidature, chargement (téléphone) · 17.12.2026, soir

Nouvelles :
- MaCandidatureChargement · Téléphone · clair · route /candidatures/offres/:id/preparer, état chargement
- MaCandidatureChargementSombre · Téléphone · sombre · même route

Modifiées :
- OnboardingOrdinateurProfil et OnboardingOrdinateurProfilSombre : l’adresse e-mail fictive lea.martin@exemple.ch devient camille.exemple@exemple.ch. Remplace la planche du paquet 2 du 17.12.

Retirées : aucune.

## Ce que montre l’état chargement

Il part de la planche chargée MaCandidatureV2 (étape Lettre). Rien ne bouge quand les données arrivent (consignes §3.2).
- Déjà là : en-tête « Ma candidature », ligne de l’offre (tuile, titre, entreprise, lieu, connus depuis la liste ou l’adresse), onglets Lettre / CV / Postuler.
- Blocs gris à la place exacte du contenu : la ligne « Moderne · Français » et « Changer », la légende « Repris de l’annonce », puis dans la feuille le nom, le sous-titre et les 15 lignes de la lettre, sur la même hauteur de ligne (24 px).
- La feuille reste blanche avec son trait bleu, aussi en sombre (règle « papier » du 14.12).
- Mesuré : la feuille commence à 240 px et finit à 746 px, comme dans l’état chargé, en clair et en sombre.
- Le champ « Demander un changement à l’IA » et « J’ai relu, continuer » sont dessinés désactivés (aria-disabled et disabled).
- Blocs : --surface-muted (#ECE9E1 en clair, #2C2722 en sombre), en forme de pilule, avec un reflet de 1,4 s. Le reflet est coupé en mouvement réduit.
- Composants : AppHeader, FolderTabs, LoadingBlocks, aperçu papier, Composer, bouton plein.

## Contrôle chiffré

Script controle.py sur les 3 planches (les 2 nouvelles et MaCandidatureV2) :
- contrastes, cibles, noms lus, police, débordement, fond clair en sombre : 0 écart ;
- valeurs hors jetons : toutes héritées de MaCandidatureV2 (onglets en dossier, rayons de 14 et 26 px). Elles seront traitées au paquet 3.

Contrôle à l’œil : 4 captures (chargement clair et sombre, chargé clair et sombre), plus ta capture de l’app.

## Questions

1. Sur l’arrivée directe (lien ou rechargement), l’app connaît-elle l’offre avant la lettre ? Recommandation : oui. La ligne de l’offre reste alors affichée, sinon elle devient un bloc de 40 px plus deux lignes.
2. Le titre « Ma candidature » de l’app est moins gras que la planche (20 px, 800). Recommandation : aligner l’app sur la planche.
