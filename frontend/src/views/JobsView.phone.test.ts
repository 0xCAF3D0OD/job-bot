import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

vi.mock("../composables/usePhone", () => ({
  PHONE_QUERY: "",
  // 390 px : la requête « moins de 360 px » ne correspond pas.
  usePhone: (query?: string) => ({ phone: ref(!query?.includes("359.98px")) }),
  useNarrow: () => ({ phone: ref(true) }),
}));
const GET = vi.fn();
vi.mock("../api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), PUT: vi.fn(), PATCH: vi.fn(), POST: vi.fn() },
}));

import JobsView from "./JobsView.vue";
import OffersView from "./OffersView.vue";

const blank = { template: "<div />" };
// L'en-tête de l'application, réduit à ce que Candidatures y pose.
const Shell = { template: '<div id="topbar-page-tools" data-test="header-tools" /><RouterView />' };

afterEach(() => {
  GET.mockReset();
  document.body.innerHTML = "";
});

describe("Candidatures sur téléphone (docs/139 étape 5a, maquette Candidatures)", () => {
  it("« Alertes » et les filtres dans l’en-tête ; la recherche et « Ajouter » au-dessus des trois vues", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/offers"
          ? { data: { items: [], total: 0, counts: { to_review: 0, filtered_out: 0, later: 0, in_progress: 0, expired: 0, all: 3 }, facets: { sources: [], cantons: [], scores: [], unscored: 0 } } }
          : path === "/api/today"
            ? { data: { to_review: 4, to_follow_up: 1, alerts_waiting: 0 } }
            : { data: null },
      ),
    );
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/candidatures",
          component: JobsView,
          children: [
            { path: "offres", name: "offers", component: OffersView, meta: { tab: "offres" } },
            { path: "suivi", name: "applications", component: blank, meta: { tab: "suivi" } },
            { path: "alertes", name: "alerts", component: blank, meta: { tab: "alertes" } },
            { path: "rendez-vous-orp", name: "orp-meeting", component: blank, meta: { tab: "rendez-vous" } },
          ],
        },
        { path: "/aujourdhui/tri", name: "triage", component: blank },
      ],
    });
    await router.push("/candidatures/offres");
    const wrapper = mount(Shell, { attachTo: document.body, global: { plugins: [router], stubs: { ContactsPanel: true } } });
    await flushPromises();

    const header = wrapper.find("[data-test=header-tools]");
    expect(header.find("[data-test=jobs-alerts]").text()).toBe("Alertes");
    // Le bouton des filtres dans le champ de recherche (planche Candidatures du 18.12), plus dans l'en-tête.
    expect(header.find("[data-test=filters-toggle]").exists()).toBe(false);
    const filters = wrapper.find("#jobs-tools .filters-search-wrap [data-test=filters-toggle]");
    expect(filters.attributes("aria-label")).toBe("Filtres");
    expect(filters.text()).toBe("");

    // Les vues en onglets « dossier » (§47 du 17.11) ; la vue ouverte porte aria-current et aria-selected. La
    // pastille des nouvelles offres suit le libellé.
    const segments = wrapper.findAll(".jobs-segments a");
    expect(segments.map((s) => s.find(".folder-tab-label").text())).toEqual(["Offres", "Envoyées", "Rendez-vous"]);
    expect(segments[0]!.attributes("aria-selected")).toBe("true");
    expect(segments[0]!.attributes("aria-current")).toBe("page");

    // Au-dessus des vues : la recherche (C4) et le « + » rond (décision de Kevin du 15.11).
    const tools = wrapper.find("#jobs-tools");
    expect(tools.find("[data-test=search]").attributes("placeholder")).toBe("Poste, entreprise, lieu");
    expect(tools.find("[data-test=manual-open]").attributes("aria-label")).toBe("Ajouter une offre");
    expect(tools.find("[data-test=manual-open]").text()).toBe("");
    expect(tools.find("[data-test=add-menu]").exists()).toBe(false);
    // « Postuler spontanément » : une ligne du groupe « Autres offres », au bas de la liste (PR 35), chargée avec la fiche.
    await vi.dynamicImportSettled();
    await flushPromises();
    expect(wrapper.find("[data-test=spontaneous-open]").classes()).toContain("offers-other-row");

    // Sur Envoyées, pas d'outils d'offres ; « Alertes » reste.
    await router.push("/candidatures/suivi");
    await flushPromises();
    expect(wrapper.find("#jobs-tools").element.children).toHaveLength(0);
    expect(wrapper.find("[data-test=filters-toggle]").exists()).toBe(false);
    expect(wrapper.find("[data-test=header-tools] [data-test=jobs-alerts]").exists()).toBe(true);

    // Sur Rendez-vous, pas de bouton Filtres (Kevin, 18.11) ; sa place de 44 px reste, « Alertes » ne bouge pas (§72).
    await router.push("/candidatures/rendez-vous-orp");
    await flushPromises();
    expect(wrapper.find("[data-test=header-tools] [data-test=filters-toggle]").exists()).toBe(false);
    expect(wrapper.find("[data-test=header-tools] .jobs-filter-slot").exists()).toBe(true);
    wrapper.unmount();
  });

  it("au retour de Mes alertes, « Alertes » reste avant les filtres et la recherche revient (capture de Kevin du 3.12)", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/offers"
          ? { data: { items: [], total: 0, counts: { to_review: 0, filtered_out: 0, later: 0, in_progress: 0, expired: 0, all: 3 }, facets: { sources: [], cantons: [], scores: [], unscored: 0 } } }
          : { data: null },
      ),
    );
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/candidatures",
          component: JobsView,
          children: [
            { path: "offres", name: "offers", component: OffersView, meta: { tab: "offres" } },
            { path: "alertes", name: "alerts", component: blank, meta: { tab: "alertes" } },
          ],
        },
        { path: "/aujourdhui/tri", name: "triage", component: blank },
      ],
    });
    await router.push("/candidatures/offres");
    const wrapper = mount(Shell, { attachTo: document.body, global: { plugins: [router], stubs: { ContactsPanel: true } } });
    await flushPromises();
    const order = () => [...wrapper.find("[data-test=header-tools]").element.children].map((e) => (e as HTMLElement).dataset.test ?? e.className);

    await router.push("/candidatures/alertes");
    await flushPromises();
    // Sur Mes alertes, l'en-tête des vues est caché ; rien de Candidatures dans l'en-tête de l'application.
    expect(order()).toEqual([]);

    await router.push("/candidatures/offres");
    await flushPromises();
    expect(order()).toEqual(["jobs-alerts", "jobs-filter-slot"]);
    expect(wrapper.find("#jobs-tools [data-test=search]").exists()).toBe(true);
    wrapper.unmount();
  });
});
