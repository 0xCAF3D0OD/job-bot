// Le carré de la note (décision de Kevin du 01.12.2026, docs/decisions/2026-12-01-1515-score-sobre.md).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import { tileTone } from "../lib/format/format";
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
    expect(named({ score: 68, provisional: true }).attributes("aria-label")).toBe("Note : 68 sur 100, provisoire");
    expect(named({ score: 68, stale: true }).attributes("aria-label")).toBe("Note : 68 sur 100, calculée avec un ancien profil");
  });

  it("note provisoire : la classe du contour des cartes de liste (Kevin, 9.12), jamais sans note", () => {
    expect(named({ score: 68, provisional: true }).classes()).toContain("provisional");
    expect(named({ score: null, provisional: true }).classes()).not.toContain("provisional");
  });

  it("une seule échelle, clair et sombre : 49, 50, 74 et 75 donnent les couleurs du tableau du lot 5 (02.12)", () => {
    const css = readFileSync(resolve(process.cwd(), "src/style.css"), "utf8");
    const sfc = readFileSync(resolve(process.cwd(), "src/components/ScoreTile.vue"), "utf8");
    const tokens = (block: string) =>
      Object.fromEntries([...block.matchAll(/--(tile-(?:high|mid|low)-(?:bg|fg)):\s*(#[0-9A-Fa-f]{6})\s*;/g)].map((m) => [m[1]!, m[2]!.toUpperCase()]));
    const blockAt = (start: number) => css.slice(start, css.indexOf("}\n}", start) + 1 || undefined);
    const light = tokens(css.slice(css.indexOf(":root {"), css.indexOf("}", css.indexOf(":root {"))));
    const darkMedia = tokens(blockAt(css.indexOf("@media (prefers-color-scheme: dark)")));
    const darkForced = tokens(css.slice(css.indexOf(':root[data-theme="dark"] {'), css.indexOf("}", css.indexOf(':root[data-theme="dark"] {'))));
    // Le ton de la tuile mène à ses jetons, sans couleur écrite dans le composant.
    const uses = (tone: string) => {
      const rule = tone === "high" ? sfc.match(/\.score-tile \{[^}]*\}/)![0] : sfc.match(new RegExp(`\\.score-tile\\.${tone} \\{[^}]*\\}`))![0];
      return { bg: rule.match(/--tile-bg: var\(--([\w-]+)\)/)![1]!, fg: rule.match(/--tile-fg: var\(--([\w-]+)\)/)![1]! };
    };
    const table = {
      high: { light: ["#E3F3EA", "#17734A"], dark: ["#1F3A2C", "#62D497"] },
      mid: { light: ["#FCEEDD", "#A8540E"], dark: ["#3A2A1C", "#F2A766"] },
      low: { light: ["#ECEEF2", "#596070"], dark: ["#2E2A26", "#ABA398"] },
    } as const;
    const expected = { 49: "low", 50: "mid", 74: "mid", 75: "high" } as const;
    for (const [score, tone] of Object.entries(expected)) {
      expect(tileTone(Number(score))).toBe(tone);
      expect(tile({ score: Number(score) }).classes()).toContain(tone);
      const { bg, fg } = uses(tone);
      expect([light[bg], light[fg]], `${score} en clair`).toEqual([...table[tone].light]);
      for (const dark of [darkMedia, darkForced]) expect([dark[bg], dark[fg]], `${score} en sombre`).toEqual([...table[tone].dark]);
    }
  });
});
