import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

import CompteSelonEcran from "../views/CompteSelonEcran.vue";

// La page Compte du téléphone (planches Compte et CompteDefilee du 22.12) : quatre cartes à entête, sans repli,
// mêmes lignes, mêmes liens et mêmes data-test que la page d'avant.
const GET = vi.fn();
vi.mock("../api/client", () => ({ api: { GET: (...a: unknown[]) => GET(...a) } }));
const me = ref<Record<string, unknown>>({ username: "camille", auth_enabled: true, demo: false, is_owner: false });
const logout = vi.fn();
vi.mock("../composables/useAuth", () => ({ useAuth: () => ({ me, logout }) }));
const collectNow = vi.fn();
const running = ref(false);
vi.mock("../composables/useCollect", () => ({ useCollect: () => ({ running, message: ref(""), collectNow }) }));
const phone = ref(true);
vi.mock("../composables/usePhone", () => ({ PHONE_QUERY: "", usePhone: () => ({ phone }), useNarrow: () => ({ phone }) }));
vi.mock("../composables/usePlan", () => ({ usePlan: () => ({ plan: ref({ plan: "essentiel" }) }) }));
vi.mock("../composables/useProfiles", () => ({
  useProfiles: () => ({ list: ref(null), current: ref(null), load: vi.fn(), choose: vi.fn() }),
}));

const DATA: Record<string, unknown> = {
  "/api/identity": { name: "Camille Exemple", email: "camille.exemple@exemple.ch" },
  "/api/documents": [{ id: 1, kind: null }, { id: 2, kind: null }],
  "/api/privacy": { contact: "Camille, aide@exemple.ch" },
  "/api/trainings/in-progress": { in_progress: 2 },
  "/api/account/data": { letters: 8, adapted_cvs: 2 },
};

async function monter() {
  GET.mockImplementation((path: string) => Promise.resolve({ data: DATA[path] ?? null }));
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/actualites", name: "news", component: { template: "<div />" } }, { path: "/:any(.*)*", component: { template: "<div />" } }] });
  await router.push("/compte");
  const wrapper = mount(CompteSelonEcran, { global: { plugins: [router] }, attachTo: document.body });
  await flushPromises();
  await vi.dynamicImportSettled();
  await flushPromises();
  return { wrapper, router };
}

afterEach(() => {
  vi.resetAllMocks();
  running.value = false;
  phone.value = true;
  me.value = { username: "camille", auth_enabled: true, demo: false, is_owner: false };
  document.body.innerHTML = "";
});

describe("Compte au téléphone (cartes à entête, 22.12)", () => {
  it("quatre cartes dans l'ordre de la planche, sans repli", async () => {
    const { wrapper } = await monter();
    const titres = wrapper.findAll(".ui-groupe h2").map((h) => h.text());
    expect(titres).toEqual(["Ton parcours", "Préférences", "Recherche et outils", "Confidentialité et aide"]);
    expect(wrapper.find(".ui-groupe button[aria-expanded]").exists()).toBe(false);
  });

  it("la zone bleue : initiales, nom, « Ton profil et ton CV », vers le Profil", async () => {
    const { wrapper } = await monter();
    const haut = wrapper.get("[data-test=account-hero]");
    expect(haut.text()).toContain("Camille Exemple");
    expect(haut.text()).toContain("Ton profil et ton CV");
    expect(haut.get("a").attributes("href")).toBe("/profil");
  });

  it("les valeurs à droite : droits, formations, CV et lettres (2 CV + 8 lettres + 2 adaptés)", async () => {
    const { wrapper } = await monter();
    expect(wrapper.get("[data-test=account-trainings]").text()).toContain("2 en cours");
    expect(wrapper.get("[data-test=account-cv]").text()).toContain("12");
    expect(wrapper.get("[data-test=account-alerts]").attributes("href")).toBe("/candidatures/alertes");
  });

  it("« Collecter maintenant » est une action sans chevron ; pas en démo", async () => {
    const { wrapper } = await monter();
    const ligne = wrapper.get("[data-test=account-collect]");
    expect(ligne.find(".ui-ligne-chevron").exists()).toBe(false);
    await ligne.trigger("click");
    expect(collectNow).toHaveBeenCalledTimes(1);
    me.value = { ...me.value, demo: true };
    await flushPromises();
    expect(wrapper.find("[data-test=account-collect]").exists()).toBe(false);
  });

  it("« Se déconnecter » en dernière ligne, sans chevron ; absent sans comptes", async () => {
    const { wrapper } = await monter();
    const bouton = wrapper.get("[data-test=logout]");
    expect(bouton.text()).toBe("Se déconnecter");
    expect(bouton.find(".ui-ligne-chevron").exists()).toBe(false);
    await bouton.trigger("click");
    await flushPromises();
    expect(logout).toHaveBeenCalledTimes(1);
    me.value = { ...me.value, auth_enabled: false };
    await flushPromises();
    expect(wrapper.find("[data-test=logout]").exists()).toBe(false);
    expect(wrapper.find("[data-test=account-connections]").exists()).toBe(false);
  });

  it("Aide écrit à l'exploitant", async () => {
    const { wrapper } = await monter();
    expect(wrapper.get("[data-test=account-help]").attributes("href")).toBe("mailto:aide@exemple.ch");
  });

  it("sur ordinateur, la page d'avant", async () => {
    phone.value = false;
    const { wrapper } = await monter();
    expect(wrapper.find(".p-compte").exists()).toBe(false);
    expect(wrapper.find("[data-test=logout]").exists()).toBe(true);
  });
});
