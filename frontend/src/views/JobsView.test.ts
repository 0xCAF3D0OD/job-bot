import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import JobsView from "./JobsView.vue";

const GET = vi.fn();
vi.mock("../api/client", () => ({ api: { GET: (...a: unknown[]) => GET(...a) } }));
afterEach(() => vi.resetAllMocks());

const child = { template: "<p data-test='child' />" };

async function mountJobs(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/candidatures",
        component: JobsView,
        children: [
          { path: "offres", name: "offers", component: child, meta: { tab: "offres" } },
          { path: "suivi", name: "applications", component: child, meta: { tab: "suivi" } },
          { path: "alertes", name: "alerts", component: child, meta: { tab: "alertes" } },
          { path: "rendez-vous-orp", name: "orp-meeting", component: child, meta: { tab: "rendez-vous" } },
        ],
      },
    ],
  });
  await router.push(path);
  const wrapper = mount({ template: "<RouterView />" }, { global: { plugins: [router] } });
  await flushPromises();
  return { wrapper, router };
}

describe("JobsView (docs/19 §2, docs/139 étape 5a)", () => {
  it("les onglets sont là dès le chargement, seules les pastilles attendent leurs nombres (audit du 14.12, n° 9)", async () => {
    let answer: (v: unknown) => void = () => undefined;
    GET.mockImplementation((path: string) =>
      path === "/api/today" ? new Promise((r) => (answer = r)) : Promise.resolve({ data: { incomplete: 0 } }),
    );
    const { wrapper } = await mountJobs("/candidatures/suivi");
    expect(wrapper.find(".jobs-head").classes()).not.toContain("counts-pending");
    expect(wrapper.find("[data-test=jobs-tab-offres]").text()).toBe("Offres");
    answer({ data: { to_review: 5 } });
    await flushPromises();
    expect(wrapper.find("[data-test=jobs-tab-offres]").text()).toBe("Offres 5");
  });

  it("trois vues Offres · Envoyées · Rendez-vous, « Alertes » à côté du titre, pastilles, mois conservé", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({
        data: path === "/api/today"
          ? { to_review: 5, pending: 12, to_follow_up: 2, alerts_waiting: 1, interviews_to_review: [{ id: 1 }], orp_meetings_to_note: 1 }
          : { incomplete: 1 },
      }),
    );
    const { wrapper, router } = await mountJobs("/candidatures/alertes?mois=2026-09");
    // Le titre reste celui du menu (docs/88) : le segment choisi dit où l'on est.
    expect(wrapper.find("h1").text()).toBe("Candidatures");
    const tabs = ["offres", "suivi", "rendez-vous"].map((k) => wrapper.find(`[data-test=jobs-tab-${k}]`));
    // Offres : les offres pas encore vues (5), à toutes les largeurs (décision du 8.12, point 1), pas les 12 à traiter.
    // Envoyées, entre 821 et 1 023 px : à relancer (2) + lignes ORP à compléter (1), docs/22 §1.
    // Rendez-vous : les rendez-vous à noter, entretiens et ORP (2), à toutes les largeurs (Kevin, 8.12).
    expect(tabs.map((t) => t.text())).toEqual(["Offres 5", "Envoyées 3", "Rendez-vous 2"]);
    expect(tabs[0]!.find("[title]").attributes("title")).toBe("5 nouvelles");
    expect(tabs[2]!.find("[title]").attributes("title")).toBe("2 à noter");
    expect(wrapper.find("[data-test=jobs-tab-alertes]").exists()).toBe(false);
    // Alertes : un lien à côté du titre (C1), marqué quand on y est.
    const alerts = wrapper.find(".jobs-title [data-test=jobs-alerts]");
    expect(alerts.text()).toBe("Alertes1");
    // Sous 360 px, l’enveloppe remplace le mot, gardé pour le lecteur d’écran (Kevin, 14.12, point 7).
    expect(alerts.attributes("aria-current")).toBe("page");
    expect(tabs.some((t) => t.attributes("aria-current") === "page")).toBe(false);
    expect(tabs[1]!.attributes("href")).toBe("/candidatures/suivi?mois=2026-09");
    expect(wrapper.find("[data-test=child]").exists()).toBe(true);

    await tabs[0]!.trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.name).toBe("offers");
    expect(wrapper.find("[data-test=jobs-tab-offres]").attributes("aria-current")).toBe("page");
    expect(wrapper.find("[data-test=jobs-alerts]").attributes("aria-current")).toBeUndefined();
    expect(GET).toHaveBeenCalledTimes(6); // pastilles et recherches suivies relues au changement de vue
  });

  it("ordinateur : « Mes alertes e-mail » sans « N recherches suivies » (audit du 14.12, n° 8 ; décision du 8.12)", async () => {
    const cell = (status: string, created: string | null) => ({ status, created_at: created, received_at: status === "received" ? "2026-11-19T08:00:00Z" : null });
    const searches = [{ active: true, cells: [cell("received", "2026-11-10T08:00:00Z")] }];
    GET.mockImplementation((path: string) => Promise.resolve({ data: path === "/api/alert-searches" ? { searches } : {} }));
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("1024px"), addEventListener() {}, removeEventListener() {} }));
    const { wrapper } = await mountJobs("/candidatures/offres");
    expect(wrapper.find(".jobs-actions [data-test=jobs-alerts]").text()).toBe("Mes alertes e-mail");
    expect(wrapper.find("[data-test=jobs-alerts-count]").exists()).toBe(false);
    expect(wrapper.find(".jobs-actions").text()).not.toContain("suivie");
  });

  it("l’en-tête suit la largeur de l’onglet : Offres à 1 280 px, les autres à 1 020 (1.6.29)", async () => {
    GET.mockResolvedValue({ data: {} });
    const { wrapper, router } = await mountJobs("/candidatures/offres");
    expect(wrapper.find(".jobs-head").classes()).toContain("wide");
    await router.push("/candidatures/suivi");
    await flushPromises();
    expect(wrapper.find(".jobs-head").classes()).not.toContain("wide");
  });

  it("maquette du 14 novembre (§6) : sur Rendez-vous, « + Ajouter » de l’en-tête ouvre « Nouveau rendez-vous » ; ailleurs, l’ajout d’une offre", async () => {
    GET.mockResolvedValue({ data: undefined });
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("1024px"), addEventListener() {}, removeEventListener() {} }));
    const { wrapper, router } = await mountJobs("/candidatures/rendez-vous-orp");
    const add = wrapper.get("[data-test=manual-open]");
    expect(add.attributes("aria-haspopup")).toBe("dialog");
    await add.trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe("/candidatures/rendez-vous-orp?ajouter=1");
    await router.push("/candidatures/suivi");
    await flushPromises();
    expect(wrapper.get("[data-test=manual-open]").attributes("aria-haspopup")).toBeUndefined();
    await wrapper.get("[data-test=manual-open]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe("/candidatures/offres?ajouter=1");
    vi.unstubAllGlobals();
  });
});
