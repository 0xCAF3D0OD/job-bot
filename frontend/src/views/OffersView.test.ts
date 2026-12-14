import { nextTick, ref } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeAll, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { createMemoryHistory, createRouter, type Router } from "vue-router";

import { fromQuery, toQuery } from "../composables/useOfferFilters";
import { useUndo } from "../composables/useUndo";
import { dayName } from "../lib/format/format";
import OffersView from "./OffersView.vue";

const GET = vi.fn();
const PATCH = vi.fn();
const POST = vi.fn();
const DELETE = vi.fn();
const PUT = vi.fn();
// Aucune note corrigée (docs/114) : sans cette réponse, la fiche recevait une page d'offres
// à la place de la correction et ScoreCorrection lisait un sens inexistant.
const NO_CORRECTION = "/api/offers/{offer_id}/score-correction";
vi.mock("../api/client", () => ({
  api: {
    PUT: (...args: unknown[]) => PUT(...args),
    GET: (...args: unknown[]) => (args[0] === NO_CORRECTION ? Promise.resolve({ data: null }) : GET(...args)),
    PATCH: (...args: unknown[]) => PATCH(...args),
    POST: (...args: unknown[]) => POST(...args),
    DELETE: (...args: unknown[]) => DELETE(...args),
  },
}));

const offer = (id: number, title: string, extra: Record<string, unknown> = {}) => ({
  id,
  title,
  company: "Acme SA",
  location: "Lausanne, VD",
  rate_min: 80,
  rate_max: 100,
  snippet: "Gérer l’infrastructure.",
  status: "to_review",
  first_seen_at: "2026-10-02T08:00:00Z",
  last_seen_at: "2026-10-02T08:00:00Z",
  seen_count: 1,
  links: [{ source: "jobup", url: `https://www.jobup.ch/fr/emplois/detail/${id}/` }],
  filter_reasons: [],
  ...extra,
});

function page(items: unknown[]) {
  return {
    data: {
      items,
      total: items.length,
      counts: { to_review: 5, pending: 6, pending_all: 6, filtered_out: 2, later: 0, in_progress: 0, expired: 3, all: 7 },
      facets: {
        sources: [
          { value: "indeed", count: 3 },
          { value: "jobup", count: 4 },
        ],
        cantons: [
          { value: "VD", count: 4 },
          { value: "GE", count: 1 },
        ],
        sure: 104,
        provisional: 312,
      },
    },
  };
}

let router: Router;

function mockOffers(response: unknown): void {
  GET.mockImplementation((path: string) =>
    Promise.resolve(path === "/api/profile-chunks" ? { data: [{ id: 1, title: "Linux", active: true }] } : response),
  );
}

async function mountAt(path: string, provide: Record<string, unknown> = {}) {
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/offres", name: "offers", component: OffersView },
      { path: "/aujourdhui/tri", name: "triage", component: { template: "<div />" } },
    ],
  });
  await router.push(path);
  const wrapper = mount(OffersView, { global: { plugins: [router], provide, stubs: { teleport: true, ContactsPanel: true } } });
  await flushPromises();
  return wrapper;
}

// « Filtrer » ouvre le panneau des filtres (1.6.55) : sans colonne, il est fermé à l'arrivée.
async function openFilters(wrapper: Awaited<ReturnType<typeof mountAt>>) {
  await wrapper.find("[data-test=filters-toggle]").trigger("click");
  // Le panneau de l'ordinateur est chargé au premier appui (poids).
  await vi.dynamicImportSettled();
  await flushPromises();
}

function lastQuery(): Record<string, unknown> {
  const call = GET.mock.calls.filter((c) => c[0] === "/api/offers").at(-1);
  return (call?.[1] as { params: { query: Record<string, unknown> } }).params.query;
}

// L'état « Pas encore d'offre » et le suivi de la collecte sont chargés à part (limite de poids) : déjà chargés ici.
beforeAll(async () => {
  await import("../components/OffersNone.vue");
  await import("../composables/useCollectWatch");
});

beforeEach(() => {
  sessionStorage.clear();
  GET.mockImplementation((path: string) =>
    Promise.resolve(
      path === "/api/profile-chunks"
        ? { data: [{ id: 1, title: "Linux", active: true }] }
        : page([offer(1, "Ingénieur système")]),
    ),
  );
});
afterEach(async () => {
  await useUndo().flush();
  GET.mockReset();
  vi.useRealTimers();
  sessionStorage.clear();
});

describe("filtres dans l’adresse", () => {
  it("lit et écrit les filtres", () => {
    const filters = fromQuery({ canton: ["vd", "GE"], site: "jobup", taux: "80", externe: "1", statut: "all" });
    expect(filters).toMatchObject({
      view: "all",
      cantons: ["VD", "GE"],
      sources: ["jobup"],
      minRate: 80,
      externalOnly: true,
    });
    expect(toQuery(filters)).toEqual({
      statut: "all",
      canton: ["VD", "GE"],
      site: ["jobup"],
      taux: "80",
      externe: "1",
    });
    expect(fromQuery({ taux: "abc", site: "Monster!", statut: "?" })).toMatchObject({
      minRate: null,
      sources: [],
      view: "pending",
    });
  });
});

