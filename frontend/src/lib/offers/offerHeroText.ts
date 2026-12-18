import type { OfferHeroState } from "../../components/OfferHero.vue";
import { dateInList } from "../dates/dates";
import type { IconName } from "../../icons";

// Les textes de la fiche du téléphone (paquet du 17.12), chargés à part avec elle (lib/offers/offerPhone.ts) : l'état
// au-dessus de la note, son ton (verte dès 75, orange de 50 à 74), son nom lu et les lignes de « L’offre en bref ».
export function heroStatus(h: OfferHeroState): string {
  if (h.scored && h.discarded) return h.discardedLabel;
  if (h.provisional) return `Note provisoire · ${h.matchTitle}`;
  return h.matchTitle;
}

export function heroTone(h: OfferHeroState): string {
  if (!h.scored) return "none";
  const score = h.offer.score!;
  return score >= 75 ? "good" : score >= 50 ? "mid" : "low";
}

export function heroScoreLabel(h: OfferHeroState): string {
  if (h.scored) return `Note : ${h.offer.score} sur 100${h.provisional ? ", provisoire" : ""}`;
  return h.aside ? "Pas de note : offre écartée" : h.matchTitle;
}

// « L'offre en bref » : une ligne par donnée connue (une donnée inconnue n'a pas de ligne), puis la date de réception,
// qui sort de la ligne de l'entreprise (règle du 17.12). Note provisoire : la seule date, l'extrait n'étant pas sûr.
const BRIEF_ICONS: Record<string, IconName> = { rate: "clock", contract: "file", remote: "home", received: "calendar" };
export function briefRows(h: OfferHeroState): { test: string; label: string; value: string; icon: IconName }[] {
  const known = h.provisional ? [] : h.gridCells.filter((cell) => cell.value !== "Non précisé");
  const rows = known.map((cell) => ({ ...cell, icon: BRIEF_ICONS[cell.test]! }));
  const at = h.offer.first_seen_at;
  if (at) {
    const day = dateInList(at);
    rows.push({ test: "received", label: /^\d/.test(day) ? "Reçue le" : "Reçue", value: day, icon: BRIEF_ICONS.received! });
  }
  return rows;
}
