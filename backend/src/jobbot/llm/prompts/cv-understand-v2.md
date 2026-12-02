
## En plus : ce que le CV dit de la recherche (`understood`)

Le document est le CV de la personne, déposé pendant son accueil. En plus des blocs, remplis `understood`, seulement avec ce que le CV dit clairement ; sinon laisse vide (liste vide ou null). N'invente rien, ne devine pas.

- `roles` : 0 à 3 intitulés de postes que la personne vise ou occupe, courts, en français (« Ingénieure DevOps », « Chargée de communication »). Pas de nom d'entreprise.
- `min_rate` : le taux d'activité minimum souhaité, si le CV le dit (« disponible à 80 % » donne 80) ; sinon null.
- `languages` : toutes les langues que le CV mentionne, le français compris, chacune avec son niveau. `name` : le nom de la langue en français, en minuscules (« français », « allemand », « portugais »). `level` :
  - `native` : langue maternelle, bilingue ;
  - `fluent` : courant, C1, C2, très bonnes connaissances ;
  - `intermediate` : B1, B2, bonnes connaissances, niveau intermédiaire ;
  - `notions` : A1, A2, notions, niveau scolaire, connaissances de base.
  Une langue citée sans niveau : `fluent`. Une langue que le CV ne cite pas n'apparaît pas.
- `remote` : `remote` si le CV dit chercher du télétravail ou un poste à distance, `onsite` s'il dit sur place ; sinon null.
