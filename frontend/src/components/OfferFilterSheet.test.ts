import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import { DEFAULT_FILTERS, type OfferFilters } from "../composables/useOfferFilters";
import OfferFilterSheet from "./OfferFilterSheet.vue";

// 20 tranches de 5 points : 10 offres de 0 à 49, 50 de 50 à 74, 13 de 75 à 84, 8 de 85 à 100 ; 3 sans note.
const scores = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 10, 10, 10, 10, 10, 6, 7, 2, 3, 3];
const rates = [{ value: "all", count: 84 }, { value: "60", count: 72 }, { value: "80", count: 60 }, { value: "100", count: 33 }];
const facets = { sources: [{ value: "jobup", count: 3 }], cantons: [{ value: "VD", count: 2 }], scores, unscored: 3, sure: 104, provisional: 312, rates, contracts: [], distances: [] };

const counts = { pending: 38, to_review: 12, later: 4, in_progress: 2, filtered_out: 3, expired: 1, all: 50 };

function mountSheet(patch: Partial<OfferFilters> = {}, total = 3) {
  return mount(OfferFilterSheet, {
    props: { open: true, filters: { ...DEFAULT_FILTERS, ...patch }, facets, total, counts },
    global: { stubs: { BottomSheet: { template: "<div><slot /><slot name='actions' /></div>" } } },
  });
}

const stubs = { BottomSheet: { template: "<div><slot /><slot name='actions' /></div>" } };
const labels = (wrapper: ReturnType<typeof mountSheet>, group: string) =>
  wrapper.find(`[aria-labelledby=sheet-${group}-title]`).findAll("button").map((b) => b.text());
const checked = (wrapper: ReturnType<typeof mountSheet>, prefix: string) =>
  wrapper.findAll(`[data-test^=${prefix}][aria-checked=true]`).map((b) => b.attributes("data-test"));

