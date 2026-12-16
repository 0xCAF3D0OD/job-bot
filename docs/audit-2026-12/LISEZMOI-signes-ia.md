# Retirer les signes d'écriture IA des textes de jobA1

Consignes pour Claude Code. Décision de Kevin du 16.12.2026, après l'annexe « Signes d'écriture IA » de docs/audit-2026-12/RAPPORT.md. Ce document vaut annonce validée (CLAUDE.md §2) : les changements de comportement décrits ici sont acceptés tels quels. Tout ce qui n'y est pas écrit se demande avant de coder.

Source des signes : Wikipédia, « Signs of AI writing » (WikiProject AI Cleanup). Les textes qu'une personne envoie à un employeur ne doivent pas les porter : un recruteur qui les reconnaît écarte la candidature.

## 0. Avant de commencer

1. Lire CLAUDE.md, docs/decisions/a-appliquer.md, docs/regles-lettre.md, ce document.
2. Ajouter à docs/decisions/a-appliquer.md la ligne : `16.12 · Textes générés et interface · Retirer les signes d'écriture IA (docs/audit-2026-12/LISEZMOI-signes-ia.md) · PR 1 à 4`. Chaque PR retire la partie qu'elle applique et écrit sa règle (§5).
3. Partir de main à jour. Les numéros de ligne ci-dessous datent du 16.12 : retrouver chaque endroit par la fonction ou le texte cité.

## 1. Les signes à refuser

Une seule liste, dans un nouveau module `backend/src/jobbot/llm/style.py`, en français, anglais et allemand. Chaque signe a un identifiant, une expression régulière par langue et un contre-exemple testé.

| Id | Signe | Français | Anglais | Allemand |
|---|---|---|---|---|
| `tiret` | tiret cadratin, tiret en incise | `U+2014`, ` – ` | idem | idem |
| `connecteur` | connecteur de dissertation en tête de phrase | De plus, En outre, Par ailleurs, Ainsi, Néanmoins, Dès lors | Moreover, Furthermore, Additionally | Darüber hinaus, Zudem, Ferner |
| `participe` | participe en fin de phrase après une virgule | , permettant / garantissant / offrant / renforçant / soulignant / illustrant / reflétant / contribuant / favorisant / démontrant | , highlighting / showcasing / ensuring / reflecting / underscoring / fostering / enabling | , wodurch / was … ermöglicht |
| `emphase` | importance gonflée | témoigne de, joue un rôle (clé, essentiel, crucial, central), pierre angulaire, véritable, incontournable, au cœur de | testament to, pivotal, plays a (key, vital, crucial) role, underscores, cutting-edge, seamless | entscheidende Rolle, maßgeblich, Herzstück |
| `parallele` | parallélisme négatif | non seulement … mais, pas seulement … mais | not only … but, it's not … it's | nicht nur … sondern |
| `cliche` | ouverture ou enthousiasme tout faits | a retenu toute mon attention, exactement ce que, je serais ravi·e, passionné·e, dynamique et motivé·e | caught my attention, exactly the kind of, I am excited, thrilled | hat meine Aufmerksamkeit geweckt, genau das, was |
| `resume` | phrase de résumé final | En résumé, En somme, En conclusion, Pour résumer | In summary, Overall, In conclusion | Zusammenfassend |
| `format` | markdown ou émoji | `**`, `#` en début de ligne, `[\U0001F300-\U0001FAFF☀-➿]` | idem | idem |
| `crochet` | repère à compléter laissé dans le texte | `\[[^\]]+\]` | idem | idem |

Fonctions :

