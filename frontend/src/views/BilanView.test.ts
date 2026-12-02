import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import BilanView from "./BilanView.vue";
import { useAuth } from "../composables/useAuth";

describe("Bilan, trois sous-onglets (docs/139 étape 8, B1)", () => {
  it("ORP · Résultats · Formations, en contrôle segmenté ; le mois suit vers les Résultats", async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: "/bilan/:rest(.*)*", component: { template: "<div />" }, meta: { tab: "formations" } }],
    });
    await router.push("/bilan/formations?mois=2026-10");
    const wrapper = mount(BilanView, { global: { plugins: [router], stubs: { PageHero: { template: "<div><slot /></div>" } } } });
    const tabs = wrapper.findAll("a");
    expect(tabs.map((a) => a.text())).toEqual(["ORP", "Résultats", "Formations"]);
    expect(tabs.map((a) => a.attributes("href"))).toEqual(["/bilan", "/bilan/resultats?mois=2026-10", "/bilan/formations"]);
    expect(wrapper.find("[aria-current=page]").text()).toBe("Formations");
    expect(wrapper.html()).not.toContain("actualites");
  });

  it("sans ORP (bug 21 de l’audit du 1.12) : pas d’onglet ORP, /bilan s’ouvre sur les Résultats", async () => {
    useAuth().me.value = { authenticated: true, username: "marc", setup_needed: false, auth_enabled: true, is_owner: false, welcome: "done", orp_followed: false, demo: false };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/bilan", component: { template: "<div />" }, meta: { tab: "orp" } },
        { path: "/bilan/resultats", component: { template: "<div />" }, meta: { tab: "resultats" } },
        { path: "/bilan/formations", component: { template: "<div />" }, meta: { tab: "formations" } },
      ],
    });
    await router.push("/bilan");
    const wrapper = mount(BilanView, { global: { plugins: [router], stubs: { PageHero: { template: "<div><slot /></div>" } } } });
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/bilan/resultats");
    expect(wrapper.findAll("a").map((a) => a.text())).toEqual(["Résultats", "Formations"]);
    useAuth().me.value = null;
  });
});
