import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createMemoryHistory, createRouter } from "vue-router";

import AccountView from "../views/AccountView.vue";
import ProfilesPanel from "./ProfilesPanel.vue";

const GET = vi.fn();
const POST = vi.fn();
const PATCH = vi.fn();
const DELETE = vi.fn();
vi.mock("../api/client", () => ({
  PROFILE_KEY: "jobbot-profile",
  api: {
    GET: (...a: unknown[]) => GET(...a),
    POST: (...a: unknown[]) => POST(...a),
    PATCH: (...a: unknown[]) => PATCH(...a),
    DELETE: (...a: unknown[]) => DELETE(...a),
    use: vi.fn(),
  },
}));
afterEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
});

const main = { id: 1, name: "Profil principal", occupation: null, is_main: true, domain_keywords: ["DevOps"] };
const nurse = { id: 2, name: "Infirmière", occupation: "infirmière", is_main: false, domain_keywords: ["soins"] };

describe("ProfilesPanel", () => {
  it("« Supprimer » demande sur place, « Garder » remet la ligne, puis supprime avec un toast (paquet du 18.12)", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/profiles/keywords" ? { keywords: [], available: false } : { current_id: 1, items: [main, nurse] } }),
    );
    const wrapper = mount(ProfilesPanel);
    await flushPromises();
    await wrapper.findAll("[data-test=profile-more]")[1]!.trigger("click");
    await wrapper.find("[data-test=profile-delete]").trigger("click");
    const confirm = wrapper.find("[data-test=inline-confirm]");
    expect(confirm.find(".inline-confirm-question").text()).toBe("Supprimer le profil « Infirmière » ?");
    expect(confirm.find(".inline-confirm-detail").text()).toBe("Les offres déjà notées gardent leur note.");
    expect(wrapper.findAll("[data-test=profile]")).toHaveLength(1);
    await wrapper.find("[data-test=inline-confirm-no]").trigger("click");
    expect(wrapper.findAll("[data-test=profile]")).toHaveLength(2);
    expect(DELETE).not.toHaveBeenCalled();

    DELETE.mockResolvedValueOnce({ data: undefined });
    await wrapper.findAll("[data-test=profile-more]")[1]!.trigger("click");
    await wrapper.find("[data-test=profile-delete]").trigger("click");
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(wrapper.find(".setting-row-message").text()).toBe("Suppression impossible : réessaie dans un instant.");
    expect(wrapper.find("[data-test=toast]").exists()).toBe(false);

    DELETE.mockResolvedValueOnce({ data: { current_id: 1, items: [main] } });
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalledWith("/api/profiles/{profile_id}", { params: { path: { profile_id: 2 } } });
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(false);
    expect(wrapper.findAll("[data-test=profile]")).toHaveLength(1);
    expect(wrapper.find("[data-test=toast]").text()).toContain("Profil « Infirmière » supprimé");
  });

  it("création d’un profil d’essai avec domaine, langues et pays", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/profiles/keywords" ? { keywords: [], available: false } : { current_id: 1, items: [main] } }),
    );
    POST.mockResolvedValue({ data: { current_id: 1, items: [main, nurse] } });
    const wrapper = mount(ProfilesPanel);
    await flushPromises();
    await wrapper.find("[data-test=add-profile-open]").trigger("click");
    await wrapper.find("[data-test=profile-name]").setValue(" Infirmière ");
    await wrapper.find("[data-test=profile-keywords]").setValue("soins, infirmière ,");
    await wrapper.find("[data-test=add-profile]").trigger("submit");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/profiles", {
      body: { name: "Infirmière", occupation: null, domain_keywords: ["soins", "infirmière"], languages: ["fr"], countries: ["CH"] },
    });
    expect(wrapper.findAll("[data-test=profile]")).toHaveLength(2);
    // « Supprimer » dans le « ⋯ » de chaque profil, sauf le principal (docs/74).
    const menus = wrapper.findAll("[data-test=profile-more]");
    for (const menu of menus) await menu.trigger("click");
    expect(wrapper.findAll("[data-test=profile-delete]")).toHaveLength(1);
    expect(wrapper.find("[data-test=propose-keywords]").exists()).toBe(false);
  });

  it("sans nom : l’erreur sous le champ, pas de création ; Annuler referme", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/profiles/keywords" ? { keywords: [], available: false } : { current_id: 1, items: [main] } }),
    );
    const wrapper = mount(ProfilesPanel, { attachTo: document.body });
    await flushPromises();
    await wrapper.find("[data-test=add-profile-open]").trigger("click");
    const occupation = wrapper.find("[data-test=profile-occupation]");
    expect(wrapper.find(`label[for="${occupation.attributes("id")}"]`).text()).toBe("Métier (facultatif)");
    await wrapper.find("[data-test=add-profile]").trigger("submit");
    await flushPromises();
    expect(POST).not.toHaveBeenCalled();
    expect(wrapper.find("[data-test=field-error]").text()).toBe("Indique le nom du profil.");
    expect(document.activeElement).toBe(wrapper.find("[data-test=profile-name]").element);
    expect(wrapper.find("[data-test=save-profile]").classes()).toContain("primary");
    await wrapper.find("[data-test=cancel-profile]").trigger("click");
    expect(wrapper.find("[data-test=add-profile]").exists()).toBe(false);
    wrapper.unmount();
  });

  it("le modèle des Réglages (1.6.67) : une carte, une ligne par profil, l’action à droite", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/profiles/keywords" ? { keywords: [], available: false } : { current_id: 1, items: [main, nurse] } }),
    );
    const wrapper = mount(ProfilesPanel);
    await flushPromises();
    const card = wrapper.find("[data-test=profiles-panel]");
    expect(card.classes()).toContain("setting-card");
    expect(wrapper.find("fieldset").exists()).toBe(false);
    // En-tête, deux profils, « Un autre profil ».
    const titles = card.findAll(".setting-row-title").map((t) => t.text());
    expect(titles).toEqual(["Profils d’essai", "Profil principal (principal)", "Infirmière", "Un autre profil"]);
    expect(card.findAll("[data-test=setting-row]")).toHaveLength(2);
    const [first, second] = card.findAll("[data-test=profile]");
    expect(second!.find(".setting-row-description").text()).toBe("infirmière · soins");
    // Le profil utilisé le dit en mots (WCAG 1.4.1) ; les autres ont « Utiliser » et « ⋯ » à droite.
    expect(first!.find(".setting-row-control").text()).toContain("Utilisé");
    expect(second!.find(".setting-row-control [data-test=profile-use]").exists()).toBe(true);
    expect(second!.find(".setting-row-control [data-test=profile-more]").exists()).toBe(true);
    expect(card.find(".setting-row-control [data-test=add-profile-open]").exists()).toBe(true);
  });

  it("mots-clés proposés par l’IA à partir du métier", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/profiles/keywords" ? { keywords: [], available: true } : { current_id: 1, items: [main] } }),
    );
    POST.mockResolvedValue({ data: { keywords: ["infirmière", "EMS"], available: true } });
    const wrapper = mount(ProfilesPanel);
    await flushPromises();
    await wrapper.find("[data-test=add-profile-open]").trigger("click");
    // Bouton actif (docs/29 §3) : sans métier, il explique au clic.
    await wrapper.find("[data-test=propose-keywords]").trigger("click");
    expect(wrapper.text()).toContain("Indique d’abord le métier");
    await wrapper.find("[data-test=profile-occupation]").setValue("infirmière");
    await wrapper.find("[data-test=propose-keywords]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/profiles/keywords", { body: { occupation: "infirmière" } });
    expect((wrapper.find("[data-test=profile-keywords]").element as HTMLInputElement).value).toBe("infirmière, EMS");
  });

  it("page Compte : profil affiché retenu, rechargement", async () => {
    GET.mockImplementation((path: string) => Promise.resolve({ data: path === "/api/profiles" ? { current_id: 1, items: [main, nurse] } : null }));
    const reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, reload });
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/:any(.*)*", component: { template: "<div />" } }] });
    const wrapper = mount(AccountView, { global: { plugins: [router] } });
    await flushPromises();
    // Le choix du profil affiché a quitté le menu du compte pour la page Compte (C2, 2026-11-05).
    await wrapper.find("[data-test=profile-switcher]").setValue("2");
    expect(localStorage.getItem("jobbot-profile")).toBe("2");
    expect(reload).toHaveBeenCalled();
    await wrapper.find("[data-test=profile-switcher]").setValue("1");
    expect(localStorage.getItem("jobbot-profile")).toBeNull();
    vi.unstubAllGlobals();
  });

  it("renommer sur place, sans fenêtre du navigateur (docs/108, 0.77.1)", async () => {
    GET.mockResolvedValue({ data: { current_id: 1, items: [main, nurse] } });
    PATCH.mockResolvedValue({ data: { current_id: 1, items: [main, { ...nurse, name: "Soins" }] } });
    const wrapper = mount(ProfilesPanel, { attachTo: document.body });
    await flushPromises();
    await wrapper.findAll("[data-test=profile-more]")[1]!.trigger("click");
    await wrapper.find("[data-test=profile-rename]").trigger("click");
    await flushPromises();
    const input = wrapper.find("[data-test=profile-rename-input]");
    expect((input.element as HTMLInputElement).value).toBe("Infirmière");
    // Échap sort sans rien changer.
    await wrapper.find("[data-test=profile-rename-form]").trigger("keydown", { key: "Escape" });
    expect(wrapper.find("[data-test=profile-rename-form]").exists()).toBe(false);
    await wrapper.findAll("[data-test=profile-more]")[1]!.trigger("click");
    await wrapper.find("[data-test=profile-rename]").trigger("click");
    await flushPromises();
    await wrapper.find("[data-test=profile-rename-input]").setValue(" Soins ");
    await wrapper.find("[data-test=profile-rename-form]").trigger("submit");
    await flushPromises();
    // Pas de bouton « Enregistrer » (1.6.67) : Entrée enregistre ; le champ quitté ensuite ne renvoie rien.
    expect(PATCH).toHaveBeenCalledTimes(1);
    expect(PATCH).toHaveBeenCalledWith("/api/profiles/{profile_id}", { params: { path: { profile_id: 2 } }, body: { name: "Soins" } });
    expect(wrapper.text()).toContain("Soins");
    // Quitter le champ enregistre aussi.
    PATCH.mockResolvedValue({ data: { current_id: 1, items: [main, { ...nurse, name: "Soins à domicile" }] } });
    await wrapper.findAll("[data-test=profile-more]")[1]!.trigger("click");
    await wrapper.find("[data-test=profile-rename]").trigger("click");
    await flushPromises();
    await wrapper.find("[data-test=profile-rename-input]").setValue("Soins à domicile");
    await wrapper.find("[data-test=profile-rename-input]").trigger("blur");
    await flushPromises();
    expect(PATCH).toHaveBeenLastCalledWith("/api/profiles/{profile_id}", { params: { path: { profile_id: 2 } }, body: { name: "Soins à domicile" } });
    expect(wrapper.find("[data-test=profile-rename-form]").exists()).toBe(false);
    wrapper.unmount();
  });
});
