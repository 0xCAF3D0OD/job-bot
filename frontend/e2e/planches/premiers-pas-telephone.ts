// Les états des premiers pas du téléphone, un par planche du paquet docs/maquette/2026-12-29/premiers-pas-alerte
// (LISEZMOI), avec l'adresse jobA1 et le CV de Camille Exemple que montrent les planches. Ces données ne vivent que dans
// le test.
import type { Page } from "@playwright/test";

import { Fusion, type Donnees } from "./servir";

export interface Etat {
  planche: string;
  donnees: Donnees;
  /** Les réponses à un envoi (POST, PUT) : chemin vers JSON ; une promesse qui ne finit jamais, pour un import en cours. */
  envois?: Record<string, unknown>;
  /** Le temps qui passe après l'ouverture (« Depuis 40 s »). */
  avance?: number;
  agir?: (page: Page) => Promise<void>;
  /** Ce qui est là à l'ouverture, avant `agir`. */
  attendre: string;
  /** Ce qui est là après `agir`. */
  ensuite?: string;
  /** Les zones voilées sur la planche et sur l'app, chacune avec sa raison. */
  ecarts?: { raison: string; x: number; y: number; w: number; h: number }[];
}

// Le jour des planches : le mardi 29 décembre 2026.
export const HEURE = "2026-12-29T10:00:00+01:00";
const ADRESSE = "camille-7xq2k4@joba1.ch";
const CODE = "482913";

const accueil = (step: number, alertStep: number | null = null) =>
  new Fusion({ status: "started", step, alert_step: alertStep, goal: "job" });
const alertes = (champs: Record<string, unknown> = {}) => new Fusion({ mailbox: ADRESSE, to_confirm: [], ...champs });

// Le code de jobup, reçu à l'heure des planches (la montre de la page part de HEURE), ou 40 minutes avant (expiré).
const codeRecu = { code: CODE, received_at: HEURE, valid_minutes: 30 };
const codeExpire = { code: CODE, received_at: new Date(Date.parse(HEURE) - 40 * 60_000).toISOString(), valid_minutes: 30 };

const ALERTE = (alertStep: number | null, champs: Donnees = {}): Donnees => ({
  "/api/welcome": accueil(4, alertStep),
  "/api/alert-searches": alertes(),
  "/api/alert-searches/codes/last": null,
  ...champs,
});
const PARTIE = "[data-test='welcome-alert']";

// Le CV de Camille : 14 compétences lues.
const LECTURE = {
  roles: [],
  min_rate: null,
  languages: [],
  chunks: Array.from({ length: 14 }, (_, i) => ({
    kind: "competence",
    title: `Compétence ${i + 1}`,
    content: "",
    tags: [],
    duplicate_of: null,
  })),
};
const DOCUMENT = { id: 901, filename: "CV_Camille_Exemple.pdf", text_status: "ok" };

async function choisirCv(page: Page): Promise<void> {
  await page.locator("[data-test='cv-upload'] input[type=file]").setInputFiles({
    name: "CV_Camille_Exemple.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4 exemple"),
  });
}

// La flèche « Étape précédente » de « Ton CV » : dessinée, mais sans écran avant (le compte est fait) ; elle n'est pas
// affichée en attendant la réponse de Kevin (question 2 du 29.12, 14 h). Le logo prend sa place.
const SANS_RETOUR = [{ raison: "flèche de retour de « Ton CV », question 2 du 29.12 à Kevin", x: 0, y: 0, w: 200, h: 56 }];

