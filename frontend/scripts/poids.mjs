// Le budget de poids (docs/performance.md, docs/117 §3). Après `vite build`, le script mesure :
//   - le JavaScript et le CSS de chaque page de l'application, une à une (PAGES) : ce sont eux qui ont une limite ;
//   - le JavaScript et le CSS au total (js-total, css-total) : affichés, pas bloquants (Kevin, 16.11) ;
//   - les images servies (dist/) : leur poids total, et les illustrations toutes en WebP (ou SVG).
// Chaque taille est donnée brute, en gzip et en brotli. La limite porte sur gzip pour le code et le CSS (ce que le
// serveur envoie : Caddy compresse en zstd ou gzip), sur le poids brut pour les images (déjà compressées).
// Au-delà d'une limite, le script échoue et dit quels fichiers pèsent le plus.
//
//     npm run poids                      (construit, puis mesure)
//     node scripts/poids.mjs --releve    (après un build : les tailles d'aujourd'hui + 5 %)
//     node scripts/poids.mjs --dist D --json F   (mesure le build D, écrit les tailles dans F ; scripts/poids-delta.sh)
//     node scripts/poids.mjs --base F    (F : les tailles de main ; scripts/poids-ci.sh : avant/après, voir plus bas)
//
// Main qui dépasse déjà (Kevin, 16.11, docs/decisions/2026-11-16-1425-audit-poids-main-depasse.md) : avec --base, une
// mesure au-dessus de sa limite passe quand main la dépassait déjà et que la branche ne l'alourdit pas (taille égale
// ou plus petite que sur main). Seule une branche qui ajoute du poids à une mesure en dépassement reste bloquée.
import { appendFileSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

const arg = (name) => {
  const at = process.argv.indexOf(name);
  return at > 0 ? process.argv[at + 1] : undefined;
};
const DIST = arg("--dist") ?? new URL("../dist/", import.meta.url).pathname;

// Les limites par page (Kevin, 16.11, issue #797 : docs/decisions/2026-11-16-1518-limites-par-page.md). Pour chaque
// page, la plus basse entre (a) le budget public d'un téléphone moyen en 4G (365 Kio de JS et 365 Kio pour le reste,
// gzip, The Performance Inequality Gap 2024) et (b) la mesure de main le 16.11 + 5 %, arrondie à la centaine
// d'octets inférieure. Aujourd'hui (b) est toujours la plus basse. Ces limites sont fixées une fois et ne se relèvent
// jamais : une PR qui dépasse compense sur sa propre page ou attend. Seule exception : une décision écrite dans
// docs/decisions/ avec l'accord de Kevin.
export const LIMITS = {
  "js-accueil": 108_600, // Aujourd'hui : le premier écran
  "js-accueil-telephone": 113_700,
  "js-accueil-telephone-rappel": 113_700, // la limite de l'Accueil du téléphone (§57 du 17.11)
  "js-accueil-ordinateur": 115_000,
  "js-trier": 106_000,
  "js-candidatures": 175_500,
  "js-candidatures-fichier": 175_500,
  "js-candidatures-autres-offres": 175_500, // « Autres offres chez … » (planche Offre, 18.11), chargé à part : la limite de Candidatures
  "js-candidatures-menu": 175_500, // la feuille « ⋯ » de la fiche (téléphone), chargée à la demande : la limite de Candidatures
  "js-candidatures-compatibilite": 175_500, // la feuille de la compatibilité, chargée à la demande : la limite de Candidatures
  "js-candidatures-ajout": 175_500, // les formulaires du panneau « Ajouter », chargés à part : la limite de Candidatures
  "js-candidatures-vide": 175_500, // « Pas encore d'offre » (planches du 2.12), chargé à part : la limite de Candidatures
  "js-candidatures-collecte": 175_500, // le suivi de « Collecter maintenant », chargé au premier appui : la limite de Candidatures
  "js-candidatures-filtres": 175_500, // le panneau « Plus de filtres » (ordinateur), chargé au premier appui : la limite de Candidatures
  "js-candidatures-selection": 175_500,
  "js-candidatures-telephone": 175_500, // la page neuve du téléphone (22.12), avec la fiche et « Ajouter » : la limite de Candidatures
  "js-candidatures-fiche-telephone": 175_500, // la zone sombre de la fiche du téléphone (17.12), préchargée : la limite de Candidatures // la sélection multiple (§72q), chargée au premier « Sélectionner » : la limite de Candidatures
  "js-preparer": 157_400,
  "js-preparer-panneaux": 157_400,
  "js-suivi": 176_800,
  "js-suivi-telephone": 176_800, // la page neuve du téléphone (22.12) : la limite d'Envoyées
  "js-alertes": 124_800,
  "js-alertes-ta-recherche": 124_800,
  "js-alertes-telephone": 124_800, // la page neuve du téléphone (22.12), avec la page d'une recherche : la limite des Alertes
  "js-alertes-telephone-volet": 124_800, // la même avec « Modifier la recherche » ouvert : la limite des Alertes
  "js-alertes-recues": 124_800, // Alertes reçues (lot 6, Kevin 02.12.2026), sous-page des Alertes : la limite des Alertes
  "js-rendez-vous-orp": 134_700,
  "js-rendez-vous-telephone": 134_700, // la page neuve du téléphone (22.12) : la limite de Rendez-vous
  "js-rendez-vous-nom": 134_700, // « Ton nom sur la feuille » (§70, 18.11), chargée à la demande : la limite de Rendez-vous
  "js-relances": 106_100,
  "js-bilan": 114_900,
  "js-resultats": 111_000,
  "js-formations": 117_500,
  "js-fiche-orp": 98_200,
  "js-entrainement": 99_900,
  "js-remise-orp": 93_000, // nouvelle page (02.12) : sa mesure + 5 %, même règle que les autres
  "js-faire-le-point": 84_100, // nouvelle page (18.11) : sa mesure + 5 %, même règle que les autres
  "js-notifications": 98_500,
  "js-notifications-groupe": 86_500, // nouvelle page (21.12) : sa mesure + 5 %, même règle que les autres
  "js-notifications-telephone": 98_500, // la page neuve du téléphone (22.12) : la limite de Notifications
  "js-notifications-groupe-telephone": 86_500, // la page neuve du téléphone (22.12) : la limite de la page du groupe
  "js-humeur": 86_800, // le visage animé chargé à part (10.12), mesure du 10.12 + 5 %
  "js-compte": 97_500,
  "js-compte-telephone": 97_500, // la page neuve du téléphone (22.12) : la limite du Compte
  "js-droits": 97_500, // « Tes droits » (§72r), sous-page du Compte : la limite du Compte
  "js-profil": 135_800,
  "js-reglages": 137_800,
  "js-diagnostic": 98_000,
  "js-administration": 105_500, // nouvelle page (02.12) : sa mesure + 5 %, même règle que les autres
  "js-connexion": 100_000,
  "js-mot-de-passe-oublie": 100_000, // page sœur de la connexion (planches du 1.12.2026) : la limite de la connexion
  "js-nouveau-mot-de-passe": 100_000, // page sœur de la connexion (planches du 1.12.2026) : la limite de la connexion
  "js-adresse": 100_000, // page sœur de la connexion (planches du 1.12.2026) : la limite de la connexion
  "js-inscription": 97_900,
  "js-acces": 98_000,
  "js-bienvenue": 119_200,
  "js-bienvenue-telephone": 119_200,
  "js-bienvenue-etapes": 119_200,
  "js-bienvenue-etapes-telephone": 119_200,
  "js-getemall": 96_300,
  "js-assistant-demo": 84_900, // la page Assistant de la démo (audit du 14.12, n° 5), mesure du 14.12 + 5 %
  "js-assistant": 99_200, // la page Assistant du téléphone, mesure du 17.11 + 5 %
  "js-compte-change": 85_700, // la barre « compte changé » (bug 7), mesure du 2.12 + 5 %
  "js-recherche": 86_000, // le panneau de la recherche globale (allègement du 10.12), mesure du 10.12 + 5 %
  "js-erreurs-phrases": 88_400, // les phrases des erreurs (règle du 20.12), mesure du 20.12 + 5 %
  "js-telechargement": 85_200, // le téléchargement d'un fichier préparé (allègement du 20.12), mesure du 20.12 + 5 %
  "js-suivi-assistant": 176_800, // pire cas : les limites de Suivi d'avant l'allègement
  "js-suivi-entretien": 176_800, // Suivi avec le formulaire d'entretien ouvert : les limites de Suivi d'avant
  "js-extension": 95_600,
  "js-la-plateforme": 98_700,
  "js-tes-donnees": 97_800,
  "js-accessibilite": 94_800,
  "js-conditions": 95_400,
  "js-a-propos": 95_000,
  "js-introuvable": 94_800,
  "css-accueil": 61_800, // Aujourd'hui : le premier écran
  "css-accueil-telephone": 63_200,
  "css-accueil-telephone-rappel": 63_200, // la limite de l'Accueil du téléphone (§57 du 17.11)
  "css-accueil-ordinateur": 64_400,
  "css-trier": 65_000,
  "css-candidatures": 72_500,
  "css-candidatures-fichier": 72_500,
  "css-candidatures-autres-offres": 72_500, // « Autres offres chez … » (planche Offre, 18.11), chargé à part : la limite de Candidatures
  "css-candidatures-menu": 72_500, // la feuille « ⋯ » de la fiche (téléphone), chargée à la demande : la limite de Candidatures
  "css-candidatures-compatibilite": 72_500, // la feuille de la compatibilité, chargée à la demande : la limite de Candidatures
  "css-candidatures-ajout": 72_500, // les formulaires du panneau « Ajouter », chargés à part : la limite de Candidatures
  "css-candidatures-vide": 72_500, // « Pas encore d'offre » (planches du 2.12), chargé à part : la limite de Candidatures
  "css-candidatures-collecte": 72_500, // le suivi de « Collecter maintenant », chargé au premier appui : la limite de Candidatures
  "css-candidatures-filtres": 72_500, // le panneau « Plus de filtres » (ordinateur), chargé au premier appui : la limite de Candidatures
  "css-candidatures-selection": 72_500,
  "css-candidatures-telephone": 72_500, // la page neuve du téléphone (22.12), avec la fiche et « Ajouter » : la limite de Candidatures
  "css-candidatures-fiche-telephone": 72_500, // la zone sombre de la fiche du téléphone (17.12) : la limite de Candidatures // la sélection multiple (§72q), chargée au premier « Sélectionner » : la limite de Candidatures
  "css-preparer": 70_500,
  "css-preparer-panneaux": 70_500,
  "css-suivi": 73_600,
  "css-suivi-telephone": 73_600, // la page neuve du téléphone (22.12) : la limite d'Envoyées
  "css-alertes": 63_000,
  "css-alertes-ta-recherche": 63_000,
  "css-alertes-telephone": 63_000, // la page neuve du téléphone (22.12) : la limite des Alertes
  "css-alertes-telephone-volet": 63_000, // la même avec « Modifier la recherche » ouvert : la limite des Alertes
  "css-alertes-recues": 63_000, // Alertes reçues, sous-page des Alertes : la limite des Alertes
  "css-rendez-vous-orp": 66_300,
  "css-rendez-vous-telephone": 66_300, // la page neuve du téléphone (22.12) : la limite de Rendez-vous
  "css-rendez-vous-nom": 66_300, // « Ton nom sur la feuille » (§70, 18.11) : la limite de Rendez-vous
  "css-relances": 60_300,
  "css-bilan": 62_100,
  "css-resultats": 60_000,
  "css-formations": 60_900,
  "css-fiche-orp": 61_500,
  "css-entrainement": 61_000,
  "css-remise-orp": 57_300,
  "css-faire-le-point": 54_300,
  "css-notifications": 62_200,
  "css-notifications-groupe": 55_300, // nouvelle page (21.12) : sa mesure + 5 %, même règle que les autres
  "css-notifications-telephone": 62_200, // la page neuve du téléphone (22.12) : la limite de Notifications
  "css-notifications-groupe-telephone": 55_300, // la page neuve du téléphone (22.12) : la limite de la page du groupe
  "css-humeur": 55_700, // le visage animé chargé à part (10.12), mesure du 10.12 + 5 %
  "css-compte": 60_300,
  "css-compte-telephone": 60_300, // la page neuve du téléphone (22.12) : la limite du Compte
  "css-droits": 60_300, // « Tes droits » (§72r), sous-page du Compte : la limite du Compte
  "css-profil": 64_300,
  "css-reglages": 61_600,
  "css-diagnostic": 59_000,
  "css-administration": 57_500, // nouvelle page (02.12) : sa mesure + 5 %
  "css-connexion": 60_900,
  "css-mot-de-passe-oublie": 60_900, // page sœur de la connexion : la limite de la connexion
  "css-nouveau-mot-de-passe": 60_900, // page sœur de la connexion : la limite de la connexion
  "css-adresse": 60_900, // page sœur de la connexion : la limite de la connexion
  "css-inscription": 59_300,
  "css-acces": 59_300,
  "css-bienvenue": 66_700,
  "css-bienvenue-telephone": 66_700,
  "css-bienvenue-etapes": 66_700,
  "css-bienvenue-etapes-telephone": 66_700,
  "css-getemall": 60_100,
  "css-extension": 59_000,
  "css-la-plateforme": 59_000,
  "css-tes-donnees": 59_200,
  "css-accessibilite": 59_000,
  "css-conditions": 59_000,
  "css-a-propos": 59_000,
  "css-introuvable": 60_000,
  "css-assistant-demo": 55_600, // la page Assistant de la démo, mesure du 14.12 + 5 %
  "css-assistant": 53_600,
  "css-compte-change": 55_000, // la barre « compte changé » (bug 7), mesure du 2.12 + 5 %
  "css-recherche": 54_200, // le panneau de la recherche globale (allègement du 10.12), mesure du 10.12 + 5 %
  "css-erreurs-phrases": 53_700, // les phrases des erreurs (règle du 20.12), mesure du 20.12 + 5 %
  "css-telechargement": 53_700, // le téléchargement d'un fichier préparé (allègement du 20.12), mesure du 20.12 + 5 %
  "css-suivi-assistant": 73_600,
  "css-suivi-entretien": 73_600,
  images: 4_893_100,
};


// Affichés à chaque mesure, sans limite (Kevin, 16.11) : ce n'est pas ce que charge une page.
const TOTALS = ["js-total", "css-total"];

// Les pages mesurées une à une : toutes les vues de router.ts, avec leur page parente (Candidatures, Bilan). Une page
// compte l'application (le socle), sa vue et ce qu'elles importent d'emblée. Une vue qui n'est dans aucune page fait
// échouer le budget : une nouvelle page reçoit ses limites dans la PR qui la crée.
export const PAGES = {
  accueil: ["views/TodayView.vue"], // le premier écran
  // Aujourd'hui charge ensuite, à part, son bloc selon l'écran : l'accueil du téléphone ou le mini-tri de l'ordinateur ;
  // et, une seule fois, la carte « Première candidature notée » (section 44), comptée dans le pire cas des deux.
  "accueil-telephone": ["views/TodayView.vue", "components/HomePhone.vue", "components/FirstApplicationCard.vue"],
  "accueil-ordinateur": ["views/TodayView.vue", "components/offers/TriageMini.vue", "components/FirstApplicationCard.vue"],
  // Le rappel des justificatifs (§57 du 17.11), chargé à part les jours où un mois est à remettre : l'Accueil du
  // téléphone avec lui, sous la même limite que sans lui.
  "accueil-telephone-rappel": ["views/TodayView.vue", "components/HomePhone.vue", "components/FirstApplicationCard.vue", "components/OrpReminder.vue"],
  trier: ["views/TriageView.vue"],
  // Les onglets « dossier » de Candidatures (FolderTabs) sont chargés à part depuis le 22.12 : comptés partout où
  // l'en-tête de JobsView se voit (ordinateur, et Rendez-vous ouvert sur une feuille), pas dans les pages neuves du
  // téléphone, qui ont leurs propres onglets.
  candidatures: ["views/JobsView.vue", "components/FolderTabs.vue", "views/OffresSelonEcran.vue", "views/OffersView.vue"], // Candidatures › Offres
  // La fiche d'une offre qui lit un fichier pour « Refaire la note » (Q1 du 17.11), chargé au premier fichier.
  "candidatures-fichier": ["views/JobsView.vue", "components/FolderTabs.vue", "views/OffresSelonEcran.vue", "views/OffersView.vue", "offerFile.ts"],
  // Les blocs de la fiche d'une offre chargés à part (planche Offre du 18.11), chacun avec la page et sous ses limites :
  // « Autres offres chez … » (téléphone, à l'ouverture de la fiche) et la feuille de la compatibilité (à la demande).
  "candidatures-autres-offres": ["views/JobsView.vue", "components/FolderTabs.vue", "views/OffresSelonEcran.vue", "views/OffersView.vue", "components/CompanyOffers.vue"],
  "candidatures-compatibilite": ["views/JobsView.vue", "components/FolderTabs.vue", "views/OffresSelonEcran.vue", "views/OffersView.vue", "components/OfferCompatSheet.vue"],
  "candidatures-menu": ["views/JobsView.vue", "components/FolderTabs.vue", "views/OffresSelonEcran.vue", "views/OffersView.vue", "components/OfferActionSheet.vue"],
  // Les formulaires du panneau « Ajouter » (une offre, une candidature spontanée), chargés à part et préchargés dès
  // l'affichage de la page (même règle que la compatibilité), mesurés avec la page sous les limites de Candidatures.
  "candidatures-ajout": ["views/JobsView.vue", "components/FolderTabs.vue", "views/OffresSelonEcran.vue", "views/OffersView.vue", "lib/addForms.ts"],
  // La sélection multiple (§72q, 19.11) : son en-tête et sa barre, chargés au premier « Sélectionner », avec les
  // formulaires d'« Ajouter » déjà préchargés : le pire cas, sous les limites de Candidatures.
  "candidatures-vide": ["views/JobsView.vue", "components/FolderTabs.vue", "views/OffresSelonEcran.vue", "views/OffersView.vue", "components/OffersNone.vue"],
  "candidatures-collecte": ["views/JobsView.vue", "components/FolderTabs.vue", "views/OffresSelonEcran.vue", "views/OffersView.vue", "components/OffersNone.vue", "composables/useCollectWatch.ts"],
  "candidatures-selection": ["views/JobsView.vue", "components/FolderTabs.vue", "views/OffresSelonEcran.vue", "views/OffersView.vue", "lib/addForms.ts", "lib/offerSelect.ts"],
  // La zone sombre de la fiche du téléphone (paquet du 17.12), chargée à part et préchargée sur téléphone, avec la page.
  "candidatures-fiche-telephone": ["views/JobsView.vue", "components/FolderTabs.vue", "views/OffresSelonEcran.vue", "views/OffersView.vue", "lib/offers/offerPhone.ts"],
  // Candidatures › Offres du téléphone, refaite à neuf (planches du 22.12) : la page neuve, chargée à la place de la page
  // de l'ordinateur, avec la zone sombre de la fiche et les formulaires d'« Ajouter », préchargés : le pire cas, sous les
  // limites de Candidatures.
  "candidatures-telephone": ["views/JobsView.vue", "views/OffresSelonEcran.vue", "pages/OffresTelephone.vue", "lib/offers/offerPhone.ts", "lib/addForms.ts"],
  // Le panneau « Plus de filtres » de l'ordinateur, chargé au premier appui (2.12), avec la page.
  "candidatures-filtres": ["views/JobsView.vue", "components/FolderTabs.vue", "views/OffresSelonEcran.vue", "views/OffersView.vue", "components/OfferFilterPanel.vue"],
  // Préparer avec les contacts de l'entreprise (étape Postuler, ordinateur), chargés à part depuis le 19.11.
  preparer: ["views/PreparationView.vue", "components/ContactsPanel.vue"],
  // Préparer avec l'étape CV et tous ses panneaux chargés à la demande ouverts (allègement (c), issue #797) : le pire cas garde les
  // limites de Préparer d'avant l'allègement, pour qu'ouvrir un panneau ne coûte jamais plus qu'avant.
  "preparer-panneaux": [
    "views/PreparationView.vue",
    "components/ApplicationSent.vue",
    "components/GoalReached.vue",
    "components/OfferCompatSheet.vue",
    "components/FalseClaimSheet.vue",
    "components/ProfileCompletionPanel.vue",
    // « Tes coordonnées » avant la lettre (§72o, 30.11), chargée seulement s'il manque une coordonnée.
    "components/LetterIdentityPanel.vue",
    "components/CvPanel.vue",
    // L'écriture de la lettre au style ChargementLettre (§53), chargée seulement pendant l'attente.
    "components/LoadingSteps.vue",
  ],
  // Suivi avec les prises de contact ouvertes (ContactsPanel, chargé à l'ouverture depuis l'audit du 17.11) ; avec
  // l'Assistant ouvert, ce panneau latéral est fermé (un seul panneau à la fois).
  suivi: ["views/JobsView.vue", "components/FolderTabs.vue", "views/EnvoyeesSelonEcran.vue", "views/ApplicationsView.vue", "components/ContactsPanel.vue"],
  // Envoyées au téléphone : la page neuve (22.12), avec les prises de contact ouvertes depuis une candidature.
  "suivi-telephone": ["views/JobsView.vue", "views/EnvoyeesSelonEcran.vue", "pages/EnvoyeesTelephone.vue", "components/ContactsPanel.vue"],
  alertes: ["views/JobsView.vue", "components/FolderTabs.vue", "views/AlertesSelonEcran.vue", "views/AlertsView.vue"],
  // Alertes e-mail au téléphone : la page neuve (22.12), qui porte aussi la page d'une recherche ; puis avec le volet
  // « Modifier la recherche » (Ta recherche), chargé à la demande.
  "alertes-telephone": ["views/JobsView.vue", "views/AlertesSelonEcran.vue", "pages/AlertesTelephone.vue"],
  "alertes-telephone-volet": ["views/JobsView.vue", "views/AlertesSelonEcran.vue", "pages/AlertesTelephone.vue", "components/AlertsSearchPanel.vue"],
  // Alertes vides sur ordinateur avec l'écran « Ta recherche » et son volet, chargés à la demande (Kevin, 17.11) : le
  // pire cas garde les limites des Alertes, pour qu'ouvrir le volet ne coûte jamais plus que la page.
  "alertes-ta-recherche": ["views/JobsView.vue", "components/FolderTabs.vue", "views/AlertesSelonEcran.vue", "views/AlertsView.vue", "components/AlertsDeskStart.vue", "components/AlertsSearchPanel.vue"],
  // Alertes reçues (planches AlertesRecues, Kevin 02.12.2026) : une page à elle, ouverte depuis Mes alertes e-mail.
  "alertes-recues": ["views/JobsView.vue", "components/FolderTabs.vue", "views/ReceivedAlertsView.vue"],
  "rendez-vous-orp": ["views/JobsView.vue", "components/FolderTabs.vue", "views/RendezVousSelonEcran.vue", "views/OrpMeetingView.vue"],
  "rendez-vous-telephone": ["views/JobsView.vue", "views/RendezVousSelonEcran.vue", "pages/RendezVousTelephone.vue"],
  "rendez-vous-nom": ["views/JobsView.vue", "components/FolderTabs.vue", "views/RendezVousSelonEcran.vue", "views/OrpMeetingView.vue", "components/FeuilleNomSheet.vue"],
  relances: ["views/FollowUpsView.vue"],
  bilan: ["views/BilanView.vue", "views/BilanOrpView.vue"], // Bilan › ORP
  resultats: ["views/BilanView.vue", "views/InsightsView.vue"],
  formations: ["views/BilanView.vue", "views/TrainingsView.vue"],
  "fiche-orp": ["views/OrpFicheView.vue"],
  entrainement: ["views/PracticeView.vue"],
  // « Faire le point » en page entière (planche FairePoint, accord de Kevin du 18.11.2026).
  "faire-le-point": ["views/FairePointView.vue"],
  // « Remettre octobre » en pile sur téléphone (Kevin, 02.12.2026, décision 2026-12-02-1215).
  "remise-orp": ["views/OrpRemiseView.vue"],
  notifications: ["views/NotificationsSelonEcran.vue", "views/NotificationsView.vue"],
  "notifications-telephone": ["views/NotificationsSelonEcran.vue", "pages/NotificationsTelephone.vue"],
  // La page d'un groupe de notifications (planche NotificationsRelances ; Kevin, 21.12) : ordinateur, puis la page neuve
  // du téléphone (22.12).
  "notifications-groupe": ["views/NotificationsGroupeSelonEcran.vue", "views/NotificationsGroupView.vue"],
  "notifications-groupe-telephone": ["views/NotificationsGroupeSelonEcran.vue", "pages/NotificationsGroupeTelephone.vue"],
  // Le visage animé des états (maquette Animations), chargé à part par FaceState depuis que Notifications ne l'importe
  // plus (« Tout est lu » sur ordinateur, planche NotificationsOrdinateurVide, 10.12).
  humeur: ["components/MoodAnimation.vue"],
  compte: ["views/CompteSelonEcran.vue", "views/AccountView.vue"],
  "compte-telephone": ["views/CompteSelonEcran.vue", "pages/CompteTelephone.vue"],
  droits: ["views/DroitsView.vue"], // Compte › Tes droits
  // Profil avec la lecture du CV en cours (§53) : les étapes de ChargementCV, chargées seulement pendant la lecture.
  profil: ["views/ProfileView.vue", "components/LoadingSteps.vue"],
  reglages: ["views/SettingsView.vue"],
  diagnostic: ["views/DiagnosticView.vue"],
  // L'administration sur ordinateur (planches AdministrationOrdinateur*, 02.12.2026).
  administration: ["views/AdminView.vue"],
  connexion: ["views/LoginView.vue"],
  "mot-de-passe-oublie": ["views/ForgotPasswordView.vue"],
  "nouveau-mot-de-passe": ["views/NewPasswordView.vue"],
  adresse: ["views/AddressConfirmView.vue"],
  inscription: ["views/SignupView.vue"],
  acces: ["views/AccessView.vue"],
  // Les premiers pas : la page d'avant sur ordinateur, la page neuve du téléphone (planches du 29.12), derrière
  // views/PremiersPasSelonEcran.vue. Mêmes limites que les premiers pas d'avant.
  bienvenue: ["views/PremiersPasSelonEcran.vue", "views/WelcomeView.vue"],
  "bienvenue-telephone": ["views/PremiersPasSelonEcran.vue", "pages/PremiersPasTelephone.vue"],
  // Les premiers pas avec toutes leurs étapes chargées à part (allègement (b), issue #797) : le pire cas garde les
  // limites des premiers pas d'avant l'allègement, pour que parcourir toutes les étapes ne coûte jamais plus qu'avant.
  "bienvenue-etapes": [
    "views/PremiersPasSelonEcran.vue",
    "views/WelcomeView.vue",
    "components/WelcomeCriteria.vue",
    "components/WelcomeAlertSteps.vue",
    "components/WelcomeProfileStep.vue",
    // La lecture du CV (ChargementCV, §53), chargée seulement pendant la lecture.
    "components/LoadingSteps.vue",
  ],
  // Les premiers pas du téléphone, toutes les étapes (page neuve du 29.12) : les questions à la place du bloc des
  // critères, l'alerte en 3 parties, « C'est prêt ». Mêmes limites que la page ci-dessus.
  "bienvenue-etapes-telephone": [
    "views/PremiersPasSelonEcran.vue",
    "pages/PremiersPasTelephone.vue",
    "components/WelcomeQuestions.vue",
    "pages/PremiersPasAlerte.vue",
    "pages/PremiersPasPret.vue",
    "components/WelcomeProfileStep.vue",
    // La lecture du CV en écran plein (ChargementCV, §53), chargée seulement pendant la lecture.
    "components/LoadingSteps.vue",
  ],
  getemall: ["views/GetemallAuthorizeView.vue"],
  extension: ["views/ExtensionLinkView.vue"],
  "la-plateforme": ["views/DiscoverView.vue"],
  "tes-donnees": ["views/PrivacyView.vue"],
  accessibilite: ["views/AccessibilityView.vue"],
  conditions: ["views/TermsView.vue"],
  "a-propos": ["views/AboutView.vue"],
  introuvable: ["views/NotFoundView.vue"],
  // L'Assistant chargé à la demande (allègement du 17.11, choix de Kevin) : la page Assistant du téléphone, et le pire
  // cas, Suivi (la page la plus lourde) avec le panneau ouvert, qui garde les limites de Suivi d'avant l'allègement :
  // ouvrir l'Assistant ne coûte jamais plus qu'avant.
  assistant: ["components/assistant/AssistantPanel.vue"],
  "assistant-demo": ["views/AssistantDemoView.vue"], // la page « L’assistant n’est pas disponible dans la démo » (audit du 14.12, n° 5)
  // La barre « Ton compte a changé dans un autre onglet » (bug 7), chargée à part quand elle s'affiche.
  "compte-change": ["components/AccountChangedBar.vue"],
  // Le panneau de la recherche globale de l'en-tête, chargé à sa première ouverture (allègement du 10.12).
  recherche: ["components/GlobalSearchResults.vue"],
  // Les phrases des erreurs (règle du 20.12, CLAUDE.md §8), chargées à la première erreur affichée.
  "erreurs-phrases": ["lib/erreursPhrases.ts"],
  // Le téléchargement d'un fichier préparé, chargé au premier clic sur un lien (allègement du 20.12).
  telechargement: ["lib/fileDownload.ts"],
  // La page d'attente d'une entrée de menu sans écran, chargée à part (allègement du 3.12) : aucune entrée n'en a
  // besoin aujourd'hui.
  attente: ["views/PlaceholderView.vue"],
  "suivi-assistant": ["views/JobsView.vue", "components/FolderTabs.vue", "views/EnvoyeesSelonEcran.vue", "views/ApplicationsView.vue", "components/assistant/AssistantPanel.vue"],
  // Le formulaire d'entretien chargé à la demande (audit du 17.11) : Suivi avec le formulaire ouvert garde les limites
  // de Suivi, ouvrir le formulaire ne coûte jamais plus qu'avant.
  "suivi-entretien": ["views/JobsView.vue", "components/FolderTabs.vue", "views/EnvoyeesSelonEcran.vue", "views/ApplicationsView.vue", "components/InterviewForm.vue"],
};

// Les dossiers d'illustrations : WebP (ou SVG) seulement. Les icônes de l'application (favicon, écran d'accueil)
// restent en PNG, comme le demandent les navigateurs.
const ILLUSTRATIONS = /^(illustrations|personnage|troupe|avatars)\//;
const IMAGE = /\.(png|jpe?g|gif|webp|avif|svg)$/i;

const manifest = JSON.parse(readFileSync(join(DIST, ".vite/manifest.json"), "utf8"));
const cache = new Map();
function sizes(file) {
  if (!cache.has(file)) {
    // Les empreintes des noms de fichiers (« OffersView-CBxXxxP9.js ») changent à chaque PR et font varier le gzip de
    // +13 à +21 o sans rien changer au code : on les remplace par une empreinte fixe avant de mesurer le JS et le CSS.
    const read = readFileSync(join(DIST, file));
    const bytes = /\.(js|css)$/.test(file)
      ? Buffer.from(read.toString("utf8").replace(/-[\w-]{8}\.(js|css|woff2?|webp|svg|png|jpe?g|avif)\b/g, "-xxxxxxxx.$1"))
      : read;
    cache.set(file, {
      raw: bytes.length,
      gzip: gzipSync(bytes).length,
      brotli: brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length,
    });
  }
  return cache.get(file);
}
const sum = (files) =>
  [...new Set(files)].reduce(
    (total, file) => {
      const s = sizes(file);
      return { raw: total.raw + s.raw, gzip: total.gzip + s.gzip, brotli: total.brotli + s.brotli };
    },
    { raw: 0, gzip: 0, brotli: 0 },
  );

// Un fichier et tout ce qu'il importe d'emblée (pas les pages chargées plus tard), par clé du manifeste.
function closure(key, seen = new Set()) {
  const entry = manifest[key];
  if (!entry || seen.has(key)) return seen;
  seen.add(key);
  for (const next of entry.imports ?? []) closure(next, seen);
  return seen;
}
// La clé d'un fichier de PAGES. Un composant importé à la fois d'emblée et à la demande devient un bloc partagé, nommé
// « _Composant-empreinte.js ». Un composant sans bloc à lui est fondu dans le bloc qui l'importe, déjà compté : il
// n'ajoute rien (null). Un fichier qui n'existe pas dans src/ est une faute de frappe : on s'arrête.
const keyOf = (path) => {
  const keys = Object.keys(manifest);
  const name = path.split("/").pop().replace(/\.vue$/, "");
  const key = keys.find((k) => k.endsWith(path)) ?? keys.find((k) => new RegExp(`^_${name}-[\\w-]{8}\\.js$`).test(k));
  if (key) return key;
  if (/^components\//.test(path) && existsSync(new URL(`../src/${path}`, import.meta.url))) return null;
  // La base mesurée avec le script de la branche (--dist, poids-ci.sh) n'a pas encore les fichiers que la branche
  // ajoute : la page s'y mesure sans eux, ce qui donne l'avant.
  if (arg("--dist")) return null;
  throw new Error(`${path} absent du manifeste de vite`);
};
const entry = Object.keys(manifest).find((key) => manifest[key].isEntry);
const loaded = (paths) =>
  paths.reduce((seen, path) => {
    const key = keyOf(path);
    return key ? closure(key, seen) : seen;
  }, closure(entry));
const jsOf = (keys) => [...keys].map((key) => manifest[key].file).filter((file) => file.endsWith(".js"));
const cssOf = (keys) => [...keys].flatMap((key) => manifest[key].css ?? []);

const allJs = Object.values(manifest).map((e) => e.file).filter((f) => f.endsWith(".js"));
const allCss = [...new Set(Object.values(manifest).flatMap((e) => e.css ?? []))];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [relative(DIST, path)];
  });
}
const images = walk(DIST).filter((file) => IMAGE.test(file));

