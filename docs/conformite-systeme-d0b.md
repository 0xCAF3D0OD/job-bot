# Conformité des pages système (audit D0b, zone 14)

Suite de conformite-extension-d0b.md (PR #1125). Même format : la planche à gauche, l'app à droite, le clair en haut, le sombre en bas quand la planche sombre existe. Démo locale sur `main` au commit `202d780`.

7 écrans, 9 planches du paquet §71 (18.11) : PageIntrouvable et PageIntrouvableSombre, PageIntrouvableOrdinateur, MaintenanceAnnoncee, MaintenanceMaj et sa version sombre MaintenanceSombre, MaintenanceHorsLigne, MaintenanceOrdinateur, HorsLigneOrdinateur. Les autres n'ont pas de planche sombre.

Méthode propre à cette zone :
- Page introuvable : adresse inconnue (`/une-adresse-inconnue`).
- Maintenance : la page d'attente est posée par l'évènement que le client de l'API envoie quand le serveur répond « en maintenance » (`jobbot:maintenance`), avec le message de la planche pour la maintenance annoncée et sans message pour la mise à jour ; `/api/maintenance` répond « active » pour qu'elle reste.
- Hors ligne : le navigateur dit « hors ligne » (`navigator.onLine` faux et évènement `offline`), puis la même page d'attente.
- Le compte à rebours (« dans 8 s » au lieu de « 9 s », « 8 secondes » au lieu de « 30 » ou « 10 ») dépend du moment de la capture : pas un écart.

| # | Écran | Planche | Taille | Classement |
|---|---|---|---|---|
| 1 | Page introuvable | PageIntrouvable | 390 | conforme |
| 2 | Page introuvable | PageIntrouvableOrdinateur | 1440 | écart mineur |
| 3 | Maintenance annoncée | MaintenanceAnnoncee | 390 | écart mineur |
| 4 | Mise à jour | MaintenanceMaj | 390 | écart mineur |
| 5 | Pas de connexion | MaintenanceHorsLigne | 390 | écart mineur |
| 6 | Mise à jour | MaintenanceOrdinateur | 1440 | conforme |
| 7 | Pas de connexion | HorsLigneOrdinateur | 1440 | conforme |

Total : 3 conformes, 4 avec écarts mineurs, 0 à refaire, 0 question.

## Téléphone

### 1. Page introuvable (390) · conforme
![Page introuvable](maquette/2026-12-09/conformite/d0b-systeme/sys-404.png)
- Logo en haut, scène de la carte avec le nuage, titre, phrase, « Retour à l'accueil » à contour en bas : conforme, clair et sombre (quelques px de décalage seulement).

### 3. Maintenance annoncée (390) · écart mineur
![Maintenance annoncée](maquette/2026-12-09/conformite/d0b-systeme/sys-annoncee.png)
- Scène du chantier, message de l'exploitant, « Nouvel essai dans … s » et « Réessayer maintenant » à contour en bas : conforme.
- Titre « Maintenance en cours » plus grand (environ 24 px au lieu de 18).

### 4. Mise à jour (390) · écart mineur
![Mise à jour](maquette/2026-12-09/conformite/d0b-systeme/sys-maj.png)
- Scène du carton, texte, bas de page : conforme, clair et sombre. Même écart de titre que le n° 3.

### 5. Pas de connexion (390) · écart mineur
![Pas de connexion](maquette/2026-12-09/conformite/d0b-systeme/sys-horsligne.png)
- Scène de la prise, « Vérifie le Wi-Fi ou les données mobiles » : conforme. Même écart de titre que le n° 3.

## Ordinateur

### 2. Page introuvable (1440) · écart mineur
![Page introuvable ordinateur](maquette/2026-12-09/conformite/d0b-systeme/syso-404.png)
- Barre du haut, scène, titre, phrase, « Retour à l'accueil » plein, bouton « Assistant » : conforme.
- Le bloc est environ 25 px plus haut : il est centré au-dessus du pied de page avec les liens légaux (voulu, liens légaux sur ordinateur du 2.12), que la planche ne montre pas.

### 6. Mise à jour (1440) · conforme
![Mise à jour ordinateur](maquette/2026-12-09/conformite/d0b-systeme/syso-maj.png)
- Logo seul en haut, scène, titre de 34 px, « Nouvel essai automatique dans … secondes », « Réessayer maintenant » plein : conforme (bloc environ 12 px plus haut).

### 7. Pas de connexion (1440) · conforme
![Pas de connexion ordinateur](maquette/2026-12-09/conformite/d0b-systeme/syso-horsligne.png)
- « Vérifie le Wi-Fi ou le câble réseau » sur ordinateur : conforme.
