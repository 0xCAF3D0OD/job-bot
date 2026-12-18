import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import InlineConfirm from "./InlineConfirm.vue";

// Paquet « confirmations » du 18.12, §1 : la question, la phrase, l'action rouge ou bleue, « Garder ».
describe("Confirmation sur place (InlineConfirm)", () => {
  it("nomme l'objet, dit ce qui se passe, et garde le focus sur « Garder »", () => {
    const wrapper = mount(InlineConfirm, {
      props: { message: "Supprimer l'alerte « Cloud Engineer » ?", detail: "Tu ne recevras plus ses offres.", confirmLabel: "Supprimer" },
      attachTo: document.body,
    });
    const group = wrapper.get("[data-test=inline-confirm]");
    expect(group.attributes("role")).toBe("group");
    expect(group.attributes("aria-label")).toBe("Supprimer l'alerte « Cloud Engineer » ?");
    expect(wrapper.get(".inline-confirm-detail").text()).toBe("Tu ne recevras plus ses offres.");
    expect(wrapper.get("[data-test=inline-confirm-yes]").classes()).toContain("danger");
    expect(document.activeElement).toBe(wrapper.get("[data-test=inline-confirm-no]").element);
    wrapper.unmount();
  });

  it("une action qui ne détruit rien : bouton bleu ; un bloc sous l'en-tête : cadre", () => {
    const wrapper = mount(InlineConfirm, { props: { message: "Tout marquer comme lu ?", confirmLabel: "Tout marquer", danger: false, block: true } });
    expect(wrapper.get("[data-test=inline-confirm-yes]").classes()).not.toContain("danger");
    expect(wrapper.get("[data-test=inline-confirm]").classes()).toContain("block");
    expect(wrapper.find(".inline-confirm-detail").exists()).toBe(false);
  });

  it("« Supprimer » confirme, « Garder » et Échap annulent", async () => {
    const wrapper = mount(InlineConfirm, { props: { message: "Supprimer ?" } });
    await wrapper.get("[data-test=inline-confirm-yes]").trigger("click");
    await wrapper.get("[data-test=inline-confirm-no]").trigger("click");
    await wrapper.get("[data-test=inline-confirm]").trigger("keydown", { key: "Escape" });
    expect(wrapper.emitted("confirm")).toHaveLength(1);
    expect(wrapper.emitted("cancel")).toHaveLength(2);
  });
});