const groups = {
  "js-total": allJs,
  "css-total": allCss,
  images,
};
for (const [page, paths] of Object.entries(PAGES)) {
  groups[`js-${page}`] = jsOf(loaded(paths));
  groups[`css-${page}`] = cssOf(loaded(paths));
}
// Les catalogues de langue (src/locales/<langue>/<page>.json), chargés à la demande hors du français.
const CATALOG = /src\/locales\/(\w+)\/([\w-]+)\.json$/;
const catalogs = Object.keys(manifest).filter((key) => CATALOG.test(key));
for (const key of catalogs) {
  const [, lang, page] = key.match(CATALOG);
  groups[`cat-${lang}-${page}`] = [manifest[key].file];
}

// Une limite sans page (une page retirée de PAGES) : le dire plutôt que planter.
const orphans = Object.keys(LIMITS).filter((name) => !groups[name]);
if (orphans.length) {
  console.log(`TROP limites sans page : ${orphans.join(", ")} (à ajouter dans PAGES ou à retirer de LIMITS)`);
  process.exit(1);
}

const kb = (bytes) => `${(bytes / 1000).toFixed(1)} Ko`;
const measured = Object.fromEntries(Object.entries(groups).map(([name, files]) => [name, sum(files)]));
const limited = (name) => (name === "images" ? measured[name].raw : measured[name].gzip);

