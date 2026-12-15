import { describe, expect, it } from "vitest";
import { mount, RouterLinkStub } from "@vue/test-utils";
import DemoBanner from "./DemoBanner.vue";

describe("DemoBanner (audit du 14.12, n° 30)", () => {
  it("le bandeau de la démo ; sous la tête d’une sous-page, il le dit par sa classe", () => {
    const stubs = { RouterLink: RouterLinkStub };
    const top = mount(DemoBanner, { global: { stubs } });
    expect(top.get("[data-test=demo-banner]").attributes("aria-label")).toBe("Démo");
    expect(top.classes()).not.toContain("demo-banner-under-head");
    const under = mount(DemoBanner, { props: { underHead: true }, global: { stubs } });
    expect(under.classes()).toContain("demo-banner-under-head");
    expect(under.text()).toContain("Données fictives : rien de ce que tu fais n’est enregistré.");
  });
});
