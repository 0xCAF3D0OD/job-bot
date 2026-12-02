import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

vi.mock("vue-router", () => ({ useRoute: () => ({ fullPath: "/aujourdhui" }) }));
const to = vi.fn();
vi.mock("../composables/useAuth", () => ({ LOGIN_PATH: "/connexion", leave: { to: (p: string) => to(p) } }));

import AccountChangedBar from "./AccountChangedBar.vue";

// Planches AccueilCompteChange et AujourdhuiOrdinateurCompteChange (bug 7) ; textes de la décision du 2.12, point C.
describe("barre « compte changé »", () => {
  it("compte changé : le texte, « Recharger », role=alert sans prendre le focus", () => {
    const wrapper = mount(AccountChangedBar, { props: { change: "compte" }, attachTo: document.body });
    const bar = wrapper.get("[data-test=account-changed]");
    expect(bar.attributes("role")).toBe("alert");
    expect(bar.text()).toContain("Ton compte a changé dans un autre onglet.");
    expect(wrapper.get("button").text()).toBe("Recharger");
    expect(document.activeElement).toBe(document.body);
    wrapper.unmount();
  });

  it("déconnecté : « Se reconnecter » mène à la connexion, puis revient sur la page", async () => {
    const wrapper = mount(AccountChangedBar, { props: { change: "deconnexion" } });
    expect(wrapper.text()).toContain("Tu t’es déconnecté dans un autre onglet.");
    await wrapper.get("button").trigger("click");
    expect(to).toHaveBeenCalledWith("/connexion?suite=%2Faujourdhui");
  });
});
