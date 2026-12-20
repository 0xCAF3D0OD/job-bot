// L'encart « alerte illisible » (paquet listes-80 du 18.12) : il mène à Alertes reçues et ne montre que le nombre.
import { mount, RouterLinkStub } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import UnreadableAlerts from "./UnreadableAlerts.vue";

const at = (count: number) => mount(UnreadableAlerts, { props: { count }, global: { stubs: { RouterLink: RouterLinkStub } } });

describe("UnreadableAlerts", () => {
  it("mène à Alertes reçues", () => {
    expect(at(1).getComponent(RouterLinkStub).props("to")).toBe("/candidatures/alertes/recues");
  });

  it("dit le nombre, au singulier et au pluriel", () => {
    expect(at(1).text()).toContain("1 alerte e-mail n’a pas pu être lue");
    expect(at(3).text()).toContain("3 alertes e-mail n’ont pas pu être lues");
  });
});
