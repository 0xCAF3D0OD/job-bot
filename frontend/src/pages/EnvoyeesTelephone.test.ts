import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import EnvoyeesTelephone from "./EnvoyeesTelephone.vue";

const GET = vi.fn();
const POST = vi.fn();
const PUT = vi.fn();
const DELETE = vi.fn();
vi.mock("../api/client", () => ({
  api: {
    GET: (...a: unknown[]) => GET(...a),
    POST: (...a: unknown[]) => POST(...a),
    PUT: (...a: unknown[]) => PUT(...a),
    DELETE: (...a: unknown[]) => DELETE(...a),
  },
}));
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const row = (id: number, extra: Record<string, unknown> = {}) => ({
  application_id: id,
  date: "02.10.2026",
  company: "Acme SA",
  address: "Avenue de l’Exemple 5, 1003 Lausanne",
  contact: "",
  phone: "",
  job_title: "Ingénieur DevOps junior",
  rate: "plein temps",
  method: "électronique",
  assigned: "non",
  result: "en suspens",
  url: "https://emploi.exemple.ch/postuler/1",
  missing: [],
  declared_at: null,
  job_room: [
    { step: "Quand avez-vous postulé ?", label: "Date", value: "02.10.2026", choice: false },
    { step: "Comment avez-vous postulé ?", label: "Mode", value: "Par voie électronique", choice: true },
    { step: "Auprès de quelle entreprise ?", label: "Entreprise", value: "Acme SA", choice: false },
    { step: "Auprès de quelle entreprise ?", label: "Rue", value: "Avenue de l’Exemple", choice: false },
    { step: "Résultat", label: "Résultat", value: "En suspens", choice: true },
  ],
  ...extra,
});

function month(extra: Record<string, unknown> = {}) {
  return {
    month: "2026-10",
    state: "a_remettre",
    due_date: "2026-11-05",
    count: 2,
    target: 20,
    incomplete: 1,
    to_declare: 2,
    rows: [row(1), row(2, { address: "", missing: ["adresse de l’entreprise"] })],
    submitted_at: null,
    exported_at: null,
    changed_after_submit: false,
    holder: { name: "Camille Exemple", address: "Rue du Test 1, 1020 Renens" },
    searches: [{ received_at: "2026-10-05T07:00:00Z", source: "jobup", label: "DevOps", results_count: 4 }],
    ...extra,
  };
}

const application = {
  id: 3,
  offer_id: 12,
  sent_at: "2026-10-03",
  method: "electronique",
  assigned_by_orp: false,
  company: "Acme SA",
  company_address: null,
  contact_name: null,
  contact_phone: null,
  job_title: "Ingénieur DevOps junior",
  location: "Lausanne",
  rate_text: "plein temps",
  status: "en_attente",
  status_reason: null,
  status_at: null,
  interview_at: "2026-10-20T09:00:00Z",
  orp_month: "2026-10",
  reminded_at: null,
  created_at: "2026-10-03T10:00:00Z",
};

// Candidatures › Envoyées au téléphone : la page neuve (planches du 22.12), sur la logique partagée (useEnvoyees).
function mockApi(applications: unknown[] = [application]): void {
  GET.mockImplementation((path: string) =>
    Promise.resolve({ data: path === "/api/orp" ? month() : path === "/api/sent-sort" ? { sort: "relancer" } : path === "/api/applications" ? applications : null }),
  );
}