describe("OffersView", () => {
  it("un compte neuf, sans filtre : pourquoi c’est vide, et quoi faire (docs/128 §3)", async () => {
    const none = { to_review: 0, filtered_out: 0, later: 0, in_progress: 0, expired: 0, all: 0 };
    mockOffers({ data: { ...page([]).data, counts: none } });
    const wrapper = await mountAt("/offres");
    const empty = wrapper.find("[data-test=offers-none-yet]");
    // §13 du 15 novembre : aucune recherche suivie, la phrase devient la pastille et « Créer mes alertes » est le
    // bouton principal ; pas de recherche ni de filtres tant qu'il n'y a rien.
    expect(empty.find("h2").text()).toBe("Pas encore d’offre");
    expect(empty.find("[data-test=empty-pill]").text()).toBe("Offres collectées chaque jour");
    expect(empty.find("[data-test=offers-none-alerts]").text()).toBe("Créer mes alertes");
    expect(wrapper.find("[data-test=offers-toolbar]").exists()).toBe(false);
    expect(empty.find("[data-scene=aucune-offre]").exists()).toBe(true);
    // « Ajouter une offre » seulement dans l'écran vide, et la conclusion en une phrase (1.6.18).
    expect(wrapper.find("[data-test=manual-open]").exists()).toBe(false);
    expect(wrapper.find("[data-test=offers-none-add]").exists()).toBe(true);
    expect(wrapper.find("[data-test=offers-sentence]").text()).toBe("Aucune offre.");
    expect(empty.find("a").attributes("href")).toBe("/candidatures/alertes");
    expect(wrapper.find("[data-test=offers-empty]").exists()).toBe(false);
    // Des filtres : c'est « rien ne correspond », pas un compte neuf.
    const filtered = await mountAt("/offres?canton=VD");
    expect(filtered.find("[data-test=offers-none-yet]").exists()).toBe(false);
    expect(filtered.find("[data-test=offers-empty]").exists()).toBe(true);
    // Aucun résultat avec des filtres (règles §4) : une ligne grise et le lien « Effacer les filtres ».
    expect(filtered.find("[data-test=offers-empty]").text()).toContain("Aucune offre avec ces filtres.");
    expect(filtered.find("[data-test=offers-reset]").classes()).toContain("link");
  });

  it("compte neuf avec des recherches suivies : l’heure dans le titre et « Collecter maintenant », seul bouton principal (planches du 2.12)", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-16T12:30:00Z")); // 13 h 30 en Suisse
    const none = { to_review: 0, filtered_out: 0, later: 0, in_progress: 0, expired: 0, all: 0 };
    mockOffers({ data: { ...page([]).data, counts: none } });
    const wrapper = await mountAt("/offres", { followedSearches: ref(3), nextCollectAt: ref("2026-11-17T06:00:00Z") });
    const empty = wrapper.find("[data-test=offers-none-yet]");
    // L'heure vient du serveur (sa planification), dans le titre ; pas de pastille (LISEZMOI du 2.12 mis à jour).
    expect(empty.find("h2").text()).toBe("Tes offres arrivent demain à 7 h");
    expect(empty.find("[data-test=empty-text]").exists()).toBe(false);
    expect(empty.find("[data-test=empty-pill]").exists()).toBe(false);
    // Un seul bouton principal : « Collecter maintenant », le même lancement que dans les Réglages.
    const actions = empty.findAll(".empty-state-actions > *");
    expect(actions.map((a) => a.text())).toEqual(["Collecter maintenant"]);
    expect(actions[0]!.classes()).toContain("primary");
    expect(empty.text()).not.toContain("Créer mes alertes");
    POST.mockResolvedValueOnce({ data: { result: "queued" }, response: { status: 202 } });
    await empty.get("[data-test=offers-none-collect]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/alerts/refresh");
    // Pendant la collecte : « Collecte en cours… », désactivé, annoncé (réponse de Kevin du 2.12).
    const busy = wrapper.get("[data-test=offers-none-collect]");
    expect(busy.text()).toBe("Collecte en cours…");
    expect(busy.attributes()).toMatchObject({ disabled: "", "aria-busy": "true" });
    expect(wrapper.get("[data-test=offers-none-collect-status]").text()).toBe("Collecte en cours…");
    wrapper.unmount();
    // Sans heure connue (planificateur arrêté) : « bientôt », sans pastille ; jamais d'heure inventée.
    const unknown = await mountAt("/offres", { followedSearches: ref(3), nextCollectAt: ref(null) });
    expect(unknown.find("[data-test=offers-none-yet] h2").text()).toBe("Tes offres arrivent bientôt");
    expect(unknown.find("[data-test=offers-none-yet] [data-test=empty-pill]").exists()).toBe(false);
    // Le jour même : « ce soir à … », jamais « aujourd’hui à … » (version 3).
    const today = await mountAt("/offres", { followedSearches: ref(3), nextCollectAt: ref("2026-11-16T18:00:00Z") });
    expect(today.find("[data-test=offers-none-yet] h2").text()).toBe("Tes offres arrivent ce soir à 19 h");
    vi.useRealTimers();
  });

  it("compte neuf : « Autres pistes » en carte, avec ou sans alerte (planches du 2.12)", async () => {
    const none = { to_review: 0, filtered_out: 0, later: 0, in_progress: 0, expired: 0, all: 0 };
    const url = "https://www.google.com/search?q=Comptable+emploi+Sion&udm=8";
    GET.mockImplementation((path: string) =>
      Promise.resolve(path === "/api/google-jobs" ? { data: { terms: "Comptable", location: "Sion", url } } : { data: { ...page([]).data, counts: none } }),
    );
    for (const followed of [0, 3]) {
      const wrapper = await mountAt("/offres", { followedSearches: ref(followed) });
      const more = wrapper.get("[data-test=offers-none-yet] .offers-none-more");
      expect(more.get("h3").text()).toBe("Autres pistes");
      // Hors ordinateur large, « Ajouter une offre » ouvre le formulaire, comme avant ; puis Google Emplois et la
      // candidature spontanée.
      expect(more.findAll(".offers-none-row").map((r) => r.attributes("data-test"))).toEqual(["offers-none-add", "offers-none-google", "offers-none-spontaneous"]);
      const link = more.get("[data-test=offers-none-google]");
      expect(link.text()).toBe("Voir les offres sur Google Emplois");
      expect(link.attributes()).toMatchObject({ href: url, target: "_blank", rel: "noopener noreferrer", "aria-label": "Voir les offres sur Google Emplois (nouvel onglet)" });
    }
    // Sans métier, le serveur n'envoie rien : pas de ligne Google Emplois.
    GET.mockImplementation((path: string) =>
      Promise.resolve(path === "/api/google-jobs" ? { data: null } : { data: { ...page([]).data, counts: none } }),
    );
    const bare = await mountAt("/offres");
    expect(bare.find("[data-test=offers-none-google]").exists()).toBe(false);
    expect(bare.find("[data-test=offers-none-spontaneous]").exists()).toBe(true);
  });

  it("sous 360 px, l’exemple du champ est « Rechercher » et le nom lu garde le détail (Kevin, 14.12, point 7)", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("359.98px"), addEventListener() {}, removeEventListener() {} }));
    const wrapper = await mountAt("/offres");
    const field = wrapper.get("[data-test=search]");
    expect(field.attributes("placeholder")).toBe("Rechercher");
    expect(field.attributes("aria-label")).toBe("Rechercher un poste, une entreprise, un lieu");
    vi.unstubAllGlobals();
  });

  it("compte neuf sur ordinateur large : pas de ligne « Ajouter une offre », « + Ajouter » est dans l’en-tête (planches du 2.12)", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("1024px"), addEventListener() {}, removeEventListener() {} }));
    const none = { to_review: 0, filtered_out: 0, later: 0, in_progress: 0, expired: 0, all: 0 };
    mockOffers({ data: { ...page([]).data, counts: none } });
    const wrapper = await mountAt("/offres");
    const empty = wrapper.get("[data-test=offers-none-yet]");
    expect(empty.find("[data-test=offers-none-add]").exists()).toBe(false);
    expect(empty.find("[data-test=offers-none-spontaneous]").exists()).toBe(true);
    vi.unstubAllGlobals();
  });

  it("ordinateur large, aucune offre avec ces filtres (§2.7 du 9 novembre) : « Faire une candidature spontanée » ouvre « Ajouter »", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("1024px"), addEventListener() {}, removeEventListener() {} }));
    mockOffers(page([]));
    const filtered = await mountAt("/offres?canton=VD");
    // Plus de lien « Postuler spontanément » en bas de liste sur ordinateur.
    expect(filtered.find(".offers-spontaneous").exists()).toBe(false);
    const link = filtered.get("[data-test=offers-empty] [data-test=empty-spontaneous]");
    expect(filtered.find(".offers-empty-spontaneous p").text()).toBe("Tu vises une entreprise précise, même sans offre ?");
    await link.trigger("click");
    expect(filtered.get("[data-test=add-sheet] [data-test=add-tab-spontaneous]").attributes("aria-checked")).toBe("true");
    vi.unstubAllGlobals();
  });

  it("ordinateur large, aucune offre avec « Proche et + » : « Voir aussi les offres à creuser (N) » abaisse la note à 50 (Kevin, 11.12)", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("1024px"), addEventListener() {}, removeEventListener() {} }));
    const scores = Array.from({ length: 20 }, () => 0);
    scores[8] = 4; // 40 à 44 : « Loin », pas compté
    scores[10] = 3; // 50 à 54
    scores[14] = 2; // 70 à 74
    const empty = page([]);
    mockOffers({ data: { ...empty.data, facets: { ...empty.data.facets, scores } } });
    const wrapper = await mountAt("/offres?note=75");
    const dig = wrapper.get("[data-test=offers-empty] [data-test=offers-empty-dig]");
    expect(dig.text()).toBe("Voir aussi les offres à creuser (5)");
    // Sous les boutons, au-dessus de la candidature spontanée.
    const html = wrapper.get("[data-test=offers-empty]").html();
    expect(html.indexOf("offers-empty-dig")).toBeLessThan(html.indexOf("offers-empty-spontaneous"));
    await dig.trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query.note).toBe("50");
    vi.unstubAllGlobals();
  });

  it("ordinateur large, aucune offre avec un filtre sans note : pas de lien « à creuser »", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("1024px"), addEventListener() {}, removeEventListener() {} }));
    const empty = page([]);
    mockOffers({ data: { ...empty.data, facets: { ...empty.data.facets, scores: Array.from({ length: 20 }, () => 1) } } });
    const wrapper = await mountAt("/offres?canton=VD");
    expect(wrapper.find("[data-test=offers-empty-dig]").exists()).toBe(false);
    vi.unstubAllGlobals();
  });

  it("ordinateur large : pas de compteur au-dessus de la liste (Kevin, 18.11, point 6)", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("1024px"), addEventListener() {}, removeEventListener() {} }));
    mockOffers(page([offer(1, "Une"), offer(2, "Deux"), offer(3, "Trois")]));
    const all = await mountAt("/offres");
    expect(all.findAll("[data-offer-row]").length).toBe(3);
    expect(all.find("[data-test=offers-count]").exists()).toBe(false);
    vi.unstubAllGlobals();
  });

  it("offre déjà là complétée (Kevin, 17.11) : « 2 informations ajoutées à l’offre » ; « Annuler » les retire", async () => {
    mockOffers(page([offer(4, "Quatre")]));
    const wrapper = await mountAt("/offres");
    await wrapper.find("[data-test=add-open]").trigger("click");
    await flushPromises();
    const values = { description: "Tu fabriques nos meubles.", url: "https://bois.ch/emplois/1" };
    wrapper.findComponent({ name: "ManualOfferForm" }).vm.$emit("added", {
      id: 4, existing: true, status: "to_review", reasons: [], filled: ["description", "url"], filled_values: values,
    });
    await flushPromises();
    expect(useUndo().pending.value?.message).toBe("2 informations ajoutées à l’offre");
    POST.mockResolvedValue({ data: { reverted: ["description", "url"] } });
    await useUndo().undo();
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/offers/manual/{offer_id}/unfill", { params: { path: { offer_id: 4 } }, body: values });
  });

  it("ordinateur large (§36 du 16.11) : rien d’ouvert à l’arrivée, « Choisis une offre » ; après Écarter, la scène revient et « Annuler » rouvre l’offre", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("1024px"), addEventListener() {}, removeEventListener() {} }));
    mockOffers(page([offer(1, "Une"), offer(2, "Deux")]));
    const wrapper = await mountAt("/offres");
    expect(router.currentRoute.value.query.offre).toBeUndefined();
    expect(wrapper.find("[data-test=offer-detail]").exists()).toBe(false);
    const choose = wrapper.get("[data-test=choose-detail]");
    expect(choose.get("h2").text()).toBe("Choisis une offre");
    // Le titre seul (paquet du 2.12, version 3) : plus de pastille sous « Choisis une offre ».
    expect(choose.find("[data-test=empty-pill]").exists()).toBe(false);
    expect(wrapper.find("[aria-current=true]").exists()).toBe(false);
    await wrapper.get("[data-test=offer]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=choose-detail]").exists()).toBe(false);
    PATCH.mockResolvedValue({ data: { id: 1, status: "ignored" } });
    mockOffers(page([offer(2, "Deux")]));
    await wrapper.get("[data-test=offer-discard]").trigger("click");
    await flushPromises();
    // Aucune autre offre ne s'ouvre : la scène revient, avec « Offre écartée · Annuler ».
    expect(wrapper.find("[data-test=offer-detail]").exists()).toBe(false);
    expect(wrapper.find("[data-test=choose-detail]").exists()).toBe(true);
    expect(router.currentRoute.value.query.offre).toBeUndefined();
    expect(useUndo().pending.value?.message).toBe("Offre écartée");
    mockOffers(page([offer(1, "Une"), offer(2, "Deux")]));
    await useUndo().undo();
    await flushPromises();
    expect(router.currentRoute.value.query.offre).toBe("1");
    expect(wrapper.find("[data-test=offer-detail]").exists()).toBe(true);
    vi.unstubAllGlobals();
  });

  it("la conclusion en une phrase, selon le statut regardé (règles §3.2, 1.6.18)", async () => {
    mockOffers(page([offer(1, "Une"), offer(2, "Deux")]));
    const wrapper = await mountAt("/offres");
    expect(wrapper.find("[data-test=offers-sentence]").text()).toBe("2 offres.");
    expect(wrapper.find("[data-test=offers-sentence] strong").text()).toBe("2 offres");
    // La phrase décrit la liste affichée, sans le nombre de tout « À traiter » (2026-11-03).
    const inProgress = await mountAt("/offres?statut=in_progress");
    expect(inProgress.find("[data-test=offers-sentence]").text()).toBe("2 offres en préparation.");
    const searched = await mountAt("/offres?q=devops");
    expect(searched.find("[data-test=offers-sentence]").text()).toBe("2 offres avec ces filtres.");
    const mixed = await mountAt("/offres?ecartees=montrer");
    expect(mixed.find("[data-test=offers-sentence]").text()).toBe("2 offres affichées avec ces filtres.");
    // Un seul bouton « + Ajouter » (§2.6 du 9 novembre) : un panneau à deux onglets, « Une offre » d'abord.
    await wrapper.find("[data-test=add-open]").trigger("click");
    const sheet = wrapper.find("[data-test=add-sheet]");
    expect(sheet.find("[data-test=add-tab-offer]").attributes("aria-checked")).toBe("true");
    // PR 38 : plus de phrase ni de flèche ; le seul bouton est dans le pied et envoie le formulaire affiché.
    expect(sheet.text()).not.toContain("Colle le lien ou le texte de l’annonce.");
    expect(sheet.findAll(".sheet-actions button").map((b) => [b.text().replace(/Lecture.*|Ajout….*/, ""), b.attributes("form")])).toEqual([["Ajouter l’offre", "add-offer-form"]]);
    await sheet.find("[data-test=add-tab-spontaneous]").trigger("click");
    expect(wrapper.find("[data-test=add-sheet] [data-test=add-tab-spontaneous]").attributes("aria-checked")).toBe("true");
    expect(wrapper.find("[data-test=add-sheet] .sheet-actions [data-test=spontaneous-create]").attributes("form")).toBe("add-spontaneous-form");
    expect(wrapper.find("[data-test=add-sheet] [data-test=composer-input]").exists()).toBe(false);
    mockOffers(page([offer(3, "Trois")]));
    const dropped = await mountAt("/offres?statut=filtered_out");
    // Dans une autre vue, la phrase redit ce que compte la pastille de l'onglet (1.6.27).
    expect(dropped.find("[data-test=offers-sentence]").text().replace(/\s+/g, " ")).toMatch(/^1 offre écartée( · \d+ à traiter)?\.$/);
  });

  it("transmet les filtres de l’adresse à l’API", async () => {
    await mountAt("/offres?canton=VD&taux=80&site=jobup&externe=1&q=linux");
    expect(lastQuery()).toMatchObject({
      view: "pending",
      cantons: ["VD"],
      min_rate: 80,
      sources: ["jobup"],
      external_only: true,
      q: "linux",
    });
  });

  // Le panneau de la maquette CandidaturesOrdinateur (7.11.2026) : des pastilles aria-pressed, appliquées tout de suite.
  it("un clic sur un filtre met à jour l’adresse et recharge", async () => {
    const wrapper = await mountAt("/offres");
    await openFilters(wrapper);
    expect(wrapper.find("[data-test=pop-view-pending]").attributes("aria-pressed")).toBe("true");
    expect(wrapper.find("[data-test=pop-view-pending] .filter-panel-label").text()).toBe("Toutes");
    expect(wrapper.find("[data-test=pop-view-pending] .filter-panel-sub").text()).toMatch(/^\d+$/);
    // L'ordre du parcours d'une offre, « Toutes » (le choix par défaut) en dernier (section 38 du 16.11).
    expect(wrapper.findAll("[data-test^=pop-view-]").map((b) => b.find(".filter-panel-label").text())).toEqual(["Nouvelles", "Gardées", "En préparation", "Toutes"]);
    await wrapper.find("[data-test=pop-score-75]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ note: "75" });
    expect(lastQuery()).toMatchObject({ min_score: 75 });
    expect(wrapper.find("[data-test=pop-score-75]").attributes("aria-pressed")).toBe("true");
    await wrapper.find("[data-test=pop-rate-80]").trigger("click");
    await wrapper.find("[data-test=pop-view-to_review]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ note: "75", taux: "80", statut: "to_review" });
    expect(wrapper.find("[data-test=filters-reset]").text()).toBe("Tout effacer");
    await wrapper.find("[data-test=filters-reset]").trigger("click");
    await flushPromises();
    // « Tout effacer » retire aussi le statut (Kevin, 16.11).
    expect(router.currentRoute.value.query).toEqual({});
  });

  it("filtres gardés jusqu’à la fermeture de l’onglet (Kevin, 16.11) : remis au retour sans filtre, un lien qui en porte un l’emporte", async () => {
    const first = await mountAt("/offres?statut=to_review");
    expect(first.find("[data-test=chip-view]").text()).toContain("Statut : Nouvelles");
    expect(first.find("[data-test=filters-count]").text()).toBe("1");
    expect(first.find("[data-test=chips-reset]").text()).toBe("Tout effacer");
    first.unmount();
    // « Retour aux offres » de « C'est fait ! » : un lien sans filtre.
    const back = await mountAt("/offres");
    expect(router.currentRoute.value.query).toEqual({ statut: "to_review" });
    expect(lastQuery()).toMatchObject({ view: "to_review" });
    // « Tout effacer » retire aussi le statut, le nombre retombe à 0 (Kevin, 16.11 0 h 29).
    await back.find("[data-test=chips-reset]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({});
    expect(back.find("[data-test=filters-count]").exists()).toBe(false);
    expect(back.find("[data-test=chips-reset]").exists()).toBe(false);
    back.unmount();
    const cleared = await mountAt("/offres");
    expect(router.currentRoute.value.query).toEqual({});
    cleared.unmount();
    sessionStorage.setItem("jobA1.offres-filtres", JSON.stringify({ statut: "later" }));
    // « Tout voir » de Top du jour : son filtre l'emporte sur les filtres gardés.
    await mountAt("/offres?note=75");
    expect(router.currentRoute.value.query).toEqual({ note: "75" });
    expect(lastQuery()).toMatchObject({ view: "pending", min_score: 75 });
  });

  it("groupe « Type de note » (PR 26, section 31) : Toutes, Définitives, Provisoires (nombre dessous) en boutons radio ; le choix part à l’API et dans l’adresse", async () => {
    const wrapper = await mountAt("/offres");
    await openFilters(wrapper);
    const group = wrapper.find("[role=radiogroup][aria-labelledby=pop-basis]");
    expect(group.findAll("[role=radio]").map((b) => (b.find(".filter-panel-label").exists() ? b.find(".filter-panel-label") : b).text())).toEqual(["Toutes", "Définitives", "Provisoires"]);
    expect(wrapper.find("[data-test=pop-basis-all]").attributes("aria-checked")).toBe("true");
    await wrapper.find("[data-test=pop-basis-provisional]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ base: "provisoire" });
    expect(lastQuery()).toMatchObject({ basis: "provisional" });
    expect(group.findAll("[aria-checked=true]").map((b) => b.text())).toEqual(["Provisoires312"]);
    // Les flèches passent au choix voisin (un seul arrêt de tabulation).
    await wrapper.find("[data-test=pop-basis-provisional]").trigger("keydown", { key: "ArrowLeft" });
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ base: "sure" });
    await wrapper.find("[data-test=filters-reset]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({});
  });

  it("le panneau : un seul conteneur, le milieu défile, le pied reste", async () => {
    const wrapper = await mountAt("/offres");
    await openFilters(wrapper);
    const dialog = wrapper.find("[data-test=filters-dialog]");
    expect(dialog.findAll(".filter-panel-group > span").map((g) => g.text())).toEqual(["Statut", "Trier", "Note minimale, sur 100", "Type de note", "Taux d’activité", "Contrat"]);
    expect(dialog.findAll("[aria-pressed]").length).toBe(19);
    expect(dialog.find(".filter-panel-body [data-test=filters-done]").exists()).toBe(false);
    expect(dialog.find(".filter-panel-foot [data-test=filters-done]").exists()).toBe(true);
    await wrapper.find("[data-test=pop-filtered-out]").trigger("change");
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ ecartees: "montrer" });
  });

  it("la recherche attend la fin de la frappe", async () => {
    vi.useFakeTimers();
    const wrapper = await mountAt("/offres");
    const calls = GET.mock.calls.filter((c) => c[0] === "/api/offers").length;
    await wrapper.find("[data-test=search]").setValue("dev");
    await wrapper.find("[data-test=search]").setValue("devops");
    expect(GET.mock.calls.filter((c) => c[0] === "/api/offers").length).toBe(calls);
    await vi.advanceTimersByTimeAsync(350);
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ q: "devops" });
    expect(lastQuery()).toMatchObject({ q: "devops" });
  });

  it("A2 (Kevin, 16.11) : écartée sans note, pastille « Écartée » sans anneau ; note impossible, carré « ? » nommé « Pas de note », sans pastille (Kevin, 03.12)", async () => {
    mockOffers(
      page([
        offer(8, "Stage DevOps", { status: "filtered_out", filter_reasons: ["Type : stage (« stage »)"] }),
        offer(9, "Monteur", { score_final: "erreur" }),
        offer(10, "Peintre", { score_final: "sans_texte" }),
      ]),
    );
    const wrapper = await mountAt("/offres?ecartees=montrer");
    const card = (id: number) => wrapper.get(`[data-offer-row='${id}']`);
    const chips = (id: number) => card(id).findAll("[data-test=offer-chip]").map((c) => c.text());
    expect(card(8).find("[data-test=score]").exists()).toBe(false);
    expect(chips(8)[0]).toBe("Écartée");
    expect(card(8).text()).not.toContain("Pas encore notée");
    for (const id of [9, 10]) {
      expect(card(id).get("[data-test=score]").attributes("aria-label")).toBe("Pas de note");
      expect(chips(id)).not.toContain("Pas de note");
    }
  });

  it("renotée sous le filtre de note (Kevin, 16.11) : l’offre reste ouverte en tête, « Hors de tes filtres », la nouvelle note est annoncée", async () => {
    const before = offer(5, "DevOps Engineer", { score: 55, description: "", text_reading: "refused" });
    const after = { ...before, score: 38, description: "Le texte complet de l’annonce." };
    let listed: unknown[] = [before];
    GET.mockImplementation((path: string) => {
      if (path === "/api/profile-chunks") return Promise.resolve({ data: [] });
      if (path === "/api/offers/{offer_id}") return Promise.resolve({ data: after });
      return Promise.resolve(page(listed));
    });
    PUT.mockResolvedValue({ data: { saved: true, source: "collé", score: 38 } });
    const wrapper = await mountAt("/offres?note=50");
    await wrapper.get("[data-offer-row='5']").get("[data-test=offer]").trigger("click");
    await flushPromises();
    await wrapper.get("[data-test=give-offer]").trigger("click");
    await wrapper.get("[data-test=paste-offer-text]").trigger("click");
    await flushPromises();
    await wrapper.get("[data-test=paste-sheet] textarea").setValue("a".repeat(300));
    listed = [];
    await wrapper.get("[data-test=paste-sheet] [data-test=composer-send]").trigger("click");
    await flushPromises();
    await flushPromises();
    expect(wrapper.find("[data-test=offer-detail]").exists()).toBe(true);
    const chips = wrapper.get("[data-offer-row='5']").findAll("[data-test=offer-chip]");
    expect(chips[0]?.text()).toBe("Hors de tes filtres");
    expect(chips[0]?.classes()).toEqual([]);
    const note = wrapper.get("[data-test=outside-note]");
    expect(note.text()).toBe("Nouvelle note : 38. Elle sort de ton filtre « 50 et + ».");
    expect(note.attributes("aria-live")).toBe("polite");
    // Un autre filtre : la règle commune revient, l'offre quitte la liste.
    await router.push("/offres?note=70");
    await flushPromises();
    expect(wrapper.find("[data-offer-row='5']").exists()).toBe(false);
  });

  it("doublon probable (Kevin, 16.11) : l'offre reste visible avec la pastille neutre « Déjà postulé le … »", async () => {
    mockOffers(page([offer(12, "Software Engineer", { company: "EPFL", score: 70, applied_before: "2025-11-04" }), offer(13, "Monteur", { score: 70 })]));
    const wrapper = await mountAt("/offres");
    const chip = wrapper.get("[data-offer-row='12']").findAll("[data-test=offer-chip]").find((c) => c.text().startsWith("Déjà postulé"));
    expect(chip?.text()).toBe("Déjà postulé le 4 nov. 2025");
    expect(chip?.classes()).toEqual([]);
    expect(wrapper.get("[data-offer-row='13']").text()).not.toContain("Déjà postulé");
  });

  it("section 35 du 16.11 : pastille « Agence » en tête, ligne dans la fiche, filtre « Masquer les agences »", async () => {
    mockOffers(
      page([
        offer(11, "DevOps Engineer", {
          company: "Galaxi Consulting",
          status: "later",
          agency: "probable",
          agency_duplicate: { title: "DevOps Engineer", company: "Banque Exemple SA", sent_at: "2026-11-04" },
          doubts: [{ kind: "hidden_employer", text: "Employeur caché : annonce d'agence, employeur non nommé." }],
        }),
      ]),
    );
    const wrapper = await mountAt("/offres?offre=11");
    const row = wrapper.get("[data-offer-row='11']");
    const chips = row.findAll("[data-test=offer-chip]");
    // Cartes de liste : « Agence » devant le nom de l'agence (Kevin, 11.12), plus de pastille.
    expect(row.get(".list-card-sub").text()).toBe("Agence Galaxi Consulting · Lausanne");
    expect(chips.map((c) => c.text())).not.toContain("Agence");
    // Le doute d'agence est dit par « Agence » : pas de « À vérifier » en plus.
    expect(chips.map((c) => c.text())).not.toContain("À vérifier");
    const note = wrapper.get("[data-test=agency-note]");
    expect(note.text()).toContain("Probablement une agence de placement");
    expect(note.text()).toContain("Client non nommé : demande-le avant d’envoyer, pour ne pas postuler deux fois.");
    expect(note.text()).not.toContain("recrute pour un client");
    // « Employeur caché » ne se répète pas dans la fiche : la ligne Agence suffit (Kevin, 16.11).
    expect(wrapper.text()).not.toContain("Employeur caché");
    expect(note.get("[data-test=agency-duplicate]").text()).toBe("Tu as déjà postulé le 4 novembre à un poste proche : DevOps Engineer chez Banque Exemple SA.");
    // « Ce n'est pas une agence » : gardé côté serveur, puis la liste est relue.
    const calls = GET.mock.calls.filter((c) => c[0] === "/api/offers").length;
    POST.mockResolvedValue({ data: { id: 11 } });
    await note.get("[data-test=not-agency]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/offers/{offer_id}/not-agency", { params: { path: { offer_id: 11 } } });
    expect(GET.mock.calls.filter((c) => c[0] === "/api/offers").length).toBeGreaterThan(calls);
    // « Correction enregistrée · Annuler » (Kevin, 16.11) : « Annuler » retire la correction et relit la liste.
    expect(useUndo().pending.value?.message).toBe("Correction enregistrée.");
    const before = GET.mock.calls.filter((c) => c[0] === "/api/offers").length;
    DELETE.mockResolvedValue({ data: { id: 11 } });
    await useUndo().undo();
    await flushPromises();
    expect(DELETE).toHaveBeenCalledWith("/api/offers/{offer_id}/not-agency", { params: { path: { offer_id: 11 } } });
    expect(GET.mock.calls.filter((c) => c[0] === "/api/offers").length).toBeGreaterThan(before);
    await openFilters(wrapper);
    await wrapper.get("[data-test=pop-agencies]").setValue(true);
    await flushPromises();
    expect(router.currentRoute.value.query).toMatchObject({ agences: "masquer" });
    expect(lastQuery()).toMatchObject({ hide_agencies: true });
  });

  it("détail : candidature, raisons, texte complet, fermeture", async () => {
    mockOffers(
      page([
        offer(7, "Ingénieur VMware", {
          apply_url: "https://www.aplitrak.com/?adid=x",
          apply_kind: "external",
          description: "Notre client recherche un ingénieur.",
          employment_type: "Temporaire",
        }),
        offer(8, "Stage DevOps", { status: "filtered_out", filter_reasons: ["Type : stage (« stage »)"] }),
      ]),
    );
    const wrapper = await mountAt("/offres");
    const cards = wrapper.findAll("[data-test=offer]");
    // Une ligne (docs/73 §4) : le site et « chez l'employeur » sont dans le panneau.
    expect(cards[0]?.text()).not.toContain("chez l’employeur");
    // Pas encore notée (score sobre, Kevin le 01.12) : le carré « ? » en pointillés, la raison au survol (docs/76 §3),
    // et plus de pastille « Pas encore notée » (une information une fois par carte).
    const pending = cards[0]?.find("[data-test=score]");
    expect(pending?.attributes("aria-label")).toBe("Pas encore notée");
    expect(pending?.attributes("role")).toBe("img");
    expect(pending?.attributes("title")).toContain("à noter");
    expect(pending?.text()).toBe("?");
    expect(cards[0]?.findAll("[data-test=offer-chip]").map((c) => c.text())).toEqual(["80–100 %", "Temporaire"]);
    expect(cards[0]?.find("[data-test=offer-chip]").classes()).toEqual([]);
    const reason = cards[1]?.findAll("[data-test=offer-chip]").at(1);
    expect(reason?.text()).toBe("Type : stage (« stage »)");
    expect(reason?.classes()).toContain("warn");

    await cards[0]?.trigger("click");
    // Plus de lien vers le site dans « Le poste » : il est dans « ⋯ › Ouvrir l’annonce sur le site » (Kevin, 19.11).
    expect(wrapper.find("[data-test=apply]").exists()).toBe(false);
    expect(wrapper.find("[data-test=description]").text()).toBe("Notre client recherche un ingénieur.");
    expect(wrapper.text()).toContain("Temporaire");

    await wrapper.find("[data-test=close-detail]").trigger("click");
    expect(wrapper.find("[data-test=offer-detail]").exists()).toBe(false);

    await cards[1]?.trigger("click");
    expect(wrapper.find("[data-test=facts] .no").text()).toContain("Type : stage");
  });
});

