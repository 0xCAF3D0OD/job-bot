import { describe, expect, it } from "vitest";

import { costAndDuration, fundingLetter, greeting } from "./fundingLetter";

// Demande de prise en charge d'une formation (Kevin, 17.12 ; règle 19 de docs/regles-lettre.md).
const base = {
  title: "Certified Kubernetes Administrator (CKA)",
  provider: "The Linux Foundation / CNCF",
  facts: "en ligne, en anglais",
  url: "https://training.linuxfoundation.org/cka",
  argument: "Elle répond à ce que demandent les offres de mon domaine.",
  sender: "Camille Exemple",
};

describe("demande de prise en charge d'une formation", () => {
  it("salutation : civilité reconnue, sinon « Bonjour, », jamais le nom seul", () => {
    expect(greeting("Mme Rochat")).toBe("Bonjour Madame Rochat,");
    expect(greeting("Mme. Rochat")).toBe("Bonjour Madame Rochat,");
    expect(greeting("madame  Rochat")).toBe("Bonjour Madame Rochat,");
    expect(greeting("M. Rochat")).toBe("Bonjour Monsieur Rochat,");
    expect(greeting("Monsieur Jean Rochat")).toBe("Bonjour Monsieur Jean Rochat,");
    expect(greeting("Rochat")).toBe("Bonjour,");
    expect(greeting("Marc Rochat")).toBe("Bonjour,");
    expect(greeting("Mme")).toBe("Bonjour,");
    expect(greeting(null)).toBe("Bonjour,");
    expect(greeting("  ")).toBe("Bonjour,");
  });

  it("coût et durée : seules les valeurs connues, sans vide ni ponctuation orpheline", () => {
    expect(costAndDuration("450 CHF", "3 jours")).toBe("Coût : 450 CHF. Durée : 3 jours.");
    expect(costAndDuration("450 CHF", null)).toBe("Coût : 450 CHF.");
    expect(costAndDuration("  ", "3 jours.")).toBe("Durée : 3 jours.");
    expect(costAndDuration(null, undefined)).toBe("");
  });

  it("sans signature, pas de demande", () => {
    expect(fundingLetter({ ...base, advisor: null, cost: null, duration: null, sender: "" })).toBeNull();
    expect(fundingLetter({ ...base, advisor: null, cost: null, duration: null, sender: "   " })).toBeNull();
  });

  // Tous les cas : conseiller (civilité, nom seul, aucun) × coût × durée × nom saisi.
  const advisors = ["Mme Rochat", "M. Rochat", "Rochat", null];
  const costs = ["450 CHF", "", null];
  const durations = ["3 jours", "", null];
  const senders = ["Camille Exemple", " Camille Exemple "];
  for (const advisor of advisors)
    for (const cost of costs)
      for (const duration of durations)
        for (const sender of senders)
          it(`aucun crochet : ${advisor ?? "sans conseiller"} · coût ${cost || "inconnu"} · durée ${duration || "inconnue"}`, () => {
            const text = fundingLetter({ ...base, advisor, cost, duration, sender });
            expect(text).not.toBeNull();
            expect(text).not.toMatch(/[[\]]/);
            // Rien qui pende : ni ligne vide de trop, ni ponctuation ou « et » orphelins.
            expect(text).not.toMatch(/\n{3,}|:\s*\.|\.\s*\.|,\s*\.|\bet\s*$|^\s*[,.:]/m);
            expect(text).not.toMatch(/Bonjour Rochat/);
            expect(text!.endsWith("\n\nCamille Exemple")).toBe(true);
            if (!cost && !duration) expect(text).not.toMatch(/Coût|Durée/);
            if (cost) expect(text).toContain("Coût : 450 CHF.");
            if (duration) expect(text).toContain("Durée : 3 jours.");
          });
});
