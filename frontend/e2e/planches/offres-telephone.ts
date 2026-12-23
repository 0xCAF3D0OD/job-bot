// Les états de la page Offres du téléphone, un par planche du paquet docs/maquette/2026-12-22/offres (LISEZMOI), avec les
// offres que montrent les planches. Ces données ne vivent que dans le test.
import type { Page } from "@playwright/test";

import { Fusion, type Donnees } from "./servir";

export interface Etat {
  /** Le nom de la planche claire (sans .dc.html) ; la sombre est « <nom>Sombre », sauf `sombre`. */
  planche: string;
  sombre?: string;
  donnees: Donnees;
  chemin?: string;
  /** Ce que l'app doit montrer avant la capture. */
  attendre?: string;
  agir?: (page: Page) => Promise<void>;
  /** La planche, avant sa capture (une planche qui ne pose pas d'elle-même l'état qu'elle nomme). */
  planche_prete?: (page: Page) => Promise<void>;
  /** L'indice du premier passage (planche CandidaturesIndice) : il n'est pas marqué vu. */
  indice?: boolean;
  /** L'horloge de la page est arrêtée après le chargement ; `agir` l'avance (page.clock.runFor). */
  horloge?: boolean;
  /** Le geste se joue avec ses animations (la page demande le mouvement normal). */
  mouvement?: boolean;
  pause?: number;
}

const LOGOS: Record<number, string> = {
  101: '<path d="M3 26 13 8l6 10 3-5 7 13z" fill="#2E7D6B"/><path d="M13 8l3 5-3 2-2-3z" fill="#fff"/>',
  102: '<circle cx="16" cy="16" r="12" fill="#E4572E"/><path d="M9 16h14M16 9v14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  103: '<path d="M18 3 7 18h8l-2 11 12-16h-8z" fill="#F2B200"/>',
};
const AGENCE =
  '<path d="M16 3 27 9.5v13L16 29 5 22.5v-13z" fill="#5B3E8C"/><path d="M11 16h10" stroke="#fff" stroke-width="3" stroke-linecap="round"/>';
