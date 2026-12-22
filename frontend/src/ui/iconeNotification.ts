// Le nom de l'icône d'une notification dans ui/Icone.vue (planches Notifications du 22.12), d'après le nom que lui donne
// notificationKinds.ts ou lib/notifications/groups.ts.
const ICONES: Record<string, string> = {
  briefcase: "valise",
  send: "envoi",
  "alert-circle": "attention",
  calendar: "calendrier",
  book: "livre",
  growth: "tendance",
  file: "document",
  mail: "enveloppe",
};
export function iconeNotification(name: string): string {
  return ICONES[name] ?? "document";
}
