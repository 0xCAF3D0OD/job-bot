// Les états de la page Envoyées du téléphone, un par planche du paquet docs/maquette/2026-12-22/envoyees (LISEZMOI),
// avec les candidatures que montrent les planches (entreprises des planches, aucune personne). Ces données ne vivent que
// dans le test.
import type { Page } from "@playwright/test";

import { Fusion, type Donnees } from "./servir";

export interface Etat {
  /** Le nom de la planche claire (sans .dc.html) ; la sombre est « <nom>Sombre ». */
  planche: string;
  donnees: Donnees;
  attendre?: string;
  agir?: (page: Page) => Promise<void>;
  planche_prete?: (page: Page) => Promise<void>;
  /** Les écarts de données (ce que la planche montre et que l'app ne sait pas produire, logique inchangée) : la même
   *  zone est voilée sur la planche et sur l'app, avec sa raison, listée dans la PR. */
  ecarts?: Ecart[];
}

export interface Ecart {
  raison: string;
  /** Les éléments de l'app dont la boîte (agrandie de 2 px) est voilée ; ou une zone fixe. */
  app?: string;
  zone?: { x: number; y: number; w: number; h: number };
  /** Le bord gauche de la zone, quand l'écart va jusqu'au bout de la rangée (titre coupé plus tôt). */
  de?: number;
}

// Le jour des planches : un jeudi, les envois de lundi, mardi et mercredi sont « de cette semaine ».
export const HEURE = "2026-11-26T10:00:00+01:00";

let suivant = 500;
function candidature(champs: Record<string, unknown>) {
  const id = suivant++;
  return {
    id,
    sent_at: "2026-11-23",
    method: "electronique",
    assigned_by_orp: false,
    company: "",
    company_address: null,
    contact_name: null,
    contact_phone: null,
    contact_email: null,
    job_title: "",
    location: "Lausanne",
    rate_text: "temps plein (100 %)",
    application_url: null,
    status: "en_attente",
    status_reason: null,
    status_at: null,
    interview_at: null,
    interview_place: null,
    interview_format: null,
    offer_id: null,
    letter_draft_id: null,
    cv_draft_id: null,
    orp_month: "2026-11",
    reminded_at: null,
    followed_up_at: null,
    follow_up_on: null,
    created_at: "2026-11-23T08:00:00Z",
    interview_round: null,
    interviews: [],
    planned: [],
    remote_full: false,
    remote_region: null,
    contacts: [],
    spontaneous: false,
    ...champs,
  };
}

// Planches Envoyees et EnvoyeesRepliee : 2 à relancer, 1 entretien, 3 de cette semaine, 8 plus tôt. L'app range À relancer
// des plus anciennes aux plus récentes et Cette semaine à l'inverse (logique inchangée), les planches dans l'autre sens :
// les dates sont choisies pour que les cartes viennent dans l'ordre des planches (écart listé dans la PR).
function liste() {
  suivant = 500;
  const plusTot = [
    candidature({ company: "EPFL", job_title: "System Engineer", status: "refus", sent_at: "2026-10-21" }),
    ...["Exemple SA", "Démo Data SA", "Témoin Industrie SA", "Prototype Fintech SA", "Maquette Médias Sàrl", "Échantillon Santé SA", "Modèle Énergie SA"].map(
      (company, i) =>
        candidature({ company, job_title: "Ingénieur DevOps", status: "reponse", sent_at: `2026-10-${String(19 - i).padStart(2, "0")}` }),
    ),
  ];
  return [
    candidature({ company: "Sword Services", job_title: "DevOps Engineer", sent_at: "2026-11-09" }),
    candidature({ company: "HEIG-VD", job_title: "Ingénieur systèmes Linux", sent_at: "2026-11-12" }),
    candidature({
      company: "Alpstack",
      job_title: "DevOps Engineer",
      status: "entretien",
      sent_at: "2026-11-02",
      interview_at: "2026-11-12T14:00:00+01:00",
    }),
    candidature({ company: "Infomaniak", job_title: "Software Engineer (Core DevOps)", sent_at: "2026-11-25" }),
    candidature({ company: "Romandie Logistique", job_title: "Ingénieur Cloud junior", sent_at: "2026-11-24" }),
    candidature({ company: "CERN", job_title: "Software Engineer for CERNBox", sent_at: "2026-11-23" }),
    ...plusTot,
  ];
}

// Planche FiltresEnvoyees : 22 sans réponse, 3 réponses reçues, 1 entretien (26 candidatures, aucune à relancer).
function listeFiltres() {
  suivant = 600;
  return [
    ...Array.from({ length: 22 }, (_, i) =>
      candidature({ company: `Entreprise ${i + 1} SA`, job_title: "Ingénieur DevOps", sent_at: `2026-11-${String(25 - (i % 8)).padStart(2, "0")}` }),
    ),
    ...Array.from({ length: 3 }, (_, i) =>
      candidature({ company: `Réponse ${i + 1} SA`, job_title: "Ingénieur Cloud", status: "reponse", sent_at: "2026-11-20" }),
    ),
    candidature({ company: "Alpstack", job_title: "DevOps Engineer", status: "entretien", interview_at: "2026-11-12T14:00:00+01:00" }),
  ];
}

