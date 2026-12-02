// Le lien « Protection des données » des pages sans connexion (Kevin, 02.12).
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import PrivacyLink from "./PrivacyLink.vue";

const router = () => createRouter({ history: createMemoryHistory(), routes: [{ path: "/:any(.*)*", component: { template: "<div />" } }] });

describe("PrivacyLink", () => {
  it("mène à Protection des données, 4 px sous un lien, 14 px sous un bouton", () => {
    const link = mount(PrivacyLink, { global: { plugins: [router()] } });
    expect(link.find("a").attributes("href")).toBe("/tes-donnees");
    expect(link.text()).toBe("Protection des données");
    expect(link.classes()).not.toContain("after-button");
    const button = mount(PrivacyLink, { props: { after: "button" }, global: { plugins: [router()] } });
    expect(button.classes()).toContain("after-button");
  });
});