describe("note et résumé", () => {
  it("carte avec note et résumé, détail avec points forts", async () => {
    mockOffers(
      page([
        offer(9, "Ingénieur système", {
          score: 82,
          summary_role: "Exploiter des serveurs Linux",
          summary_asks: "5 ans Linux, Ansible",
          summary_offers: "80-100 %, salaire non précisé",
          strengths: [{ text: "Linux solide", chunk_ids: [1] }],
          gaps: [{ text: "Pas d’Ansible", chunk_ids: [] }],
          scored_at: "2026-10-05T08:00:00Z",
          // Texte complet lu : la note n'est pas provisoire, ses manques s'affichent.
          description: "Texte complet de l’annonce.",
        }),
        offer(10, "Pas notée"),
      ]),
    );
    const wrapper = await mountAt("/offres?tri=score&note=70");
    expect(lastQuery()).toMatchObject({ sort: "score", min_score: 70 });
    const [scored, unscored] = wrapper.findAll("[data-test=offer]");
    // Le carré de la note, vert dès 75 (score sobre, Kevin le 01.12).
    expect(scored?.find("[data-test=score]").text()).toBe("82");
    expect(scored?.find(".score-tile").classes()).toContain("high");
    expect(scored?.find("[data-test=score]").attributes("aria-label")).toBe("Note : 82 sur 100");
    expect(scored?.find(".score-line").exists()).toBe(false);
    // Le résumé est dans le panneau ; hors du tri par jour, la date revient dans l'offre.
    expect(scored?.find("[data-test=summary]").exists()).toBe(false);
    expect(scored?.findAll("[data-test=offer-chip]").at(-1)?.text()).toMatch(/^Reçue (le )?\d{1,2} \S+$|^Reçue (aujourd’hui|hier)$/);
    expect(wrapper.findAll("[data-test=offer-day]")).toHaveLength(0);
    expect(unscored?.find(".score-tile").classes()).toContain("unrated");

    await scored?.trigger("click");
    expect(wrapper.find("[data-test=match-title]").text()).toBe("Proche de ton profil");
    expect(wrapper.find("[data-test=match-sub]").text()).toBe("Selon ton profil et tes préférences");
    expect(wrapper.find("[data-test=match-sub]").text()).not.toContain("82/100");

    // Le bloc d'où vient le point fort, au survol (docs/131 §B.7).
    const strengths = wrapper.find("[data-test=strengths]");
    // Plus de soulignement pointillé ni de bloc au survol (planche « Fiche d'une offre »).
    expect(strengths.text()).toBe("Linux solide");
    expect(strengths.findComponent({ name: "HoverNote" }).exists()).toBe(false);
    expect(wrapper.find("[data-test=gaps]").text()).toContain("Pas d’Ansible");
  });
});

