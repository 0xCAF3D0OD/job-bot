import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import ApplicationsView from "./ApplicationsView.vue";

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

// Page Candidatures réunie (docs/18 §2) : /api/orp donne le mois et l'état, /api/applications la liste.
function mockApi(orpMonth: () => unknown = () => month(), applications: unknown[] = [application]): void {
  GET.mockImplementation((path: string) => Promise.resolve({ data: path === "/api/orp" ? orpMonth() : applications }));
}

// Deux pages sur la même vue (docs/139 étape 8b) : Envoyées et le Suivi ORP, selon la route.
async function mountView(path = "/candidatures/suivi") {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/candidatures/suivi", name: "applications", component: ApplicationsView },
      { path: "/bilan/orp", name: "orp-month", component: ApplicationsView },
      { path: "/:any(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push(path);
  const wrapper = mount(ApplicationsView, {
    global: { plugins: [router], stubs: { teleport: true, ContactsPanel: true } },
  });
  await flushPromises();
  return { wrapper, router };
}

describe("Candidatures, onglet Suivi", () => {
  it("changer de mois recharge la liste", async () => {
    mockApi(() => month({ count: 0 }), []);
    const { wrapper } = await mountView("/bilan/orp");
    await wrapper.find("[data-test=prev-month]").trigger("click");
    await flushPromises();
    expect(GET).toHaveBeenLastCalledWith("/api/applications");
    expect(GET).toHaveBeenCalledWith("/api/orp", { params: { query: { month: "2026-09" } } });
  });

  it("ajout manuel : crée une candidature sans offre", async () => {
    mockApi(() => month({ count: 0 }), []);
    POST.mockResolvedValue({ data: application });
    const { wrapper } = await mountView("/bilan/orp");
    await wrapper.find("[data-test=add-application]").trigger("click");
    const form = wrapper.find("form.application-form");
    expect(form.exists()).toBe(true);
    const inputs = form.findAll("input[type=text]");
    await inputs[0]!.setValue("Beta Sàrl");
    await inputs[1]!.setValue("Platform engineer");
    await form.trigger("submit");
    await flushPromises();
    const [, opts] = POST.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(opts.body).toMatchObject({ offer_id: null, company: "Beta Sàrl", job_title: "Platform engineer" });
    expect(wrapper.find("form.application-form").exists()).toBe(false);
  });

  it("téléphone, « + Ajouter une recherche » du Bilan (Kevin, 02.12.2026, choix A) : la feuille, trois champs, l’encart", async () => {
    mockApi(() => month({ count: 0 }), []);
    POST.mockResolvedValue({ data: application });
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    const { wrapper, router } = await mountView("/candidatures/suivi?ajouter=1");
    vi.unstubAllGlobals();
    const sheet = wrapper.get("[data-test=search-sheet]");
    expect(sheet.text()).toContain("Ajouter une recherche");
    const form = sheet.get("form.application-search");
    expect(form.findAll("label").map((l) => l.text())).toEqual(expect.arrayContaining(["Entreprise", "Poste"]));
    expect(form.text()).toContain("Envoyée le");
    expect(form.find("[data-test=method]").exists()).toBe(false);
    expect(form.get("[data-test=search-note]").text()).toBe("Compte tout de suite pour ton mois ORP. Garde un justificatif : capture de l’annonce ou e-mail de confirmation.");
    expect(sheet.get("[data-test=save-search]").text()).toBe("Ajouter la recherche");
    await form.get("[data-test=company]").setValue("Beta Sàrl");
    await form.get("[data-test=job-title]").setValue("Platform engineer");
    await form.trigger("submit");
    await flushPromises();
    const [, opts] = POST.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(opts.body).toMatchObject({ offer_id: null, company: "Beta Sàrl", job_title: "Platform engineer", method: "electronique" });
    expect(wrapper.find("[data-test=search-sheet]").exists()).toBe(false);
    // Puis retour au Bilan (Kevin, 02.12.2026).
    expect(router.currentRoute.value.fullPath).toBe("/bilan?vue=orp");
  });
});

describe("Candidatures, onglet Preuves ORP", () => {
  it("affiche le mois, l’état et les lignes à compléter", async () => {
    mockApi();
    const { wrapper } = await mountView("/bilan/orp");
    expect(GET).toHaveBeenCalledWith("/api/orp", { params: { query: { month: undefined } } });
    // Un bandeau daté (docs/134) : ce qui reste à faire, et pour quand.
    // La date de phrase (dates.ts) : l'année seulement quand elle diffère.
    expect(wrapper.find("[data-test=state]").text()).toMatch(/^Justificatifs d’octobre : 1 ligne à compléter, remise avant le 5 novembre( 2026)?\.$/);
    // PDF et CSV dans le « ⋯ » de la barre du mois (docs/85 §3) ; plus de colonnes à choisir.
    await wrapper.find("[data-test=orp-more]").trigger("click");
    expect(wrapper.find("[data-test=csv]").attributes("href")).toBe("/api/orp/2026-10/csv");
    expect(wrapper.find("[data-test=csv]").attributes("download")).toBe("");
    // Le PDF est le bouton « Exporter le formulaire (PDF) » de la maquette Orp.
    expect(wrapper.find("[data-test=pdf]").text()).toBe("Exporter le formulaire (PDF)");
    expect(wrapper.find("[data-test=columns]").exists()).toBe(false);
    // La version imprimée reprend l'en-tête et laisse le n° AVS à remplir.
    expect(wrapper.find(".orp-sheet").text()).toContain("N° AVS : ____");
    // Le lien de la candidature est dans le PDF, sous le poste.
    expect(wrapper.find(".orp-sheet .orp-url").text()).toBe("https://emploi.exemple.ch/postuler/1");
  });

  it("À déclarer dans Job-Room : une ligne par candidature, cliquable (docs/85)", async () => {
    const declared = { ...application, id: 1, company: "Déjà SA" };
    const left = { ...application, id: 2, company: "Reste SA", sent_at: "2026-10-02" };
    const rows = [row(1, { declared_at: "2026-10-12", company: "Déjà SA" }), row(2, { company: "Reste SA", missing: ["adresse de l’entreprise"] })];
    const months = [month({ to_declare: 1, rows }), month({ to_declare: 0, rows: [rows[0], { ...rows[1], declared_at: "2026-10-19" }] })];
    mockApi(() => months.shift() ?? month({ to_declare: 0, rows: [rows[0]] }), [declared, left]);
    PUT.mockResolvedValue({ response: { status: 204 } });
    const { wrapper } = await mountView("/bilan/orp");
    // Sa propre liste, sous les recherches du mois (B8).
    const list = wrapper.find("[data-test=declare]");
    expect(list.attributes("aria-label")).toBe("À déclarer dans Job-Room");
    expect(list.findAll("li")).toHaveLength(1);
    const item = list.find("[data-test=offer-line]");
    // La Ligne d'offre compacte (planche « Ligne d'offre ») : le poste, l'entreprise, l'état ; « Déclarer ».
    expect(item.find(".offer-line-title").text()).toBe("Ingénieur DevOps junior");
    expect(item.find(".offer-line-sub").text()).toContain("Reste SA");
    expect(item.find("[data-test=offer-line-state]").text()).toContain("Envoyée le 2 octobre");
    expect(item.find("[data-test=declare-2]").text()).toBe("Déclarer");
    expect(list.find("h2").text()).toBe("À déclarer · 1");
    expect(item.text()).toContain("à compléter");
    // Un clic ouvre le panneau : l'offre, « Modifier », les champs et « Marquer comme déclarée ».
    await item.trigger("click");
    const panel = wrapper.find("[data-test=application-panel]");
    expect(panel.find("[data-test=card-job-room-fields]").exists()).toBe(true);
    await panel.find("[data-test=job-room-mark]").trigger("click");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/applications/{application_id}/job-room", {
      params: { path: { application_id: 2 } },
    });
    expect(wrapper.find("[data-test=declare-done]").text()).toBe("Tout est déclaré.");
    // Un jour choisi s'affiche sous le calendrier ; « À faire » reste en haut.
    await wrapper.find("[data-test=day-2026-10-02]").trigger("click");
    expect(wrapper.find("[data-test=detail-calendar] [data-test=day-panel]").exists()).toBe(true);
    expect(wrapper.find("[data-test=declare]").exists()).toBe(true);
  });

  it("une action à la fois : compléter tant qu’une ligne manque", async () => {
    // La ligne 2 (sans adresse) correspond à la candidature 2.
    mockApi(() => month(), [{ ...application, id: 2 }]);
    const { wrapper } = await mountView("/bilan/orp");
    expect(wrapper.find("[data-test=complete-next]").text()).toBe("Compléter");
    expect(wrapper.find("[data-test=submit]").exists()).toBe(false);
    expect(wrapper.find("[data-test=more-options]").exists()).toBe(false);
    await wrapper.find("[data-test=complete-next]").trigger("click");
    await flushPromises();
    expect(wrapper.find("form.application-form").exists()).toBe(true);
  });

  it("compléter une ligne ouvre la candidature et l’enregistre", async () => {
    mockApi(() => month(), [{ ...application, id: 2, sent_at: "2026-10-02", status: "refus" }]);
    PUT.mockResolvedValue({ data: { id: 2 } });
    const { wrapper } = await mountView("/bilan/orp");
    await wrapper.find("[data-test=complete-next]").trigger("click");
    await flushPromises();
    const form = wrapper.find("form.application-form");
    expect(form.exists()).toBe(true);
    await form.findAll("input[type=text]")[2]!.setValue("Rue 1, 1000 Lausanne");
    await form.trigger("submit");
    await flushPromises();
    const [path, opts] = PUT.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(path).toBe("/api/applications/{application_id}");
    expect(opts.body.company_address).toBe("Rue 1, 1000 Lausanne");
  });

  it("marquer comme remis puis annuler", async () => {
    // Toutes les lignes complètes : « Marquer comme remis » est l'action proposée.
    const complete = { incomplete: 0, rows: [row(1), row(2)] };
    const months = [month(complete), month({ ...complete, state: "remis", submitted_at: "2026-11-03T09:00:00Z" })];
    mockApi(() => months.shift() ?? month(complete));
    PUT.mockResolvedValue({ response: { status: 204 } });
    DELETE.mockResolvedValue({ response: { status: 204 } });
    const { wrapper } = await mountView("/bilan/orp");
    await wrapper.find("[data-test=submit]").trigger("click");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/orp/{month}/submission", { params: { path: { month: "2026-10" } } });
    expect(wrapper.find("[data-test=state]").text()).toMatch(/Justificatifs d’octobre remis le 3 novembre( 2026)?\./);
    // La carte qui vient devant (docs/61 §1).
    expect(wrapper.find("[data-test=submitted-moment]").text()).toContain("Justificatifs d’octobre remis");
    // Annuler la remise se confirme dans la page (docs/108 §1).
    await wrapper.find("[data-test=cancel-submit]").trigger("click");
    expect(DELETE).not.toHaveBeenCalled();
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalled();
  });

  it("navigation de mois : passe par l’URL", async () => {
    mockApi();
    const { wrapper, router } = await mountView("/bilan/orp");
    await wrapper.find("[data-test=prev-month]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe("/bilan/orp?mois=2026-09");
    expect(GET).toHaveBeenCalledWith("/api/orp", { params: { query: { month: "2026-09" } } });
  });
});


