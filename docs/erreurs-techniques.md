# Erreurs techniques : audit et règle (Kevin, 20.12.2026)

Règle : [CLAUDE.md §8](../CLAUDE.md#8-erreurs) et [regles-ui-ergonomie.md §5 bis](regles-ui-ergonomie.md#5-bis-erreurs). Ce document garde l'audit demandé par Kevin le 20.12 : tous les endroits où un texte venu du serveur ou d'une exception pouvait arriver à l'écran, sur main au commit 19d15d5e (avant la correction).

## Comment c'est corrigé

- **Serveur** : chaque réponse d'erreur porte un code du catalogue [`backend/src/jobbot/api/erreurs.py`](../backend/src/jobbot/api/erreurs.py) (`{"detail": "assistant_indisponible"}`), avec au plus des nombres (`attente`, `limite`, `min`…). Un texte hors catalogue devient `inconnu` ; une erreur de validation `donnees_invalides` ; une exception non prévue `inconnu` en 500. Le détail part dans le journal : le type de l'exception, jamais son texte (il peut porter une donnée de la personne).
- **Interface** : [`frontend/src/lib/erreursPhrases.ts`](../frontend/src/lib/erreursPhrases.ts) écrit la phrase de chaque code, qui dit quoi faire ; [`frontend/src/lib/erreurs.ts`](../frontend/src/lib/erreurs.ts) la donne aux écrans. Le catalogue est chargé à la première erreur affichée, pour ne pas peser sur chaque page (page « erreurs-phrases » de `scripts/poids.mjs`). Un code inconnu dit la phrase générique, jamais le texte reçu. L'extension garde une copie des phrases qu'elle peut recevoir, vérifiée par `extensionPopup.test.ts`.
- **Assistant** : « L'Assistant est indisponible pour le moment. » dans une bulle de la conversation, avec « Réessayer » (bouton bleu plein) qui repose la question ; décompte si le fournisseur donne une durée (`attente`, 60 s au plus) ; pas de bouton pour `assistant_hors_service` (clé refusée, crédit épuisé, IA non configurée) ni `ia_plafond`. Règle : [regles-ui-ergonomie.md §5 bis](regles-ui-ergonomie.md#5-bis-erreurs).
- **Exploitant** : une clé d'IA refusée, un crédit épuisé ou un quota dépassé alertent l'exploitant (cloche et téléphone, lien vers Administration) dès la première erreur, puis au plus une fois par jour tant que ça dure, puis « L'IA est rétablie ». Aucune partie de la clé. [`backend/src/jobbot/notify/exploitant.py`](../backend/src/jobbot/notify/exploitant.py).
- **Contrôles** : `backend/tests/test_erreurs.py` (catalogue, réponses de l'API, panne de l'Assistant : clé refusée, délai dépassé, erreur 500, réponse illisible ; alerte à l'exploitant) et `frontend/src/lib/erreurs.test.ts` (phrases, et le contrôle de CI qui refuse un `detail` ou un `message` d'exception affiché directement ; il trouvait 59 lignes sur main).

## Audit, serveur

206 réponses d'erreur, dans 34 fichiers, renvoyaient une phrase écrite dans le code ou le texte d'une exception (`str(exc)`) ; l'interface les affichait telles quelles.

| Fichier | Lignes | Ce qui pouvait s'afficher |
|---|---|---|
| backend/src/jobbot/api/deletions.py | 20 | `detail` des réponses d'erreur (texte) |
| backend/src/jobbot/api/owner.py | 15 | `detail` des réponses d'erreur (valeur calculée) |
| backend/src/jobbot/api/routes/account.py | 213, 224, 238, 354, 361, 368 | `detail` des réponses d'erreur (texte ; valeur calculée) |
| backend/src/jobbot/api/routes/agenda.py | 49, 52, 66 | `detail` des réponses d'erreur (texte) |
| backend/src/jobbot/api/routes/alerts.py | 199, 317, 332, 345, 349, 498 | `detail` des réponses d'erreur (texte) |
| backend/src/jobbot/api/routes/applications.py | 78, 83, 154, 156, 193, 359, 481, 486, 520, 555, 570, 723, 726, 741, 799, 822, 839, 843, 860, 862 | `detail` des réponses d'erreur (texte ; valeur calculée) |
| backend/src/jobbot/api/routes/assistant.py | 129, 213, 234 | `detail` des réponses d'erreur (texte ; texte d'exception) |
| backend/src/jobbot/api/routes/auth.py | 143, 150, 162, 168, 177, 208, 221, 245, 403, 409, 414 | `detail` des réponses d'erreur (texte ; texte d'exception ; valeur calculée) |
| backend/src/jobbot/api/routes/billing.py | 41, 44, 55, 59, 65, 70, 96, 101, 126, 139 | `detail` des réponses d'erreur (texte) |
| backend/src/jobbot/api/routes/certificates.py | 161, 187, 201, 215, 231 | `detail` des réponses d'erreur (texte ; texte d'exception) |
| backend/src/jobbot/api/routes/collect.py | 308, 310, 358, 856, 912, 960, 964, 981, 985, 1010 | `detail` des réponses d'erreur (texte ; texte d'exception) |
| backend/src/jobbot/api/routes/contacts.py | 88, 108, 123, 129, 133, 135, 167, 203, 213 | `detail` des réponses d'erreur (texte ; texte d'exception) |
| backend/src/jobbot/api/routes/corrections.py | 90, 206, 240, 242, 270, 275 | `detail` des réponses d'erreur (texte ; texte d'exception) |
| backend/src/jobbot/api/routes/cvs.py | 251, 312, 389 | `detail` des réponses d'erreur (texte ; valeur calculée) |
| backend/src/jobbot/api/routes/extension.py | 162, 186, 216, 231, 257, 374, 542, 552, 561, 636, 644 | `detail` des réponses d'erreur (texte ; texte d'exception ; valeur calculée) |
| backend/src/jobbot/api/routes/inbox.py | 61, 74 | `detail` des réponses d'erreur (texte) |
| backend/src/jobbot/api/routes/insights.py | 152 | `detail` des réponses d'erreur (texte) |
| backend/src/jobbot/api/routes/interviews.py | 129, 131, 144, 146, 206, 268, 288, 295, 468, 597, 603, 604, 745, 799 | `detail` des réponses d'erreur (texte ; texte d'exception) |
| backend/src/jobbot/api/routes/letters.py | 271, 362, 370, 418, 801, 805, 854 | `detail` des réponses d'erreur (texte ; valeur calculée) |
| backend/src/jobbot/api/routes/manual_offers.py | 194, 228, 263 | `detail` des réponses d'erreur (texte d'exception ; valeur calculée) |
| backend/src/jobbot/api/routes/oauth.py | 98, 141, 453, 460 | `detail` des réponses d'erreur (texte ; valeur calculée) |
| backend/src/jobbot/api/routes/offer_text.py | 40, 86, 87 | `detail` des réponses d'erreur (texte ; valeur calculée) |
| backend/src/jobbot/api/routes/orp.py | 284 | `detail` des réponses d'erreur (texte) |
| backend/src/jobbot/api/routes/orp_meeting.py | 232, 315, 317, 343 | `detail` des réponses d'erreur (texte ; texte d'exception) |
| backend/src/jobbot/api/routes/partners.py | 49, 119, 121, 158, 189, 231, 240, 251, 307, 364 | `detail` des réponses d'erreur (texte ; valeur calculée) |
| backend/src/jobbot/api/routes/platform.py | 348, 350, 354, 483 | `detail` des réponses d'erreur (texte) |
| backend/src/jobbot/api/routes/preferences.py | 372, 398, 402 | `detail` des réponses d'erreur (texte ; texte d'exception) |
| backend/src/jobbot/api/routes/profile.py | 176, 180, 235, 257, 302, 330, 362, 393, 470, 487 | `detail` des réponses d'erreur (texte ; texte d'exception) |
| backend/src/jobbot/api/routes/profiles.py | 125, 139, 154, 173, 175 | `detail` des réponses d'erreur (texte ; texte d'exception) |
| backend/src/jobbot/api/routes/registry.py | 64, 66, 93, 196, 203 | `detail` des réponses d'erreur (texte) |
| backend/src/jobbot/api/routes/scoring.py | 146, 160 | `detail` des réponses d'erreur (texte) |
| backend/src/jobbot/api/routes/sites.py | 198, 201, 220, 239, 241 | `detail` des réponses d'erreur (texte) |
| backend/src/jobbot/api/routes/trainings.py | 265, 329, 348, 376, 381, 386, 465 | `detail` des réponses d'erreur (texte ; texte d'exception) |
| backend/src/jobbot/api/routes/writing.py | 52, 76, 82, 85, 95, 113, 118, 145, 149, 154, 164 | `detail` des réponses d'erreur (texte ; texte d'exception ; valeur calculée) |

