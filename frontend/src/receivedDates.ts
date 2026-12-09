import { daysSince, timeOfDay } from "./lib/dates/dates";
import { dateFormat } from "./lang";

// Les dates de la page Alertes reçues (planches AlertesRecues, 02.12.2026), à part de dates.ts : elles ne pèsent que
// sur cette page (budget de poids, docs/decisions/2026-11-16-1518-limites-par-page.md).
const ZONE = "Europe/Zurich";
const year = (date: Date) => dateFormat({ year: "numeric", timeZone: ZONE }).format(date);

/** Sur téléphone : « Aujourd’hui, 7 h 12 », « Hier, 18 h 05 », sinon le jour : « Lundi 16 nov. » (avec l'année, une
 * autre année). */
export function receivedOn(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  const days = daysSince(date, now);
  if (days <= 0) return `Aujourd’hui, ${timeOfDay(date)}`;
  if (days === 1) return `Hier, ${timeOfDay(date)}`;
  const options = { weekday: "long", day: "numeric", month: "short", timeZone: ZONE } as const;
  const text = dateFormat(year(date) === year(now) ? options : { ...options, year: "numeric" })
    .format(date)
    .replace(/\s+/g, " ")
    .replace(",", "")
    .trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Sur ordinateur : « 18 nov., 7 h 12 », toujours la date. */
export function receivedAt(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  const options = { day: "numeric", month: "short", timeZone: ZONE } as const;
  const day = dateFormat(year(date) === year(now) ? options : { ...options, year: "numeric" }).format(date);
  return `${day.replace(/\s+/g, " ").trim()}, ${timeOfDay(date)}`;
}
