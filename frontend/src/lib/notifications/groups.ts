import type { InboxItem } from "../../api/client";
import type { IconName } from "../../icons";

// Les groupes des Notifications (téléphone : paquet notifications du 18.12, planches Notifications et NotificationsRelances,
// réponses de Kevin du 21.12, point 3 ; ordinateur : planches ordinateur-4 du 22.12, réponses de Maquette du 22.12, point 2). Dans un même jour (Aujourd'hui, Hier, Plus tôt), dès 2
// notifications du même type, une seule feuille avec le nombre et un chevron, qui ouvre la page du groupe ; une
// notification seule reste seule. Les groupes passent en tête du jour, les notifications seules suivent dans leur ordre.

export type GroupKey = "relances" | "offres";
type NotificationGroup = { key: GroupKey; title: string; icon: IconName; kinds: string[] };

export const GROUPS: Record<GroupKey, NotificationGroup> = {
  relances: { key: "relances", title: "Relances", icon: "send", kinds: ["follow_up", "contact_follow_up"] },
  offres: { key: "offres", title: "Nouvelles offres", icon: "briefcase", kinds: ["offers", "first_alert"] },
};

type PileEntry =
  | { type: "item"; item: InboxItem }
  | { type: "group"; group: NotificationGroup; items: InboxItem[] };

function groupOf(kind: string): NotificationGroup | undefined {
  return Object.values(GROUPS).find((group) => group.kinds.includes(kind));
}

/** Les feuilles d'un jour : les groupes de 2 notifications ou plus en tête, puis les notifications seules. */
export function pileEntries(items: InboxItem[]): PileEntry[] {
  const byGroup = new Map<GroupKey, InboxItem[]>();
  for (const item of items) {
    const group = groupOf(item.kind);
    if (group) byGroup.set(group.key, [...(byGroup.get(group.key) ?? []), item]);
  }
  const grouped = new Set<number>();
  const groups: PileEntry[] = [];
  for (const [key, members] of byGroup) {
    if (members.length < 2) continue;
    members.forEach((item) => grouped.add(item.id));
    groups.push({ type: "group", group: GROUPS[key], items: members });
  }
  return [...groups, ...items.filter((item) => !grouped.has(item.id)).map((item): PileEntry => ({ type: "item", item }))];
}

/** Le jour d'une feuille dans l'adresse de la page d'un groupe (« ?jour=plus-tot ») ; « Cette semaine » : ordinateur. */
const DAY_SLUGS: Record<string, string> = { "Aujourd’hui": "aujourdhui", Hier: "hier", "Cette semaine": "cette-semaine", "Plus tôt": "plus-tot" };
export function daySlug(title: string): string {
  return DAY_SLUGS[title] ?? "";
}
export function dayFromSlug(slug: unknown): string | undefined {
  return Object.entries(DAY_SLUGS).find(([, value]) => value === slug)?.[0];
}

/** La 2e ligne de la feuille d'un groupe (planche Notifications) : Relances, la première ligne du message le plus récent
 * (« Sans réponse depuis 10 jours ») ; Nouvelles offres, « Dernier envoi : 17 offres ». */
export function groupLine(group: NotificationGroup, latest: InboxItem): string {
  if (group.key === "offres") return `Dernier envoi : ${latest.title.replace(/ nouvelles offres$/, " offres").replace(/ nouvelle offre$/, " offre")}`;
  return latest.message?.split("\n")[0]?.trim() ?? "";
}