describe("tri et candidature", () => {
  it("ouvrir une offre : l’adresse la suit, le focus passe à son titre, « Retour » la referme", async () => {
    const wrapper = await mountAt("/offres");
    document.body.appendChild(wrapper.element);
    await wrapper.find("[data-test=offer]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query.offre).toBe("1");
    expect(document.activeElement?.getAttribute("data-test")).toBe("offer-detail-title");
    // La carte ouverte (maquette CandidaturesOrdinateur) : aria-current="true", un lien vers ?offre=.
    expect(wrapper.find("[data-test=offer]").attributes("aria-current")).toBe("true");
    expect(wrapper.find("[data-test=offer]").attributes("href")).toBe("/offres?offre=1");
    router.back();
    await flushPromises();
    await new Promise((r) => setTimeout(r, 0));
    await flushPromises();
    expect(router.currentRoute.value.query.offre).toBeUndefined();
    expect(wrapper.find("[data-test=offer-detail]").exists()).toBe(false);
    wrapper.unmount();
  });

  it("« Gardée » (ex « Plus tard ») change le statut et ferme le détail", async () => {
    PATCH.mockResolvedValue({ data: { id: 1, status: "later" } });
    const wrapper = await mountAt("/offres");
    await wrapper.find("[data-test=offer]").trigger("click");
    await wrapper.find("[data-test=more]").trigger("click");
    await wrapper.find("[data-test=later]").trigger("click");
    await flushPromises();
    expect(PATCH).toHaveBeenCalledWith("/api/offers/{offer_id}/status", {
      params: { path: { offer_id: 1 } },
      body: { status: "later" },
    });
    expect(wrapper.find("[data-test=offer-detail]").exists()).toBe(false);
    // Le message propose d'annuler (docs/60 §3) : l'offre revient à son statut d'avant.
    // Le bandeau commun à trait (§23 du 15.11) : le statut est parti, « Annuler » remet celui d'avant.
    expect(useUndo().pending.value?.message).toBe("Déplacée dans Gardées");
    await useUndo().undo();
    await flushPromises();
    expect(PATCH).toHaveBeenLastCalledWith("/api/offers/{offer_id}/status", {
      params: { path: { offer_id: 1 } },
      body: { status: "to_review" },
    });
  });

  it("K5 (Kevin, 17.11) : l'offre gardée reste à sa place avec « Gardée » jusqu'au changement de liste ; « Voir » ouvre Gardées", async () => {
    mockOffers(page([offer(1, "Une"), offer(2, "Deux"), offer(3, "Trois")]));
    const wrapper = await mountAt("/offres");
    PATCH.mockResolvedValue({ data: { id: 2, status: "later" } });
    // Le serveur ne rend plus l'offre gardée dans cette liste.
    mockOffers(page([offer(1, "Une"), offer(3, "Trois")]));
    await wrapper.findAll("[data-test=offer]")[1]!.trigger("click");
    await wrapper.find("[data-test=more]").trigger("click");
    await wrapper.find("[data-test=later]").trigger("click");
    await flushPromises();
    const cards = wrapper.findAll("[data-test=offer]");
    expect(cards.map((c) => c.text().includes("Deux"))).toEqual([false, true, false]);
    expect(cards[1]!.find("[data-test=offer-kept]").attributes("aria-label")).toBe("Gardée");
    expect(useUndo().pending.value?.message).toBe("Déplacée dans Gardées");
    expect(useUndo().pending.value?.see).toBeTypeOf("function");
    // « Voir » : la liste Gardées ; en quittant la liste, l'offre n'est plus gardée en place.
    mockOffers(page([offer(1, "Une"), offer(3, "Trois")]));
    await useUndo().see();
    await flushPromises();
    expect(router.currentRoute.value.query.statut).toBe("later");
    expect(wrapper.findAll("[data-test=offer]").some((c) => c.text().includes("Deux"))).toBe(false);
  });

  // K5 amendée le 19.11 (Kevin) : « Écarter » fait exception, l'offre sort tout de suite de la liste, dans chaque
  // groupe ; « Annuler » la remet à sa place exacte.
  it.each([
    ["Nouvelles", "/offres?statut=to_review", "to_review"],
    ["Gardées", "/offres?statut=later", "later"],
    ["En préparation", "/offres?statut=in_progress", "preparing"],
    ["Toutes", "/offres", "to_review"],
  ])("K5 amendée (19.11) : dans %s, l'offre écartée sort tout de suite ; « Annuler » la remet à sa place", async (_group, path, status) => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("1024px"), addEventListener() {}, removeEventListener() {} }));
    const three = () => [offer(1, "Une", { status }), offer(2, "Deux", { status }), offer(3, "Trois", { status })];
    mockOffers(page(three()));
    const wrapper = await mountAt(path);
    await wrapper.findAll("[data-test=offer]")[1]!.trigger("click");
    await flushPromises();
    PATCH.mockResolvedValue({ data: { id: 2, status: "ignored" } });
    mockOffers(page([offer(1, "Une", { status }), offer(3, "Trois", { status })]));
    await wrapper.get("[data-test=offer-discard]").trigger("click");
    await flushPromises();
    const titles = () => wrapper.findAll("[data-test=offer]").map((c) => c.text());
    expect(titles().some((t) => t.includes("Deux"))).toBe(false);
    expect(titles().some((t) => t.includes("Écartée"))).toBe(false);
    expect(useUndo().pending.value?.message).toBe("Offre écartée");
    // « Annuler » : la carte revient à son index, avant même la réponse du serveur.
    let answer: (v: unknown) => void = () => {};
    PATCH.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const undone = useUndo().undo();
    await nextTick();
    expect(titles().map((t) => ["Une", "Deux", "Trois"].find((n) => t.includes(n)))).toEqual(["Une", "Deux", "Trois"]);
    expect(PATCH).toHaveBeenLastCalledWith("/api/offers/{offer_id}/status", { params: { path: { offer_id: 2 } }, body: { status } });
    mockOffers(page(three()));
    answer({ data: { id: 2, status } });
    await undone;
    await flushPromises();
    expect(titles().map((t) => ["Une", "Deux", "Trois"].find((n) => t.includes(n)))).toEqual(["Une", "Deux", "Trois"]);
    vi.unstubAllGlobals();
  });

  it("« Marquer comme envoyée » pré-remplit puis enregistre la candidature", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/offers/{offer_id}/application-prefill"
          ? {
              data: {
                offer_id: 1,
                sent_at: "2026-10-05",
                method: "electronique",
                assigned_by_orp: false,
                company: "Acme SA",
                job_title: "Ingénieur système",
                location: "Lausanne, VD",
                rate_text: "plein temps ou temps partiel (80-100 %)",
              },
            }
          : path === "/api/profile-chunks"
            ? { data: [] }
            : page([offer(1, "Ingénieur système")]),
      ),
    );
    POST.mockResolvedValue({ data: { id: 9, company: "Acme SA", job_title: "Ingénieur système", orp_month: "2026-10", follow_up_on: "2026-10-16" } });
    const wrapper = await mountAt("/offres");
    await wrapper.find("[data-test=offer]").trigger("click");
    await wrapper.find("[data-test=more]").trigger("click");
    await wrapper.find("[data-test=mark-applied]").trigger("click");
    await flushPromises();
    await wrapper.find("form.application-form").trigger("submit");
    await flushPromises();
    const [path, opts] = POST.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(path).toBe("/api/applications");
    expect(opts.body).toMatchObject({ offer_id: 1, company: "Acme SA", rate_text: "plein temps ou temps partiel (80-100 %)" });
    // « Candidature envoyée. » à la place de la page (docs/141, 8), avec la relance prévue.
    const done = wrapper.find("[data-test=sent-moment]");
    expect(done.find("h1").text()).toBe("Candidature envoyée.");
    expect(done.text()).toContain("Ingénieur système chez Acme SA.");
    expect(done.find("[data-test=sent-follow-up]").text()).toMatch(/^Relance prévue le 16 octobre( 2026)? si pas de réponse\.$/);
    expect(done.find("[data-test=cancel-applied]").exists()).toBe(false);
    // « Préparer la prochaine » referme l'écran : la liste revient.
    await done.find("[data-test=next-offer]").trigger("click");
    expect(wrapper.find("[data-test=sent-moment]").exists()).toBe(false);
  });
});

