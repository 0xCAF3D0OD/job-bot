// Les états des Alertes e-mail du téléphone, un par planche du paquet docs/maquette/2026-12-22/alertes (LISEZMOI), avec
// les recherches que montrent les planches (Linux, Devops, IaC, Kubernetes, Cloud Engineer) et l'adresse de Camille
// Exemple. Ces données ne vivent que dans le test.
import type { Page } from "@playwright/test";

import type { Ecart, Etat as EtatBase } from "./envoyees-telephone";
import type { Donnees } from "./servir";

export type { Ecart };
export interface Etat extends EtatBase {
  /** L'adresse de la page (« /candidatures/alertes », « /candidatures/alertes/601 »). */
  adresse: string;
  /** Une adresse de l'API qui ne répond pas (planche AlertesErreur). */
  panne?: string;
  /** Les écarts du thème sombre seulement. */
  ecartsSombre?: Ecart[];
}

// Le jour des planches : le mardi 22 décembre 2026 (« Reçue le 19 déc. », « Rien depuis 21 jours »).
export const HEURE = "2026-12-22T10:00:00+01:00";
const AUJOURDHUI = "2026-12-22T08:00:00+01:00";
const HIER = "2026-12-21T08:00:00+01:00";
const LE_19 = "2026-12-19T08:00:00+01:00";
const IL_Y_A_21_JOURS = "2026-12-01T08:00:00+01:00";
const CREEE = "2026-12-20T08:00:00+01:00";

const SITES = [
  { slug: "jobup", name: "jobup", senders: [], prefilled: false },
  { slug: "linkedin", name: "LinkedIn", senders: [], prefilled: false },
  { slug: "indeed", name: "Indeed", senders: [], prefilled: false },
  { slug: "jobsch", name: "jobs.ch", senders: [], prefilled: false },
];

type Statut = "received" | "created" | "pending" | "todo";
type Cellule = [Statut, string | null];
const recu = (quand: string): Cellule => ["received", quand];
const cree: Cellule = ["created", null];
const afaire: Cellule = ["todo", null];

function cellules(par: Record<string, Cellule>) {
  return SITES.map(({ slug }) => {
    const [status, quand] = par[slug] ?? afaire;
    return {
      site: slug,
      url: status === "todo" ? null : `https://exemple.ch/alertes/${slug}`,
      status,
      received_at: status === "received" ? quand : null,
      created_at: status === "todo" ? null : CREEE,
      offers_read: null,
      remote_url: null,
    };
  });
}

let suivant = 600;
function recherche(terms: string, lieux: string[], par: Record<string, Cellule>, active = true) {
  return lieux.map((location) => ({ id: ++suivant, terms, location, active, cells: cellules(par) }));
}

const ROMANDIE = ["lausanne", "geneve", "vd", "vs"];

/** La page des alertes : `sansAFaire` (tout est à jour), `criteres` (le Profil a changé), `vide` (aucune recherche). */
function alertes(cas: "normal" | "sansAFaire" | "criteres" | "vide" = "normal") {
  suivant = 600;
  const sansAFaire = cas === "sansAFaire";
  const searches =
    cas === "vide"
      ? []
      : [
          ...recherche(
            "Linux",
            ROMANDIE,
            sansAFaire
              ? { jobup: recu(AUJOURDHUI), linkedin: recu(AUJOURDHUI), indeed: cree, jobsch: cree }
              : { jobup: recu(IL_Y_A_21_JOURS), linkedin: recu(AUJOURDHUI), indeed: afaire, jobsch: cree },
          ),
          ...recherche("Devops", ["zurich"], sansAFaire ? { jobup: cree, linkedin: recu(HIER), indeed: cree, jobsch: cree } : { jobup: cree, linkedin: recu(HIER) }),
          ...recherche("IaC", ROMANDIE, sansAFaire ? { jobup: recu(LE_19), linkedin: cree, indeed: cree, jobsch: cree } : {}),
          ...(sansAFaire ? [] : recherche("Kubernetes", ["lausanne"], { jobup: cree, linkedin: cree, indeed: ["pending", null], jobsch: cree })),
          ...recherche("Cloud Engineer", ["geneve"], {}, false),
        ];
  const kubernetes = searches.find((s) => s.terms === "Kubernetes");
  return {
    mailbox: "camille.exemple@exemple.ch",
    folder: null,
    personal_address: true,
    sites: SITES,
    searches,
    to_confirm: kubernetes
      ? [{ search_id: kubernetes.id, site: "indeed", subject: "Confirme ton alerte", received_at: AUJOURDHUI, url: "https://exemple.ch/confirmer" }]
      : [],
    codes: [],
    guest_mailbox: false,
    criteria_changed: cas === "criteres",
  };
}

function base(page: unknown): Donnees {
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
    "/api/assistant/status": { available: true, model: "assistant" },
    "/api/alert-searches": page,
  };
}

// La première recherche Linux (Lausanne) : son id ouvre la page de la recherche.
export const LINUX = 601;