describe("Suivi en calendrier (docs/22)", () => {
  // Seule la date est figée, au 10 octobre 2026 : l'entretien du 20 reste à venir,
  // quel que soit le jour où le test tourne. Les minuteries restent réelles.
  afterEach(() => vi.useRealTimers());

  it("pastilles par jour, cartes au clic, à relancer par défaut, copie Job-Room", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-10T08:00:00Z"));
    const old = { ...application, id: 9, company: "Ancienne SA", sent_at: "2026-08-01", orp_month: "2026-08", interview_at: null };
    const sent = { ...application, id: 2, sent_at: "2026-10-02", interview_at: "2026-10-20T09:00:00Z" };
    mockApi(() => month(), [sent, old]);
    PUT.mockResolvedValue({ data: sent });
    const { wrapper } = await mountView("/bilan/orp");
    expect(wrapper.find("[data-test=todo]").exists()).toBe(false);
    expect(wrapper.find("[data-test=detail-calendar] .disclosure-row").attributes("aria-expanded")).toBe("false");
    expect(wrapper.find("[data-test=day-panel]").exists()).toBe(false);
    // Le 2 octobre : une pastille, avec le point rouge de la ligne ORP à compléter (ligne 2).
    const day = wrapper.find("[data-test=day-2026-10-02]");
    expect(day.findAll(".dot")).toHaveLength(1);
    expect(day.find(".dot").classes()).toContain("incomplete");
    expect(wrapper.find("[data-test=day-2026-10-20] [data-test=mark-interview]").exists()).toBe(true);
    await day.trigger("click");
    const cards = wrapper.findAll("[data-test=day-panel] [data-test=application-card]");
    expect(cards).toHaveLength(1);
    // Carte calme (docs/46) : pastille de statut, une seule prochaine étape (l'entretien à venir).
    expect(cards[0]!.find("[data-test=card-status]").text()).toBe("En attente");
    expect(cards[0]!.find("[data-test=card-step-prepare]").exists()).toBe(true);
    expect(cards[0]!.find("[data-test=card-missing]").exists()).toBe(false);
    // Le panneau : statut, ORP (Job-Room déplié), contacts.
    await cards[0]!.find("[data-test=offer-line-open]").trigger("click");
    const panel = wrapper.find("[data-test=application-panel]");
    expect(panel.find("[data-test=card-missing]").text()).toContain("adresse de l’entreprise");
    expect(panel.find("[data-test=card-job-room-fields]").text()).toContain("Par voie électronique");
    const titles = panel.findAll(".panel-section h3").map((h) => h.text());
    expect(titles).toEqual(["Statut", "Entretiens", "Pour l’ORP", "Contacts"]);
    await panel.find("[data-test=panel-status]").setValue("entretien");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/applications/{application_id}", expect.objectContaining({ params: { path: { application_id: 2 } } }));
    // Un entretien proposé : « Entretien décroché », en écran plein, les 4 personnages du logo qui fêtent (§15).
    const moment = wrapper.find("[data-test=interview-moment]");
    expect(moment.find("h1").text()).toMatch(/^Entretien décroché chez .+\.$/);
    expect(moment.find("[data-scene=objectif]").exists()).toBe(true);
    expect(moment.find("[role=status]").exists()).toBe(true);
    expect(wrapper.find(".jobs-body").exists()).toBe(false);
    // « Préparer l'entretien » ouvre la préparation de cette candidature.
    GET.mockResolvedValue({ data: null });
    await moment.find("[data-test=interview-prepare]").trigger("click");
    expect(wrapper.find("[data-test=interview-moment]").exists()).toBe(false);
    expect(wrapper.findComponent({ name: "InterviewPreparation" }).props("application")).toMatchObject({ id: 2 });
  });

  it("un refus : une réponse qui encourage et propose la suite, jamais triste (docs/141, 13)", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-10T08:00:00Z"));
    const waiting = { ...application, id: 2, sent_at: "2026-10-02", status: "en_attente" };
    mockApi(() => month(), [waiting]);
    PUT.mockResolvedValue({ data: waiting });
    const { wrapper } = await mountView("/bilan/orp");
    await wrapper.find("[data-test=day-2026-10-02]").trigger("click");
    await wrapper.find("[data-test=day-panel] [data-test=application-card] [data-test=offer-line-open]").trigger("click");
    // La candidature ouverte prend son adresse (?candidature=, audit N25) : on laisse la navigation finir.
    await flushPromises();
    await wrapper.find("[data-test=application-panel] [data-test=panel-status]").setValue("refus");
    await flushPromises();
    const moment = wrapper.find("[data-test=refusal-moment]");
    expect(moment.find("h1").text()).toMatch(/^Réponse de .+\.$/);
    // Jamais les personnages sur un refus (§15) : une icône sobre.
    expect(moment.find("[data-test=moment-icon]").exists()).toBe(true);
    expect(moment.find("[data-scene]").exists()).toBe(false);
    expect(wrapper.find("[data-test=application-panel]").exists()).toBe(false);
    expect(moment.find("[data-test=refusal-next]").attributes("href")).toBe("/candidatures/offres");
    expect(moment.find(".face-mark").exists()).toBe(false);
    await moment.find("[data-test=refusal-close]").trigger("click");
    expect(wrapper.find("[data-test=refusal-moment]").exists()).toBe(false);
    expect(wrapper.find(".jobs-body").exists()).toBe(true);
  });

});