describe("offres expirées", () => {
  it("onglet Expirées et bandeau dans le détail", async () => {
    mockOffers(
      page([offer(4, "Ingénieur cloud", { expired_at: "2026-10-04T08:00:00Z", expiry_source: "age" })]),
    );
    const wrapper = await mountAt("/offres?statut=expired");
    expect(lastQuery().view).toBe("expired");
    await wrapper.find("[data-test=offer]").trigger("click");
    expect(wrapper.find("[data-test=expired]").text()).toContain("Probablement expirée");
  });
});

describe("« C’est une agence de placement » (Kevin, 16.11 23 h 33)", () => {
  it("dans le menu de la fiche, gardé côté serveur, liste relue, « Annuler » retire la correction", async () => {
    POST.mockResolvedValue({ data: { id: 1 } });
    DELETE.mockResolvedValue({ data: { id: 1 } });
    const wrapper = await mountAt("/offres");
    await wrapper.find("[data-test=offer]").trigger("click");
    await wrapper.find("[data-test=more]").trigger("click");
    const calls = GET.mock.calls.filter((c) => c[0] === "/api/offers").length;
    await wrapper.get("[data-test=mark-agency]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/offers/{offer_id}/agency", { params: { path: { offer_id: 1 } } });
    expect(GET.mock.calls.filter((c) => c[0] === "/api/offers").length).toBeGreaterThan(calls);
    expect(useUndo().pending.value?.message).toBe("Correction enregistrée.");
    await useUndo().undo();
    await flushPromises();
    expect(DELETE).toHaveBeenCalledWith("/api/offers/{offer_id}/agency", { params: { path: { offer_id: 1 } } });
  });

  it("absent quand la ligne Agence est déjà là", async () => {
    mockOffers(page([offer(11, "DevOps", { company: "Galaxi Consulting", agency: "probable" })]));
    const wrapper = await mountAt("/offres?offre=11");
    await wrapper.find("[data-test=more]").trigger("click");
    expect(wrapper.find("[data-test=mark-agency]").exists()).toBe(false);
    expect(wrapper.find("[data-test=not-agency]").exists()).toBe(true);
  });
});

