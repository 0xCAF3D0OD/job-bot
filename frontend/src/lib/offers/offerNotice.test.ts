import { describe, expect, it } from "vitest";

import { offerNotice, type NoticeState } from "./offerNotice";

const NONE: NoticeState = {
  scam: false,
  expired: false,
  selecting: false,
  appliedBefore: false,
  setAside: false,
  doubt: false,
  outside: false,
  filterReason: null,
  profileToComplete: false,
  spontaneous: false,
};

// L'ordre de Kevin (17.12) : Arnaque > Retirée > Déjà postulé > Écartée > À vérifier > Hors de tes filtres > raison
// d'un filtre > Profil à compléter > Spontanée > lieu. Seul le premier état présent s'affiche.
const ORDER: [Partial<NoticeState>, string][] = [
  [{ scam: true }, "Arnaque possible"],
  [{ expired: true }, "Retirée"],
  [{ appliedBefore: true }, "Déjà postulé"],
  [{ setAside: true }, "Écartée"],
  [{ doubt: true }, "À vérifier"],
  [{ outside: true }, "Hors de tes filtres"],
  [{ filterReason: "Hors de ta zone" }, "Hors de ta zone"],
  [{ profileToComplete: true }, "Profil à compléter"],
  [{ spontaneous: true }, "Spontanée"],
];

describe("offerNotice", () => {
  it("sans aucun état : le lieu (null)", () => {
    expect(offerNotice(NONE)).toBeNull();
  });

  it("chaque état passe devant tous ceux qui le suivent dans l'ordre", () => {
    ORDER.forEach(([state, text], i) => {
      const all = Object.assign({ ...NONE }, ...ORDER.slice(i).map(([s]) => s)) as NoticeState;
      expect(offerNotice(all)?.text).toBe(text);
      expect(offerNotice({ ...NONE, ...state })?.text).toBe(text);
    });
  });

  it("« Arnaque possible » et « Retirée » en avertissement, les autres neutres ; « Offre expirée » en sélection", () => {
    const warned = ORDER.filter(([s]) => offerNotice({ ...NONE, ...s })?.warn).map(([, t]) => t);
    expect(warned).toEqual(["Arnaque possible", "Retirée"]);
    expect(offerNotice({ ...NONE, expired: true, selecting: true })).toEqual({ text: "Offre expirée", warn: true });
  });
});