Hors `HTTPException`, sur main :

| Fichier | Ligne | Ce qui pouvait s'afficher |
|---|---|---|
| backend/src/jobbot/assistant/service.py | 304 | **le message d'erreur du flux de l'Assistant : « clé API Anthropic refusée : vérifier JOBBOT_ANTHROPIC_API_KEY » (le constat du 20.12)** |
| backend/src/jobbot/followups/service.py | 182 | la raison du modèle simple d'une relance (« IA non configurée ») |
| backend/src/jobbot/certificates/letters.py | 175 | la raison du modèle simple d'une lettre de certificat |
| backend/src/jobbot/api/routes/offer_text.py | 111, 140 | le problème de lecture d'une annonce (texte de `ReadProblem`) |
| backend/src/jobbot/api/routes/manual_offers.py | 146 | le même, pour une offre ajoutée à la main |
| backend/src/jobbot/api/routes/collect_schemas.py | 29 | l'erreur de lecture d'un e-mail d'alerte (texte de l'IA ou de l'exception) |
| backend/src/jobbot/api/routes/status.py | 113, 128 | l'erreur de la dernière collecte et de la base (exploitant) |
| backend/src/jobbot/api/routes/scoring.py | 95 | l'erreur de la dernière notation (`ScoringUnavailable: crédit API Anthropic épuisé…`, exploitant) |
| backend/src/jobbot/api/routes/platform.py | 297 | l'erreur de la dernière sauvegarde (texte de pg_dump, exploitant) |
| FastAPI, sans gestionnaire | – | la liste des erreurs de validation de pydantic (422) et « Internal Server Error » (500) |