- `findings(text: str, language: str, *, allow: set[str] = frozenset()) -> list[Finding]` : `Finding(id, sentence, match)`, une par phrase fautive (réutiliser `letter_rules.sentences`).
- `repair(text: str) -> str` : ce que le code corrige seul, sans IA. `tiret` devient une virgule (déplacer ici `no_dash` et `_DASH` de `llm/letter.py`, qui l'importe), `format` est retiré, un `connecteur` en tête de phrase est retiré et la phrase reprend une majuscule. Les autres signes ne se corrigent pas par le code.
- `correction_lines(findings) -> list[str]` : une ligne par signe, à donner à l'IA pour une correction (même forme que `letter_rules.correction_lines`).

Tests : `backend/tests/test_style.py`, un contre-exemple refusé et une phrase correcte acceptée par signe et par langue. Contre-exemples obligatoires : la première phrase de la lettre de démo (§4) et « Votre annonce a retenu toute mon attention ».

## 2. PR 1 : textes envoyés aux employeurs (backend, comportement)

Branche `signes-ia-textes`. Fichiers : `llm/style.py` (nouveau), `llm/letter.py`, `llm/letter_rules.py`, `followups/service.py`, `contacts/message.py`, `extension/service.py`, consignes (nouvelles versions), tests.

### 2.1 Consignes

Créer une nouvelle version de chaque consigne, sans toucher l'ancienne (convention du dossier) et mettre à jour la constante qui la charge :

- `relance-v1.md` → `relance-v2.md` (`followups/service.py`, `INSTRUCTIONS`)
- `contact-v1.md` → `contact-v2.md` (`contacts/message.py`)
- `form-answer-v1.md` → `form-answer-v2.md` (`extension/service.py`)
- `letter-v4.md` → `letter-v5.md` (`llm/letter.py`)
- `letter-review-v3.md` → `letter-review-v4.md` (`llm/letter_review.py`)

Ajouter dans les quatre premières, à la fin des règles, ce bloc identique :

```
## Style
Le texte doit se lire comme écrit par la personne elle-même.
- Ni tiret cadratin ni tiret en incise : une virgule, un deux-points ou une nouvelle phrase.
- Pas de phrase qui commence par « De plus », « En outre », « Par ailleurs », « Ainsi » (Moreover, Furthermore ; Darüber hinaus, Zudem).
- Pas de fin de phrase en participe après une virgule (« , permettant de… », « , garantissant… »).
- Pas d'emphase (« témoigne de », « joue un rôle clé », « véritable »), pas de « non seulement… mais aussi », pas d'enthousiasme tout fait (« a retenu toute mon attention », « exactement ce que je fais », « passionné »).
- Pas de liste de trois adjectifs ou de trois groupes construits pareil, sauf une énumération de faits.
- Pas de phrase de résumé à la fin, pas de markdown, pas d'émoji.
```

Dans `form-answer-v2.md`, remplacer la règle des crochets par : « Si la question demande une information absente (date précise, montant, référence), n'écris pas la phrase qui en aurait besoin et rends le nom de l'information dans `missing` (par exemple « date de disponibilité ») ; n'écris jamais de crochets. » La réponse devient un JSON `{"text": str, "missing": list[str]}` (schéma de sortie comme `llm/letter.py`).

Dans `letter-review-v4.md`, compléter le critère `precision` : « … pas d'adjectifs vides (« dynamique », « motivé », « passionné ») ni de tournure de texte généré (emphase, connecteur de dissertation en tête de phrase, participe en fin de phrase, « non seulement… mais »). » Pas de nouveau critère : la liste des critères affichée ne change pas.

### 2.2 Garde-fou dans le code

Après chaque réponse de l'IA, dans cet ordre :

1. `text = style.repair(text)`.
2. `found = style.findings(text, language, allow=...)`. `allow={"crochet"}` pour le message de contact (ses « [Prénom] » et « [ton prénom] » sont voulus), rien pour les autres.
3. Si `found` n'est pas vide : un seul nouvel appel avec le texte et `style.correction_lines(found)` (pas plus d'un, il coûte), puis `repair` de nouveau. Ce qui reste est gardé tel quel : jamais de phrase retirée dans une relance ou un message.
4. Journal : seulement le nombre de signes par identifiant (`style_signes={"participe": 1}`), jamais le texte (docs/regles-securite-donnees.md, J-1).

Où :

- Relance : `followups/service.py`, `_write`, après la lecture de `raw.text`. Le texte de secours `TEMPLATES` passe aussi par `repair`.
- Message de contact : `contacts/message.py`, `draft`.
- Réponse de formulaire : `extension/service.py`, `answer`. Garde-fou en plus : toute phrase qui contient encore `[…]` est retirée et son contenu ajouté à `missing`. Le schéma de réponse de `/api/extension/answer` gagne `missing: list[str]` (OpenAPI et `frontend/src/api/schema.d.ts` régénérés).
- Lettre : `letter_rules.check` ajoute les signes `connecteur`, `participe`, `emphase`, `parallele`, `cliche`, `resume` comme **préférences de style** (« à revoir », correction automatique, rien retiré), comme la règle 9 de docs/regles-lettre.md. `tiret` et `format` restent corrigés par le code (`repair`).

### 2.3 Ce que l'IA reçoit

Le texte d'entrée ne doit plus contenir de tiret cadratin, qui pousse l'IA à en écrire. Remplacer ` U+2014 ` par ` · ` dans :

- `followups/service.py` : `f"<candidature>{title} U+2014 {application.company}, envoyée le {sent}</candidature>"`
- `contacts/message.py` : `f"<offre>\n{title} U+2014 {company or 'entreprise non indiquée'}…"`
- `extension/service.py` : `f"<offre>\n{offer.title} U+2014 {offer.company or 'entreprise non indiquée'}…"`

### 2.4 Règles écrites

- docs/regles-lettre.md, nouvelle préférence 16 : « **Pas de tournure de texte généré** : ni emphase, ni connecteur de dissertation en tête de phrase, ni participe en fin de phrase, ni « non seulement… mais », ni ouverture toute faite. Code : `llm/style.py`, « Règles » à revoir. » Contre-exemple : la première phrase de l'ancienne lettre de démo.
- docs/regles-securite-donnees.md n'a pas à changer (rien de nouveau n'est envoyé ni gardé).

Contrôle avant la PR : `make audits-ci`, `uv run pytest backend/tests/test_style.py backend/tests/test_letter_rules.py backend/tests/test_followups.py`. Pas de capture : aucun écran ne change.

## 3. PR 2 : extension

