import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import ForgotPasswordView from "./ForgotPasswordView.vue";

const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: { POST: (...a: unknown[]) => POST(...a) },
}));
afterEach(() => vi.resetAllMocks());

async function mountForgot() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/mot-de-passe-oublie", name: "forgot", component: ForgotPasswordView },
      { path: "/:any(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push("/mot-de-passe-oublie");
  const wrapper = mount(ForgotPasswordView, { global: { plugins: [router] }, attachTo: document.body });
  await flushPromises();
  return wrapper;
}

describe("ForgotPasswordView (planches MotDePasseOublie et MotDePasseEnvoye du 1.12.2026)", () => {
  it("envoie la saisie, puis dit de regarder ses e-mails sans dire si le compte existe", async () => {
    POST.mockResolvedValue({ response: { status: 204 } });
    const wrapper = await mountForgot();
    expect(wrapper.find("h1").text()).toBe("Mot de passe oublié");
    expect(wrapper.find("label").text()).toBe("Identifiant ou e-mail");
    await wrapper.find("[data-test=forgot-login]").setValue("  kevin.dinocera ");
    await wrapper.find("[data-test=forgot-form]").trigger("submit");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/auth/password/forgot", { body: { login: "kevin.dinocera" } });
    expect(wrapper.find("[data-test=forgot-sent]").text()).toBe("Regarde tes e-mails");
    expect(wrapper.find("[role=status]").text()).toBe(
      "Si ce compte a une adresse confirmée, le lien vient de partir. Il marche 30 minutes.",
    );
    expect(wrapper.find("[data-test=forgot-done]").attributes("href")).toBe("/connexion");
    wrapper.unmount();
  });

  it("« Renvoyer le lien » refait la même demande", async () => {
    POST.mockResolvedValue({ response: { status: 204 } });
    const wrapper = await mountForgot();
    await wrapper.find("[data-test=forgot-login]").setValue("camille@exemple.ch");
    await wrapper.find("[data-test=forgot-form]").trigger("submit");
    await flushPromises();
    await wrapper.find("[data-test=forgot-again]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledTimes(2);
    expect(POST).toHaveBeenLastCalledWith("/api/auth/password/forgot", { body: { login: "camille@exemple.ch" } });
    expect(wrapper.find("[data-test=forgot-sent]").exists()).toBe(true);
    wrapper.unmount();
  });

  it("champ vide : rien ne part, le curseur va dans le champ", async () => {
    const wrapper = await mountForgot();
    await wrapper.find("[data-test=forgot-form]").trigger("submit");
    await flushPromises();
    expect(POST).not.toHaveBeenCalled();
    expect(document.activeElement?.id).toBe("forgot-login");
    wrapper.unmount();
  });
});
