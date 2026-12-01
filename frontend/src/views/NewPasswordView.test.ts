import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import NewPasswordView from "./NewPasswordView.vue";

const GET = vi.fn();
const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), POST: (...a: unknown[]) => POST(...a) },
}));
afterEach(() => vi.resetAllMocks());

const ME = { data: { authenticated: true, username: "camille", setup_needed: false, auth_enabled: true, is_owner: false } };

function link(kind: string | null) {
  GET.mockImplementation((path: string) =>
    Promise.resolve(
      path === "/api/auth/me"
        ? ME
        : kind
          ? { data: { kind, username: "camille", expires_at: "2026-12-01T12:30:00Z" } }
          : { error: { detail: "ce lien a expiré : demande-en un nouveau" }, response: { status: 410 } },
    ),
  );
}

async function mountPage() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/nouveau-mot-de-passe/:token", component: NewPasswordView },
      { path: "/:any(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push("/nouveau-mot-de-passe/jba_lien");
  const wrapper = mount(NewPasswordView, { global: { plugins: [router] }, attachTo: document.body });
  await flushPromises();
  return { wrapper, router };
}

describe("NewPasswordView (planches MotDePasseNouveau et MotDePasseExpire du 1.12.2026)", () => {
  it("compte les caractères ; « Enregistrer » ne s’active qu’à 15, puis ouvre la plateforme", async () => {
    link("forgot");
    POST.mockResolvedValue({ response: { ok: true, status: 204 } });
    const { wrapper, router } = await mountPage();
    expect(wrapper.find("h1").text()).toBe("Nouveau mot de passe");
    expect(wrapper.find("label").text()).toBe("Nouveau mot de passe");
    expect(wrapper.find("[data-test=new-password-note]").text()).toBe("Tes autres appareils seront déconnectés");
    const submit = wrapper.find("[data-test=new-password-submit]");
    await wrapper.find("[data-test=new-password]").setValue("motdepasse");
    expect(wrapper.find("[data-test=new-password-count]").text()).toBe("10 sur 15");
    expect(submit.attributes("disabled")).toBeDefined();
    await wrapper.find("[data-test=new-password-form]").trigger("submit");
    expect(POST).not.toHaveBeenCalled();
    await wrapper.find("[data-test=new-password]").setValue("un mot de passe très long");
    expect(wrapper.find("[data-test=new-password-count]").text()).toBe("15 sur 15");
    expect(submit.attributes("disabled")).toBeUndefined();
    await wrapper.find("[data-test=new-password-form]").trigger("submit");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/auth/links/{token}", {
      params: { path: { token: "jba_lien" } },
      body: { username: null, password: "un mot de passe très long" },
    });
    expect(router.currentRoute.value.fullPath).toBe("/aujourdhui");
  });

  it("lien expiré, déjà utilisé ou inconnu : « Ce lien a expiré » et un nouveau lien", async () => {
    link(null);
    const { wrapper } = await mountPage();
    expect(wrapper.find("[data-test=new-password-expired]").text()).toBe("Ce lien a expiré");
    expect(wrapper.text()).toContain("Un lien marche 30 minutes, une seule fois.");
    expect(wrapper.find("[data-test=new-password-again]").attributes("href")).toBe("/mot-de-passe-oublie");
    expect(wrapper.find("[data-test=new-password-login]").attributes("href")).toBe("/connexion");
  });

  it("le lien expire pendant la saisie : même écran", async () => {
    link("forgot");
    POST.mockResolvedValue({ response: { ok: false, status: 410 }, error: { detail: "ce lien a expiré" } });
    const { wrapper } = await mountPage();
    await wrapper.find("[data-test=new-password]").setValue("un mot de passe très long");
    await wrapper.find("[data-test=new-password-form]").trigger("submit");
    await flushPromises();
    expect(wrapper.find("[data-test=new-password-expired]").exists()).toBe(true);
    expect(document.activeElement?.id).toBe("new-password-title");
  });

  it("mot de passe dans des fuites connues : champ en rouge et alerte (planche MotDePasseNouveauFuite)", async () => {
    link("forgot");
    POST.mockResolvedValue({
      response: { ok: false, status: 422 },
      error: { detail: "ce mot de passe circule déjà dans des fuites connues. Choisis-en un autre" },
    });
    const { wrapper } = await mountPage();
    await wrapper.find("[data-test=new-password]").setValue("motdepasse12345");
    await wrapper.find("[data-test=new-password-form]").trigger("submit");
    await flushPromises();
    const alert = wrapper.find("[data-test=new-password-error]");
    expect(alert.attributes("role")).toBe("alert");
    expect(alert.text()).toBe("Ce mot de passe circule déjà dans des fuites connues. Choisis-en un autre.");
    expect(wrapper.find("[data-test=new-password]").attributes("aria-invalid")).toBe("true");
    expect(wrapper.text()).not.toContain("Tes autres appareils");
  });

  it("lien de nouveau mot de passe de l’exploitant : même page", async () => {
    link("reset");
    const { wrapper } = await mountPage();
    expect(wrapper.find("[data-test=new-password-form]").exists()).toBe(true);
  });

  it("une invitation garde sa page", async () => {
    link("invite");
    const { router } = await mountPage();
    expect(router.currentRoute.value.fullPath).toBe("/acces/jba_lien");
  });
});
