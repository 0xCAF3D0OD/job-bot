/* eslint-disable vue/one-component-per-file -- les pages d’essai du test, à côté du routeur */
import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { defineComponent, h, ref, Teleport, watch } from "vue";
import { createMemoryHistory, createRouter, useRoute } from "vue-router";

import { onReturn, useHere } from "../composables/useReturn";
import KeptRouterView from "./KeptRouterView.vue";

// Changer d'onglet (Kevin, 30.11.2026, option « garder la page vue + squelette direct »).
describe("KeptRouterView", () => {
  it("garde l'onglet vu, ne lui montre pas l'adresse des autres, le remet à jour au retour et coupe ses Teleport", async () => {
    const seen: string[] = [];
    let mounts = 0;
    let refreshes = 0;
    const Offers = defineComponent({
      setup() {
        const route = useRoute();
        const here = useHere();
        const typed = ref("");
        mounts += 1;
        watch(() => route.fullPath, (path) => seen.push(path));
        onReturn(() => (refreshes += 1));
        return () => [
          h("input", { "data-test": "typed", value: typed.value, onInput: (e: Event) => (typed.value = (e.target as HTMLInputElement).value) }),
          h(Teleport, { to: "#tools", disabled: !here.value }, [h("span", { "data-test": "tool" }, "Recherche")]),
        ];
      },
    });
    const Other = defineComponent({ render: () => h("p", "Autre") });
    const Form = defineComponent({ render: () => h("p", "Préparer") });
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/offres", component: Offers, meta: { tab: "offres" } },
        { path: "/suivi", component: Other, meta: { tab: "suivi" } },
        { path: "/preparer", component: Form },
      ],
    });
    await router.push("/offres");
    const Shell = defineComponent({ render: () => [h("div", { id: "tools" }), h(KeptRouterView)] });
    const wrapper = mount(Shell, { attachTo: document.body, global: { plugins: [router] } });
    await flushPromises();
    await wrapper.find("[data-test=typed]").setValue("devops");
    expect(document.querySelector("#tools")!.textContent).toBe("Recherche");

    await router.push("/suivi");
    await flushPromises();
    expect(wrapper.text()).toContain("Autre");
    expect(document.querySelector("#tools")!.textContent).toBe("");
    expect(seen).toEqual([]);

    await router.push("/offres?vue=gardees");
    await flushPromises();
    expect(mounts).toBe(1);
    expect((wrapper.find("[data-test=typed]").element as HTMLInputElement).value).toBe("devops");
    expect(refreshes).toBe(1);
    expect(seen).toEqual(["/offres?vue=gardees"]);
    expect(document.querySelector("#tools")!.textContent).toBe("Recherche");

    // Une page hors onglets (Préparer) se monte et se démonte comme avant.
    await router.push("/preparer");
    await flushPromises();
    expect(wrapper.text()).toContain("Préparer");
    wrapper.unmount();
  });
});
