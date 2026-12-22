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
import OffresTelephone from "../pages/OffresTelephone.vue";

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
            { path: "offres", name: "offers", component: OffresTelephone, meta: { tab: "offres" } },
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
    // « Alertes » quitte l'en-tête (paquet listes-80 du 18.12) : la page est dans Compte.
    expect(wrapper.find("[data-test=jobs-alerts]").exists()).toBe(false);
    // La page Offres neuve (planches du 22.12) porte son en-tête : le titre, « Sélectionner », la recherche avec le
    // bouton des filtres, le « + » rond, puis les onglets ; l'en-tête des vues de Candidatures est caché, l'en-tête de
    // l'application ne reçoit rien.
    expect(wrapper.find(".jobs-head").isVisible()).toBe(false);
    expect(header.element.children).toHaveLength(0);
    const page = wrapper.find("[data-test=offres-telephone]");
    expect(page.find("h1").text()).toBe("Candidatures");
    expect(page.find("input[type=search]").attributes("placeholder")).toBe("Poste, entreprise, lieu");
    expect(page.find("[data-test=filters-open]").attributes("aria-label")).toBe("Filtres");
    expect(page.find("[data-test=manual-open]").attributes("aria-label")).toBe("Ajouter une offre");
    const tabs = page.findAll("nav.ui-onglets a");
    expect(tabs.map((s) => s.text())).toEqual(["Offres4, 4 nouvelles", "Envoyées", "Rendez-vous"]);
    expect(tabs[0]!.attributes("aria-current")).toBe("page");

    // Sur Envoyées, pas d'outils d'offres, ni « Sélectionner » en haut.
    await router.push("/candidatures/suivi");
    await flushPromises();
    expect(wrapper.find("#jobs-tools").element.children).toHaveLength(0);
    expect(wrapper.find("[data-test=filters-toggle]").exists()).toBe(false);
    expect(wrapper.find("[data-test=header-tools] [data-test=select-start]").exists()).toBe(false);

    // Sur Rendez-vous, pas de bouton Filtres (Kevin, 18.11).
    await router.push("/candidatures/rendez-vous-orp");
    await flushPromises();
    expect(wrapper.find("[data-test=header-tools] [data-test=filters-toggle]").exists()).toBe(false);
    wrapper.unmount();
  });

  it("au retour de Mes alertes, l'en-tête reste vide sans offre à sélectionner et la recherche revient (capture de Kevin du 3.12)", async () => {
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
            { path: "offres", name: "offers", component: OffresTelephone, meta: { tab: "offres" } },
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
    expect(order()).toEqual([]);
    expect(wrapper.find("[data-test=offres-telephone] input[type=search]").exists()).toBe(true);
    wrapper.unmount();
  });
});
