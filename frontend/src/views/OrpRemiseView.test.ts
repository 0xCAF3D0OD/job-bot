// « Remettre octobre » en pile (Kevin, 02.12.2026, docs/decisions/2026-12-02-1215-remise-orp-pile.md, point 9).
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import { handedMonth } from "../orpHandover";
import OrpRemiseView from "./OrpRemiseView.vue";

const GET = vi.fn();
const PUT = vi.fn();
const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), PUT: (...a: unknown[]) => PUT(...a), POST: (...a: unknown[]) => POST(...a) },
}));
const printSheet = vi.fn();
vi.mock("../composables/usePrint", () => ({ printSheet: (...a: unknown[]) => printSheet(...a) }));

const october = {
  month: "2026-10",
  state: "a_remettre",
  due_date: "2026-11-05",
  count: 11,
  target: 13,
  rows: [],
  holder: { name: "Kevin", address: null },
  searches: [],
  changed_after_submit: false,
  submitted_at: null,
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-10T10:00:00"));
  GET.mockResolvedValue({ data: october });
  PUT.mockResolvedValue({});
  POST.mockResolvedValue({});
  handedMonth.value = null;
});
afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

async function mountView() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/bilan/remettre/:mois", component: OrpRemiseView },
      { path: "/:any(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push("/bilan/remettre/2026-10");
  const wrapper = mount(OrpRemiseView, { global: { plugins: [router] }, attachTo: document.body });
  await flushPromises();
  return { wrapper, router };
}

