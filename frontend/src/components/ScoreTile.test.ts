// Le carré de la note (décision de Kevin du 01.12.2026, docs/decisions/2026-12-01-1515-score-sobre.md).
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import ScoreTile from "./ScoreTile.vue";

const tile = (props: Record<string, unknown>) => mount(ScoreTile, { props: { score: null, ...props } }).find(".score-tile");

describe("ScoreTile", () => {
  it("le chiffre seul dans le carré, nommé « Note : N sur 100 »", () => {
    const t = tile({ score: 92 });
    expect(t.text()).toBe("92");
    expect(t.attributes("role")).toBe("img");
    expect(t.attributes("aria-label")).toBe("Note : 92 sur 100");
    expect(t.find("svg").exists()).toBe(false);
  });

  it("85 et + vert, 50 à 84 orange, moins de 50 gris", () => {
    expect(tile({ score: 85 }).classes()).toContain("high");
    expect(tile({ score: 100 }).classes()).toContain("high");
    expect(tile({ score: 84 }).classes()).toContain("mid");
    expect(tile({ score: 75 }).classes()).toContain("mid");
    expect(tile({ score: 50 }).classes()).toContain("mid");
    expect(tile({ score: 49 }).classes()).toContain("low");
    expect(tile({ score: 0 }).classes()).toContain("low");
  });

  it("arrondit et borne la note entre 0 et 100", () => {
    expect(tile({ score: 130 }).text()).toBe("100");
    expect(tile({ score: -5 }).text()).toBe("0");
    expect(tile({ score: 84.6 }).text()).toBe("85");
  });

  it("pas encore notée : le carré en pointillés « ? », « Pas encore notée » pour les lecteurs d'écran, la raison au survol", () => {
    const t = tile({ score: null, pending: "Pas encore notée : les offres notées du mois sont utilisées" });
    expect(t.text()).toBe("?");
    expect(t.classes()).toContain("unrated");
    expect(t.attributes("aria-label")).toBe("Pas encore notée");
    expect(t.attributes("title")).toBe("Pas encore notée : les offres notées du mois sont utilisées");
  });

  it("note impossible : le carré « ? » porte le nom donné (« Pas de note »)", () => {
    expect(tile({ score: null, unratedLabel: "Pas de note" }).attributes("aria-label")).toBe("Pas de note");
  });

  it("note provisoire ou ancienne : dit dans le nom", () => {
    expect(tile({ score: 68, provisional: true }).attributes("aria-label")).toBe("Note : 68 sur 100, note provisoire");
    expect(tile({ score: 68, stale: true }).attributes("aria-label")).toBe("Note : 68 sur 100, calculée avec un ancien profil");
  });

  it("worded : le mot dessous, jamais pour le lecteur d'écran (déjà dans le nom du carré)", () => {
    const w = mount(ScoreTile, { props: { score: 76, worded: true } });
    expect(w.find(".score-tile-word").text()).toBe("Proche");
    expect(w.find(".score-tile-word").attributes("aria-hidden")).toBe("true");
    expect(mount(ScoreTile, { props: { score: null, worded: true } }).find(".score-tile-word").exists()).toBe(false);
  });
});