describe("expiration signalée", () => {
  it("signaler comme expirée puis « Pas expirée »", async () => {
    PATCH.mockResolvedValue({ data: { id: 1 } });
    const wrapper = await mountAt("/offres");
    await wrapper.find("[data-test=offer]").trigger("click");
    await wrapper.find("[data-test=more]").trigger("click");
    await wrapper.find("[data-test=flag-expired]").trigger("click");
    await flushPromises();
    expect(PATCH).toHaveBeenCalledWith("/api/offers/{offer_id}/expiry", {
      params: { path: { offer_id: 1 } },
      body: { expired: true },
    });
    expect(wrapper.text()).toContain("Offre signalée comme expirée.");

    mockOffers(page([offer(5, "Ingénieur cloud", { expired_at: "2026-10-04T08:00:00Z", expiry_source: "manual" })]));
    const expired = await mountAt("/offres?statut=expired");
    await expired.find("[data-test=offer]").trigger("click");
    expect(expired.find("[data-test=expired]").text()).toContain("Signalée expirée par toi");
    await expired.find("[data-test=more]").trigger("click");
    await expired.find("[data-test=not-expired]").trigger("click");
    await flushPromises();
    expect(PATCH).toHaveBeenLastCalledWith("/api/offers/{offer_id}/expiry", {
      params: { path: { offer_id: 5 } },
      body: { expired: false },
    });
  });
});

describe("détail allégé et adresse", () => {
  it("pastille de statut, menu « ⋯ » et adresse modifiable", async () => {
    PATCH.mockResolvedValue({ data: { id: 1 } });
    mockOffers(
      page([
        offer(1, "Ingénieur système", {
          status: "later",
          company_address: "Chemin de l’Exemple 10\n1206 Genève",
          company_address_source: "page",
        }),
      ]),
    );
    const wrapper = await mountAt("/offres?statut=later");
    await wrapper.find("[data-test=offer]").trigger("click");
    expect(wrapper.find("[data-test=status-pill]").text()).toBe("Gardée");
    expect(wrapper.find("[data-test=later]").exists()).toBe(false);
    // Planche OffreAdresseTrouvee (18.11) : l'adresse sur deux lignes, telle qu'enregistrée.
    expect(wrapper.find("[data-test=address] .address-lines").text()).toBe("Chemin de l’Exemple 10\n1206 Genève");
    expect(wrapper.find("[data-test=address]").text()).toContain("annonce");

    await wrapper.find("[data-test=more]").trigger("click");
    expect(wrapper.find("[data-test=back-to-review]").exists()).toBe(true);

    // « Modifier l’adresse » : dernière entrée du menu ⋯ de la fiche (Kevin, 13.12), plus dans le titre « L’entreprise ».
    await wrapper.find("[data-test=edit-address]").trigger("click");
    await wrapper.find("[data-test=address-input]").setValue("Rue du Port 2\n1201 Genève");
    await wrapper.find("[data-test=save-address]").trigger("submit");
    await flushPromises();
    expect(PATCH).toHaveBeenCalledWith("/api/offers/{offer_id}/address", {
      params: { path: { offer_id: 1 } },
      body: { address: "Rue du Port 2\n1201 Genève" },
    });
  });
});

describe("adresse par le registre IDE", () => {
  it("propose les entreprises possibles puis enregistre le choix", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve(path === "/api/profile-chunks" ? { data: [] } : page([offer(1, "Ingénieur système")])),
    );
    // La recherche est une écriture (docs/78 §2), le choix aussi.
    POST.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/offers/{offer_id}/address-candidates"
          ? {
              data: {
                chosen_uid: null,
                candidates: [
                  { uid: "CHE1", name: "Exemple SA", address: "Rue 1\n1206 Genève", canton: "GE" },
                  { uid: "CHE2", name: "Exemple Sàrl", address: "Rue 2\n1206 Genève", canton: "GE" },
                ],
              },
            }
          : { data: { company_address: "Rue 2\n1206 Genève", company_address_source: "registry" } },
      ),
    );
    const wrapper = await mountAt("/offres");
    await wrapper.find("[data-test=offer]").trigger("click");
    await wrapper.find("[data-test=company-more]").trigger("click");
    await wrapper.find("[data-test=search-registry]").trigger("click");
    await flushPromises();
    const choices = wrapper.findAll("[data-test=choose-registry]");
    expect(choices).toHaveLength(2);
    expect(wrapper.find("[data-test=registry]").text()).toContain("Rue 2, 1206 Genève");
    await choices[1]!.trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/offers/{offer_id}/address-candidates/choose", {
      params: { path: { offer_id: 1 } },
      body: { uid: "CHE2" },
    });
    expect(wrapper.findAll("[data-test=choose-registry]")).toHaveLength(0);
  });
});

describe("étiquettes en mots-clés", () => {
  // Maquette du 7.11.2026 : rien d'autre que les puces dans la carte ; ce qui manque est dans la fiche.
  it("ni mots-clés ni « Il te manque » sur la carte (docs/73 §4, maquette du 7.11)", async () => {
    mockOffers(
      page([
        offer(1, "Ingénieur DevOps", {
          score: 72,
          summary_role: "Exploiter la plateforme",
          keywords_role: ["DevOps", "AWS"],
          keywords_asks: [
            { text: "Kubernetes", covered: true },
            { text: "allemand B2", covered: false },
          ],
          keywords_offers: ["80-100 %", "CDI"],
        }),
        offer(2, "Ancienne note", { score: 60, summary_role: "Phrase complète du poste", summary_asks: "x", summary_offers: "y" }),
      ]),
    );
    const wrapper = await mountAt("/offres");
    const cards = wrapper.findAll("[data-test=offer]");
    expect(cards[0]!.find("[data-test=keywords]").exists()).toBe(false);
    expect(cards[0]!.text()).not.toContain("Il te manque");
    expect(cards[0]!.text()).not.toContain("80-100 %");
  });
});