Les écrans de l'exploitant (État du service, Notation, Sauvegardes) reçoivent encore ces textes dans la réponse, mais ne les affichent plus : une phrase fixe renvoie aux journaux du serveur.

## Audit, interface et extension

| Fichier | Ligne | Ce qui pouvait s'afficher |
|---|---|---|
| frontend/src/offerFile.ts | 26 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/offerFile.ts | 30 | le problème reçu du serveur, ou son texte d'erreur |
| frontend/src/components/AccountDataPanel.vue | 77 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/AvatarPicker.vue | 47 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| frontend/src/components/CertificateLetter.vue | 74 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/CertificateLetter.vue | 154 | la raison reçue du serveur (« IA non configurée », « plafond mensuel de l'IA atteint ») |
| frontend/src/components/CertificatesSection.vue | 52 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/ConnectionsPanel.vue | 57 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/ContactsPanel.vue | 70 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/CvPanel.vue | 94 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/FollowUpPanel.vue | 266 | la raison reçue du serveur (« IA non configurée », « plafond mensuel de l'IA atteint ») |
| frontend/src/components/InterviewInsights.vue | 52 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/InterviewPreparation.vue | 66 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/ManualOfferForm.vue | 157 | le problème reçu du serveur, ou son texte d'erreur |
| frontend/src/components/ManualOfferForm.vue | 321 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/NewMeetingSheet.vue | 172 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/OfferDetail.vue | 125 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/OfferTextNotice.vue | 159 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/OrpMeetingForm.vue | 72 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/PlanPanel.vue | 62 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/ProfileDesktop.vue | 124 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/ProfileParcours.vue | 159 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/ProfilesPanel.vue | 48 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/ScoringCard.vue | 106 | la dernière erreur d'une tâche (nom d'exception, texte du fournisseur, de pg_dump, d'IMAP) |
| frontend/src/components/SitesPanel.vue | 43 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/StatusPanel.vue | 52 | la dernière erreur d'une tâche (nom d'exception, texte du fournisseur, de pg_dump, d'IMAP) |
| frontend/src/components/TrainingCardBody.vue | 186 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/assistant/AssistantPanel.vue | 290 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/components/assistant/AssistantPanel.vue | 317 | **le texte du flux SSE `error` : « clé API Anthropic refusée : vérifier JOBBOT_ANTHROPIC_API_KEY » (le constat)** |
| frontend/src/components/assistant/AssistantPanel.vue | 835 | la raison reçue du serveur (« IA non configurée », « plafond mensuel de l'IA atteint ») |
| frontend/src/components/assistant/AssistantPanel.vue | 842 | la raison reçue du serveur (« IA non configurée », « plafond mensuel de l'IA atteint ») |
| frontend/src/views/AccessView.vue | 43 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/views/ApplicationsView.vue | 328 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/views/NewPasswordView.vue | 38 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/views/OffersView.vue | 781 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/views/OrpMeetingView.vue | 169 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/views/OrpMeetingView.vue | 272 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/views/PracticeView.vue | 115 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/views/PreparationView.vue | 421 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/views/SettingsView.vue | 88 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/views/SettingsView.vue | 139 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/views/SignupView.vue | 35 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/views/TrainingsView.vue | 188 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/views/WelcomeView.vue | 369 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/api/client.ts | 100 | rien d'affiché (lit le code « compte changé ») |
| frontend/src/api/client.ts | 104 | le `detail` du refus de la démo, affiché par App.vue |
| frontend/src/composables/useAuth.ts | 44 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/composables/useOrpOutcome.ts | 73 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/composables/usePlatformAdmin.ts | 183 | le `detail` de la réponse tel quel (texte du serveur, liste d'erreurs de validation) |
| frontend/src/composables/usePlatformAdmin.ts | 350 | la dernière erreur d'une tâche (nom d'exception, texte du fournisseur, de pg_dump, d'IMAP) |
| frontend/src/lib/status.ts | 63 | la dernière erreur d'une tâche (nom d'exception, texte du fournisseur, de pg_dump, d'IMAP) |
| extension/background.js | 44 | le `message` de l'exception, renvoyé à la fenêtre de l'extension |
| extension/popup.js | 109 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| extension/popup.js | 151 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| extension/popup.js | 159 | le problème reçu du serveur, ou son texte d'erreur |
| extension/popup.js | 190 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| extension/popup.js | 265 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| extension/popup.js | 348 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| extension/popup.js | 436 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| extension/popup.js | 531 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| extension/popup.js | 588 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| extension/popup.js | 753 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| extension/popup.js | 856 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| extension/popup.js | 929 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| extension/popup.js | 942 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| extension/popup.js | 1194 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| extension/popup.js | 1232 | le `message` de l'exception (texte du serveur, « Failed to fetch », « Erreur 500 ») |
| frontend/src/App.vue | 97 | le `detail` du refus de la démo |
| frontend/src/lib/status.ts | 39 | le nom de l'exception de la base (« OperationalError ») |
| frontend/src/lib/status.ts | 50 | le nom de la variable d'environnement de la collecte (JOBBOT_IMAP_USER) |
| frontend/src/composables/useCollect.ts | – | codes HTTP et « make dev » dans les messages de la collecte |
| frontend/src/components/SearchDetail.vue | – | `detail.error` d'un e-mail illisible (texte de l'IA ou de l'exception) |
| frontend/src/components/OfferTextNotice.vue | 161 | `data.problem` reçu du serveur |