Branche `signes-ia-extension`, après la fusion de la PR 1 (elle lit `missing`).

- `extension/popup.js`, `propose` : après l'insertion, si `missing` n'est pas vide, le bouton dit « Réponse insérée, à compléter : date de disponibilité » (les noms joints par « , »), sinon « Réponse insérée : relis-la » comme aujourd'hui. Aucun nouvel élément dans la fenêtre.
- `extension/popup.js:793` : `${choice.title} · ${choice.company || "?"}`.
- `extension/manifest.json` : `"name": "jobA1 : remplir mes candidatures"`.
- L'extension n'a pas de tests dans `extension/` : vérifier à la main dans le navigateur, avec une question dont l'information manque (« Date de disponibilité ? ») et une question complète, et le dire dans la PR.

## 4. PR 3 : textes du serveur et lettre de démo

Branche `signes-ia-serveur`.

- `notify/service.py:194` : `f" · {company}"` au lieu de `f" U+2014 {company}"`.
- `notify/service.py:409` : `f"{a.company} · {a.job_title} (envoyée le {a.sent_at:%d.%m})"`.
- `demo/seed.py`, lettre de démo (`"paragraphs"`, vers la ligne 364) : réécrire selon docs/regles-lettre.md, qui n'était pas suivi. Phrase 1 : `f"Je postule au poste d'{spec.title} chez {spec.company}."` (élision « d' » devant voyelle, « de » sinon : petite fonction, testée) ; puis une phrase de motivation liée à l'offre, sans « a retenu toute mon attention » ni « exactement ce que » ; paragraphes 2 et 3 inchangés ; conclusion : « Je vous propose d'en parler lors d'un entretien. » (pas de « heureux·se »).
- Test : la lettre de démo passe `letter_rules.check` et `style.findings` sans signe.

## 5. PR 4 et suivantes : interface (style seul)

Pas de PR à part : chaque point va dans la PR de sa page (ordre du rapport, CLAUDE.md §2), avec ses captures avant | après (CLAUDE.md §3). Si la PR de la page est déjà fusionnée, une petite PR par page.

| Page | Fichier | Aujourd'hui | Demain |
|---|---|---|---|
| Rendez-vous (formulaire d'entretien) | `components/InterviewForm.vue`, 4 `<option :value="null">` | un tiret cadratin | « Non précisé » |
| Envoyées (justificatifs ORP) | `components/ApplicationOrp.vue:99` et `:100` | un tiret cadratin quand la valeur manque | « à compléter » |
| Mon profil (effet des critères) | `components/FilterOutcome.vue`, `share` | un tiret cadratin quand le total vaut 0 | « 0 % » |
| Administration | `composables/usePlatformAdmin.ts`, `elapsed` | un tiret cadratin sans fin | « en cours » |
| Connexion, accès, confirmation d'adresse, mot de passe oublié, nouveau mot de passe | `components/AuthSplit.vue`, `views/AccessView.vue`, `LoginView.vue`, `AddressConfirmView.vue`, `ForgotPasswordView.vue`, `NewPasswordView.vue` | « Tes alertes triées, tes candidatures préparées, tes justificatifs ORP prêts. » | « Tes offres triées chaque matin, ton suivi ORP prêt à remettre. » |
| Premiers pas | `views/WelcomeView.vue` (deux fois) | « jobA1 trie les offres, prépare tes lettres et tient ton suivi ORP. » | « jobA1 trie tes offres et tient ton suivi ORP. », une seule fois dans le parcours (garder la première) |
| Message de contact | `components/ContactsPanel.vue` | « [Prénom] » et « [ton prénom] » affichés tels quels | surlignés comme les champs à compléter des messages de Tes droits (`lib/droits/droits.ts`), à réutiliser ; vérifier d'abord s'ils le sont déjà |

Contrôle ajouté à l'audit des règles (`frontend/scripts/regles.py`, existant) : aucun caractère U+2014 dans le texte visible des pages auditées. Le test est écrit dans `frontend/scripts/test_regles.py`. Aucun workflow ne change.

## 6. Hors de ce chantier

- Illustrations (session Maquette, pas Code) : remplacer `illustrations/accueil-reseau-*.webp` (adulte qui tend une carte de visite à un enfant) et `illustrations/messager-*.webp` (arrosage à côté d'une boîte aux lettres), scènes sans logique.
- Le slogan « Moins chercher, plus vivre. » reste (question 1).

## 7. Questions pour Kevin

1. Slogan des premiers pas « Moins chercher, plus vivre. » : c'est une antithèse, un procédé que la liste cite. Recommandation : le garder, c'est un slogan assumé, pas un texte envoyé à un employeur.
2. Second appel à l'IA quand un signe reste (§2.2, point 3) : il double le coût de ces textes dans le pire cas. Recommandation : le garder, limité à un, et compter ces appels dans le plafond mensuel comme les autres.

## 8. Compte rendu attendu

Format de CLAUDE.md §7 (Fusionné / Prêt à fusionner / En cours / T'attend), avec pour la PR 1 le nombre de signes trouvés par identifiant sur les contre-exemples des tests.
