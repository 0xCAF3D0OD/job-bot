import { watch } from "vue";

import { api, type InboxItem } from "../api/client";
import { useInbox } from "./useInbox";
import { offerUndo } from "./useUndo";

// Archiver (« ⋯ », appui long ou glisser, sur téléphone ; planches Notifications du 17.12) : la notification sort tout
// de suite de la liste et du compteur, le serveur la reçoit 6 s plus tard sauf « Annuler », qui la remet à sa place.
// Elle n'est pas marquée comme lue (Kevin, 18.12). Chargé avec la page Notifications seulement.
const { inbox } = useInbox();
// Les notifications archivées le temps du bandeau : une relecture de la cloche ne les remet pas (rien ne clignote,
// l'observateur passe avant l'affichage). Hors de useInbox.ts, qui est chargé sur toutes les pages.
const hiddenInbox = new Set<number>();
watch(
  inbox,
  (box) => {
    if (box.items.some((i) => hiddenInbox.has(i.id))) setItems(box.items.filter((i) => !hiddenInbox.has(i.id)));
  },
  { flush: "sync" },
);

function setItems(items: InboxItem[]): void {
  inbox.value = { unread: items.filter((i) => !i.read_at).length, items };
}

export function archiveNotification(item: InboxItem): void {
  const at = inbox.value.items.findIndex((i) => i.id === item.id);
  hiddenInbox.add(item.id);
  setItems(inbox.value.items.filter((i) => i.id !== item.id));
  void offerUndo({
    message: "Notification archivée",
    commit: async (keepalive) => {
      const { data } = await api.POST("/api/inbox/{notification_id}/archive", {
        params: { path: { notification_id: item.id } },
        keepalive,
      });
      if (!data) return false;
      hiddenInbox.delete(item.id);
      setItems(data.items);
    },
    restore: () => {
      hiddenInbox.delete(item.id);
      // À sa place dans la liste.
      const items = inbox.value.items.filter((i) => i.id !== item.id);
      items.splice(Math.max(0, at), 0, item);
      setItems(items);
    },
  });
}
