import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import SentPhoneFilters from "./SentPhoneFilters.vue";

// Envoyées sur téléphone (maquette du 14 novembre, §3 et §6 ; décisions de Kevin du 14.11) : la recherche « Poste,
// entreprise, lieu » lue « Rechercher une candidature », statuts et tri dans la feuille Filtres.
const counts = { toutes: 9, relancer: 2, envoyee: 3, reponse: 2, entretien: 0, refusees: 1 };

function mountIt(props: Record<string, unknown> = {}) {
  return mount(SentPhoneFilters, {
    props: { words: "", filter: "toutes", sort: "relancer", counts, total: 9, ...props },
    global: { stubs: { teleport: true, BottomSheet: { template: "<div><slot /><slot name=\"actions\" /></div>" } } },
  });
}

describe("SentPhoneFilters", () => {
  it("le champ et son nom pour les lecteurs d'écran", () => {
    const input = mountIt().find("[data-test=search]");
    expect(input.attributes("placeholder")).toBe("Poste, entreprise, lieu");
    expect(input.attributes("aria-label")).toBe("Rechercher une candidature");
  });

  afterEach(() => vi.unstubAllGlobals());

  it("sous 360 px, l'exemple devient « Rechercher », le nom lu ne change pas (Kevin, 14.12, point 7)", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("359.98"), addEventListener: () => {}, removeEventListener: () => {} }));
    const input = mountIt().find("[data-test=search]");
    expect(input.attributes("placeholder")).toBe("Rechercher");
    expect(input.attributes("aria-label")).toBe("Rechercher une candidature");
  });

  it("les statuts sans les vides ni « Toutes », le tri en deux choix, le nombre à afficher (planche FiltresEnvoyees du 18.12)", async () => {
    const wrapper = mountIt();
    expect(wrapper.find("[data-test=sent-status-entretien]").exists()).toBe(false);
    // Plus de « Toutes » (Kevin, 18.12) : sans choix, rien n'est filtré ; le nombre sur la même ligne.
    expect(wrapper.find("[data-test=sent-status-toutes]").exists()).toBe(false);
    expect(wrapper.find("[data-test=sent-status-relancer]").text()).toBe("À relancer2");
    expect(wrapper.findAll("[data-test^=sent-status-][aria-checked=true]")).toHaveLength(0);
    expect(wrapper.findAll("[data-test^=sent-status-][tabindex='0']").map((b) => b.attributes("data-test"))).toEqual(["sent-status-relancer"]);
    expect(wrapper.find("[data-test=sent-sort-relancer]").attributes("aria-checked")).toBe("true");
    expect(wrapper.findAll("[data-test^=sent-sort-]").map((b) => b.text())).toEqual(["À relancer d’abord", "Plus récentes d’abord"]);
    expect(wrapper.find("[data-test=sent-sheet-show]").text()).toBe("Afficher 9 candidatures");
    await wrapper.find("[data-test=sent-status-relancer]").trigger("click");
    expect(wrapper.emitted("update:filter")).toEqual([["relancer"]]);
    await wrapper.find("[data-test=sent-sort-recentes]").trigger("click");
    expect(wrapper.emitted("update:sort")).toEqual([["recentes"]]);
    await wrapper.find("[data-test=sent-sheet-reset]").trigger("click");
    expect(wrapper.emitted("reset")).toHaveLength(1);
    // Retoucher le statut choisi l'enlève.
    const chosen = mountIt({ filter: "relancer" });
    expect(chosen.find("[data-test=sent-status-relancer]").attributes("aria-checked")).toBe("true");
    await chosen.find("[data-test=sent-status-relancer]").trigger("click");
    expect(chosen.emitted("update:filter")).toEqual([["toutes"]]);
  });

  it("l'icône dit combien de filtres sont actifs", () => {
    const toggle = mountIt({ filter: "relancer", sort: "recentes" }).find("[data-test=sent-filters-toggle]");
    expect(toggle.attributes("aria-label")).toBe("Filtres, 2 actifs");
  });
});