const svg = (inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${inner}</svg>`;

function offre(id: number, champs: Record<string, unknown>) {
  return {
    id,
    title: "",
    company: null,
    location: null,
    rate_min: 80,
    rate_max: 100,
    snippet: "",
    status: "new",
    first_seen_at: "2026-11-18T06:30:00Z",
    last_seen_at: "2026-11-18T06:30:00Z",
    seen_count: 1,
    links: [],
    apply_url: null,
    apply_kind: "external",
    description: "Offre inventée des planches.",
    employment_type: "CDI",
    enrich_status: "ok",
    expired_at: null,
    set_aside_at: null,
    expiry_source: null,
    expiry_override: null,
    company_address: null,
    company_address_source: null,
    company_address_url: null,
    company_website: null,
    employer_url: null,
    employer_url_source: null,
    employer_status: null,
    employer_checked_at: null,
    agency: null,
    agency_duplicate: null,
    applied_before: null,
    has_logo: false,
    hero_tint: null,
    filter_reasons: [],
    score: null,
    summary_role: null,
    summary_asks: null,
    summary_offers: null,
    summary_partial: false,
    score_final: false,
    score_stale: false,
    score_error: null,
    score_tip: null,
    scored_at: null,
    score_parts: [],
    spontaneous: false,
    added_by_you: false,
    doubts: [],
    gaps: [],
    strengths: [],
    passages: [],
    why: null,
    level: null,
    level_detail: null,
    languages_to_check: [],
    text_reading: null,
    keywords_role: [],
    keywords_asks: [],
    keywords_offers: [],
    remote: null,
    remote_days: null,
    remote_from_switzerland: null,
    remote_region: null,
    ...champs,
  };
}

// Les quatre offres des planches Candidatures : 24 « Les plus proches » (4 chargées, 20 de plus), 343 loin, 208 expirées.
function offres(agence = false, expirees = false) {
  return [
    offre(101, {
      title: "DevOps Engineer",
      company: "Alpstack",
      location: "Lausanne, VD",
      score: 92,
      score_final: true,
      status: "later",
      has_logo: true,
    }),
    offre(102, {
      title: "Platform Engineer junior",
      company: agence ? "Galaxi Consulting" : "Romandie Logistics",
      location: "Renens, VD",
      score: 87,
      score_final: true,
      status: "later",
      has_logo: true,
      agency: agence ? "Galaxi Consulting" : null,
    }),
    offre(103, {
      title: "SRE (Site Reliability Engineer)",
      company: "Swiss Grid Tech",
      location: "Lausanne, VD",
      score: 61,
      score_final: false,
      description: null,
      has_logo: true,
      expired_at: expirees ? "2026-11-17T10:00:00Z" : null,
    }),
    offre(104, {
      title: "Cloud Engineer Azure",
      company: "Léman Data SA",
      location: "Morges, VD",
      score: null,
      expired_at: expirees ? "2026-11-16T10:00:00Z" : null,
    }),
  ];
}

// La courbe des notes, par tranches de 5 points : 343 sous 50 (« Loin de ton profil »), 39 de 50 à 74, 13 de 75 à 84, 8 dès 85.
const SCORES = [
  34, 34, 34, 34, 34, 34, 35, 35, 35, 34, 8, 8, 8, 8, 7, 7, 6, 3, 3, 2,
];
const COMPTES = {
  to_review: 38,
  pending: 367,
  pending_all: 367,
  filtered_out: 0,
  later: 9,
  in_progress: 45,
  expired: 208,
  all: 620,
};
const vue = (value: string, count: number) => ({ value, count });
const FACETTES = {
  sources: [],
  cantons: [],
  scores: SCORES,
  unscored: 1,
  sure: 104,
  provisional: 312,
  rates: [vue("all", 367), vue("60", 72), vue("80", 60), vue("100", 33)],
  contracts: [
    vue("cdi", 60),
    vue("cdd", 4),
    vue("stage", 1),
    vue("temporaire", 2),
    vue("non_precise", 0),
  ],
  distance_from: "Renens",
  distances: [
    vue("all", 367),
    vue("15", 20),
    vue("30", 60),
    vue("50", 90),
    vue("unknown", 0),
  ],
  near: {
    views: [
      vue("pending", 24),
      vue("to_review", 38),
      vue("later", 9),
      vue("in_progress", 45),
    ],
    sure: 104,
    provisional: 312,
    rates: [vue("all", 24), vue("60", 72), vue("80", 60), vue("100", 33)],
    contracts: [
      vue("cdi", 60),
      vue("cdd", 4),
      vue("stage", 1),
      vue("temporaire", 2),
      vue("non_precise", 0),
    ],
    distances: [
      vue("all", 24),
      vue("15", 20),
      vue("30", 60),
      vue("50", 90),
      vue("unknown", 0),
    ],
  },
};

function liste(
  options: { agence?: boolean; expirees?: boolean; total?: number } = {},
) {
  const items = offres(options.agence, options.expirees);
  return (url: URL) => {
    const offset = Number(url.searchParams.get("offset") ?? 0);
    return {
      items: offset ? [] : items,
      total: options.total ?? 367,
      counts: COMPTES,
      facets: FACETTES,
    };
  };
}
const VIDE = {
  items: [],
  total: 0,
  counts: {
    to_review: 0,
    pending: 0,
    pending_all: 0,
    filtered_out: 0,
    later: 0,
    in_progress: 0,
    expired: 0,
    all: 0,
  },
  facets: {
    sources: [],
    cantons: [],
    scores: Array(20).fill(0),
    unscored: 0,
    sure: 0,
    provisional: 0,
    rates: [],
    contracts: [],
  },
};

function base(
  champs: {
    agence?: boolean;
    expirees?: boolean;
    illisibles?: number;
    offres?: unknown;
  } = {},
): Donnees {
  const logos = Object.fromEntries(
    [101, 102, 103].map((id) => [
      `/api/offers/${id}/logo`,
      svg(id === 102 && champs.agence ? AGENCE : LOGOS[id]!),
    ]),
  );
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
    "/api/offers":
      champs.offres ??
      liste({ agence: champs.agence, expirees: champs.expirees }),
    ...logos,
    "/api/searches/unreadable": { count: champs.illisibles ?? 0 },
    // La barre du bas des planches a ses cinq onglets : l'Assistant est branché.
    "/api/assistant/status": { available: true, model: "assistant" },
    // Les nombres des onglets des planches : 3 offres nouvelles, 2 rendez-vous à noter.
    "/api/today": new Fusion({
      to_review: 3,
      interviews_to_review: [],
      orp_meetings_to_note: 2,
    }),
  };
}

// Sans offre, les onglets n'ont pas de nombre (planches Vide). Le lien vers Google Emplois de la planche.
const SANS_NOMBRES: Donnees = {
  "/api/today": new Fusion({
    to_review: 0,
    interviews_to_review: [],
    orp_meetings_to_note: 0,
  }),
  "/api/google-jobs": {
    terms: "DevOps",
    location: "Renens",
    url: "https://www.google.com/search?q=DevOps+Renens&ibp=htl;jobs",
  },
};

// Planches Glisser et Indice : la couche qui glisse remonte le contenu de chaque carte de 2 px (padding 18 au lieu de
// 20 sur la planche Candidatures). Écart de la planche, signalé dans la PR : il est corrigé avant la capture.
async function contenuAligne(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const el of document.querySelectorAll<HTMLElement>("main a > div"))
      if (el.style.padding === "18px 20px") el.style.paddingTop = "20px";
  });
}

// La planche colle toute la carte d'un groupe (section en sticky) : une carte plus haute que l'écran ne se lirait
// jamais jusqu'en bas. L'app colle l'entête seul (GroupCard) ; pour une planche défilée, la planche est ramenée à ce
// comportement avant la capture (écart volontaire, listé dans la PR).
export async function entetesColles(page: Page): Promise<void> {
  await page.addStyleTag({
    content:
      "main section{position:relative!important;top:auto!important}" +
      "main section>div:first-child{position:sticky;top:0;z-index:5;margin:0 -20px;padding:0 20px;background:inherit;border-radius:32px 32px 0 0}",
  });
}

// Les états du LISEZMOI, dans son ordre.
export const ETATS: Etat[] = [
  { planche: "Candidatures", donnees: base() },
  { planche: "CandidaturesAgence", donnees: base({ agence: true }) },
  { planche: "CandidaturesAlerteIllisible", donnees: base({ illisibles: 1 }) },
  {
    planche: "CandidaturesChargement",
    donnees: { ...base(), "/api/offers": () => new Promise(() => undefined) },
    attendre: "[aria-busy='true']",
  },
  {
    planche: "CandidaturesDefilee",
    donnees: base(),
    // La planche montre l'en-tête replié sur la liste non défilée, un état que le défilement ne donne pas : planche et
    // app défilent de 60 px (son script replie l'en-tête au-delà de 44 px), l'entête « Les plus proches » reste collé.
    planche_prete: async (page) => {
      await entetesColles(page);
      await page.locator("main").evaluate((el) => el.scrollTo(0, 60));
      await page.waitForTimeout(400);
    },
    agir: async (page) => {
      await page
        .locator(".p-offres-liste")
        .evaluate((el) => el.scrollTo(0, 60));
      await page.waitForTimeout(400);
    },
  },
  {
    planche: "CandidaturesFiltre",
    chemin: "/candidatures/offres?statut=to_review",
    donnees: base(),
  },
  {
    planche: "CandidaturesGlisser",
    donnees: base(),
    planche_prete: contenuAligne,
    mouvement: true,
    agir: async (page) => {
      const carte = page.locator("li[data-offer-row='102'] .list-card-offer");
      const boite = (await carte.boundingBox())!;
      const y = boite.y + 40;
      await page.mouse.move(300, y);
      await page.mouse.down();
      for (let x = 300; x >= 150; x -= 15) await page.mouse.move(x, y);
      await page.waitForTimeout(400);
    },
  },
  {
    planche: "CandidaturesIndice",
    donnees: base(),
    planche_prete: contenuAligne,
    indice: true,
    mouvement: true,
    horloge: true,
    pause: 0,
    agir: async (page) => {
      // L'indice part 700 ms après l'affichage, glisse 400 ms puis attend 350 ms avant de revenir : l'horloge est
      // arrêtée au bout du délai, la glissade (une transition, en temps réel) se termine, le retour n'arrive jamais.
      await page.clock.runFor(800);
      await page.locator(".pile-swipe-finger").waitFor();
      await page.waitForTimeout(700);
    },
  },
  {
    planche: "CandidaturesRepliee",
    donnees: base(),
    // Le script de la planche replie au clic sur l'entête (data-bandes) : elle s'ouvre dépliée. Son corps replié reçoit
    // `hidden`, que son style en ligne (display: flex) annule : la règle est rendue à l'attribut avant la capture.
    planche_prete: async (page) => {
      await page.addStyleTag({ content: "[hidden]{display:none!important}" });
      await page.evaluate(() => {
        const bouton = document.querySelector<HTMLElement>("[data-tab='sec0']")!;
        bouton.setAttribute("aria-expanded", "false");
        document.getElementById("sec0")!.hidden = true;
        bouton.querySelector<SVGElement>("[data-chev]")!.style.transform = "rotate(180deg)";
      });
      await page.waitForTimeout(400);
    },
    agir: async (page) => {
      await page.getByRole("button", { name: /Les plus proches/i }).click();
      await page.waitForTimeout(600);
    },
  },
  {
    planche: "CandidaturesSelection",
    donnees: base({ expirees: true }),
    agir: async (page) => {
      await page
        .getByRole("button", { name: "Sélectionner des offres" })
        .click();
      await page.getByRole("button", { name: /Toutes les expirées/ }).click();
      await page.waitForTimeout(200);
    },
  },
  {
    planche: "CandidaturesVide",
    donnees: {
      ...base({ offres: VIDE }),
      ...SANS_NOMBRES,
      "/api/alert-searches": {
        mailbox: null,
        folder: null,
        personal_address: false,
        sites: [],
        searches: [],
        to_confirm: [],
        codes: [],
        guest_mailbox: null,
        criteria_changed: false,
      },
    },
    attendre: "[data-test='offers-none-yet']",
  },
  {
    planche: "CandidaturesVideAlertes",
    donnees: { ...base({ offres: VIDE }), ...SANS_NOMBRES },
    attendre: "[data-test='offers-none-yet']",
  },
  {
    planche: "Filtres",
    sombre: "FiltresSombre",
    chemin: "/candidatures/offres?note=50&taux=80&contrat=cdi&distance=30",
    donnees: base({ offres: (url: URL) => ({ ...liste({ total: 60 })(url) }) }),
    agir: async (page) => {
      await page.getByRole("button", { name: /^Filtres/ }).click();
      await page.waitForTimeout(400);
    },
  },
];