describe("La feuille Filtres du téléphone (paquet listes-pile du 18.12, planches Filtres et FiltresSombre)", () => {
  it("des rubriques de pastilles en grille, sans « Toutes » ni « Tous » ; les interrupteurs ; « Afficher 3 offres »", () => {
    const wrapper = mountSheet();
    expect(wrapper.findAll(".filter-group-head h3").map((h) => h.text())).toEqual(["Statut", "Note minimale", "Type de note", "Taux d’activité", "Contrat", "Trier"]);
    expect(wrapper.findAll(".filter-group-note").map((n) => n.text())).toEqual(["sur 100", "plusieurs choix"]);
    // Le nombre en 13 px sur la même ligne que le libellé.
    expect(labels(wrapper, "view")).toEqual(["Nouvelles12", "Gardées4", "Préparation2"]);
    expect(labels(wrapper, "score")).toEqual(["50 et +71", "75 et +21", "85 et +8"]);
    expect(labels(wrapper, "basis")).toEqual(["Définitives104", "Provisoires312"]);
    expect(labels(wrapper, "rate")).toEqual(["Dès 60 %72", "Dès 80 %60", "100 %33"]);
    // Rien de choisi par défaut : rien n'est filtré.
    for (const prefix of ["sheet-view", "sheet-score", "sheet-basis", "sheet-rate", "sheet-contract"]) expect(checked(wrapper, prefix)).toEqual([]);
    // 3 colonnes, 2 pour 2 ou 4 choix.
    expect(wrapper.find("[aria-labelledby=sheet-basis-title]").classes()).toContain("cols-2");
    expect(wrapper.find("[aria-labelledby=sheet-score-title]").classes()).toContain("cols-3");
    // Un groupe à choix unique : une seule pastille dans l'ordre Tab, la première quand rien n'est choisi.
    expect(wrapper.findAll("[data-test^=sheet-score][tabindex='0']").map((b) => b.attributes("data-test"))).toEqual(["sheet-score-50"]);
    const hide = wrapper.find("[data-test=sheet-filtered-out]");
    expect(hide.text()).toContain("Masquer les offres écartées");
    expect((hide.find("input[role=switch]").element as HTMLInputElement).checked).toBe(true);
    expect(wrapper.find("[data-test=sheet-remote]").text()).toBe("Télétravail possible, même partiel");
    expect(wrapper.text()).toContain("Masquer les agences de placement");
    expect(wrapper.find("[data-test=sheet-show]").text()).toBe("Afficher 3 offres");
    expect(mountSheet({}, 1).find("[data-test=sheet-show]").text()).toBe("Afficher 1 offre");
    expect(mountSheet({ view: "expired" }).find("[data-test=sheet-filtered-out]").exists()).toBe(false);
  });

  it("toucher une pastille la choisit, la retoucher l'enlève (Kevin, 18.12)", async () => {
    const wrapper = mountSheet();
    await wrapper.find("[data-test=sheet-view-to_review]").trigger("click");
    expect(wrapper.emitted("update")?.at(-1)).toEqual([{ view: "to_review" }]);
    await wrapper.find("[data-test=sheet-view-in_progress]").trigger("click");
    expect(wrapper.emitted("update")?.at(-1)).toEqual([{ view: "in_progress", sort: "activity" }]);
    await wrapper.find("[data-test=sheet-score-50]").trigger("click");
    expect(wrapper.emitted("update")?.at(-1)).toEqual([{ minScore: 50, maxScore: null }]);
    await wrapper.find("[data-test=sheet-rate-80]").trigger("click");
    expect(wrapper.emitted("update")?.at(-1)).toEqual([{ minRate: 80 }]);
    await wrapper.find("[data-test=sheet-basis-provisional]").trigger("click");
    expect(wrapper.emitted("update")?.at(-1)).toEqual([{ basis: "provisional" }]);
    await wrapper.find("[data-test=sheet-sort-score]").trigger("click");
    expect(wrapper.emitted("update")?.at(-1)).toEqual([{ sort: "score" }]);
    // Retoucher la pastille choisie l'enlève.
    const chosen = mountSheet({ view: "later", minScore: 75, minRate: 60, basis: "sure" });
    expect(checked(chosen, "sheet-")).toEqual(["sheet-view-later", "sheet-score-75", "sheet-basis-sure", "sheet-rate-60", "sheet-sort-day"]);
    await chosen.find("[data-test=sheet-view-later]").trigger("click");
    expect(chosen.emitted("update")?.at(-1)).toEqual([{ view: "pending" }]);
    await chosen.find("[data-test=sheet-score-75]").trigger("click");
    expect(chosen.emitted("update")?.at(-1)).toEqual([{ minScore: null, maxScore: null }]);
    await chosen.find("[data-test=sheet-rate-60]").trigger("click");
    expect(chosen.emitted("update")?.at(-1)).toEqual([{ minRate: null }]);
    await chosen.find("[data-test=sheet-basis-sure]").trigger("click");
    expect(chosen.emitted("update")?.at(-1)).toEqual([{ basis: null }]);
    // Trier garde toujours un choix.
    await chosen.find("[data-test=sheet-sort-day]").trigger("click");
    expect(chosen.emitted("update")?.at(-1)).toEqual([{ sort: "day" }]);
    // Une adresse d'avant (?note=60-90) garde ses bornes : aucune pastille marquée.
    expect(checked(mountSheet({ minScore: 60, maxScore: 90 }), "sheet-score")).toEqual([]);
    // Les interrupteurs.
    await wrapper.find("[data-test=sheet-filtered-out] input").trigger("change");
    expect(wrapper.emitted("update")?.at(-1)).toEqual([{ showFilteredOut: true }]);
    await wrapper.find("[data-test=sheet-remote] input").trigger("change");
    expect(wrapper.emitted("update")?.at(-1)).toEqual([{ remote: "partial" }]);
  });

  it("Contrat : plusieurs choix, « Non précisé » compris, un choix à 0 grisé mais cliquable", async () => {
    const contracts = [
      { value: "cdi", count: 120 },
      { value: "cdd", count: 14 },
      { value: "stage", count: 0 },
      { value: "temporaire", count: 3 },
      { value: "non_precise", count: 41 },
    ];
    const wrapper = mount(OfferFilterSheet, {
      props: { open: true, filters: { ...DEFAULT_FILTERS, contracts: ["cdi"] }, facets: { ...facets, contracts }, total: 120, counts },
      global: { stubs },
    });
    const group = wrapper.find("[role=group][aria-labelledby=sheet-contract-title]");
    expect(group.findAll("[role=checkbox]").map((b) => b.text())).toEqual(["CDI120", "CDD14", "Stage0", "Temporaire3", "Non précisé41"]);
    expect(group.classes()).toContain("cols-3");
    expect(wrapper.find("[data-test=sheet-contract-cdi]").attributes("aria-checked")).toBe("true");
    expect(wrapper.find("[data-test=sheet-contract-stage]").classes()).toContain("choice-empty");
    expect(wrapper.find("[data-test=sheet-contract-stage]").attributes("disabled")).toBeUndefined();
    await wrapper.find("[data-test=sheet-contract-non_precise]").trigger("click");
    expect(wrapper.emitted("update")?.at(-1)).toEqual([{ contracts: ["cdi", "non_precise"] }]);
    await wrapper.find("[data-test=sheet-contract-cdi]").trigger("click");
    expect(wrapper.emitted("update")?.at(-1)).toEqual([{ contracts: [] }]);
  });

  it("« Distance depuis Renens » : « Partout » choisi par défaut (Kevin, 18.12), « Lieu non précisé » avec son nombre", async () => {
    const distances = [
      { value: "all", count: 84 },
      { value: "15", count: 12 },
      { value: "30", count: 31 },
      { value: "50", count: 0 },
      { value: "unknown", count: 9 },
    ];
    expect(mountSheet().find("#sheet-distance-title").exists()).toBe(false);
    const sheet = (distance: OfferFilters["distance"]) =>
      mount(OfferFilterSheet, { props: { open: true, filters: { ...DEFAULT_FILTERS, distance }, facets: { ...facets, distances, distance_from: "Renens" }, total: 31, counts }, global: { stubs } });
    const all = sheet(null);
    expect(all.find("#sheet-distance-title").text()).toBe("Distance depuis Renens");
    expect(all.findAll("[aria-labelledby=sheet-distance-title] [role=radio]").map((b) => b.text())).toEqual(["15 km12", "30 km31", "50 km0", "Partout", "Lieu non précisé9"]);
    expect(checked(all, "sheet-distance")).toEqual(["sheet-distance-all"]);
    const near = sheet("30");
    expect(checked(near, "sheet-distance")).toEqual(["sheet-distance-30"]);
    expect(near.find("[data-test=sheet-distance-50]").classes()).toContain("choice-empty");
    await near.find("[data-test=sheet-distance-30]").trigger("click");
    expect(near.emitted("update")?.at(-1)).toEqual([{ distance: null }]);
    await near.find("[data-test=sheet-distance-unknown]").trigger("click");
    expect(near.emitted("update")?.at(-1)).toEqual([{ distance: "unknown" }]);
    await near.find("[data-test=sheet-distance-all]").trigger("click");
    expect(near.emitted("update")?.at(-1)).toEqual([{ distance: null }]);
  });

  it("offres « Loin » cachées : les nombres des pastilles les retirent aussi (Kevin, 18.11, choix a)", () => {
    const near = {
      views: [{ value: "pending", count: 74 }, { value: "to_review", count: 9 }, { value: "later", count: 4 }, { value: "in_progress", count: 2 }],
      sure: 70,
      provisional: 1,
      rates: [{ value: "all", count: 74 }, { value: "60", count: 63 }, { value: "80", count: 52 }, { value: "100", count: 30 }],
      contracts: [{ value: "cdi", count: 60 }, { value: "non_precise", count: 14 }],
      distances: [{ value: "all", count: 74 }, { value: "15", count: 20 }, { value: "30", count: 40 }, { value: "50", count: 60 }, { value: "unknown", count: 6 }],
    };
    const props = (far: number) => ({
      open: true,
      filters: DEFAULT_FILTERS,
      facets: {
        ...facets,
        contracts: [{ value: "cdi", count: 64 }, { value: "non_precise", count: 20 }],
        distance_from: "Renens",
        distances: [{ value: "all", count: 84 }, { value: "15", count: 22 }, { value: "30", count: 44 }, { value: "50", count: 66 }, { value: "unknown", count: 8 }],
        near,
      },
      total: 74,
      counts: { ...counts, pending: 84, to_review: 10 },
      far,
    });
    const seen = (wrapper: ReturnType<typeof mountSheet>) =>
      ["sheet-view-to_review", "sheet-rate-60", "sheet-basis-sure", "sheet-contract-non_precise", "sheet-distance-15", "sheet-distance-unknown"].map((test) => wrapper.find(`[data-test=${test}] .filter-choice-count`).text());
    expect(seen(mount(OfferFilterSheet, { props: props(10), global: { stubs } }))).toEqual(["9", "63", "70", "14", "20", "6"]);
    expect(seen(mount(OfferFilterSheet, { props: props(0), global: { stubs } }))).toEqual(["10", "72", "104", "20", "22", "8"]);
  });

  it("« Tout effacer »", async () => {
    const wrapper = mountSheet();
    expect(wrapper.find("[data-test=sheet-reset]").text()).toBe("Tout effacer");
    await wrapper.find("[data-test=sheet-reset]").trigger("click");
    expect(wrapper.emitted("reset")).toHaveLength(1);
  });
});
