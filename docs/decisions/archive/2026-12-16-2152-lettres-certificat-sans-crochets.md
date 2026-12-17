## Lettres de certificat signées sans crochets (Kevin, 16.12.2026, 21 h 52)

Point resté ouvert après le chantier « Retirer les signes d'écriture IA » : backend/src/jobbot/certificates/letters.py signait « [ton prénom et nom] » quand le profil n'avait pas de nom.

Ligne de docs/decisions/a-appliquer.md, telle qu'écrite :

> 2026-12-16 · Lettres de certificat (correction, certificat intermédiaire) · Jamais de « [ton prénom et nom] » : sans nom dans le profil, un champ « Ton nom » (obligatoire) s'affiche sur place avant de rédiger, le nom saisi est enregistré dans le profil, puis la lettre est signée avec ; règle dans docs/regles-lettre.md : aucun texte entre crochets dans une lettre générée. Tests : profil sans nom, champ affiché et lettre signée avec le nom saisi ; profil avec nom, pas de champ. Comportement : annonce en 5 lignes dans la PR (accord donné). Réponses de Kevin du 16.12, point 3.

Réponse de Kevin (point 3 de ses réponses du 16.12) :

- Jamais de « [ton prénom et nom] » dans une lettre.
- Avant de générer, si le profil n'a pas de nom, un champ « Ton nom » (obligatoire) s'affiche sur place ; le nom saisi est enregistré dans le profil, puis la lettre est signée avec.
- Comportement : annoncé en 5 lignes dans la PR (accord de Kevin).
- Règle dans docs/regles-lettre.md : aucun texte entre crochets dans une lettre générée.
- Test : profil sans nom, champ affiché, lettre signée avec le nom saisi ; profil avec nom, pas de champ.

Les points 1 et 2 du même message (filtres) sont appliqués dans un autre fil. Règle : docs/regles-lettre.md n° 19.