function base(applications: unknown[], nombres = true): Donnees {
  return {
    "/api/auth/me": {
      authenticated: true,
      username: null,
      setup_needed: false,
      auth_enabled: false,
      is_owner: false,
      welcome: "done",
      orp_followed: true,
      account_tag: null,
      demo: false,
      demo_url: null,
    },
    "/api/applications": applications,
    "/api/sent-sort": { sort: "relancer" },
    "/api/orp": new Fusion({ target: null }),
    "/api/assistant/status": { available: true, model: "assistant" },
    // Les nombres des onglets des planches : 3 offres nouvelles, 2 rendez-vous à noter ; aucun sur la planche Vide.
    "/api/today": new Fusion({
      to_review: nombres ? 3 : 0,
      interviews_to_review: [],
      orp_meetings_to_note: nombres ? 2 : 0,
    }),
  };
}

// La planche EnvoyeesRepliee replie « À relancer » et « Entretiens » (ses deux premiers boutons de groupe).
async function replier(page: Page): Promise<void> {
  for (const cle of ["follow", "interviews"]) await page.locator(`[data-test='sent-section-${cle}'] button`).click();
  await page.waitForTimeout(400);
}

const carte = (nom: string, piece: string) => `[data-test='application']:has-text("${nom}") ${piece}`;
const ECARTS_LISTE: Ecart[] = [
  { raison: "initiales : « SW » sur la planche, la règle de l'app donne « SS » (Sword Services)", app: carte("Sword", ".ui-logo") },
  {
    raison: "logo : la planche montre celui d'Alpstack et de Romandie Logistique ; une candidature n'a pas de logo dans l'app (initiales)",
    app: `${carte("Alpstack", ".ui-logo")}, ${carte("Romandie", ".ui-logo")}`,
  },
  {
    raison: "statut « Vue » (Infomaniak) : l'app ne sait pas si l'employeur a ouvert la candidature (décision du 18.11) ; « Envoyée », plus large, coupe le titre plus tôt",
    app: carte("Infomaniak", "[data-test='list-card-title']"),
    de: 250,
  },
  {
    raison: "date : la planche écrit le jour (« lundi », « mardi », « mercredi »), l'app la date (« 24 nov. », « hier ») ; À relancer : l'app range les plus anciennes d'abord",
    app: ["Sword", "HEIG", "Infomaniak", "Romandie", "CERN"].map((n) => carte(n, "[data-test='sent-line']")).join(", "),
  },
];

export const ETATS: Etat[] = [
  { planche: "Envoyees", donnees: base(liste()), ecarts: ECARTS_LISTE },
  {
    planche: "EnvoyeesRepliee",
    donnees: base(liste()),
    agir: replier,
    ecarts: ECARTS_LISTE,
    // La planche dit ses deux premiers groupes repliés (aria-expanded="false", chevron vers le bas) mais laisse leur
    // corps visible (sans `hidden`, et son style en ligne display: flex l'annulerait) : le corps est caché avant la
    // capture, comme le veut la planche.
    planche_prete: async (page) => {
      await page.addStyleTag({ content: "[hidden]{display:none!important}" });
      await page.evaluate(() => {
        for (const id of ["sec0", "sec1"]) document.getElementById(id)!.hidden = true;
      });
      await page.waitForTimeout(300);
    },
  },
  {
    // Une ligne pendant l'appui (point 6) : le voile bleu, le doigt posé sur « Ingénieur systèmes Linux ».
    planche: "EnvoyeesAppui",
    donnees: base(liste()),
    ecarts: ECARTS_LISTE,
    agir: async (page) => {
      const box = (await page.locator(carte("HEIG", "")).boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(200);
    },
  },
  { planche: "EnvoyeesVide", donnees: base([], false), attendre: "[data-test='applications-none-yet']" },
  {
    planche: "FiltresEnvoyees",
    donnees: base(listeFiltres()),
    agir: async (page) => {
      await page.locator("[data-test='sent-filters-toggle']").click();
      await page.locator(".ui-feuille-filtres").waitFor();
    },
    ecarts: [
      {
        raison: "fond : la planche y colle une image de la page Envoyees (2 à relancer), qui ne suit pas les nombres de sa feuille (aucune à relancer)",
        zone: { x: 0, y: 186, w: 390, h: 206 },
      },
      { raison: "statut : « Sans réponse » sur la planche, « Envoyée » dans l'app (décision du 18.11)", app: "[data-test='sent-status-envoyee']" },
    ],
  },
];
