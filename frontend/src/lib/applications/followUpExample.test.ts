import { describe, expect, it } from "vitest";

import { followUpExample } from "./followUpExample";

describe("followUpExample (démo, Kevin, 14.12, écart n° 20)", () => {
  it("le modèle simple : objet, date d’envoi en toutes lettres, poste, signature à remplir", () => {
    const { subject, text } = followUpExample({ job_title: "DevOps Engineer", sent_at: "2026-09-13" });
    expect(subject).toBe("Relance – candidature DevOps Engineer");
    expect(text).toContain("Le 13 septembre 2026, je vous ai adressé ma candidature pour le poste de DevOps Engineer.");
    expect(text.endsWith("[ton prénom et nom]")).toBe(true);
  });
});
