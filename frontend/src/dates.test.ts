import { describe, expect, it } from "vitest";

import { dateInList, dateInSentence, dateWithTime, dayFamily, dayMonthShort, dayGroup, inDays, meetingDate, receivedAt, receivedOn, sinceDays, timeInCard, timeInList, timeOfDay } from "./dates";

// Midi à Zurich le 27 octobre 2026 (heure d'hiver depuis le 25 : UTC+1).
const now = new Date("2026-10-27T11:00:00Z");

describe("Les dates de jobA1 (1.6.74, règle §5)", () => {
  it("dans une liste : aujourd’hui, hier, puis la date courte, l’année si elle diffère", () => {
    expect(dateInList("2026-10-27T06:00:00Z", now)).toBe("aujourd’hui");
    expect(dateInList("2026-10-26T23:30:00Z", now)).toBe("aujourd’hui"); // 0 h 30 le 27 à Zurich
    expect(dateInList("2026-10-26T08:00:00Z", now)).toBe("hier");
    expect(dateInList("2026-10-12T08:00:00Z", now)).toBe("12 oct.");
    expect(dateInList("2025-10-12T08:00:00Z", now)).toBe("12 oct. 2025");
  });

  it("dans une phrase : « le 12 octobre », « le 1er » ; jamais « il y a »", () => {
    expect(dateInSentence("2026-10-12T08:00:00Z", now)).toBe("le 12 octobre");
    expect(dateInSentence("2026-10-01T08:00:00Z", now)).toBe("le 1er octobre");
    expect(dateInSentence("2025-12-03T08:00:00Z", now)).toBe("le 3 décembre 2025");
  });

  it("une notification : son groupe et son heure (maquette Notifications)", () => {
    expect(dayGroup("2026-10-27T06:00:00Z", now)).toBe("Aujourd’hui");
    expect(dayGroup("2026-10-26T08:00:00Z", now)).toBe("Hier");
    expect(dayGroup("2026-10-21T08:00:00Z", now)).toBe("Cette semaine");
    expect(dayGroup("2026-10-20T08:00:00Z", now)).toBe("Plus tôt");
    expect(timeInList("2026-10-27T08:12:00Z", now)).toBe("9 h 12");
    expect(timeInList("2026-10-26T08:00:00Z", now)).toBe("Hier");
    expect(timeInList("2026-10-21T08:00:00Z", now)).toBe("21 oct.");
    // Téléphone, §10.9 : « 09:12 », « Hier », « 30 oct. » ; plus de « Cette semaine ».
    expect(timeInCard("2026-10-27T08:12:00Z", now)).toBe("09:12");
    expect(timeInCard("2026-10-26T08:00:00Z", now)).toBe("Hier");
    expect(timeInCard("2026-10-21T08:00:00Z", now)).toBe("21 oct.");
    expect(dayFamily("2026-10-27T06:00:00Z", now)).toBe("Aujourd’hui");
    expect(dayFamily("2026-10-26T08:00:00Z", now)).toBe("Hier");
    expect(dayFamily("2026-10-21T08:00:00Z", now)).toBe("Plus tôt");
  });

  it("l’heure, seulement quand elle compte", () => {
    expect(timeOfDay("2026-10-27T13:05:00Z")).toBe("14 h 05");
    expect(timeOfDay("2026-10-27T13:00:00Z")).toBe("14 h");
    expect(dateWithTime("2026-10-27T13:00:00Z", now)).toBe("aujourd’hui à 14 h");
    expect(dateWithTime("2026-10-26T08:30:00Z", now)).toBe("hier à 9 h 30");
  });

  it("un rendez-vous : jour, date et heure", () => {
    expect(meetingDate("2026-10-29T08:30:00Z")).toBe("jeudi 29 octobre à 9 h 30");
  });

  it("les durées : depuis, dans", () => {
    expect(sinceDays("2026-10-18T08:00:00Z", now)).toBe("depuis 9 jours");
    expect(sinceDays("2026-10-26T08:00:00Z", now)).toBe("depuis hier");
    expect(inDays("2026-10-30T08:00:00Z", now)).toBe("dans 3 jours");
    expect(inDays("2026-10-28T08:00:00Z", now)).toBe("demain");
  });
});

describe("dayMonthShort", () => {
  it("écrit toujours « 12 nov. », même le jour même (section 44)", () => {
    expect(dayMonthShort("2026-11-12")).toBe("12 nov.");
    expect(dayMonthShort("2026-05-01")).toBe("1 mai");
  });

  it("une alerte reçue (planches AlertesRecues, 02.12) : « Aujourd’hui, 7 h 12 », « Lundi 26 oct. » ; « 18 nov., 7 h 12 »", () => {
    expect(receivedOn("2026-10-27T06:12:00Z", now)).toBe("Aujourd’hui, 7 h 12");
    expect(receivedOn("2026-10-26T17:05:00Z", now)).toBe("Hier, 18 h 05");
    expect(receivedOn("2026-10-19T06:00:00Z", now)).toBe("Lundi 19 oct.");
    expect(receivedOn("2025-10-20T06:00:00Z", now)).toBe("Lundi 20 oct. 2025");
    expect(receivedAt("2026-10-27T06:12:00Z", now)).toBe("27 oct., 7 h 12");
    expect(receivedAt("2025-10-20T06:00:00Z", now)).toBe("20 oct. 2025, 8 h");
  });
});
