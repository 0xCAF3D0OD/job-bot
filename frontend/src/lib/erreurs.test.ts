// Aucune erreur technique à l'écran (règle de Kevin du 20.12.2026) : le serveur répond par un code, l'interface
// dit la phrase de ce code, et un texte reçu hors catalogue n'est jamais montré. La seconde partie est le contrôle
// de CI : elle échoue si un écran affiche directement le `detail` d'une réponse ou le `message` d'une exception.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { codeMessage, errorCode, errorMessage, GENERIC, hasCode, NETWORK } from "./erreurs";
import { knownCode, phrase } from "./erreursPhrases";

const SRC = resolve(process.cwd(), "src");
const ASSISTANT_DOWN = "L’Assistant est indisponible pour le moment.";
const EXTENSION = resolve(process.cwd(), "../extension");

describe("les phrases des codes", () => {
  it("un code connu dit sa phrase, avec ses nombres", async () => {
    expect(await codeMessage("assistant_indisponible")).toBe(ASSISTANT_DOWN);
    expect(await codeMessage("trop_essais", { attente: 240 })).toBe("Trop d’essais. Réessaie dans 4 minutes.");
    expect(await errorMessage({ detail: "mot_de_passe_court", min: 15 })).toContain("15");
    expect(phrase("trop_essais", { attente: 30 })).toBe("Trop d’essais. Réessaie dans 30 s.");
  });

  it("un texte reçu hors catalogue n’est jamais montré", async () => {
    const leak = "clé API Anthropic refusée : vérifier JOBBOT_ANTHROPIC_API_KEY";
    expect(await errorMessage({ detail: leak })).toBe(GENERIC);
    expect(await errorMessage({ detail: leak }, "Envoi impossible.")).toBe("Envoi impossible.");
    expect(await errorMessage({ detail: [{ msg: "field required", loc: ["body", "x"] }] })).toBe(GENERIC);
    expect(await errorMessage(new Error("Internal Server Error"))).toBe(GENERIC);
    expect(await codeMessage("inconnu", {}, "Plus tard.")).toBe("Plus tard.");
    // Un nom hérité d’un objet n’est pas un code.
    expect(await errorMessage({ detail: "toString" })).toBe(GENERIC);
    expect(knownCode(leak)).toBe(false);
    expect(hasCode({ detail: "inconnu" }, "inconnu")).toBe(true);
  });

  it("les phrases de l’ossature sont les mêmes dans le catalogue", () => {
    expect([phrase("inconnu", {}, ""), phrase("reseau"), phrase("assistant_indisponible")]).toEqual(["", NETWORK, ASSISTANT_DOWN]);
    expect(phrase("introuvable")).toBe(GENERIC);
  });

  it("la phrase écrite dans le panneau de l’Assistant (pour son poids) est celle du catalogue", () => {
    const panel = readFileSync(resolve(SRC, "components/assistant/AssistantPanel.vue"), "utf8");
    expect(panel).toContain(`"${phrase("assistant_indisponible")}"`);
  });

  it("une coupure du réseau se dit, sans le texte du navigateur", async () => {
    expect(errorCode(new TypeError("Failed to fetch"))).toBe("reseau");
    expect(await errorMessage(new TypeError("Failed to fetch"))).toBe(NETWORK);
  });
});

function sources(dir: string, ext: RegExp): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === "node_modules" || name === "fixtures") return [];
    if (statSync(path).isDirectory()) return sources(path, ext);
    return ext.test(name) && !/\.(test|spec)\.ts$/.test(name) ? [path] : [];
  });
}

// Ce qu'un écran ne doit pas faire : lire le `detail` d'une réponse en erreur, montrer le `message` d'une exception,
// ou afficher la dernière erreur d'une tâche. Chaque exception admise a sa raison.
const FORBIDDEN: [RegExp, string][] = [
  [/as \{[^}]*\bdetail\??:/, "lecture du detail d’une réponse"],
  [/\b(?:error|err|refused|failed|failure|problem)\??\.detail\b/, "detail d’une réponse"],
  [/\b(?:e|err|error|exc|problem|failure|refused|failed|reason)\??\.message\b/, "message d’une exception"],
  [/\$\{[^}]*\blast_error\s*\}|\{\{[^}]*\blast_error\s*\}\}|last_error\.replace|\.error\s*\}`/, "dernière erreur d’une tâche"],
];
const ALLOWED: [string, RegExp][] = [
  // Le seul endroit qui lit les codes et les dit en phrases.
  ["src/lib/erreurs.ts", /./],
  ["src/lib/erreursPhrases.ts", /./],
  // Le client lit deux codes pour prévenir l'application (compte changé, démo), sans rien afficher.
  ["src/api/client.ts", /as \{[^}]*\bdetail\??:/],
  // Les refus de la photo sont écrits pour la personne (PhotoProblem), les autres disent une phrase fixe.
  ["src/components/AvatarPicker.vue", /instanceof PhotoProblem \? problem\.message/],
  // L'extension : ses propres phrases (Said) ; « Failed to fetch » sert seulement à reconnaître une coupure.
  ["../extension/popup.js", /instanceof Said\) return error\.message|error\.message === "Failed to fetch"/],
];

describe("contrôle : aucun texte reçu affiché tel quel", () => {
  const files = [...sources(SRC, /\.(vue|ts)$/), ...sources(EXTENSION, /\.js$/)];

  it("lit toute l’application et l’extension", () => {
    expect(files.length).toBeGreaterThan(200);
  });

  it("aucun écran n’affiche le detail d’une réponse ni le message d’une exception", () => {
    const found: string[] = [];
    for (const path of files) {
      const name = relative(process.cwd(), path);
      readFileSync(path, "utf8")
        .split("\n")
        .forEach((line, index) => {
          for (const [pattern, what] of FORBIDDEN) {
            if (!pattern.test(line)) continue;
            if (ALLOWED.some(([file, ok]) => file === name && ok.test(line))) continue;
            found.push(`${name}:${index + 1} ${what} : ${line.trim().slice(0, 100)}`);
          }
        });
    }
    expect(found).toEqual([]);
  });
});