describe("tri « Dernière action »", () => {
  it("devient le tri de l’onglet En cours, et disparaît en le quittant", async () => {
    const wrapper = await mountAt("/offres");
    expect(wrapper.text()).not.toContain("Dernière action");
    await openFilters(wrapper);
    await wrapper.find("[data-test=pop-view-in_progress]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query).toMatchObject({ statut: "in_progress", tri: "activity" });
    expect(lastQuery().sort).toBe("activity");
    expect(wrapper.find("[data-test=pop-sort-activity]").attributes("aria-pressed")).toBe("true");

    await wrapper.find("[data-test=pop-view-to_review]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query.tri).toBeUndefined();
  });
});

describe("Offres, revue des pages (docs/43)", () => {
  it("une ligne par jour, les offres sans leur date ; « + Ajouter » dans la barre d’outils", async () => {
    // Une horloge figée en milieu de journée : les jours sont rangés à l'heure de Zurich, et le soir du changement
    // d'heure (ou une machine en UTC), « 24 h plus tôt » pouvait encore être aujourd'hui.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-14T10:00:00Z"));
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
    mockOffers(
      page([
        offer(1, "Aujourd’hui", { first_seen_at: ago(0) }),
        offer(2, "Hier", { first_seen_at: ago(1) }),
        offer(3, "Hier aussi", { first_seen_at: ago(1) }),
        offer(4, "Ancienne", { first_seen_at: ago(20) }),
      ]),
    );
    const wrapper = await mountAt("/offres");
    const days = wrapper.findAll("[data-test=offer-day]");
    expect(days.map((h) => h.find(".offer-day-name").text())).toEqual(["Aujourd’hui", "Hier", dayName(ago(20))]);
    expect(days.map((h) => h.find(".offer-day-count").text())).toEqual(["1 offre", "2 offres", "1 offre"]);
    expect(wrapper.findAll(".offer-line-sub").every((sub) => !/ · \d{1,2} \S+$/.test(sub.text()))).toBe(true);
    // « + Ajouter » dans la barre d'outils : il ouvre le panneau à deux onglets (§2.6 du 9 novembre).
    const add = wrapper.find("[data-test=offers-toolbar] [data-test=add-open]");
    expect(add.text()).toBe("Ajouter");
    await add.trigger("click");
    expect(wrapper.findAll("[data-test=add-sheet] [role=radio]").map((i) => i.text())).toEqual(["Une offre", "Candidature spontanée"]);
    // Aucun filtre actif : ni pastille, ni nombre sur « Filtrer », ni « Tout effacer ».
    expect(wrapper.find("[data-test=filter-chips]").exists()).toBe(false);
    expect(wrapper.find("[data-test=filters-count]").exists()).toBe(false);
    await openFilters(wrapper);
    expect(wrapper.find("[data-test=reset]").exists()).toBe(false);
  });
});

describe("Offres, offre ouverte par un lien (docs/43, complément)", () => {
  it("posée en tête sans intertitre, hors des groupes", async () => {
    const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
    GET.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/offers/{offer_id}"
          ? { data: offer(9, "En préparation", { status: "preparing", first_seen_at: ago(40) }) }
          : path === "/api/profile-chunks"
            ? { data: [] }
            : page([offer(1, "Récente", { first_seen_at: ago(2) }), offer(2, "Ancienne", { first_seen_at: ago(20) })]),
      ),
    );
    const wrapper = await mountAt("/offres?offre=9");
    const first = wrapper.findAll("[data-test=offer]")[0]!;
    expect(first.text()).toContain("En préparation");
    // Sans ligne de jour au-dessus, elle garde sa date.
    expect(first.findAll("[data-test=offer-chip]").at(-1)?.text()).toMatch(/^Reçue (le )?\d{1,2} \S+/);
    expect(wrapper.findAll("[data-test=offer-day] .offer-day-name").map((h) => h.text())).toEqual([
      dayName(ago(2)),
      dayName(ago(20)),
    ]);
  });
});

describe("Offres, ajouter une offre (docs/111)", () => {
  it("« Partager vers jobA1 » ouvre le formulaire, le lien sorti du texte partagé", async () => {
    mockOffers(page([offer(1, "Une")]));
    GET.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/offers/manual"
          ? { data: { trade: "Menuisier", added_today: 0, daily_limit: 20 } }
          : path === "/api/profile-chunks"
            ? { data: [] }
            : page([offer(1, "Une")]),
      ),
    );
    const wrapper = await mountAt("/offres?ajouter=1&text=" + encodeURIComponent("Menuisier CFC https://bois.ch/emplois/1"));
    expect(wrapper.find("[data-test=offers-toolbar] [data-test=add-open]").exists()).toBe(true);
    const input = wrapper.find("[data-test=manual-entry]").element as HTMLTextAreaElement;
    expect(input.value).toBe("https://bois.ch/emplois/1");
    expect(router.currentRoute.value.query.ajouter).toBeUndefined();
  });

  // L'offre ajoutée n'est pas dans la page chargée (pas encore notée, ou écartée) : elle est posée en
  // tête et reste ouverte. Avant, ?offre= dans l'adresse relançait le chargement de la liste, qui
  // l'effaçait aussitôt et refermait sa fiche.
  it("l’offre ajoutée s’ouvre et reste ouverte", async () => {
    // La liste répond après l'offre seule, comme sur le serveur.
    const later = <T,>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), 20));
    GET.mockImplementation((path: string) =>
      path === "/api/offers/manual"
        ? Promise.resolve({ data: { trade: "Menuisier", added_today: 0, daily_limit: 20 } })
        : path === "/api/offers/{offer_id}"
          ? Promise.resolve({ data: offer(9, "Menuisier CFC", { added_by_you: true, links: [] }) })
          : path === "/api/profile-chunks"
            ? Promise.resolve({ data: [] })
            : later(page([offer(1, "Une")])),
    );
    const wrapper = await mountAt("/offres?ajouter=1");
    await new Promise((resolve) => setTimeout(resolve, 50));
    await flushPromises();
    const listLoads = () => GET.mock.calls.filter((c) => c[0] === "/api/offers").length;
    const before = listLoads();
    wrapper.findComponent({ name: "ManualOfferForm" }).vm.$emit("added", { id: 9, existing: false, status: "to_review", reasons: [] });
    await new Promise((resolve) => setTimeout(resolve, 150));
    await flushPromises();
    expect(router.currentRoute.value.query.offre).toBe("9");
    expect(wrapper.find("[data-test=offer-detail-title]").text()).toContain("Menuisier CFC");
    expect(wrapper.findAll("[data-test=offer]")[0]!.text()).toContain("Menuisier CFC");
    // Une seule relecture de la liste, celle qui suit l'ajout.
    expect(listLoads() - before).toBe(1);
  });

  // Kevin, 15.11 : l'offre ajoutée est notée tout de suite, même écartée par les critères. La carte montre « Pas encore
  // notée » (§21), puis prend la note sans recharger la page ; la relecture s'arrête dès que la note est là.
  it("l’offre ajoutée prend sa note sans recharger, même écartée", async () => {
    let scored = false;
    const added = () =>
      offer(9, "Menuisier CFC", {
        added_by_you: true,
        links: [],
        status: "filtered_out",
        filter_reasons: ["Mot exclu : menuisier"],
        ...(scored ? { score: 82 } : {}),
      });
    GET.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/offers/manual"
          ? { data: { trade: "Menuisier", added_today: 0, daily_limit: 20 } }
          : path === "/api/offers/{offer_id}"
            ? { data: added() }
            : path === "/api/profile-chunks"
              ? { data: [{ id: 1, active: true }] }
              : page([offer(1, "Une", { score: 60 })]),
      ),
    );
    const wrapper = await mountAt("/offres?ajouter=1");
    await flushPromises();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      wrapper.findComponent({ name: "ManualOfferForm" }).vm.$emit("added", { id: 9, existing: false, status: "filtered_out", reasons: ["Mot exclu : menuisier"] });
      await flushPromises();
      await flushPromises();
      expect(wrapper.text()).toContain("Sa note arrive dans un instant.");
      const card = () => wrapper.find("[data-offer-row='9'] [data-test=score]");
      expect(card().attributes("aria-label")).toBe("Pas encore notée");
      const reads = () => GET.mock.calls.filter((c) => c[0] === "/api/offers/{offer_id}").length;
      const before = reads();
      await vi.advanceTimersByTimeAsync(5000);
      await flushPromises();
      expect(reads() - before).toBe(1);
      expect(card().attributes("aria-label")).toBe("Pas encore notée");
      scored = true;
      await vi.advanceTimersByTimeAsync(5000);
      await flushPromises();
      // Ajoutée sans le texte de l'annonce : la note est provisoire, le nom du carré le dit.
      expect(card().attributes("aria-label")).toBe("Note : 82 sur 100, provisoire");
      await vi.advanceTimersByTimeAsync(20000);
      expect(reads() - before).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  // PR 38 : pas de « Cette offre était déjà là ». Le panneau se ferme, l'offre s'ouvre, sa carte est mise en avant
  // 2 secondes, et le message dit « Elle était déjà dans ta liste ».
  it("un doublon : le panneau se ferme, la carte existante est mise en avant 2 secondes", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/offers/manual"
          ? { data: { trade: "Menuisier", added_today: 0, daily_limit: 20 } }
          : path === "/api/profile-chunks"
            ? { data: [] }
            : page([offer(1, "Une"), offer(2, "Deux")]),
      ),
    );
    const wrapper = await mountAt("/offres?ajouter=1");
    wrapper.findComponent({ name: "ManualOfferForm" }).vm.$emit("added", { id: 2, existing: true, status: "", reasons: [] });
    await new Promise((resolve) => setTimeout(resolve, 50));
    await flushPromises();
    expect(wrapper.find("[data-test=add-sheet]").exists()).toBe(false);
    expect(router.currentRoute.value.query.offre).toBe("2");
    expect(wrapper.text()).toContain("Elle était déjà dans ta liste");
    expect(wrapper.text()).not.toContain("Cette offre était déjà là");
    expect(wrapper.find("[data-offer-row='2']").classes()).toContain("offer-flash");
    await new Promise((resolve) => setTimeout(resolve, 2050));
    expect(wrapper.find("[data-offer-row='2']").classes()).not.toContain("offer-flash");
  });

  it("pas d’étiquette « Ajoutée par toi » sur la carte (Kevin, 9.12)", async () => {
    mockOffers(page([offer(1, "Une", { added_by_you: true, links: [] })]));
    const wrapper = await mountAt("/offres");
    expect(wrapper.findAll("[data-test=offer-chip]").map((c) => c.text())).not.toContain("Ajoutée par toi");
  });
});

