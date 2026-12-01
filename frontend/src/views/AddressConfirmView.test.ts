import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import AddressConfirmView from "./AddressConfirmView.vue";

const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: { POST: (...a: unknown[]) => POST(...a) },
}));
afterEach(() => vi.resetAllMocks());

async function mountPage() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/adresse/:token", component: AddressConfirmView },
      { path: "/:any(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push("/adresse/jba_lien");
  const wrapper = mount(AddressConfirmView, { global: { plugins: [router] } });
  await flushPromises();
  return wrapper;
}

describe("AddressConfirmView (planches AdresseConfirmee et AdresseLienExpire du 1.12.2026)", () => {
  it("confirme l’adresse dès l’ouverture du lien", async () => {
    POST.mockResolvedValue({ response: { ok: true, status: 204 } });
    const wrapper = await mountPage();
    expect(POST).toHaveBeenCalledWith("/api/auth/email/confirm/{token}", { params: { path: { token: "jba_lien" } } });
    expect(wrapper.find("[data-test=address-confirmed]").text()).toBe("Adresse confirmée");
    expect(wrapper.text()).toContain("Tu pourras récupérer ton mot de passe avec cette adresse.");
    expect(wrapper.find("[data-test=address-open]").attributes("href")).toBe("/aujourdhui");
  });

  it("lien expiré, utilisé, inconnu ou adresse changée : « Ce lien a expiré », un nouveau lien depuis Coordonnées", async () => {
    POST.mockResolvedValue({ response: { ok: false, status: 410 }, error: { detail: "ce lien a expiré" } });
    const wrapper = await mountPage();
    expect(wrapper.find("[data-test=address-expired]").text()).toBe("Ce lien a expiré");
    expect(wrapper.text()).toContain("Un lien de confirmation marche 24 heures, une seule fois.");
    expect(wrapper.find("[data-test=address-again]").attributes("href")).toBe("/profil?onglet=coordonnees");
    expect(wrapper.find("[data-test=address-open-link]").attributes("href")).toBe("/aujourdhui");
  });
});