async function mountView(path = "/candidatures/suivi") {
  vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/candidatures/suivi", name: "applications", component: EnvoyeesTelephone },
      { path: "/:any(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push(path);
  const wrapper = mount({ template: "<RouterView />" }, { global: { plugins: [router], stubs: { teleport: true, ContactsPanel: true } } });
  await flushPromises();
  await vi.dynamicImportSettled();
  await flushPromises();
  return { wrapper, router };
}

const at = (sent_at: string, extra: Record<string, unknown> = {}) => ({ ...application, interview_at: null, sent_at, ...extra });

describe("Envoyées au téléphone (pages/EnvoyeesTelephone.vue)", () => {
  it("téléphone (planche Envoyees, §27) : le poste et sa pastille d’état, puis « entreprise, quand » (point 9 du 22.12) ; ni puce ni colonne de statut", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-07T08:00:00Z"));
    mockApi([
      at("2026-10-26", { id: 1, company: "Muette SA", job_title: "DevOps Engineer" }),
      at("2026-11-03", { id: 4, company: "Romandie", job_title: "Ingénieur Cloud", application_url: "https://exemple.ch/postuler" }),
    ]);
    const { wrapper } = await mountView();
    const cards = wrapper.findAll("[data-test=application]");
    expect(cards[0]!.find("[data-test=list-card-title]").text()).toBe("DevOps Engineer");
    // À relancer : plus de pastille « Sans réponse » (le titre de la rubrique le dit), le nom lu la garde (14.12).
    expect(cards[0]!.find("[data-test=sent-status]").exists()).toBe(false);
    expect(cards[0]!.find("[data-test=sent-line]").text()).toBe("Muette SA, 26 oct.");
    expect(cards[0]!.attributes("aria-label")).toBe("DevOps Engineer, Muette SA, Sans réponse, 26 oct.");
    expect(cards[1]!.find("[data-test=sent-status]").text()).toBe("Envoyée");
    expect(cards[1]!.find("[data-test=sent-line]").text()).toBe("Romandie, 3 nov.");
    expect(wrapper.findAll("[data-test=sent-chip]")).toHaveLength(0);
    // Chaque information une seule fois par carte.
    for (const card of cards.slice(1)) {
      const words = card.text();
      expect(words.split(card.find("[data-test=sent-status]").text()).length).toBe(2);
    }
  });
  it("sur téléphone, une candidature d’Envoyées s’ouvre en écran poussé ; « ‹ Envoyées » revient à la liste (§8.3)", async () => {
    mockApi([application]);
    const { wrapper } = await mountView(`/candidatures/suivi?candidature=${application.id}`);
    const screen = wrapper.find("[data-test=sent-screen]");
    expect(screen.exists()).toBe(true);
    expect(screen.find("h1[data-test=panel-title]").text()).toBe(application.job_title);
    expect(wrapper.find(".side-panel").exists()).toBe(false);
    await screen.find("[data-test=sent-back]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=sent-screen]").exists()).toBe(false);
  });
  it("sur téléphone, ouvrir une candidature lui donne son adresse : le retour la ferme sans quitter la page, à la même position (audit N25)", async () => {
    mockApi([application]);
    const { wrapper, router } = await mountView("/candidatures/suivi");
    // Le retour ramène la liste à sa position de défilement (Kevin, 17.11, point 1).
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    Object.defineProperty(window, "scrollY", { value: 600, configurable: true });
    await wrapper.find("[data-test=application]").trigger("click");
    await flushPromises();
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
    expect(router.currentRoute.value.query.candidature).toBe(String(application.id));
    expect(wrapper.find("[data-test=sent-screen]").exists()).toBe(true);
    router.back();
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe("/candidatures/suivi");
    expect(wrapper.find("[data-test=sent-screen]").exists()).toBe(false);
    expect(scrollTo).toHaveBeenLastCalledWith(0, 600);
    scrollTo.mockRestore();
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  });
  it("groupes en cartes : titre, nombre, chevron ; replier cache les lignes du groupe (planche EnvoyeesRepliee)", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-07T08:00:00Z"));
    mockApi([at("2026-10-26", { id: 1, company: "Muette SA" }), at("2026-11-03", { id: 4, company: "Romandie" })]);
    const { wrapper } = await mountView();
    const header = wrapper.find("[data-test=sent-section-follow] button");
    expect(header.attributes("aria-expanded")).toBe("true");
    expect(header.text()).toContain("1 candidature");
    expect(header.text()).not.toContain("·");
    await header.trigger("click");
    expect(header.attributes("aria-expanded")).toBe("false");
    const corps = wrapper.find(`#${header.attributes("aria-controls")}`);
    expect(corps.attributes("hidden")).toBeDefined();
  });

  it("feuille des filtres : statuts sans 0, deux tris, « Afficher N candidatures » (planche FiltresEnvoyees)", async () => {
    mockApi([at("2026-10-26", { id: 1, company: "Muette SA" }), at("2026-11-03", { id: 4, company: "Romandie", status: "reponse" })]);
    const { wrapper } = await mountView();
    await wrapper.find("[data-test=sent-filters-toggle]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=sent-status-refusees]").exists()).toBe(false);
    expect(wrapper.find("[data-test=sent-status-reponse]").text()).toContain("1");
    expect(wrapper.find("[data-test=sent-sort-relancer]").exists()).toBe(true);
    expect(wrapper.find("[data-test=sent-sort-recentes]").exists()).toBe(true);
    await wrapper.find("[data-test=sent-status-reponse]").trigger("click");
    await flushPromises();
    expect(wrapper.text()).toContain("Afficher 1 candidature");
  });

  it("aucune candidature : l'état vide garde la recherche et les filtres (planche EnvoyeesVide, point 13 du 22.12)", async () => {
    mockApi([]);
    const { wrapper } = await mountView();
    expect(wrapper.find("[data-test=applications-none-yet]").text()).toContain("Aucune candidature envoyée");
    expect(wrapper.find("[data-test=sent-filters-toggle]").exists()).toBe(true);
  });
});