describe("Suivi, l’essentiel d’abord (1.6.20, annexe de l’audit : Suivi trop chargé)", () => {
  it("à déclarer : dans le Suivi ORP seulement, sans « Afficher plus » sous trois lignes", async () => {
    const many = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ ...application, id: 20 + n, company: `Exemple ${n}`, sent_at: "2026-08-0" + n }));
    mockApi(() => month(), many);
    // La liste à déclarer est dans le Suivi ORP, avec ses deux lignes (moins de trois : pas de « Afficher plus »).
    expect((await mountView()).wrapper.find("[data-test=declare]").exists()).toBe(false);
    const declare = (await mountView("/bilan/orp")).wrapper.find("[data-test=declare]");
    expect(declare.findAll("li")).toHaveLength(2);
    expect(declare.find("[data-test=declare-all]").exists()).toBe(false);
  });

  it("le Suivi ORP : retour, mois, objectif, bandeau, export, recherches, puis Ajouter, À déclarer, calendrier (B8)", async () => {
    mockApi(() => month({ count: 6, target: 10 }), [application]);
    const { wrapper } = await mountView("/bilan/orp");
    expect(wrapper.find("h1").text()).toBe("Suivi ORP");
    expect(wrapper.find("[data-test=orp-back]").attributes("href")).toBe("/bilan?vue=orp");
    expect(wrapper.find("[data-test=orp-goal] h2").text()).toBe("4 recherches à faire");
    expect(wrapper.find("#orp-month-title").findAll("span").map((x) => x.text())).toEqual(["Recherches du mois", "2 entrées"]);
    const html = wrapper.html();
    const order = ["data-test=\"month\"", "data-test=\"orp-goal\"", "data-test=\"orp-banner\"", "data-test=\"pdf\"", "data-test=\"orp-rows\"", "data-test=\"add-application\"", "data-test=\"declare\"", "data-test=\"detail-calendar\""].map((t) => html.indexOf(t));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((x, y) => x - y));
    // Une recherche ouvre sa candidature.
    mockApi(() => month({ rows: [row(3)] }), [application]);
    const { wrapper: one } = await mountView("/bilan/orp");
    await one.find("[data-test=orp-row-3]").trigger("click");
    expect(one.find("[data-test=application-panel]").exists()).toBe(true);
  });

  it("sur téléphone, le Suivi ORP sans calendrier ; Ajouter et À déclarer restent (décision de Kevin, 6.11)", async () => {
    mockApi(() => month({ count: 6, target: 10 }), [application]);
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    const { wrapper } = await mountView("/bilan/orp");
    vi.unstubAllGlobals();
    expect(wrapper.find("[data-test=suivi-detail]").exists()).toBe(false);
    expect(wrapper.find("[data-test=add-application]").exists()).toBe(true);
    // Lot 18 (§10.2) : les blocs du Suivi ORP remplacent l'ancienne liste « À déclarer » et la liste du mois.
    expect(wrapper.find("[data-test=orp-blocks]").exists()).toBe(true);
    expect(wrapper.find("[data-test=declare]").exists()).toBe(false);
    expect(wrapper.find("#orp-month-title").text()).toContain("Recherches du mois");
  });

  it("sur téléphone, une candidature d’Envoyées s’ouvre en écran poussé ; « ‹ Envoyées » revient à la liste (§8.3)", async () => {
    mockApi(() => month(), [application]);
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    const { wrapper } = await mountView(`/candidatures/suivi?candidature=${application.id}`);
    vi.unstubAllGlobals();
    const screen = wrapper.find("[data-test=sent-screen]");
    expect(screen.exists()).toBe(true);
    expect(screen.find("h1[data-test=panel-title]").text()).toBe(application.job_title);
    expect(wrapper.find(".side-panel").exists()).toBe(false);
    await screen.find("[data-test=sent-back]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=sent-screen]").exists()).toBe(false);
  });

  it("sur téléphone, ouvrir une candidature lui donne son adresse : le retour la ferme sans quitter la page, à la même position (audit N25)", async () => {
    mockApi(() => month(), [application]);
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    const { wrapper, router } = await mountView("/candidatures/suivi");
    vi.unstubAllGlobals();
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

  it("la notification « Comment s’est passé ton entretien ? » ouvre la candidature et « Faire le point » (16.11)", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-21T08:00:00Z"));
    const held = { ...application, status: "entretien", interviews: [] };
    mockApi(() => month(), [held]);
    const { wrapper, router } = await mountView(`/candidatures/suivi?candidature=${held.id}&retour=1`);
    vi.useRealTimers();
    // Le formulaire est chargé à la demande.
    await vi.dynamicImportSettled();
    await flushPromises();
    const form = wrapper.findComponent({ name: "InterviewForm" });
    expect(form.exists()).toBe(true);
    expect(form.props("company")).toBe("Acme SA");
    expect(form.props("heldAt")).toBe("2026-10-20");
    // Une seule fois : « retour » quitte l’adresse, la candidature y reste.
    expect(router.currentRoute.value.query).toEqual({ candidature: String(held.id) });
  });

  it("le point déjà fait : la notification n’ouvre que la candidature", async () => {
    const done = { ...application, status: "entretien", interviews: [{ id: 9, held_at: "2026-10-20", rating: 4 }] };
    mockApi(() => month(), [done]);
    const { wrapper, router } = await mountView(`/candidatures/suivi?candidature=${done.id}&retour=1`);
    expect(wrapper.findComponent({ name: "InterviewForm" }).exists()).toBe(false);
    expect(router.currentRoute.value.query).toEqual({ candidature: String(done.id) });
  });

  it("une candidature supprimée entre-temps : Envoyées s’ouvre normalement, sans erreur", async () => {
    mockApi(() => month(), [application]);
    const { wrapper, router } = await mountView("/candidatures/suivi?candidature=999&retour=1");
    expect(wrapper.findComponent({ name: "InterviewForm" }).exists()).toBe(false);
    expect(wrapper.find("[data-test=sent-screen]").exists()).toBe(false);
    expect(wrapper.find(".side-panel").exists()).toBe(false);
    expect(router.currentRoute.value.query).toEqual({});
  });

  it("le calendrier replié dans le Suivi ORP, pas dans Envoyées ; un jour demandé l’ouvre", async () => {
    mockApi(() => month(), [{ ...application, sent_at: "2026-10-02" }]);
    const { wrapper } = await mountView();
    expect(wrapper.find("[data-test=suivi-detail]").exists()).toBe(false);
    const orpPage = (await mountView("/bilan/orp")).wrapper;
    expect(orpPage.find("[data-test=detail-calendar] [data-test=disclosure-description]").text()).not.toBe("");
    expect(wrapper.find("[data-test=layout-calendar]").exists()).toBe(false);

    const { wrapper: day } = await mountView("/bilan/orp?jour=2026-10-02");
    expect(day.find("[data-test=detail-calendar] .disclosure-row").attributes("aria-expanded")).toBe("true");
    expect(day.find("[data-test=day-panel]").text()).toContain("Acme SA");
  });
});

