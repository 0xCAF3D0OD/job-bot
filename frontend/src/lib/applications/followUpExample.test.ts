import { describe, expect, it } from "vitest";

import { followUpExample } from "./followUpExample";

describe("followUpExample (démo, Kevin, 14.12, écart n° 20)", () => {
  it("le modèle simple : objet du serveur, date d’envoi en toutes lettres, poste, signé « Camille Exemple » (Kevin, 17.12)", () => {
    const { subject, text } = followUpExample({ job_title: "DevOps Engineer", sent_at: "2026-09-13" });
    expect(subject).toBe("Relance\u00a0: candidature DevOps Engineer");
    expect(text).toContain("Le 13 septembre 2026, je vous ai adressé ma candidature pour le poste de DevOps Engineer.");
    expect(text.endsWith("\n\nCamille Exemple")).toBe(true);
    expect(`${subject}\n${text}`).not.toMatch(/\[[^\]]+\]/);
  });
});