if (arg("--json")) {
  writeFileSync(arg("--json"), JSON.stringify(Object.fromEntries([...Object.keys(LIMITS), ...TOTALS].map((name) => [name, limited(name)]))));
  process.exit(0);
}

if (process.argv.includes("--releve")) {
  for (const name of Object.keys(LIMITS)) {
    console.log(`  "${name}": ${Math.floor((limited(name) * 1.05) / 100) * 100},`);
  }
  process.exit(0);
}

const base = arg("--base") ? JSON.parse(readFileSync(arg("--base"), "utf8")) : {};
// Au-dessus de la limite, mais main la dépassait déjà et la branche n'ajoute rien : la mesure passe.
const tolerated = (name, limit) => base[name] > limit && limited(name) <= base[name];

let failed = false;
// Toutes les vues, et tout bloc chargé à part (import() hors des vues), sont mesurés dans une page.
const inPages = new Set(Object.values(PAGES).flat());
const unmeasured = Object.keys(manifest)
  // Les catalogues et i18n.ts sont comptés dans chaque page hors du français (plus bas).
  .filter((key) => (/src\/views\/\w+\.vue$/.test(key) || manifest[key].isDynamicEntry) && !CATALOG.test(key) && !key.endsWith("src/i18n.ts"))
  .map((key) => key.replace(/^.*?src\//, ""))
  .filter((file) => !inPages.has(file));
if (unmeasured.length) {
  failed = true;
  console.log(`TROP vues ou blocs chargés à part sans limite : ${unmeasured.join(", ")} (à ajouter dans PAGES, et leurs limites dans LIMITS)`);
}
// Hors du français (Kevin, 17.11, docs/decisions/2026-11-17-1417-poids-pages-traduites.md) : chaque page compte aussi
// avec ce qu'elle charge dans une autre langue (i18n.ts, son catalogue et `commun`), pour la langue la plus lourde,
// quelle qu'elle soit. Même limite que la page en français, pas de limite à part ; un dépassement ne passe qu'avec
// une décision écrite dans docs/decisions/.
const i18nKey = Object.keys(manifest).find((key) => key.endsWith("src/i18n.ts"));
const i18nSize = i18nKey ? sizes(manifest[i18nKey].file).gzip : 0;
// Sans catalogue encore (PR 1, aucun écran traduit), la page et i18n.ts seuls, sous le nom « aucune ».
const found = [...new Set(catalogs.map((key) => key.match(CATALOG)[1]))].sort();
const languages = found.length ? found : ["aucune"];
const translated = [];
for (const page of Object.keys(PAGES)) {
  const name = `js-${page}`;
  if (!LIMITS[name]) continue;
  const catalogOf = (lang, of) => (groups[`cat-${lang}-${of}`] ? limited(`cat-${lang}-${of}`) : 0);
  const [lang, size] = languages
    .map((code) => [code, limited(name) + i18nSize + catalogOf(code, page) + catalogOf(code, "commun")])
    .reduce((a, b) => (b[1] > a[1] ? b : a));
  translated.push({ page, lang, size, limit: LIMITS[name] });
  if (size > LIMITS[name]) {
    failed = true;
    console.log(`TROP ${page} en ${lang} : ${size} o, ${size - LIMITS[name]} o au-dessus de la limite de la page (${LIMITS[name]} o) ; une décision écrite dans docs/decisions/ ou un allègement`);
  }
}
console.log(`${"".padEnd(5)}${"mesure".padEnd(17)}${"brut".padStart(10)}${"gzip".padStart(10)}${"brotli".padStart(10)}   limite`);
for (const [name, limit] of Object.entries(LIMITS)) {
  const within = limited(name) <= limit;
  const ok = within || tolerated(name, limit);
  failed ||= !ok;
  const m = measured[name];
  const heaviest = [...new Set(groups[name])]
    .sort((a, b) => sizes(b).gzip - sizes(a).gzip)
    .slice(0, 3)
    .map((file) => `${file} ${kb(name === "images" ? sizes(file).raw : sizes(file).gzip)}`)
    .join(", ");
  console.log(
    `${ok ? "ok " : "TROP"} ${name.padEnd(17)}${kb(m.raw).padStart(10)}${kb(m.gzip).padStart(10)}${kb(m.brotli).padStart(10)}   ` +
      `${kb(limit)} (${name === "images" ? "brut" : "gzip"})` +
      (within ? "" : ok ? `  (au-dessus, mais main y est déjà : ${base[name]} o sur main, ${limited(name)} o ici, la branche n'ajoute rien)` : `  (les plus lourds : ${heaviest})`),
  );
}

// Les totaux : affichés, sans limite.
for (const name of TOTALS) {
  const m = measured[name];
  console.log(`    ${name.padEnd(17)}${kb(m.raw).padStart(10)}${kb(m.gzip).padStart(10)}${kb(m.brotli).padStart(10)}   (gzip, sans limite)`);
}

// Avant/après (avec --base) : les mesures que la branche change, pour la PR. Dans la CI, aussi dans le résumé de
// l'exécution (GITHUB_STEP_SUMMARY) et en note sur la PR.
if (arg("--base")) {
  const changed = [...Object.keys(LIMITS), ...TOTALS].filter((name) => base[name] !== undefined && base[name] !== limited(name));
  const line = (name) => {
    const d = limited(name) - base[name];
    const limit = LIMITS[name] ? ` (limite ${LIMITS[name]})` : " (sans limite)";
    return `${name} : ${base[name]} → ${limited(name)} o, ${d > 0 ? "+" : ""}${d}${limit}`;
  };
  const pages = changed.filter((name) => !TOTALS.includes(name));
  console.log(`\nAvant/après (main → branche, octets) : ${pages.length ? `${pages.length} mesure(s) de page changée(s)` : "aucune page changée"}`);
  for (const name of changed) console.log(`  ${line(name)}`);
  if (process.env.GITHUB_ACTIONS) {
    // En bref : par sorte (JS, CSS), le nombre de pages changées, l'écart le plus fort et la marge la plus petite.
    const brief = ["js", "css"].flatMap((kind) => {
      const names = pages.filter((name) => name.startsWith(`${kind}-`));
      if (!names.length) return [];
      const deltas = names.map((name) => limited(name) - base[name]);
      const top = names[deltas.indexOf(Math.max(...deltas))];
      const tight = names.reduce((a, b) => (LIMITS[a] - limited(a) <= LIMITS[b] - limited(b) ? a : b));
      return [
        `${kind.toUpperCase()} : ${names.length} page(s), de ${Math.min(...deltas)} à ${Math.max(...deltas)} o ; la plus touchée ${top.slice(kind.length + 1)} (${line(top)}) ; ` +
          `marge la plus petite ${tight.slice(kind.length + 1)} (${LIMITS[tight] - limited(tight)} o)`,
      ];
    });
    const totals = TOTALS.map((name) => `${name} ${limited(name) - base[name] > 0 ? "+" : ""}${limited(name) - base[name]} o`).join(", ");
    const notice = [...(brief.length ? brief : ["aucune page changée"]), `totaux (sans limite) : ${totals}`].join(" ; ");
    console.log(`::notice title=Poids avant/après (gzip)::${notice}`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    const rows = changed.map((name) => {
      const d = limited(name) - base[name];
      return `| ${name} | ${base[name]} | ${limited(name)} | ${d > 0 ? "+" : ""}${d} | ${LIMITS[name] ?? "—"} |`;
    });
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `## Poids avant/après (gzip, octets)\n\n` +
        (rows.length ? `| Mesure | main | branche | écart | limite |\n|---|---:|---:|---:|---:|\n${rows.join("\n")}\n` : "Aucune page changée.\n"),
    );
  }
}

// Le tableau des pages dans leur langue la plus lourde, pour la description de la PR (Kevin, 17.11).
if (translated.length) {
  const table =
    `| Page | Langue la plus lourde | Taille (gzip, o) | Limite | Marge |\n|---|---|---:|---:|---:|\n` +
    translated.map((t) => `| ${t.page} | ${t.lang} | ${t.size} | ${t.limit} | ${t.limit - t.size} |`).join("\n");
  console.log(`\nPages hors du français (page + i18n.ts + catalogues, langue la plus lourde) :\n${table}`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n## Pages hors du français\n\n${table}\n`);
}

// Les polices (woff2, déjà compressées) : relevées pour le tableau de poids des PR, sans limite. Aucune n'est
// préchargée : le navigateur ne télécharge une police que si un texte affiché l'utilise.
const fonts = walk(DIST).filter((file) => /\.woff2?$/i.test(file));
console.log(`    ${"polices".padEnd(17)}${kb(sum(fonts).raw).padStart(10)}   (brut, sans limite : ${fonts.map((file) => `${file.replace(/^assets\//, "").replace(/-[\w-]{8}\./, ".")} ${kb(sizes(file).raw)}`).join(", ")})`);

// Les illustrations en WebP : une image d'un dossier d'illustrations, ou importée par le code (assets/), dans un
// autre format fait échouer le budget.
const notWebp = images.filter((file) => (ILLUSTRATIONS.test(file) || file.startsWith("assets/")) && !/\.(webp|svg)$/i.test(file));
if (notWebp.length) {
  failed = true;
  console.log(`TROP illustrations hors WebP : ${notWebp.join(", ")}`);
}
process.exit(failed ? 1 : 0);
