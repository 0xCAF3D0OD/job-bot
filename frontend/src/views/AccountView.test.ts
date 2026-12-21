import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

import { forgetProfileImage } from "../composables/useProfileImage";
import AccountView from "./AccountView.vue";

const GET = vi.fn();
vi.mock("../api/client", () => ({ api: { GET: (...a: unknown[]) => GET(...a) } }));
const me = ref<Record<string, unknown>>({ username: "kevin", auth_enabled: true, demo: false, is_owner: false });
const logout = vi.fn();
vi.mock("../composables/useAuth", () => ({ useAuth: () => ({ me, logout }) }));
const collectNow = vi.fn();
const running = ref(false);
const collectMessage = ref("");
vi.mock("../composables/useCollect", () => ({ useCollect: () => ({ running, message: collectMessage, collectNow }) }));
const phone = ref(true);
vi.mock("../composables/usePhone", () => ({ usePhone: () => ({ phone }) }));
vi.mock("../composables/usePlan", () => ({ usePlan: () => ({ plan: ref({ plan: "essentiel" }) }) }));
vi.mock("../composables/useProfiles", () => ({
  useProfiles: () => ({ list: ref(null), current: ref(null), load: vi.fn(), choose: vi.fn() }),
}));

const DATA: Record<string, unknown> = {
  "/api/identity": { name: "Kevin Di Nocera", email: "kevin@example.ch" },
  "/api/documents": [{ id: 1, kind: null }, { id: 2, kind: "certificate" }, { id: 3, kind: null }],
  "/api/privacy": { contact: "Kevin, aide@example.ch" },
  "/api/trainings/in-progress": { in_progress: 2 },
  // Audit du 14.12, n° 40 : les lettres et les CV adaptés préparés s'ajoutent aux CV déposés.
  "/api/account/data": { letters: 3, adapted_cvs: 1 },
};

async function mountPage() {
  GET.mockImplementation((path: string) => Promise.resolve({ data: DATA[path] ?? null }));
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/actualites", name: "news", component: { template: "<div />" } }, { path: "/:any(.*)*", component: { template: "<div />" } }] });
  await router.push("/compte");
  const wrapper = mount(AccountView, { global: { plugins: [router] } });
  await flushPromises();
  return wrapper;
}
const href = (wrapper: Awaited<ReturnType<typeof mountPage>>, test: string) =>
  wrapper.get(`[data-test=${test}] a, a[data-test=${test}]`).attributes("href");

afterEach(() => {
  vi.resetAllMocks();
  running.value = false;
  collectMessage.value = "";
  me.value = { username: "kevin", auth_enabled: true, demo: false, is_owner: false };
});

