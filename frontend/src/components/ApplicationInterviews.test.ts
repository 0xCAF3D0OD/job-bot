// « Ajouter un autre entretien » (Kevin, 19.11 et 30.11) : toujours dans le ⋯ ; sur téléphone, le contenu du panneau
// d'ordinateur dans une feuille îlot.
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

const desktop = ref(false);
vi.mock("../composables/usePhone", () => ({
  PHONE_QUERY: "",
  usePhone: (query?: string) => ({ phone: query === "(min-width: 1024px)" ? desktop : ref(!desktop.value) }),
}));
vi.mock("../composables/useAssistant", () => ({ useAssistant: () => ({ available: ref(false) }) }));
const POST = vi.fn();
vi.mock("../api/client", () => ({ api: { POST: (...a: unknown[]) => POST(...a) } }));

import type { Application } from "../api/client";
import AjouterEntretienPanel from "./AjouterEntretienPanel.vue";
import ApplicationInterviews from "./ApplicationInterviews.vue";

afterEach(() => POST.mockReset());

// Un entretien passé sans point fait : « Ajouter un autre entretien » reste proposé.
const application = {
  id: 7,
  company: "Alpstack",
  job_title: "DevOps Engineer",
  status: "entretien",
  interview_at: "2026-11-12T13:00:00Z",
  interviews: [],
  planned: [],
} as unknown as Application;

async function mountIt() {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/:p(.*)*", component: { template: "<div />" } }] });
  await router.push("/candidatures");
  const wrapper = mount(ApplicationInterviews, { props: { application }, global: { plugins: [router] }, attachTo: document.body });
  return { wrapper, router };
}

describe("ApplicationInterviews : ajouter un autre entretien", () => {
  it("téléphone : le ⋯ ouvre la feuille avec le contenu du panneau ; ajouté, la liste est relue", async () => {
    desktop.value = false;
    const { wrapper } = await mountIt();
    // Une seule action : MoreMenu la montre en lien direct, sans ⋯.
    await wrapper.get("[data-test=interview-add]").trigger("click");
    await flushPromises();
    const panel = wrapper.findComponent(AjouterEntretienPanel);
    expect(panel.exists()).toBe(true);
    expect(panel.props("sheet")).toBe(true);
    // Le titre et le poste sont ceux de la feuille.
    expect(panel.find(".rdv-open-head").exists()).toBe(false);
    panel.vm.$emit("added");
    await flushPromises();
    expect(wrapper.emitted("changed")).toHaveLength(1);
    expect(wrapper.findComponent(AjouterEntretienPanel).exists()).toBe(false);
    wrapper.unmount();
  });

  it("ordinateur : le ⋯ ouvre le panneau de Rendez-vous", async () => {
    desktop.value = true;
    const { wrapper, router } = await mountIt();
    // Une seule action : MoreMenu la montre en lien direct, sans ⋯.
    await wrapper.get("[data-test=interview-add]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe("/candidatures/rendez-vous-orp?rdv=ajouter-7");
    wrapper.unmount();
  });
});