describe("Suivi ORP, le bandeau des preuves (docs/134)", () => {
  it("sous l’objectif, seulement s’il y a à faire ou si elles sont remises", async () => {
    mockApi(() => month());
    const { wrapper } = await mountView("/bilan/orp");
    expect(wrapper.find("[data-test=orp-banner]").classes()).toContain("today-banner");

    mockApi(() => month({ state: "en_cours", incomplete: 0, rows: [row(1)] }));
    const { wrapper: calm } = await mountView("/bilan/orp");
    expect(calm.find("[data-test=orp-banner]").exists()).toBe(false);
  });
});


describe("Envoyées (maquette Envoyees, 7.11.2026)", () => {
  afterEach(() => vi.useRealTimers());
  const at = (sent_at: string, extra: Record<string, unknown> = {}) => ({ ...application, sent_at, interview_at: null, ...extra });

  it("l’objectif ORP et sa barre, vers le Suivi ORP", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-07T08:00:00Z"));
    mockApi(() => month({ month: "2026-11", due_date: "2026-12-07", count: 6, target: 10 }), [at("2026-11-06")]);
    const { wrapper } = await mountView();
    const goal = wrapper.find("[data-test=goal]");
    expect(goal.attributes("href")).toBe("/bilan/orp");
    expect(goal.text()).toContain("Objectif ORP de novembre");
    expect(goal.find("[data-test=goal-count]").text()).toBe("6 sur 10");
    const bar = goal.find("[role=progressbar]");
    expect([bar.attributes("aria-valuenow"), bar.attributes("aria-valuemax")]).toEqual(["6", "10"]);
    expect(bar.find("span").attributes("style")).toContain("width: 60%");
    expect(goal.text()).toContain("Encore 4 d’ici le 7 décembre");
    // Plus de phrase des relances ni de liste repliée (maquette).
    expect(wrapper.find("[data-test=suivi-sentence]").exists()).toBe(false);
    expect(wrapper.find("[data-test=suivi-detail]").exists()).toBe(false);
  });

  it("sans objectif : l’invite à l’indiquer ; sans candidature : ce qui remplit la page", async () => {
    mockApi(() => month({ count: 0, target: null }), []);
    const { wrapper } = await mountView();
    expect(wrapper.find("[data-test=goal-count]").text()).toBe("À indiquer");
    expect(wrapper.find("[data-test=goal]").attributes("href")).toBe("/reglages?rubrique=recherche");
    expect(wrapper.find("[role=progressbar]").exists()).toBe(false);
    expect(wrapper.find("[data-test=applications-none-yet]").exists()).toBe(true);
    // Sans objectif, pas de pastille : la carte reste, pour l’indiquer.
    expect(wrapper.find("[data-test=empty-pill]").exists()).toBe(false);
  });

  it("aucune candidature (§13 du 15.11) : l’état vide, l’objectif en pastille à la place de la carte", async () => {
    mockApi(() => month({ count: 0, target: 10 }), []);
    const { wrapper } = await mountView();
    const empty = wrapper.find("[data-test=applications-none-yet]");
    expect(empty.find("h2").text()).toBe("Aucune candidature envoyée");
    expect(empty.find("[data-test=empty-pill]").text()).toMatch(/^Objectif ORP d.+ : 10 candidatures$/);
    expect(empty.text()).toContain("Voir les offres à préparer");
    expect(wrapper.find("[data-test=goal]").exists()).toBe(false);
  });

  it("les rubriques : à relancer, entretiens, cette semaine, plus tôt ; la carte commune et son statut", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-07T08:00:00Z"));
    const list = [
      at("2026-10-26", { id: 1, company: "Muette SA" }),
      at("2026-10-28", { id: 2, company: "Alpstack", status: "entretien", interview_at: "2026-11-12T13:00:00Z" }),
      at("2026-11-02", { id: 3, company: "Infomaniak", application_url: null }),
      at("2026-11-03", { id: 4, company: "Romandie", application_url: "https://exemple.ch/postuler" }),
      at("2026-10-21", { id: 5, company: "EPFL", status: "refus" }),
      at("2026-11-05", { id: 6, company: "Récente SA", status: "relancee", followed_up_at: "2026-11-06" }),
    ];
    mockApi(() => month({ month: "2026-11" }), list);
    const { wrapper } = await mountView();
    const titles = wrapper.findAll(".offer-day").map((d) => d.text());
    expect(titles).toEqual(["À relancer1 candidature", "Entretiens1 candidature", "Cette semaine3 candidatures", "Plus tôt1 candidature"]);
    const cards = wrapper.findAll("[data-test=application]");
    const read = (i: number) => [
      cards[i]!.find("[data-test=list-card-title]").exists(),
      cards[i]!.findAll("[data-test=sent-chip]").map((c) => c.text()),
      cards[i]!.find("[data-test=sent-status]").text(),
    ];
    expect(read(0)).toEqual([true, ["Envoyée il y a 12 jours"], "Sans réponse"]);
    expect(read(1)).toEqual([true, ["Jeudi 12 nov., 14 h"], "Entretien"]);
    expect(cards[1]!.find("[data-test=sent-chip]").classes()).toContain("green");
    // Cette semaine, la plus récente d'abord ; une seule puce (§2 du 14.11), le canal est dans l'Historique.
    expect(read(2)).toEqual([true, ["Envoyée jeudi"], "Relancée"]);
    expect(read(3)).toEqual([true, ["Envoyée mardi"], "Envoyée"]);
    expect(read(4)).toEqual([true, ["Envoyée lundi"], "Envoyée"]);
    expect(read(5)).toEqual([true, ["Envoyée le 21 oct."], "Refusée"]);
    // Rien d'autre dans la carte : ni action, ni « ⋯ ».
    expect(cards[0]!.findAll("button")).toHaveLength(0);
  });

  it("téléphone (planche Envoyees, §27) : le poste et sa pastille d’état, puis « entreprise · quand » ; ni puce ni colonne de statut", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-07T08:00:00Z"));
    mockApi(() => month({ month: "2026-11" }), [
      at("2026-10-26", { id: 1, company: "Muette SA", job_title: "DevOps Engineer" }),
      at("2026-11-03", { id: 4, company: "Romandie", job_title: "Ingénieur Cloud", application_url: "https://exemple.ch/postuler" }),
    ]);
    const { wrapper } = await mountView();
    const cards = wrapper.findAll("[data-test=application]");
    expect(cards[0]!.find("[data-test=list-card-title]").text()).toBe("DevOps Engineer");
    expect(cards[0]!.find("[data-test=sent-status]").text()).toBe("Sans réponse");
    expect(cards[0]!.find("[data-test=sent-status]").classes()).toContain("peach");
    expect(cards[0]!.find("[data-test=sent-line]").text()).toBe("Muette SA · il y a 12 j");
    expect(cards[0]!.attributes("aria-label")).toBe("DevOps Engineer, Muette SA, Sans réponse, il y a 12 j");
    expect(cards[1]!.find("[data-test=sent-line]").text()).toBe("Romandie · mardi");
    expect(wrapper.findAll("[data-test=sent-chip]")).toHaveLength(0);
    // Chaque information une seule fois par carte.
    for (const card of cards) {
      const words = card.text();
      expect(words.split(card.find("[data-test=sent-status]").text()).length).toBe(2);
    }
    vi.unstubAllGlobals();
  });

  it("une carte ouvre le panneau de la candidature et se marque", async () => {
    mockApi(() => month(), [at("2026-10-02", { company: "Lente SA" })]);
    const { wrapper } = await mountView();
    const card = wrapper.find("[data-test=application]");
    expect(card.attributes("href")).toBe("/candidatures/suivi?candidature=3");
    await card.trigger("click", { button: 0 });
    expect(wrapper.find("[data-test=application-panel]").exists()).toBe(true);
    expect(wrapper.find("[data-test=application]").attributes("aria-current")).toBe("true");
  });

  it("?q= (recherche globale) : seulement ce qui correspond, sans accents ni casse ; « Effacer les filtres »", async () => {
    const others = [
      at("2026-09-10", { id: 11, company: "Témoin Industrie SA", job_title: "Ingénieur DevOps" }),
      at("2026-09-11", { id: 12, company: "Banque Exemple", job_title: "Comptable" }),
    ];
    mockApi(undefined, others);
    const { wrapper } = await mountView("/candidatures/suivi?q=temoin%20INGENIEUR");
    // PR 39 : la même recherche que l'onglet Offres, remplie par l'adresse.
    const search = wrapper.find("[data-test=sent-filters] [data-test=search]");
    expect(search.attributes("placeholder")).toBe("Filtrer par titre ou entreprise");
    expect((search.element as HTMLInputElement).value).toBe("temoin INGENIEUR");
    expect(wrapper.find("[data-test=sent-list]").text()).toContain("Témoin Industrie SA");
    expect(wrapper.find("[data-test=sent-list]").text()).not.toContain("Banque Exemple");
    expect(wrapper.find("[data-test=sent-status-toutes]").text()).toBe("Toutes1");

    const { wrapper: none, router } = await mountView("/candidatures/suivi?q=boulanger&statut=entretien");
    expect(none.find("[data-test=sent-none] p").text()).toBe("Aucune candidature ne correspond");
    await none.find("[data-test=sent-clear]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({});
    expect(none.find("[data-test=sent-none]").exists()).toBe(false);
    expect(none.find("[data-test=sent-list]").text()).toContain("Banque Exemple");
  });

  it("le tri enregistré pour le compte revient à l’arrivée sans ?tri (décision de Kevin du 15.11)", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/sent-sort" ? { sort: "recentes" } : path === "/api/orp" ? month() : [application] }),
    );
    const { router } = await mountView("/candidatures/suivi");
    expect(router.currentRoute.value.query.tri).toBe("recentes");
    expect(PUT).not.toHaveBeenCalledWith("/api/sent-sort", expect.anything());
    const { router: linked } = await mountView("/candidatures/suivi?tri=recentes");
    expect(linked.currentRoute.value.query.tri).toBe("recentes");
  });

  it("« Plus anciennes d’abord » retiré (Kevin, 8.12) : une ancienne adresse ou un ancien réglage revient à « À relancer d’abord », sans message", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/sent-sort" ? { sort: "anciennes" } : path === "/api/orp" ? month() : [application] }),
    );
    const { wrapper, router } = await mountView("/candidatures/suivi");
    expect(router.currentRoute.value.query.tri).toBeUndefined();
    const { router: linked } = await mountView("/candidatures/suivi?tri=anciennes");
    expect(linked.currentRoute.value.query.tri).toBeUndefined();
    expect(wrapper.find("[role=alert], [role=status] .toast").exists()).toBe(false);
  });

  it("PR 39 : statuts avec leur nombre (0 masqué), un seul choisi, gardé dans l’adresse ; le tri", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-07T08:00:00Z"));
    const items = [
      at("2026-09-10", { id: 11, company: "Ancienne SA", status: "en_attente" }),
      at("2026-11-05", { id: 12, company: "Récente SA", status: "en_attente" }),
      at("2026-10-20", { id: 13, company: "Entretien SA", status: "entretien", interview_at: "2026-11-12T13:00:00Z" }),
      at("2026-10-01", { id: 14, company: "Silence SA", status: "sans_reponse" }),
    ];
    mockApi(undefined, items);
    const { wrapper, router } = await mountView("/candidatures/suivi?statut=relancer");
    const group = wrapper.find("[data-test=sent-filters] [role=group]");
    expect(group.attributes("aria-label")).toBe("Statut");
    // « Réponse reçue » et « Refusée » à 0 : masqués. « Envoyée » regroupe en attente et sans réponse (Kevin, 18.11).
    expect(group.findAll("button").map((b) => b.text())).toEqual(["Toutes4", "À relancer1", "Envoyée3", "Entretien1"]);
    expect(group.findAll("button").map((b) => b.attributes("aria-pressed"))).toEqual(["false", "true", "false", "false"]);
    const names = () => wrapper.findAll("[data-test=sent-list] [data-test=application]").map((c) => c.text().match(/[A-ZÉ][a-zé]+ SA/)?.[0]);
    expect(names()).toEqual(["Ancienne SA"]);

    await wrapper.find("[data-test=sent-status-entretien]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query.statut).toBe("entretien");
    expect(names()).toEqual(["Entretien SA"]);
    await wrapper.find("[data-test=sent-status-toutes]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query.statut).toBeUndefined();

    // Le tri : « à relancer d'abord » garde les rubriques ; par date, une seule liste.
    const sort = wrapper.find("[data-test=sent-sort]");
    expect(sort.findAll("option").map((o) => o.text())).toEqual(["Trier\u202f: à relancer d’abord", "Trier\u202f: plus récentes"]);
    expect(wrapper.find("[data-test=sent-section-follow]").exists()).toBe(true);
    await sort.setValue("recentes");
    await flushPromises();
    expect(router.currentRoute.value.query.tri).toBe("recentes");
    expect(wrapper.findAll("[data-test^=sent-section-]")).toHaveLength(0);
    expect(names()).toEqual(["Récente SA", "Entretien SA", "Silence SA", "Ancienne SA"]);    // Le choix est enregistré pour le compte (décision de Kevin du 15.11).
    expect(PUT).toHaveBeenLastCalledWith("/api/sent-sort", { body: { sort: "recentes" } });
  });
  it("ordinateur, maquette du 14 novembre (§3) : « Plus de filtres » ouvre le volet Filtres (statuts et tri) à la place de la liste", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-07T08:00:00Z"));
    const items = [
      at("2026-09-10", { id: 11, company: "Ancienne SA", status: "en_attente" }),
      at("2026-11-05", { id: 12, company: "Récente SA", status: "en_attente" }),
      at("2026-10-20", { id: 13, company: "Entretien SA", status: "entretien", interview_at: "2026-11-12T13:00:00Z" }),
    ];
    mockApi(undefined, items);
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("1024px"), addEventListener() {}, removeEventListener() {} }));
    const { wrapper, router } = await mountView();
    // Plus de « Trier » ni de pastilles de statut dans la rangée.
    expect(wrapper.find("[data-test=sent-sort]").exists()).toBe(false);
    expect(wrapper.find("[data-test=sent-filters] [role=group]").exists()).toBe(false);
    expect(wrapper.find("[data-test=sent-link]").exists()).toBe(false);
    await wrapper.find("[data-test=sent-filters-open]").trigger("click");
    const panel = wrapper.find("[data-test=sent-filters-panel]");
    expect(panel.exists()).toBe(true);
    expect(panel.findAll("[data-test^=sent-sort-]").map((b) => b.text())).toEqual(["À relancer d’abord", "Plus récentes d’abord"]);
    await panel.find("[data-test=sent-status-entretien]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query.statut).toBe("entretien");
    await wrapper.find("[data-test=sent-sort-recentes]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query.tri).toBe("recentes");
    expect(wrapper.find("[data-test=sent-filters-done]").text()).toBe("Afficher 1 candidature");
    await wrapper.find("[data-test=sent-filters-reset]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query.statut).toBeUndefined();
    expect(router.currentRoute.value.query.tri).toBeUndefined();
    // « Tout effacer » enregistre aussi le tri par défaut pour le compte.
    expect(PUT).toHaveBeenLastCalledWith("/api/sent-sort", { body: { sort: "relancer" } });
    await wrapper.find("[data-test=sent-filters-done]").trigger("click");
    expect(wrapper.find("[data-test=sent-filters-panel]").exists()).toBe(false);
    vi.unstubAllGlobals();
  });

  it("ordinateur (§36 du 16.11) : rien d’ouvert à l’arrivée, « Choisis une candidature » ; ?candidature= ouvre toujours", async () => {
    const items = [at("2026-11-05", { id: 12, company: "Récente SA", status: "en_attente" })];
    mockApi(undefined, items);
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("1024px"), addEventListener() {}, removeEventListener() {} }));
    const { wrapper, router } = await mountView();
    expect(wrapper.find("[data-test=sent-detail]").exists()).toBe(false);
    const choose = wrapper.get("[data-test=choose-detail]");
    expect(choose.get("h2").text()).toBe("Choisis une candidature");
    // Le titre seul (paquet du 2.12, version 3) : plus de pastille sous « Choisis une candidature ».
    expect(choose.find("[data-test=empty-pill]").exists()).toBe(false);
    await router.push({ query: { candidature: "12" } });
    await flushPromises();
    expect(wrapper.find("[data-test=sent-detail]").exists()).toBe(true);
    expect(wrapper.find("[data-test=choose-detail]").exists()).toBe(false);
    vi.unstubAllGlobals();
  });
});
