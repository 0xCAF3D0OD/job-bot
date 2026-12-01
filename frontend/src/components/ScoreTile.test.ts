// Le carré de la note (décision de Kevin du 01.12.2026, docs/decisions/2026-12-01-1515-score-sobre.md).
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import ScoreTile from "./ScoreTile.vue";

const mounted = (props: Record<string, unknown>) => mount(ScoreTile, { props: { score: null, ...props } });
const tile = (props: Record<string, unknown>) => mounted(props).find(".score-tile");
const named = (props: Record<string, unknown>) => mounted(props).find("[data-test=score]");

describe("ScoreTile", () => {
  it("le chiffre seul dans le carré, nommé « Note : N sur 100 »", () => {
    const t = tile({ score: 92 });
    expect(t.text()).toBe("92");
    expect(named({ score: 92 }).attributes("role")).toBe("img");
    expect(named({ score: 92 }).attributes("aria-label")).toBe("Note : 92 sur 100");
    expect(t.attributes("aria-hidden")).toBe("true");
    expect(t.find("svg").exists()).toBe(false);
  });

  it("75 et + vert, 50 à 74 orange, moins de 50 gris (Kevin, 01.12 au soir)", () => {
    expect(tile({ score: 85 }).classes()).toContain("high");
    expect(tile({ score: 100 }).classes()).toContain("high");
    expect(tile({ score: 75 }).classes()).toContain("high");
    expect(tile({ score: 74 }).classes()).toContain("mid");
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
    const props = { score: null, pending: "Pas encore notée : les offres notées du mois sont utilisées" };
    expect(tile(props).text()).toBe("?");
    expect(tile(props).classes()).toContain("unrated");
    expect(named(props).attributes("aria-label")).toBe("Pas encore notée");
    expect(named(props).attributes("title")).toBe("Pas encore notée : les offres notées du mois sont utilisées");
  });

  it("note impossible : le carré « ? » porte le nom donné (« Pas de note »)", () => {
    expect(named({ score: null, unratedLabel: "Pas de note" }).attributes("aria-label")).toBe("Pas de note");
  });

  it("note provisoire ou ancienne : dit dans le nom", () => {
    expect(named({ score: 68, provisional: true }).attributes("aria-label")).toBe("Note : 68 sur 100, note provisoire");
    expect(named({ score: 68, stale: true }).attributes("aria-label")).toBe("Note : 68 sur 100, calculée avec un ancien profil");
  });

  it("worded : le mot dessous, jamais pour le lecteur d'écran (déjà dans le nom du carré)", () => {
    const w = mount(ScoreTile, { props: { score: 76, worded: true } });
    expect(w.find(".score-tile-word").text()).toBe("Proche");
    expect(w.find(".score-tile-word").attributes("aria-hidden")).toBe("true");
    expect(mount(ScoreTile, { props: { score: null, worded: true } }).find(".score-tile-word").exists()).toBe(false);
  });
});