describe("AccountView (maquette Compte, étape 10a ; blocs du lot 18, §10.4)", () => {
  it("« Se déconnecter », dernière ligne en rouge, sans l’adresse, qui est dans la zone sombre ; pas sans connexion (paquet du 18.12)", async () => {
    const wrapper = await mountPage();
    const button = wrapper.get("[data-test=logout]");
    expect(button.text()).toBe("Se déconnecter");
    expect(button.find("[data-test=logout-email]").exists()).toBe(false);
    expect(button.classes()).toContain("account-logout-row");
    expect(button.element.closest(".account-logout-group")).not.toBeNull();
    expect(wrapper.get("[data-test=account-hero] [data-test=account-email]").text()).toBe("kevin@example.ch");
    await button.trigger("click");
    await flushPromises();
    expect(logout).toHaveBeenCalledTimes(1);
    me.value = { ...me.value, auth_enabled: false };
    await wrapper.vm.$nextTick();
    expect(wrapper.find("[data-test=logout]").exists()).toBe(false);
  });

  it("sur ordinateur, « Se déconnecter » reste le lien rouge sous les blocs (MODIFICATIONS_9 ordinateur, §4)", async () => {
    phone.value = false;
    const wrapper = await mountPage();
    const button = wrapper.get("[data-test=logout]");
    expect(button.text()).toBe("Se déconnecter");
    expect(button.classes()).toContain("account-logout");
    phone.value = true;
  });

  it("un groupe par rubrique (PR 8 du 9 novembre ; paquet du 18.12)", async () => {
    const wrapper = await mountPage();
    const groups = wrapper.findAll(".account-group");
    // Mon parcours, Préférences, Recherche et outils, Confidentialité et aide ; « Se déconnecter » à part.
    expect(groups).toHaveLength(4);
    expect(groups[0]!.findAll(".account-line").map((r) => r.find(".account-line-title").text().replace(/,$/, ""))).toEqual(["Tes droits", "Formations", "CV et lettres"]);
  });

  it("sur ordinateur, la carte du profil reste et la zone sombre n’y est pas (paquet du 18.12 : téléphone seulement)", async () => {
    phone.value = false;
    const wrapper = await mountPage();
    expect(wrapper.find("[data-test=account-hero]").exists()).toBe(false);
    const card = wrapper.get("[data-test=account-profile-card]");
    expect(card.classes()).toContain("account-profile");
    expect(card.get("[data-test=account-image] [data-test=profile-image]").text()).toBe("KD");
    expect(card.text()).toContain("Kevin Di Nocera");
    expect(card.get(".account-line-chevron").attributes("aria-hidden")).toBe("true");
    phone.value = true;
  });

  it("la zone sombre du téléphone, puis les quatre groupes et leurs liens", async () => {
    const wrapper = await mountPage();
    // Paquet du 18.12 : le titre, l'image (initiales), le nom, l'adresse, et la pastille « Mon profil et mon CV ».
    const hero = wrapper.get("[data-test=account-hero]");
    expect(hero.get("h1").text()).toBe("Compte");
    expect(hero.get("[data-test=account-image] [data-test=profile-image]").text()).toBe("KD");
    expect(hero.text()).toContain("Kevin Di Nocera");
    expect(wrapper.find(".account-profile").exists()).toBe(false);
    const card = hero.get("[data-test=account-profile-card]");
    expect(card.attributes("href")).toBe("/profil");
    expect(card.text()).toBe("Mon profil et mon CV");
    expect(wrapper.findAll(".account-block .account-cap").map((t) => t.text())).toEqual([
      "Mon parcours",
      "Préférences",
      "Recherche et outils",
      "Confidentialité et aide",
    ]);
    expect(href(wrapper, "account-trainings")).toBe("/bilan/formations");
    // « CV et lettres » compte les CV déposés, pas les certificats (C5), plus les lettres et CV adaptés préparés.
    expect(href(wrapper, "account-cv")).toBe("/profil?onglet=parcours");
    // §51 : la valeur utile à droite, en gris, avant le chevron.
    expect(wrapper.get("[data-test=account-cv] .account-line-value").text()).toBe("6");
    // §49 : un chevron décoratif sur chaque ligne ; la pastille du profil aussi.
    expect(card.get(".icon").attributes("aria-hidden")).toBe("true");
    expect(wrapper.get("[data-test=account-trainings] .account-line-chevron").attributes("aria-hidden")).toBe("true");
    expect(href(wrapper, "account-criteria")).toBe("/profil");
    expect(href(wrapper, "account-notifications")).toBe("/reglages?rubrique=notifications");
    expect(wrapper.get("[data-test=account-appearance]").text()).toContain("Auto");
    expect(href(wrapper, "account-ai-data")).toBe("/tes-donnees#ia");
    expect(wrapper.get("[data-test=account-ai-data]").text()).toBe("L’IA et tes données");
    expect(wrapper.get("[data-test=account-help] .account-line-title").text()).toBe("Aide");
    expect(href(wrapper, "account-help")).toBe("mailto:aide@example.ch");
    // Une icône décorative avant le texte de chaque ligne, sauf le profil ; une couleur par section (§51).
    const icons = (test: string) => wrapper.get(`[data-test=${test}] .account-line-icon`);
    expect(icons("account-trainings").classes()).toContain("violet");
    expect(icons("account-cv").classes()).toContain("blue");
    expect(icons("account-criteria").classes()).toContain("green");
    expect(icons("account-notifications").classes()).toContain("peach");
    expect(icons("account-trainings").attributes("data-icon")).toBe("graduation");
    expect(icons("account-data").attributes("data-icon")).toBe("database");
    expect(icons("account-ai-data").attributes("data-icon")).toBe("shield");
    expect(icons("account-help").attributes("data-icon")).toBe("help");
    expect(icons("account-orp").attributes("aria-hidden")).toBe("true");
    // Recherche et outils, en couleur sur téléphone (planche du 18.12).
    expect(icons("account-orp").classes()).toContain("green");
    expect(icons("account-rhythm").classes()).toContain("peach");
    // « Alertes e-mail », entre l'objectif ORP et le rythme (paquet listes-80 du 18.12).
    expect(href(wrapper, "account-alerts")).toBe("/candidatures/alertes");
    expect(icons("account-alerts").classes()).toContain("blue");
    expect(icons("account-alerts").attributes("data-icon")).toBe("mail");
    expect(icons("account-ai").classes()).toContain("peach");
    expect(icons("account-ai").attributes("data-icon")).toBe("spark");
    // L'administration et l'état du service, à l'exploitant seulement.
    expect(wrapper.find("[data-test=account-admin]").exists()).toBe(false);
    expect(wrapper.find("[data-test=account-diagnostic]").exists()).toBe(false);
    await wrapper.get("button[data-test=account-collect]").trigger("click");
    expect(collectNow).toHaveBeenCalled();
  });

  it("l’image choisie dans Profil s’affiche sur la ligne (§51 : sans pastille crayon)", async () => {
    forgetProfileImage();
    DATA["/api/profile-image"] = { avatar: 3 };
    const wrapper = await mountPage();
    const image = wrapper.get("[data-test=account-hero] [data-test=account-image]");
    expect(image.get("img").attributes("src")).toContain("avatar-3");
    expect(image.find(".account-image-badge").exists()).toBe(false);
    expect(wrapper.findComponent({ name: "AvatarPicker" }).exists()).toBe(false);
    delete DATA["/api/profile-image"];
    forgetProfileImage();
    wrapper.unmount();
  });

  it("sans nom ni contact : « Ton profil », pas de ligne « Aide » ; la démo ne collecte pas", async () => {
    DATA["/api/identity"] = { name: "" };
    DATA["/api/privacy"] = { contact: null };
    me.value = { username: "demo", auth_enabled: false, demo: true };
    const wrapper = await mountPage();
    expect(wrapper.get("[data-test=account-hero]").text()).toContain("Ton profil");
    expect(wrapper.find("[data-test=account-image] [data-test=profile-image]").exists()).toBe(true);
    expect(wrapper.find("[data-test=account-help]").exists()).toBe(false);
    expect(wrapper.find("[data-test=account-collect]").exists()).toBe(false);
  });
});

