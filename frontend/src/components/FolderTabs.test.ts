import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import FolderTabs from "./FolderTabs.vue";

// Badge de l'onglet Offres plafonné à « 99+ », nom lu avec le nombre exact (Kevin, 14.12).
describe("FolderTabs", () => {
  it("au-delà de 99 : « 99+ » à la vue, le nombre exact au lecteur d'écran", async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/:p(.*)", component: { template: "<div />" } }] });
    await router.push("/a");
    const host = mount(FolderTabs, {
      props: {
        selected: "a",
        label: "Candidatures",
        tabs: [
          { value: "a", label: "Offres", to: "/a", count: 248 },
          { value: "b", label: "Envoyées", to: "/b", count: 12 },
        ],
      },
      global: { plugins: [router] },
    });
    const [offres, envoyees] = host.findAll("[role=tab]");
    const badge = offres!.find(".count-badge");
    expect(badge.text()).toBe("99+");
    expect(badge.attributes("aria-hidden")).toBe("true");
    expect(offres!.find(".visually-hidden").text()).toBe("248");
    expect(offres!.text().replace(/\s+/g, " ")).toBe("Offres 99+248");
    expect(envoyees!.find(".count-badge").text()).toBe("12");
    expect(envoyees!.find(".count-badge").attributes("aria-hidden")).toBeUndefined();
    expect(envoyees!.find(".visually-hidden").exists()).toBe(false);
  });
});
