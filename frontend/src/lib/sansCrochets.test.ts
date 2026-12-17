import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import { followUpExample } from "./applications/followUpExample";

// Règle 19 de docs/regles-lettre.md (Kevin, 16 et 17.12) : aucun texte entre crochets dans un texte généré ou d'exemple
// qu'on peut copier ou envoyer (lettres, relances, exemples de la démo). Le serveur : backend/tests/test_sans_crochets.py
// et test_demo.py. Ici, l'exemple de relance de la démo, puis tout le code de l'interface : un repère à compléter
// (« [ton prénom et nom] », « [montant] »…) dans un texte est refusé.
const BRACKET = /\[[^\]]+\]/;
const PLACEHOLDER =
  /(?<!«\s?)\[(?:ton|ta|tes|Ton|Ta|Tes|nom|Nom|prénom|montant|durée|date|lieu|Lieu|organisme|poste|entreprise|Autorité|Son|ce que)\b[^\]\n]*\]/;
// Exceptions voulues, chacune avec sa décision :
const ALLOWED: Record<string, string> = {
  // Tes droits : modèles à compléter, champs entre crochets surlignés à l'affichage (Kevin, 19.11, point 1).
  "lib/droits/droits.ts": "Kevin, 19.11",
  // Demande de prise en charge d'une formation : question posée à Kevin le 17.12 (PR de la relance).
  "components/TrainingCardBody.vue": "question du 17.12",
};

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|vue)$/.test(name) && !/\.(test|e2e)\.ts$/.test(name) && !name.endsWith(".d.ts") ? [path] : [];
  });
}

describe("aucun texte entre crochets à copier ou envoyer (règle 19)", () => {
  it("l'exemple de relance de la démo est signé « Camille Exemple »", () => {
    const { subject, text } = followUpExample({ job_title: "DevOps Engineer", sent_at: "2026-09-13" });
    expect(`${subject}\n${text}`).not.toMatch(BRACKET);
    expect(text).toMatch(/\n\nCamille Exemple$/);
  });

  it("aucun repère à compléter dans le code de l'interface, hors exceptions décidées", () => {
    const root = join(__dirname, "..");
    const found = files(root).flatMap((path) => {
      const name = relative(root, path);
      if (ALLOWED[name]) return [];
      return readFileSync(path, "utf8")
        .split("\n")
        .map((line, i) => ({ line: line.trim(), at: `${name}:${i + 1}` }))
        .filter(({ line }) => !line.startsWith("//") && !line.startsWith("*") && PLACEHOLDER.test(line))
        .map(({ at, line }) => `${at} ${line}`);
    });
    expect(found).toEqual([]);
  });
});
