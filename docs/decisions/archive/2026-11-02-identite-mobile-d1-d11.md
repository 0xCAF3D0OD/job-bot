## Décisions du 2 novembre 2026 : la nouvelle identité mobile (docs/139)

Prises par Kevin le 2026-11-02, point par point, sur le tableau des conflits entre ce document et les maquettes de
`docs/mobile/` (exception datée dans `CLAUDE.md`). Une décision « suivre la règle » garde la règle ; une décision
« suivre la maquette » la remplace.

| # | Décision | Sections |
|---|---|---|
| D1 | Suivre la maquette sur téléphone : 5 onglets. L'ordinateur garde ses 3 entrées. | §2 |
| D2 | Suivre la règle : l'onglet s'appelle « Bilan » partout (sous-onglets ORP, Bilan, Formations) ; « Progresser » reste interdit. L'accueil s'appelle « Accueil » sur téléphone, adresse `/aujourdhui` inchangée. | §2, §5 |
| D3 | (Revue par D12 le 2026-11-05.) Suivre la règle : 4 mots, seuils 85 / 70 / 50, `scoreWord` inchangé. L'anneau gradué sert de jauge, coloré selon le mot, le mot en premier plan, pas de chiffre au centre. Même composant partout. | §4 |
| D4 | Exception pour la barre du bas seulement : rond bleu plein dans le creux. Ailleurs, pastille teintée. **Révisée le 2026-11-03 (Kevin)** : le segment choisi est une carte sur un rail gris (où je suis), la puce teintée sert aux filtres et aux choix (ce que j'ai filtré), bord des puces non choisies en `--field-border` ; soulignement de 3 px seulement au second niveau. | §4 |
| D5 | Suivre la règle : l'orange reste à ce qui demande d'agir ; « À creuser » en gris chaud. `docs/mobile/tokens.css` et la lecture des maquettes sont corrigés en conséquence. | §4 |
| D6 | Suivre la maquette : cercle liquide, avec « x sur y » toujours écrit. | §4 |
| D7 | Échelle nommée : `--radius-sm` 8, `--radius-card` 18, `--radius-block` 34, `--radius-pill` ; `--title-tab` 30 entre dans l'échelle du texte. | §4 bis |
| D8 | Un seul seuil à 820 px, la nouvelle identité en dessous, avec les pièces de structure CFF. | §4 |
| D9 | Téléphone : feston d'attente seul pour le chargement ; ordinateur : visage transformé joué une fois. Les micro-animations d'`Animations.dc.html` s'ajoutent pour les gestes clés. | §6 |
| D10 | Visages d'humeur dans les écrans vides, les erreurs et le chargement ; la série d'illustrations reste pour les premiers pas et les grandes réussites. | §4 (Illustrations) |
| D11 | Suivre strictement la maquette pour l'en-tête du téléphone : sur l'Accueil, le logo et la cloche ; sur une page d'onglet, le logo et le titre à 30 px (`--title-tab`) ; sur une sous-page, le retour et le titre. Ni loupe ni menu du compte : la recherche va dans Candidatures, le compte est l'onglet Compte. | §4 (Recherche globale), §6 |

Questions du plan, même date : ordinateur, seules les couleurs changent (Q2) ; même anneau partout (Q3) ; adresses
gardées, `/notifications` et `/assistant` en plus (Q4) ; Candidatures en À traiter · Envoyées · Rendez-vous sur les
deux tailles, renommage prévu sur ordinateur (Q5) ; fond crème sur ordinateur aussi (Q6) ; apparence gardée dans le
navigateur pour l'instant (Q7).

*Déplacé de docs/regles-ui-ergonomie.md au lot F1 de l'audit (4.12.2026), texte inchangé.*
