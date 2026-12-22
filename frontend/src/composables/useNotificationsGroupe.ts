import { computed, onMounted } from "vue";
import { useRoute } from "vue-router";

import { usePhone } from "./usePhone";
import { dayFamily, dayGroup } from "../lib/dates/dates";
import { dayFromSlug, GROUPS, type GroupKey } from "../lib/notifications/groups";
import { useInbox } from "./useInbox";

// La page d'un groupe de notifications : la logique (déplacée telle quelle depuis views/NotificationsGroupView.vue le
// 22.12), partagée par l'ordinateur (NotificationsGroupView) et la page neuve du téléphone
// (pages/NotificationsGroupeTelephone.vue). `props` : les propriétés de la page (le groupe de l'adresse).
export function useNotificationsGroupe(props: { groupe: GroupKey }) {
  // La page d'un groupe de notifications (paquet notifications du 18.12, planche NotificationsRelances ; réponses de Kevin
  // du 21.12, point 3) : ouverte par la feuille « Relances » ou « Nouvelles offres » de la pile, au lieu de la déplier sur
  // place. En-tête de sous-page (retour aux Notifications, le nom du groupe), puis une feuille par notification du groupe
  // et de son jour (« ?jour= »), avec un chevron ; la toucher la marque lue et ouvre sa page (une relance ouvre Envoyées).
  // « ?filtre=non-lues » : seulement les non lues, comme la liste d'où l'on vient. Sur ordinateur (planche
  // NotificationsGroupeOrdinateur du 22.12) : le lien « Notifications », le titre, une carte de lignes à 2 niveaux
  // (NotificationRow, action en lien à droite, « ··· » qui archive) ; les jours y sont ceux de l'ordinateur (dayGroup).
  const route = useRoute();
  const { inbox, refresh, markRead } = useInbox();
  const { phone } = usePhone();
  const { phone: wideQuery } = usePhone("(min-width: 1024px)");
  const wide = computed(() => wideQuery.value && !phone.value);

  const group = computed(() => GROUPS[props.groupe]);
  const day = computed(() => dayFromSlug(route.query.jour));
  const unreadOnly = computed(() => route.query.filtre === "non-lues");
  const back = computed(() => ({ path: "/notifications", query: unreadOnly.value ? { filtre: "non-lues" } : {} }));
  const items = computed(() =>
    inbox.value.items.filter(
      (item) =>
        group.value.kinds.includes(item.kind) &&
        (!day.value || (wide.value ? dayGroup : dayFamily)(item.created_at) === day.value) &&
        (!unreadOnly.value || !item.read_at),
    ),
  );

  onMounted(() => void refresh());
  return {
    route,
    inbox,
    refresh,
    markRead,
    phone,
    wideQuery,
    wide,
    group,
    day,
    unreadOnly,
    back,
    items,
  };
}
