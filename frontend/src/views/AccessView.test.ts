import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import AccessView from "./AccessView.vue";

const GET = vi.fn();
const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), POST: (...a: unknown[]) => POST(...a) },
}));
afterEach(() => vi.resetAllMocks());

async function mountAccess() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/acces/:token", component: AccessView },
      { path: "/:any(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push("/acces/jba_lien");
  const wrapper = mount(AccessView, { global: { plugins: [router] } });
  await flushPromises();
  return { wrapper, router };
}

describe("lien d’invitation (docs/65 §2, planche Acces du 1.12.2026)", () => {
  function invite() {
    GET.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/auth/me"
          ? { data: { authenticated: true, username: "camille", setup_needed: false, auth_enabled: true, is_owner: false } }
          : { data: { kind: "invite", username: null, expires_at: "2026-12-08T10:00:00Z" } },
      ),
    );
  }

  it("identifiant, un seul mot de passe avec compteur ; « Créer mon compte » à 15 caractères, puis la plateforme", async () => {
    invite();
    POST.mockResolvedValue({ response: { ok: true } });
    const { wrapper, router } = await mountAccess();
    expect(wrapper.find("h1").text()).toBe("Ton compte jobA1");
    expect(wrapper.text()).toContain("Choisis un identifiant et un mot de passe.");
    expect(wrapper.find("[data-test=access-until]").text()).toMatch(/^Lien valable jusqu’au \d+ décembre$/);
    expect(wrapper.find("[data-test=access-privacy]").text()).toContain("Ce que jobA1 garde sur toi");
    expect(wrapper.text()).not.toContain("Encore une fois");
    expect(wrapper.findAll("input[type=password]")).toHaveLength(1);
    const submit = wrapper.find("[data-test=access-submit]");
    expect(wrapper.find("[data-test=access-count]").text()).toBe("0 sur 15");
    expect(submit.attributes("disabled")).toBeDefined();
    await wrapper.find("[data-test=access-username]").setValue(" camille ");
    await wrapper.find("[data-test=access-password]").setValue("un-mot-de-passe-solide");
    expect(submit.attributes("disabled")).toBeUndefined();
    await wrapper.find("[data-test=access-toggle]").trigger("click");
    expect(wrapper.find("[data-test=access-password]").attributes("type")).toBe("text");
    await wrapper.find("[data-test=access-form]").trigger("submit");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/auth/links/{token}", {
      params: { path: { token: "jba_lien" } },
      body: { username: "camille", password: "un-mot-de-passe-solide" },
    });
    expect(router.currentRoute.value.fullPath).toBe("/aujourdhui");
  });

  it("mot de passe déjà fuité : le champ en rouge et l’alerte de la planche MotDePasseNouveauFuite", async () => {
    invite();
    POST.mockResolvedValue({
      response: { ok: false, status: 422 },
      error: { detail: "mot_de_passe_compromis" },
    });
    const { wrapper } = await mountAccess();
    await wrapper.find("[data-test=access-username]").setValue("camille");
    await wrapper.find("[data-test=access-password]").setValue("motdepasse12345");
    await wrapper.find("[data-test=access-form]").trigger("submit");
    // La phrase du code vient du catalogue, chargé à la première erreur.
    await vi.waitFor(() => expect(wrapper.find("[data-test=access-error]").exists()).toBe(true));
    const alert = wrapper.find("[data-test=access-error]");
    expect(alert.attributes("role")).toBe("alert");
    expect(alert.text()).toBe("Ce mot de passe circule déjà dans des fuites connues. Choisis-en un autre.");
    expect(wrapper.find("[data-test=access-password]").attributes("aria-invalid")).toBe("true");
    expect(wrapper.find("[data-test=access-username]").attributes("aria-invalid")).toBe("false");
  });

  it("identifiant déjà pris : c’est l’identifiant qui est marqué", async () => {
    invite();
    POST.mockResolvedValue({ response: { ok: false, status: 422 }, error: { detail: "identifiant_pris" } });
    const { wrapper } = await mountAccess();
    await wrapper.find("[data-test=access-username]").setValue("kevin");
    await wrapper.find("[data-test=access-password]").setValue("un-mot-de-passe-solide");
    await wrapper.find("[data-test=access-form]").trigger("submit");
    await flushPromises();
    expect(wrapper.find("[data-test=access-username]").attributes("aria-invalid")).toBe("true");
    expect(wrapper.find("[data-test=access-password]").attributes("aria-invalid")).toBe("false");
  });

  it("lien de nouveau mot de passe : sa propre page", async () => {
    GET.mockResolvedValue({ data: { kind: "reset", username: "camille", expires_at: "2026-10-17T10:00:00Z" } });
    const { router } = await mountAccess();
    expect(router.currentRoute.value.fullPath).toBe("/nouveau-mot-de-passe/jba_lien");
  });

  it("lien expiré : le dit", async () => {
    GET.mockResolvedValue({ data: undefined, error: { detail: "lien_expire" } });
    const { wrapper } = await mountAccess();
    expect(wrapper.find("[data-test=access-problem]").text()).toContain("Ce lien a expiré");
    expect(wrapper.find("[data-test=access-form]").exists()).toBe(false);
  });
});
