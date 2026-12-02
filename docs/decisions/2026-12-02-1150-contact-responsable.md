## Contact affiché et responsable du traitement (Kevin, 02.12.2026, 11 h 50)

- La planche AdministrationOrdinateurPlateforme dessine deux champs, « Contact affiché » et « Responsable du
  traitement ». Le serveur n'en garde qu'un (`/api/privacy`, `contact`).
- Un seul champ en attendant la séparation côté serveur : il porte le responsable du traitement (information
  obligatoire, nLPD art. 19 al. 2). Son libellé dans l'onglet Plateforme est « Responsable du traitement ».
- La séparation viendra dans une PR à part, après la page Administration, annoncée d'abord en 5 lignes :
  `responsable_traitement` (obligatoire : nom et adresse de contact) et `contact_affiche` (facultatif) ; la
  migration copie le texte actuel dans les deux champs, sans rien perdre, et peut être relancée sans effet ; la page
  « Protection des données » affiche le responsable ; les liens d'aide ou de contact affichent le contact affiché, ou
  le responsable s'il est vide ; l'onglet Plateforme passe aux deux champs de la planche.
