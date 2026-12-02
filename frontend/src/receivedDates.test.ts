import { describe, expect, it } from "vitest";

import { receivedAt, receivedOn } from "./receivedDates";

// Midi à Zurich le 27 octobre 2026 (heure d'hiver depuis le 25 : UTC+1).
const now = new Date("2026-10-27T11:00:00Z");

describe("Les dates d'Alertes reçues", () => {
  it("une alerte reçue (planches AlertesRecues, 02.12) : « Aujourd’hui, 7 h 12 », « Lundi 26 oct. » ; « 18 nov., 7 h 12 »", () => {
    expect(receivedOn("2026-10-27T06:12:00Z", now)).toBe("Aujourd’hui, 7 h 12");
    expect(receivedOn("2026-10-26T17:05:00Z", now)).toBe("Hier, 18 h 05");
    expect(receivedOn("2026-10-19T06:00:00Z", now)).toBe("Lundi 19 oct.");
    expect(receivedOn("2025-10-20T06:00:00Z", now)).toBe("Lundi 20 oct. 2025");
    expect(receivedAt("2026-10-27T06:12:00Z", now)).toBe("27 oct., 7 h 12");
    expect(receivedAt("2025-10-20T06:00:00Z", now)).toBe("20 oct. 2025, 8 h");
  });
});