describe("Collecter maintenant (reprise de la 502)", () => {
  it("pendant la collecte : la ligne est aria-disabled et aria-busy, le clic ne relance rien, l’état est annoncé", async () => {
    const wrapper = await mountPage();
    const button = () => wrapper.get("button[data-test=account-collect]");
    const status = wrapper.get("[data-test=account-collect-status]");
    expect(status.attributes("role")).toBe("status");
    expect(button().attributes("aria-disabled")).toBeUndefined();
    running.value = true;
    await flushPromises();
    expect(button().attributes("aria-disabled")).toBe("true");
    expect(button().attributes("aria-busy")).toBe("true");
    expect(status.text()).toBe("Relève en cours…");
    await button().trigger("click");
    expect(collectNow).not.toHaveBeenCalled();
    running.value = false;
    collectMessage.value = "Collecte lancée. Le journal se met à jour d’ici une minute.";
    await flushPromises();
    expect(button().attributes("aria-busy")).toBeUndefined();
    expect(status.text()).toBe("Collecte lancée. Le journal se met à jour d’ici une minute.");
  });
  it("« Formations · 2 en cours » ; à 0 ou si l’appel échoue, la ligne seule (Kevin, 17.11)", async () => {
    const wrapper = await mountPage();
    expect(wrapper.get("[data-test=account-trainings]").text()).toBe("Formations,2 en cours"); // lu « Formations, 2 en cours » : la virgule est collée au titre (N17).
    DATA["/api/trainings/in-progress"] = { in_progress: 0 };
    expect((await mountPage()).get("[data-test=account-trainings]").text()).toBe("Formations");
    delete DATA["/api/trainings/in-progress"];
    GET.mockImplementation((path: string) =>
      path === "/api/trainings/in-progress" ? Promise.reject(new Error("réseau")) : Promise.resolve({ data: DATA[path] ?? null }),
    );
    const failed = mount(AccountView, { global: { plugins: [createRouter({ history: createMemoryHistory(), routes: [{ path: "/:any(.*)*", component: { template: "<div />" } }] })] } });
    await flushPromises();
    expect(failed.get("[data-test=account-trainings]").text()).toBe("Formations");
    DATA["/api/trainings/in-progress"] = { in_progress: 2 };
  });
});