export const ETATS: Etat[] = [
  { planche: "OnboardingCVAFaire", donnees: { "/api/welcome": accueil(2) }, attendre: "[data-test='cv-upload']", ecarts: SANS_RETOUR },
  {
    planche: "OnboardingCVEnCours",
    donnees: { "/api/welcome": accueil(2) },
    envois: { "/api/documents": new Promise(() => undefined) },
    agir: choisirCv,
    ecarts: SANS_RETOUR,
    attendre: "[data-test='cv-upload']",
    ensuite: "[data-test='cv-done']",
  },
  {
    planche: "OnboardingCVLu",
    donnees: { "/api/welcome": accueil(2) },
    envois: { "/api/documents": DOCUMENT, "/api/documents/901/understand": LECTURE },
    agir: choisirCv,
    ecarts: SANS_RETOUR,
    attendre: "[data-test='cv-upload']",
    ensuite: "[data-test='cv-reading']",
  },
  {
    planche: "OnboardingCVErreur",
    donnees: { "/api/welcome": accueil(2) },
    envois: { "/api/documents": DOCUMENT, "/api/documents/901/understand": { ...LECTURE, chunks: [] } },
    agir: choisirCv,
    ecarts: SANS_RETOUR,
    attendre: "[data-test='cv-upload']",
    ensuite: "[data-test='cv-reading']",
  },
  {
    planche: "PremiersPasCompteur",
    donnees: { "/api/welcome": accueil(3), "/api/criteria": new Fusion({ criteria: { locations: [], min_rate: null, language_levels: {} } }) },
    ecarts: [
      {
        raison: "la planche PremiersPasCompteur est un exemple pour le compteur ; le corps des questions reste celui de PremiersPas2Lieu (LISEZMOI : « texte seulement, même dessin »)",
        x: 0, y: 205, w: 390, h: 140,
      },
    ],
    agir: async (page) => {
      await page.locator("[data-test='welcome-continue']").click();
      await page.locator("[data-test='question-2']").waitFor();
    },
    attendre: "[data-test='question-1']",
  },
  { planche: "OnboardingAlerte4AFaire", donnees: ALERTE(null), attendre: PARTIE },
  { planche: "OnboardingAlerte4Attente", donnees: ALERTE(2), avance: 40_000, attendre: PARTIE },
  { planche: "OnboardingAlerte4AttenteLongue", donnees: ALERTE(2), avance: 121_000, attendre: PARTIE },
  { planche: "OnboardingAlerte4Recu", donnees: ALERTE(2, { "/api/alert-searches/codes/last": codeRecu }), attendre: "[data-test='welcome-alert-copy']" },
  {
    planche: "OnboardingAlerte4RecuCopie",
    donnees: ALERTE(2, { "/api/alert-searches/codes/last": codeRecu }),
    agir: (page) => page.locator("[data-test='welcome-alert-copy']").click(),
    attendre: "[data-test='welcome-alert-copy']",
  },
  { planche: "OnboardingAlerte4Erreur", donnees: ALERTE(2), avance: 301_000, attendre: PARTIE },
  { planche: "OnboardingAlerte4CodeExpire", donnees: ALERTE(2, { "/api/alert-searches/codes/last": codeExpire }), attendre: PARTIE },
  {
    planche: "OnboardingAlerte4BoiteMuette",
    donnees: ALERTE(2),
    envois: { "/api/alert-searches/watch-code": { mailbox_down: true } },
    avance: 60_000,
    attendre: PARTIE,
  },
  {
    planche: "OnboardingAlerte4Confirmer",
    donnees: ALERTE(2, {
      "/api/alert-searches": alertes({
        to_confirm: [{ search_id: 7, site: "jobup", subject: "Confirme ton alerte", received_at: HEURE, url: "https://www.jobup.ch/fr/confirmer" }],
      }),
    }),
    attendre: "[data-test='welcome-alert-confirm']",
  },
  {
    planche: "OnboardingCestPret",
    donnees: ALERTE(2, { "/api/alert-searches/codes/last": codeRecu }),
    envois: { "/api/alert-searches/7/sites/jobup": {}, "/api/welcome": {} },
    agir: async (page) => {
      await page.locator("[data-test='welcome-alert-copy']").click();
      await page.locator("[data-test='welcome-alert-validated']").click();
      await page.locator("[data-test='welcome-ready']").waitFor();
    },
    attendre: "[data-test='welcome-alert-copy']",
  },
];
