# Conformité des Alertes et de la pile d'alerte (audit D0b, zone 7)

Suite de conformite-profil-d0b.md (PR #1118). Même format et même méthode : la planche la plus récente à gauche, l'app à droite, le clair en haut, le sombre en bas. Démo locale sur `main` au commit `202d780`.

Les écrans d'alertes déjà comparés avec Candidatures (AlertesTel, AlertesTelAlerte, AlertesOrdinateur, AlertesOrdinateurSite, AlertesVide, AlertesRecues et les critères changés, dans [conformite-candidatures-d0b.md](conformite-candidatures-d0b.md) et [conformite-candidatures-d0b-2.md](conformite-candidatures-d0b-2.md)) ne sont pas repris. Cette zone couvre ce qui restait :
- les quatre planches « à faire » de maquette-map.md : AlertesTelConfirmer, AlertesTelNePlusSuivre, AlertesOrdinateurRecherche et AlertesOrdinateurVide (refaite, voir plus bas) ;
- CandidaturesOrdinateurVideAlertes (2.12), qui n'avait pas été comparée ;
- la pile d'alerte des Premiers pas (2.12) : OnboardingAlertePile1 à 3 et Pile3Expire, OnboardingOrdinateurAlertePile1 à 3 et Pile3Expire, OnboardingOrdinateurAlerteExtPile, …ExtPileInstaller et …ExtPileSuivi.

18 écrans, 36 planches avec les sombres (dont l'état « attente » des deux planches Pile3Expire, paquet code-attente du 2.12). Les anciennes planches de l'alerte des Premiers pas (OnboardingAlerteDebut, Code, CodeRecu, CodeExpire, Compte*, et OnboardingOrdinateurAlerte, Code, CodeRecu, CodeExpire, Ext, ExtInstaller, ExtSuivi, Compte*) sont « retirées, historique seulement » d'après le LISEZMOI du paquet alerte-pile : elles ne sont pas comparées et sont à marquer « remplacée » dans maquette-map.md.

Planches les plus récentes : le lot 6 du 2.12 (`docs/maquette/2026-12-02/maquettes/`) pour OnboardingAlertePile1 (sans poignée), OnboardingAlertePile2 et OnboardingOrdinateurAlertePile2 (adresse sans « + ») et les trois planches ExtPile ; le paquet code-attente du 2.12 pour les deux planches Pile3Expire et leur état « attente » ; le paquet alerte-pile du 2.12 pour les autres planches de la pile ; le lot du 2.12 pour CandidaturesOrdinateurVideAlertes ; le paquet §72 du 18.11 pour le reste.

Méthode propre à cette zone, en plus de celle de conformite.md :
- **Pile** : `/bienvenue?etape=alerte`, avec `/api/welcome` à l'étape d'alerte 1, 2 ou 3 et le compte « pas encore accueilli ». Le dernier code jobup (`/api/alert-searches/codes/last`) est fixé : 482913 encore valable pour l'étape 3, un code périmé pour l'état expiré, aucun code pour l'état « attente » (planche rendue avec `e = attente`). L'adresse d'alerte est ajoutée (la démo n'en a pas). Elle garde l'ancien format `alertes+…` : le nouveau format sans « + » ne vaut que pour les nouveaux invités (décision 2026-12-02-1155), ce n'est pas un écart de l'écran.
- **Choix « Avec l'extension / À la main »** : il ne s'affiche que sous Firefox (Kevin, 16.11). Les captures d'ordinateur de la pile sont faites avec un navigateur qui se présente comme Firefox. Extension installée : l'attribut que pose l'extension sur la page ; suivi en direct : les messages « formulaire rempli », « alerte envoyée », « code collé » que l'extension envoie à la page.
- **Alerte à confirmer** : une demande de confirmation d'Indeed ajoutée à `/api/alert-searches`.
- **Ne plus suivre** : écriture simulée.
- **Compte sans alerte** (AlertesOrdinateurVide et …Recherche) : les recherches gardées, toutes leurs alertes remises à « à créer ».
- **Candidatures vides avec des alertes** : liste et compteurs de `/api/offers` à zéro, lien Google Emplois fixé (le serveur ne l'envoie que sans offre).
- Sur le téléphone, le bandeau « Dans la démo, rien n'est enregistré » en bas de l'écran vient de la démo, pas de l'app.

| # | Écran | Planche | Planche du | Taille | Classement |
|---|---|---|---|---|---|
| 1 | Pile, ouvre jobup | OnboardingAlertePile1 | 2.12 (lot 6) | 390 | conforme |
| 2 | Pile, colle l'adresse | OnboardingAlertePile2 | 2.12 (lot 6) | 390 | conforme |
| 3 | Pile, recopie le code | OnboardingAlertePile3 | 2.12 (alerte-pile) | 390 | conforme |
| 4 | Pile, code expiré | OnboardingAlertePile3Expire | 2.12 (code-attente) | 390 | conforme |
| 5 | Alerte à confirmer | AlertesTelConfirmer | 18.11 (§72) | 390 | écarts mineurs |
| 6 | Ne plus suivre (toast) | AlertesTelNePlusSuivre | 18.11 (§72) | 390 | écarts mineurs |
| 7 | Pile, ouvre jobup | OnboardingOrdinateurAlertePile1 | 2.12 (alerte-pile) | 1440 | conforme |
| 8 | Pile, colle l'adresse | OnboardingOrdinateurAlertePile2 | 2.12 (lot 6) | 1440 | conforme |
| 9 | Pile, recopie le code | OnboardingOrdinateurAlertePile3 | 2.12 (alerte-pile) | 1440 | conforme |
| 10 | Pile, code expiré | OnboardingOrdinateurAlertePile3Expire | 2.12 (code-attente) | 1440 | conforme |
| 11 | Pile, extension à installer | OnboardingOrdinateurAlerteExtPileInstaller | 2.12 (lot 6) | 1440 | conforme |
| 12 | Pile, extension installée | OnboardingOrdinateurAlerteExtPile | 2.12 (lot 6) | 1440 | conforme |
| 13 | Pile, extension, suivi en direct | OnboardingOrdinateurAlerteExtPileSuivi | 2.12 (lot 6) | 1440 | conforme |
| 14 | Alertes, compte sans alerte | AlertesOrdinateurVide | 18.11 (§72) | 1440 | à refaire (liste) |
| 15 | Ta recherche (panneau) | AlertesOrdinateurRecherche | 18.11 (§72) | 1440 | écarts mineurs |
| 16 | Candidatures vides, avec des alertes | CandidaturesOrdinateurVideAlertes | 2.12 | 1440 | écarts mineurs |
| 17 | Pile, code en attente | OnboardingAlertePile3Expire (e = attente) | 2.12 (code-attente) | 390 | conforme |
| 18 | Pile, code en attente | OnboardingOrdinateurAlertePile3Expire (e = attente) | 2.12 (code-attente) | 1440 | conforme |

Total : 13 conformes, 4 avec écarts mineurs, 1 à refaire. La pile d'alerte est conforme sur les deux formats, clair et sombre.

**Correction d'un classement de D0a** : AlertesOrdinateurVide était « à refaire » dans conformite-candidatures-d0b.md (n° 17), parce que la liste des recherches avait été vidée. Sans aucune recherche, l'app ouvre l'assistant « Offres à recevoir », et aucune planche ne dessine ce cas. La planche dessine un compte qui a des recherches mais aucune alerte créée : dans cet état, l'app montre bien la carte « Ta recherche » et « À créer · 5 sites » (n° 14 ici). Il reste à refaire la liste des sites, pas l'écran entier. Le tableau récapitulatif de fin de D0b prend ce nouveau classement.

**À refaire, en résumé**
- **Liste « À créer · 5 sites »** (n° 14) : la planche met les cinq sites dans une seule carte, lignes séparées par un trait ; l'app fait une carte par site, avec un écart entre elles. C'est la même correction que la liste « À déclarer à l'ORP » du Bilan.

**Écarts communs**, pas répétés écran par écran : sur ordinateur, le haut des pages d'alertes est sur un fond beige plus foncé que la planche (même écart que Mon profil, zone 6) et un personnage est posé devant le titre « Mes alertes e-mail » (absent des planches du 18.11). Sur le téléphone, la liste derrière les feuilles garde les écarts déjà notés en D0a (une carte par site sur trois lignes, pas de pastille de résumé : questions 3 et 4 de conformite-candidatures-d0b-2.md).

Aucune nouvelle question de maquette dans cette zone.

## Pile d'alerte du téléphone

### 1. Pile, ouvre jobup (390) · conforme
![Pile 1](maquette/2026-12-09/conformite/d0b-alertes/pile-tel-1.png)
- En-tête, frise à 7 étapes, « Ton alerte jobup », étape « 1 sur 3 » avec son icône, « Créer un compte jobup » à contour, encart doux, bouton noir « Ouvrir jobup ». Sans poignée visible, comme le lot 6.
- « Déjà remplie : DevOps · Vaud. » au lieu de « Toute la Suisse » : critères de la démo.

### 2. Pile, colle l'adresse (390) · conforme
![Pile 2](maquette/2026-12-09/conformite/d0b-alertes/pile-tel-2.png)
- Bande « Ouvre jobup » bleue avec coche et « Modifier », poignée, champ d'adresse, encart doux, « J'ai créé l'alerte ».
- L'icône du champ est « copier » et non la coche verte : la planche montre l'adresse déjà copiée par « Ouvrir jobup », la capture arrive directement à l'étape 2.

### 3. Pile, recopie le code (390) · conforme
![Pile 3](maquette/2026-12-09/conformite/d0b-alertes/pile-tel-3.png)
- Deux bandes (bleue puis ambre), six cases au contour vert, « Copier et rouvrir jobup », « J'ai validé l'alerte ». Sombre conforme.

### 4. Pile, code expiré (390) · conforme
![Code expiré](maquette/2026-12-09/conformite/d0b-alertes/pile-tel-3expire.png)
- Cases vides en pointillés, encart orange « Ce code a expiré. », « Rouvrir jobup », bouton du bas éteint.

### 5. Alerte à confirmer (390) · écarts mineurs
![Alerte à confirmer](maquette/2026-12-09/conformite/d0b-alertes/alertes-tel-confirmer.png)
- Même feuille : « Alerte », croix ronde, nom, « À confirmer sur Indeed » en orange, « La recherche » (Lieux, Site), phrase, « Confirmer sur Indeed » plein avec l'icône de lien, « Ne plus suivre cette recherche » en rouge.
- Titre « LA RECHERCHE » en capitales : voulu (docs/design/regles.md §4, libellés de section en capitales dans les feuilles).

### 6. Ne plus suivre, toast (390) · écarts mineurs
![Ne plus suivre](maquette/2026-12-09/conformite/d0b-alertes/alertes-tel-neplus.png)
- Toast noir « Tu ne suis plus … » avec « Annuler » au-dessus de la barre du bas, comme la planche.
- Avec un nom plus long (« Platform Engineer »), la deuxième ligne passe à la ligne et laisse « pas. » seul : le toast grandit d'une ligne. La planche (« Linux ») tient sur deux lignes.

## Pile d'alerte de l'ordinateur

### 7. Pile, ouvre jobup (1440) · conforme
![Pile 1](maquette/2026-12-09/conformite/d0b-alertes/pile-ordi-1.png)
- Choix « Avec l'extension / À la main », carte de l'étape, « Retour », « Plus tard », « Ouvrir jobup » plein, illustration.

### 8. Pile, colle l'adresse (1440) · conforme
![Pile 2](maquette/2026-12-09/conformite/d0b-alertes/pile-ordi-2.png)
- Même remarque sur l'icône du champ que le n° 2.

### 9. Pile, recopie le code (1440) · conforme
![Pile 3](maquette/2026-12-09/conformite/d0b-alertes/pile-ordi-3.png)

### 10. Pile, code expiré (1440) · conforme
![Code expiré](maquette/2026-12-09/conformite/d0b-alertes/pile-ordi-3expire.png)
- La planche est plus haute que l'écran ; comparée entière.

### 11. Pile, extension à installer (1440) · conforme
![Extension à installer](maquette/2026-12-09/conformite/d0b-alertes/pile-ordi-ext-installer.png)
- « 1 sur 3 · Installe l'extension jobA1 », icône, « Installer l'extension ».

### 12. Pile, extension installée (1440) · conforme
![Extension installée](maquette/2026-12-09/conformite/d0b-alertes/pile-ordi-ext.png)
- « installée · environ 1 minute » sous « Avec l'extension », « 1 sur 2 · Ouvre jobup », encart doux.

### 13. Pile, extension, suivi en direct (1440) · conforme
![Suivi en direct](maquette/2026-12-09/conformite/d0b-alertes/pile-ordi-ext-suivi.png)
- Bande « Ouvre jobup » avec « Rouvrir », « 2 sur 2 · Crée l'alerte, puis confirme le code », trois coches et « Confirme sur jobup » en cours. Sombre conforme.

## Alertes de l'ordinateur

### 14. Alertes, compte sans alerte (1440) · à refaire (liste)
![Compte sans alerte](maquette/2026-12-09/conformite/d0b-alertes/alertes-ordi-vide.png)
- Même ordre : lien « Candidatures », titre, pastille « Aucune alerte pour l'instant », « + Ajouter une recherche », carte « Ta recherche » avec « Modifier », « À créer · 5 sites ».
- Liste des sites en cartes séparées (planche : une carte, lignes séparées par un trait).
- « Environ 2 minutes par site » : une phrase plus longue (« … Tu peux en faire un seul maintenant et les autres plus tard. ») au lieu de la pastille grise.
- Personnage devant le titre, fond beige plus foncé (écarts communs).

### 15. Ta recherche, panneau (1440) · écarts mineurs
![Ta recherche](maquette/2026-12-09/conformite/d0b-alertes/alertes-ordi-recherche.png)
- Même panneau droit : titre, croix ronde, Postes, Lieux, Taux, encart « Les mêmes que dans ton Profil. », Annuler / Enregistrer.
- Sous Postes : « Trois postes au plus. » (planche : « Coche ceux à chercher. Les autres sont tirés de ton CV. ») ; la proposition « SRE » tirée du CV manque (la démo n'a pas de CV).
- Lieux : lieux choisis en pastilles avec une croix sous le champ, et un « + » à droite du champ (planche : pastilles cochées, comme les postes).
- La pastille « 6 recherches · 3 postes × 2 lieux · 8 au maximum » manque.
- Encart « Les mêmes que dans ton Profil. » sur fond blanc (planche : beige). Titres de section en capitales : voulu (§4).

### 16. Candidatures vides, avec des alertes (1440) · écarts mineurs
![Candidatures vides](maquette/2026-12-09/conformite/d0b-alertes/cand-ordi-vide-alertes.png)
- Même illustration, titre « Tes offres arrivent … », « Collecter maintenant », « Autres pistes » avec Google Emplois et candidature spontanée.
- Le bloc est environ 65 px plus haut que sur la planche. L'heure (« à 13 h » au lieu de « ce soir à 18 h ») vient du rythme de la démo.
- La pastille « 5 » sur l'onglet Offres vient d'une autre réponse, non modifiée pour la capture ; à revérifier avec un vrai compte neuf.

## État « attente » du code

### 17. Pile, code en attente (390) · conforme
![Code en attente](maquette/2026-12-09/conformite/d0b-alertes/pile-tel-3attente.png)
- Même écran que l'état expiré sans l'encart orange : cases vides en pointillés, « Rouvrir jobup » à contour, bouton du bas éteint.

### 18. Pile, code en attente (1440) · conforme
![Code en attente](maquette/2026-12-09/conformite/d0b-alertes/pile-ordi-3attente.png)
- Comme le n° 17, avec « J'ai validé l'alerte » éteint dans le pied.