// « Alertes reçues » : la planche dit combien d'e-mails et l'heure du dernier ; la page des alertes ne le sait pas (rien
// dans /api/alert-searches), la ligne garde son titre seul.
const RECUES: Ecart = { raison: "nombre d'e-mails reçus inconnu de la page", app: "[data-test='received-alerts-link']" };
// « Voir les offres de cette alerte » : la planche dit combien d'offres ; rien dans /api/alert-searches ne le dit.
const OFFRES: Ecart = { raison: "nombre d'offres de l'alerte inconnu de la page", app: "[data-test='alert-offers']" };

// Défilée : la planche colle toute la carte « Recherches » en haut ; GroupCard colle son entête et laisse passer les
// lignes dessous (planche CandidaturesDefilee, PR des cartes à entête) : les lignes visibles sous l'entête diffèrent.
const DEFILEE: Ecart = { raison: "lignes passées sous l'entête collé", zone: { x: 0, y: 112, w: 390, h: 218 } };
// Après « Ne plus suivre » : la planche compte encore l'alerte à créer de la recherche mise de côté (7) ; la page ne
// compte que les recherches suivies (6). Le bandeau d'annulation est celui de toute l'app, sur une ligne.
const NE_PLUS_SUIVRE: Ecart[] = [
  { raison: "la planche compte une recherche mise de côté", app: "[data-test='alerts-to-create'] .ui-ligne-titre" },
  { raison: "bandeau d'annulation commun à l'app", zone: { x: 18, y: 674, w: 354, h: 74 } },
];

async function defiler(page: Page): Promise<void> {
  await page.locator(".p-alertes-liste").evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await page.waitForTimeout(200);
}
async function defilerPlanche(page: Page): Promise<void> {
  await page.evaluate(() => {
    const m = document.getElementById("m");
    if (m) m.scrollTop = m.scrollHeight;
  });
  await page.waitForTimeout(200);
}

export const ETATS: Etat[] = [
  { planche: "Alertes", adresse: "/candidatures/alertes", donnees: base(alertes()), ecarts: [RECUES] },
  {
    planche: "AlertesDefilee",
    adresse: "/candidatures/alertes",
    donnees: base(alertes()),
    agir: defiler,
    planche_prete: defilerPlanche,
    ecarts: [RECUES, DEFILEE],
  },
  { planche: "AlertesCriteres", adresse: "/candidatures/alertes", donnees: base(alertes("criteres")), ecarts: [RECUES] },
  { planche: "AlertesSansAFaire", adresse: "/candidatures/alertes", donnees: base(alertes("sansAFaire")), ecarts: [RECUES] },
  {
    planche: "AlertesChargement",
    adresse: "/candidatures/alertes",
    donnees: base(new Promise(() => undefined)),
    attendre: ".p-alertes-chargement",
  },
  {
    planche: "AlertesErreur",
    adresse: "/candidatures/alertes",
    donnees: base(null),
    panne: "/api/alert-searches",
    attendre: "[data-test='alerts-error']",
  },
  {
    planche: "AlertesVide",
    adresse: "/candidatures/alertes",
    donnees: base(alertes("vide")),
    attendre: "[data-test='alerts-empty']",
    // La planche sombre garde l'illustration claire ; l'app montre sa version sombre (TroupeScene, comme avant).
    ecartsSombre: [{ raison: "illustration en version sombre", app: ".p-alertes-vide img" }],
  },
  {
    planche: "AlertesNePlusSuivre",
    adresse: `/candidatures/alertes/${LINUX}`,
    donnees: base(alertes()),
    attendre: "[data-test='alert-search-more']",
    agir: async (page) => {
      await page.locator("[data-test='alert-search-more']").click();
      await page.locator("[data-test='alert-search-pause']").click();
      await page.locator("[data-test='alerts-todo']").waitFor();
      await page.waitForTimeout(300);
    },
    ecarts: NE_PLUS_SUIVRE,
  },
  { planche: "AlertesRecherche", adresse: `/candidatures/alertes/${LINUX}`, donnees: base(alertes()), attendre: "[data-test='alert-search-sites']" },
  {
    planche: "AlertesSite",
    adresse: `/candidatures/alertes/${LINUX}`,
    donnees: base(alertes()),
    attendre: "[data-test='alert-search-sites']",
    agir: async (page) => {
      await page.locator("[data-test='alert-site-linkedin']").click();
      await page.locator("[data-test='alert-offers']").waitFor();
    },
    ecarts: [OFFRES],
  },
  {
    planche: "AlertesRechercheMenu",
    adresse: `/candidatures/alertes/${LINUX}`,
    donnees: base(alertes()),
    attendre: "[data-test='alert-search-more']",
    agir: async (page) => {
      await page.locator("[data-test='alert-search-more']").click();
      await page.locator("[data-test='alert-search-delete']").waitFor();
    },
  },
  {
    planche: "AlertesSupprimer",
    adresse: `/candidatures/alertes/${LINUX}`,
    donnees: base(alertes()),
    attendre: "[data-test='alert-search-more']",
    agir: async (page) => {
      await page.locator("[data-test='alert-search-more']").click();
      await page.locator("[data-test='alert-search-delete']").click();
      await page.locator("[data-test='alert-search-delete-confirm']").waitFor();
    },
  },
];
