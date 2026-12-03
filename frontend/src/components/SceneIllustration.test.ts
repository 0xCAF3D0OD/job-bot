import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import SceneIllustration from "./SceneIllustration.vue";

describe("SceneIllustration (docs/67)", () => {
  it("pose l’image réduite, chargée à l’affichage, décorative par défaut", async () => {
    const plain = mount(SceneIllustration, { props: { name: "bilan" } });
    const img = plain.find("img");
    expect(img.attributes("srcset")).toMatch(/bilan-480\.webp 480w, .*bilan-800\.webp 800w$/);
    expect(img.attributes("loading")).toBe("lazy");
    expect(img.attributes("alt")).toBe("");
    expect(plain.attributes("aria-hidden")).toBe("true");
    // Pas de série sombre pour l'instant : la claire, assombrie par la feuille de style.
    expect(plain.find("source").exists()).toBe(false);
    expect(plain.classes()).toContain("no-dark");
    // L'entrée en fondu attend que l'image soit là.
    expect(plain.classes()).not.toContain("loaded");
    await img.trigger("load");
    expect(plain.classes()).toContain("loaded");

    const told = mount(SceneIllustration, { props: { name: "bilan", label: "Bilan" } });
    expect(told.attributes("role")).toBe("img");
    expect(told.attributes("aria-label")).toBe("Bilan");
  });

  it("réserve la place de l’image avant son arrivée : largeur et hauteur réelles du fichier (audit du code A8)", () => {
    // Taille d'un fichier WebP, lue dans son en-tête (VP8X, VP8 ou VP8L).
    const size = (file: string): [number, number] => {
      const d = readFileSync(file);
      const chunk = d.toString("ascii", 12, 16);
      if (chunk === "VP8X") return [1 + d.readUIntLE(24, 3), 1 + d.readUIntLE(27, 3)];
      if (chunk === "VP8 ") return [d.readUInt16LE(26) & 0x3fff, d.readUInt16LE(28) & 0x3fff];
      const bits = d.readUInt32LE(21);
      return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
    };
    const dir = resolve(__dirname, "../../public/illustrations");
    const names = readdirSync(dir).filter((f) => f.endsWith("-480.webp")).map((f) => f.slice(0, -"-480.webp".length));
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      const img = mount(SceneIllustration, { props: { name: name as never } }).find("img");
      expect([Number(img.attributes("width")), Number(img.attributes("height"))], name).toEqual(size(resolve(dir, `${name}-480.webp`)));
    }
  });

  it("`eager` : l’image du haut de page est chargée tout de suite", () => {
    const img = mount(SceneIllustration, { props: { name: "porte-ouverte", eager: true } }).find("img");
    expect(img.attributes("loading")).toBe("eager");
    expect(img.attributes("fetchpriority")).toBe("high");
  });
});