describe("OrpRemiseView", () => {
  it("les trois étapes : exporter, envoyer, confirmer ; la remise s’enregistre à la date d’envoi, puis le Bilan", async () => {
    const { wrapper, router } = await mountView();
    expect(GET).toHaveBeenCalledWith("/api/orp", { params: { query: { month: "2026-10" } } });
    expect(wrapper.get("h1").text()).toBe("Remettre octobre");
    expect(wrapper.get("[data-test=remise-count]").text()).toBe("1 sur 3");
    expect(wrapper.get("[data-test=remise-lead]").text()).toBe("Tes 11 recherches d’octobre, au format de l’ORP.");
    expect(wrapper.find("[data-test=remise-handle]").exists()).toBe(false);
    expect(wrapper.get("[data-test=remise-primary-1]").text()).toBe("Exporter (PDF)");

    await wrapper.get("[data-test=remise-primary-1]").trigger("click");
    await flushPromises();
    expect(printSheet).toHaveBeenCalledTimes(1);
    expect(wrapper.get("[data-test=remise-count]").text()).toBe("2 sur 3");
    expect(wrapper.get("[data-test=remise-band-1]").text()).toContain("Exporte le formulaire");
    const jobRoom = wrapper.get("[data-test=remise-job-room]");
    expect(jobRoom.attributes("href")).toBe("https://www.job-room.ch");
    expect(jobRoom.attributes("target")).toBe("_blank");
    expect(wrapper.get("[data-test=remise-primary-2]").text()).toContain("Je l’ai envoyé");

    await wrapper.get("[data-test=remise-primary-2]").trigger("click");
    expect(wrapper.get("[data-test=remise-count]").text()).toBe("3 sur 3");
    expect(wrapper.get("[data-test=remise-band-2]").text()).toContain("Envoie-le à l’ORP");
    // Aujourd’hui par défaut.
    expect(wrapper.get("[data-test=remise-date]").text()).toContain("Envoyé le 10 novembre");
    expect(wrapper.get("[data-test=remise-primary-3]").text()).toContain("Octobre est remis");
    expect(PUT).not.toHaveBeenCalled();

    await wrapper.get("[data-test=remise-primary-3]").trigger("click");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/orp/{month}/submission", { params: { path: { month: "2026-10" }, query: { sent_on: "2026-11-10" } } });
    expect(handedMonth.value).toBe("2026-10");
    expect(router.currentRoute.value.fullPath).toBe("/bilan?vue=orp&orp=2026-10");
  });

  it("« Modifier » et la poignée ramènent à l’étape ; rouvrir repart de l’étape 1", async () => {
    const { wrapper } = await mountView();
    await wrapper.get("[data-test=remise-primary-1]").trigger("click");
    await flushPromises();
    await wrapper.get("[data-test=remise-primary-2]").trigger("click");
    await wrapper.get("[data-test=remise-edit-1]").trigger("click");
    expect(wrapper.get("[data-test=remise-count]").text()).toBe("1 sur 3");
    expect(document.activeElement?.id).toBe("remise-step-title");
    await wrapper.get("[data-test=remise-primary-1]").trigger("click");
    await flushPromises();
    await wrapper.get("[data-test=remise-handle]").trigger("click");
    expect(wrapper.get("[data-test=remise-count]").text()).toBe("1 sur 3");
    wrapper.unmount();
    const again = await mountView();
    expect(again.wrapper.get("[data-test=remise-count]").text()).toBe("1 sur 3");
  });

  it("« Changer » : une date du mois remis à aujourd’hui ; hors de ces bornes, refusée", async () => {
    const { wrapper } = await mountView();
    await wrapper.get("[data-test=remise-primary-1]").trigger("click");
    await flushPromises();
    await wrapper.get("[data-test=remise-primary-2]").trigger("click");
    await wrapper.get("[data-test=remise-change]").trigger("click");
    const typed = wrapper.get("[data-test=dt-typed-date]");
    await typed.setValue("03.11.2026");
    await typed.trigger("change");
    await wrapper.get("[data-test=dt-confirm]").trigger("click");
    await flushPromises();
    expect(wrapper.get("[data-test=remise-date]").text()).toContain("Envoyé le 3 novembre");

    // Avant le 1er octobre ou après aujourd’hui : le choix de date ne la prend pas.
    for (const day of ["30.09.2026", "11.11.2026"]) {
      await wrapper.get("[data-test=remise-change]").trigger("click");
      const field = wrapper.get("[data-test=dt-typed-date]");
      await field.setValue(day);
      await field.trigger("change");
      await wrapper.get("[data-test=dt-confirm]").trigger("click");
      await flushPromises();
      if (wrapper.find("[data-test=dt-confirm]").exists()) await wrapper.get("[data-test=remise-picker] button").trigger("click");
      await flushPromises();
      expect(wrapper.get("[data-test=remise-date]").text()).not.toContain(day.startsWith("30") ? "30 septembre" : "11 novembre");
    }
    await wrapper.get("[data-test=remise-primary-3]").trigger("click");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/orp/{month}/submission", { params: { path: { month: "2026-10" }, query: { sent_on: "2026-11-03" } } });
  });

  it("refus du serveur : rien d’enregistré, on reste sur l’étape 3", async () => {
    PUT.mockResolvedValue({ error: { detail: "Choisis une date entre le 1er du mois remis et aujourd'hui." } });
    const { wrapper, router } = await mountView();
    await wrapper.get("[data-test=remise-primary-1]").trigger("click");
    await flushPromises();
    await wrapper.get("[data-test=remise-primary-2]").trigger("click");
    await wrapper.get("[data-test=remise-primary-3]").trigger("click");
    await flushPromises();
    expect(wrapper.get("[data-test=remise-error]").text()).toBe("Rien n’a été enregistré. Réessaie.");
    expect(handedMonth.value).toBeNull();
    expect(router.currentRoute.value.path).toBe("/bilan/remettre/2026-10");
  });

  it("le retour avant l’étape 3 n’enregistre rien et ramène au Bilan", async () => {
    const { wrapper, router } = await mountView();
    await wrapper.get("[data-test=remise-primary-1]").trigger("click");
    await flushPromises();
    await wrapper.get("[data-test=remise-primary-2]").trigger("click");
    await wrapper.get("[data-test=orp-remise-back]").trigger("click");
    await flushPromises();
    expect(PUT).not.toHaveBeenCalled();
    expect(handedMonth.value).toBeNull();
    expect(router.currentRoute.value.fullPath).toBe("/bilan?vue=orp&orp=2026-10");
  });
});
