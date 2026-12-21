import { describe, expect, it } from "vitest";

import type { InboxItem } from "../../api/client";
import { dayFromSlug, daySlug, GROUPS, groupLine, pileEntries } from "./groups";

const item = (id: number, kind: string, title = `N ${id}`): InboxItem =>
  ({ id, kind, title, message: "Sans réponse depuis 10 jours\nDétail", link: null, created_at: "2026-11-29T08:00:00Z", read_at: null }) as InboxItem;

describe("groupes de la pile des Notifications (Kevin, 21.12, point 3)", () => {
  it("dès 2 du même type, une seule entrée en tête ; une seule reste seule", () => {
    const entries = pileEntries([item(1, "budget"), item(2, "follow_up"), item(3, "offers"), item(4, "contact_follow_up")]);
    expect(entries.map((e) => (e.type === "group" ? `g:${e.group.key}:${e.items.length}` : `i:${e.item.id}`))).toEqual([
      "g:relances:2",
      "i:1",
      "i:3",
    ]);
  });

  it("2e ligne : Relances, le message le plus récent ; Nouvelles offres, « Dernier envoi : 17 offres »", () => {
    expect(groupLine(GROUPS.relances, item(1, "follow_up"))).toBe("Sans réponse depuis 10 jours");
    expect(groupLine(GROUPS.offres, item(2, "offers", "17 nouvelles offres"))).toBe("Dernier envoi : 17 offres");
    expect(groupLine(GROUPS.offres, item(3, "offers", "1 nouvelle offre"))).toBe("Dernier envoi : 1 offre");
  });

  it("le jour dans l'adresse", () => {
    expect(daySlug("Plus tôt")).toBe("plus-tot");
    expect(dayFromSlug("aujourdhui")).toBe("Aujourd’hui");
    expect(dayFromSlug("autre")).toBeUndefined();
  });
});
