import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import LoadingBlocks from "./LoadingBlocks.vue";

describe("LoadingBlocks (planche « vide et chargement »)", () => {
  // Kevin, 30.11.2026 : plus de page vide pendant 300 ms, le squelette tout de suite.
  it("les blocs et une seule annonce « Chargement… », tout de suite", () => {
    const wrapper = mount(LoadingBlocks, { props: { heights: ["4rem", "4rem"] } });
    expect(wrapper.findAll(".loading-block")).toHaveLength(2);
    expect(wrapper.find(".loading-block").attributes("style")).toContain("height: 4rem");
    expect(wrapper.findAll("[role=status]")).toHaveLength(1);
    expect(wrapper.text()).toBe("Chargement…");
  });
});
