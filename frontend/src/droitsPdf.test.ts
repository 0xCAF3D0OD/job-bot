// L'export « Tes droits » (§72s) : le PDF fait sur l'appareil, relu par pdftotext (Kevin 19.11, Q4), montants masqués.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { droitsLines, droitsPdf, exportFooter, letterPdf, type ExportChoice } from "./droitsPdf";
import type { Droits } from "./droits";
import { wrap } from "./pdf";

const topic = (key: string, title: string, phrase: string) => ({ key, title, phrase }) as Droits["topics"][number];
const DROITS = {
  source_label: "Selon la LACI et travail.swiss",
  verified: "2026-11-19",
  texts: { Restants: "d’indemnités restants sur {n}", Montant: "Montant", "Montant valeur": "{n} % du gain assuré", Fin: "Fin estimée" },
  figures: { total: 400, restants: 312, taux: 70, fin: "2028-03-31", vacances_acquis: 10, vacances_disponibles: 10, avs: false },
  situation_complete: true,
  topics: [
    topic("vacances", "Vacances", "5 jours payés tous les 60 jours"),
    topic("formation", "Formation payée", "Cours ou stage, avec l’accord de l’ORP"),
    topic("opposition", "Faire opposition", "Par écrit et signée, dans les 30 jours"),
  ],
  duties: {
    searches_title: "Recherches du mois",
    searches_phrase: "Pour garder tes indemnités",
    searches_count: 7,
    searches_target: 10,
    month: "2026-11",
    meeting_title: "Rendez-vous ORP",
    meeting_at: "2026-12-08T08:30:00Z",
    holidays_title: "Annoncer tes vacances",
    holidays_phrase: "14 jours avant, à ta conseillère",
  },
  sources: [{ key: "laci", name: "LACI (RS 837.0)", url: "https://www.fedlex.admin.ch/eli/cc/1982/2184_2184_2184/fr" }],
} as unknown as Droits;
const ALL: ExportChoice = { summary: true, duties: true, sources: true, hide: false };
const NOW = new Date("2026-11-30T12:00:00Z");

function pdftotext(bytes: Uint8Array): string {
  const dir = mkdtempSync(join(tmpdir(), "droits-"));
  writeFileSync(join(dir, "f.pdf"), bytes);
  return execFileSync("pdftotext", ["-layout", "-enc", "UTF-8", join(dir, "f.pdf"), "-"], { encoding: "utf8" });
}
const words = (text: string) => text.replace(/\s+/g, " ").trim();

describe("export « Tes droits »", () => {
  it("le texte relu par pdftotext est celui des lignes, accents et guillemets compris", () => {
    const bytes = droitsPdf(DROITS, ALL, NOW);
    const read = words(pdftotext(bytes));
    const expected = droitsLines(DROITS, ALL).map((line) => line.text);
    expect(read).toBe(words([...expected, exportFooter(DROITS, NOW)].join(" ")));
    expect(read).toContain("312 jours d’indemnités restants sur 400");
    expect(read).toContain("Montant : 70 % du gain assuré");
    expect(read).toContain("Fin estimée : 31 mars 2028");
    expect(read).toContain("Vacances : 10 jours");
    expect(read).toContain("Recherches du mois : 7 sur 10");
    expect(read).toContain("Pas d’accord avec une décision ?");
    expect(read).toContain("Mes droits au chômage · selon la LACI et travail.swiss · 30 novembre 2026");
  });

  it("montants masqués : chaque chiffre du compte devient « ••• », les règles restent", () => {
    const read = words(pdftotext(droitsPdf(DROITS, { ...ALL, hide: true }, NOW)));
    expect(read).toContain("••• jours d’indemnités restants sur •••");
    expect(read).toContain("Montant : •••");
    expect(read).toContain("Fin estimée : •••");
    expect(read).toContain("Vacances : •••");
    expect(read).toContain("Recherches du mois : ••• sur •••");
    expect(read).toContain("5 jours payés tous les 60 jours");
    expect(read).not.toMatch(/312|400|70 %|2028|mardi|décembre/i);
  });

  it("un chiffre inconnu reste « À compléter », jamais deviné ; les sections décochées sont absentes", () => {
    const none = { ...DROITS, figures: { ...DROITS.figures, restants: null, taux: null, fin: null } } as Droits;
    const text = droitsLines(none, { summary: true, duties: false, sources: false, hide: false }).map((l) => l.text);
    expect(text).toContain("Montant : À compléter");
    expect(text).not.toContain("Ce que tu dois faire");
    expect(text).not.toContain("Sources");
  });

  it("aucune métadonnée personnelle : seulement le titre générique", () => {
    const raw = new TextDecoder("latin1").decode(droitsPdf(DROITS, ALL, NOW));
    expect(raw).toContain("/Title (Mes droits au ch\\364mage)");
    expect(raw).not.toMatch(/\/Author|\/Creator|\/Producer|\/CreationDate|\/ModDate|Camille/);
    expect(pdftotext(droitsPdf(DROITS, ALL, NOW))).not.toContain("Camille");
  });

  it("plusieurs pages quand le texte est long, le pied sur chacune ; les lignes coupées tiennent dans la page", () => {
    const long = { ...DROITS, sources: Array.from({ length: 40 }, (_, i) => ({ key: `s${i}`, name: `Source ${i}`, url: "https://example.ch" })) } as Droits;
    const text = pdftotext(droitsPdf(long, ALL, NOW));
    expect(text.split("\f").filter((page) => page.trim()).length).toBeGreaterThan(1);
    expect(text.split("Mes droits au chômage · selon").length - 1).toBeGreaterThan(1);
    expect(wrap("mot ".repeat(200), 11).length).toBeGreaterThan(5);
    const url = wrap(`https://example.ch/${"a".repeat(200)}`, 11);
    expect(url.length).toBeGreaterThan(1);
    expect(url.join("")).toBe(`https://example.ch/${"a".repeat(200)}`);
  });

  it("la lettre d'opposition : le texte de la feuille, champs à compléter compris", () => {
    const letter = "Camille Exemple\n[Ton adresse]\n\nOpposition à la décision du [date de la décision]";
    expect(words(pdftotext(letterPdf(letter)))).toBe(words(letter));
  });
});