describe("Offres, sans bande d’action (1.6.53)", () => {
  it("des offres à examiner : pas de bande, la liste est déjà la tâche", async () => {
    const now = new Date().toISOString();
    mockOffers(page([offer(1, "Une", { score: 90, first_seen_at: now }), offer(2, "Deux", { score: 60, first_seen_at: now })]));
    const wrapper = await mountAt("/offres");
    // Le nombre est dans l'onglet et dans la conclusion ; la bande ne le répète pas (règles §3).
    expect(wrapper.find("[data-test=action-band]").exists()).toBe(false);
    expect(wrapper.text()).not.toContain("Commencer le tri");
  });

  it("tout est examiné : pas de bande, « Tout est examiné » sans bouton, « Aucune offre. »", async () => {
    const reviewed = { to_review: 0, pending: 0, pending_all: 0, filtered_out: 2, later: 0, in_progress: 3, expired: 1, all: 6 };
    mockOffers({ data: { ...page([]).data, counts: reviewed } });
    const wrapper = await mountAt("/offres");
    expect(wrapper.find("[data-test=action-band]").exists()).toBe(false);
    const done = wrapper.find("[data-test=offers-all-reviewed]");
    expect(done.find(".face-state-title").text()).toBe("Tout est examiné");
    expect(done.text()).toContain("Les nouvelles arrivent chaque matin.");
    expect(done.find("button, a").exists()).toBe(false);
    expect(wrapper.find("[data-test=offers-sentence]").text()).toBe("Aucune offre.");
  });
});

describe("Offres, barre d’outils (1.6.55)", () => {
  it("la recherche dans la barre, « Filtrer » ouvre le panneau, « Afficher N offres » le referme", async () => {
    mockOffers(page([offer(1, "Une"), offer(2, "Deux")]));
    const wrapper = await mountAt("/offres");
    const bar = wrapper.find("[data-test=offers-toolbar]");
    // Ordinateur : la recherche est dans la barre, pas dans le panneau.
    expect(bar.find("[data-test=search]").exists()).toBe(true);
    expect(wrapper.find("[data-test=filters-dialog]").exists()).toBe(false);
    const toggle = wrapper.find("[data-test=filters-toggle]");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    await openFilters(wrapper);
    expect(toggle.attributes("aria-expanded")).toBe("true");
    const dialog = wrapper.find("[data-test=filters-dialog]");
    expect(dialog.find("h2").text()).toBe("Filtres");
    expect(dialog.find("[data-test=search]").exists()).toBe(false);
    expect(wrapper.find("[data-test=filters-done]").text()).toBe("Afficher 2 offres");
    await wrapper.find("[data-test=filters-done]").trigger("click");
    expect(wrapper.find("[data-test=filters-dialog]").exists()).toBe(false);
    // Un clic hors du panneau le referme aussi.
    await openFilters(wrapper);
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await flushPromises();
    expect(wrapper.find("[data-test=filters-dialog]").exists()).toBe(false);
  });

  it("les filtres actifs en pastilles : le nombre sur « Filtrer », la croix retire, « Tout effacer » vide", async () => {
    const wrapper = await mountAt("/offres?note=75&canton=VD&canton=GE&externe=1&q=dev");
    const chips = wrapper.findAll("[data-test=filter-chips] li").map((c) => c.text());
    // La recherche n'a pas de pastille : son champ est dans la barre.
    expect(chips).toEqual(["Note 75 et +", "Canton : VD", "Canton : GE", "Chez l’employeur"]);
    expect(wrapper.find("[data-test=filters-count]").text()).toBe("4");
    expect(wrapper.find("[data-test=filters-toggle]").attributes("aria-label")).toBe("Filtrer, 4 filtres actifs");
    await wrapper.find("[data-test=chip-remove-canton-VD]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ note: "75", canton: ["GE"], externe: "1", q: "dev" });
    await wrapper.find("[data-test=chips-reset]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({});
    expect(wrapper.find("[data-test=filter-chips]").exists()).toBe(false);
  });
});

describe("Offres, illustrations (planche « Illustrations »)", () => {
  it("rien en préparation : « Rien à préparer pour l’instant », vers le tri", async () => {
    mockOffers(page([]));
    const wrapper = await mountAt("/offres?statut=in_progress");
    const empty = wrapper.find("[data-test=offers-nothing-to-prepare]");
    expect(empty.find(".face-state-title").text()).toBe("Rien à préparer pour l’instant");
    expect(empty.find(".illu").exists()).toBe(true);
    expect(empty.find("a").attributes("href")).toBe("/aujourdhui/tri");
  });

  it("panne de réseau : l’écran « Pas de connexion » au lieu du message d’erreur", async () => {
    GET.mockImplementation((path: string) =>
      path === "/api/offers" ? Promise.reject(new TypeError("Failed to fetch")) : Promise.resolve({ data: [] }),
    );
    const wrapper = await mountAt("/offres");
    expect(wrapper.find("[data-test=network-error]").exists()).toBe(true);
    expect(wrapper.text()).not.toContain("Impossible de charger les offres.");
  });
});

describe("À traiter (docs/139 étape 5b, C2 et C8)", () => {
  it("en préparation d’abord, sous son titre ; « Gardée » en tête et les faits en puces", async () => {
    const now = new Date().toISOString();
    mockOffers(
      page([
        offer(1, "Lettre en cours", { status: "preparing", first_seen_at: now }),
        offer(2, "Gardée", { status: "later", first_seen_at: now, employment_type: "CDI" }),
        offer(3, "Nouvelle", { first_seen_at: now }),
      ]),
    );
    const wrapper = await mountAt("/offres");
    expect(lastQuery().view).toBe("pending");
    const titles = wrapper.findAll("[data-test=offer-day] .offer-day-name").map((h) => h.text());
    expect(titles).toEqual(["En préparation", "Aujourd’hui"]);
    const cards = wrapper.findAll("[data-test=offer]");
    expect(cards[0]!.text()).not.toContain("En préparation");
    // « Gardée » : le signet juste après le titre, plus une pastille (Kevin, 9.12).
    expect(cards[1]!.findAll("[data-test=offer-chip]").map((s) => s.text())).toEqual(["80–100 %", "CDI"]);
    expect(cards[1]!.get(".list-card-head [data-test=offer-kept]").attributes("aria-label")).toBe("Gardée");
    // La carte de la maquette : logo, poste, « entreprise · lieu », puces, anneau ; rien d'autre.
    expect(cards[0]!.findAll("button")).toHaveLength(0);
    expect(cards[0]!.element.tagName).toBe("A");
  });

  it("hors du tri par jour, une liste à plat sous « En préparation »", async () => {
    mockOffers(page([offer(1, "Lettre en cours", { status: "preparing" }), offer(2, "Nouvelle")]));
    const wrapper = await mountAt("/offres?tri=score");
    expect(wrapper.findAll("[data-test=offer-day] .offer-day-name").map((h) => h.text())).toEqual(["En préparation"]);
  });
});

describe("« Afficher aussi » : Écartées et Expirées (docs/139 étapes 5c et 5e)", () => {
  it("allumés, À traiter demande aussi les écartées et les expirées, et des pastilles le disent", async () => {
    const wrapper = await mountAt("/offres?ecartees=montrer&expirees=montrer");
    expect(lastQuery()).toMatchObject({ view: "pending", with_filtered_out: true, with_expired: true });
    expect(wrapper.findAll("[data-test=filter-chips] li").map((c) => c.text())).toEqual([
      "Avec les offres écartées",
      "Avec les offres expirées",
    ]);
    sessionStorage.clear(); // un nouvel onglet : rien de gardé
    await mountAt("/offres");
    expect(lastQuery().with_filtered_out).toBeUndefined();
    expect(lastQuery().with_expired).toBeUndefined();
  });
});

// Vidéo de Kevin (6.11) : sur ordinateur, l'adresse /offres/384?offre=675 (arrivé par « Retour à l'offre ») rouvrait
// toujours la 384 ; chaque clic dans la liste revenait sur elle.
describe("Offres, sous-page ouverte sur ordinateur", () => {
  it("devient ?offre=, et un clic ouvre l’offre cliquée", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve(path === "/api/profile-chunks" ? { data: [] } : page([offer(1, "Administrateur"), offer(2, "DevOps Engineer")])),
    );
    router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: "/offres/:id(\\d+)?", name: "offers", component: OffersView }],
    });
    await router.push("/offres/1");
    const wrapper = mount(OffersView, { global: { plugins: [router], stubs: { teleport: true, ContactsPanel: true } } });
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe("/offres?offre=1");
    await wrapper.findAll("[data-test=offer]")[1]!.trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe("/offres?offre=2");
    expect(wrapper.find("[data-test=offer-detail-title]").text()).toContain("DevOps Engineer");
  });
});

describe("profil vide (test du 10 novembre)", () => {
  it("sans bloc actif, l’offre non notée porte la puce « Profil à compléter »", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve(path === "/api/profile-chunks" ? { data: [{ id: 1, title: "Vente", active: false }] } : page([offer(1, "Vendeuse", { score: null })])),
    );
    const wrapper = await mountAt("/offres");
    const chips = wrapper.get("[data-test=offer]").findAll("[data-test=offer-chip]").map((s) => s.text());
    expect(chips).toContain("Profil à compléter");
  });
});
