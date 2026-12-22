import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

import type { InboxItem } from "../api/client";
import type { FolderTab } from "../components/FolderTabs.vue";
import { archiveNotification } from "./inboxArchive";
import { useInbox } from "./useInbox";
import { usePhone } from "./usePhone";
import { dayFamily, dayGroup } from "../lib/dates/dates";
import { pileEntries } from "../lib/notifications/groups";
import { plural } from "../lib/format/format";

// La page Notifications : la logique (déplacée telle quelle depuis views/NotificationsView.vue le 22.12), partagée par
// l'ordinateur (NotificationsView) et la page neuve du téléphone (pages/NotificationsTelephone.vue).
export function useNotifications() {
  // La page Notifications (maquette Notifications, docs/139 étape 9a ; décisions de Kevin du 2026-11-04) :
  // retour à l'accueil, « Tout lire » (annulable 6 s), le filtre Toutes · Non lues, les notifications par
  // jour, puis « Choisir tes notifications ». Sur téléphone (paquet notifications du 18.12, réponses de Kevin du 21.12) :
  // une pile de feuilles, une par notification, comme les offres ; les jours (Aujourd'hui, Hier, Plus tôt) sont les
  // onglets repliables des listes (PileTab, tout déplié à l'ouverture) ; dans un jour, dès 2 notifications du même type
  // (Relances, Nouvelles offres), une seule feuille qui ouvre la page du groupe (NotificationsGroupView) ;
  // « Choisir tes notifications » ferme la pile. Quand tout est lu, le Sourire et son ombre ovale.
  const { inbox, unread, refresh, markRead, readAllNow } = useInbox();

  // « Tout marquer lu » (décision du 18.12 ; planches NotificationsConfirmer du 21.12) : un encart cerclé de bleu sous
  // les onglets demande d'abord, « Annuler » à contour puis « Tout marquer lu » plein ; ce dernier agit tout
  // de suite, puis un toast de 5 s, sans bandeau « Annuler ».
  const confirmingAll = ref(false);
  const markingAll = ref(false);
  const toast = ref("");
  const readAllError = ref("");
  const readAllQuestion = computed(
    () => (unread.value === 1 ? "Ta notification non lue passe en lue." : `Tes ${unread.value} notifications non lues passent en lues.`),
  );
  async function confirmReadAll(): Promise<void> {
    markingAll.value = true;
    readAllError.value = "";
    const count = await readAllNow();
    markingAll.value = false;
    if (count === null) {
      readAllError.value = "Impossible de tout marquer : réessaie dans un instant.";
      return;
    }
    confirmingAll.value = false;
    toast.value = plural(count, "notification marquée comme lue", "notifications marquées comme lues");
  }
  const archive = archiveNotification;
  // Le filtre : dans l'adresse (« ?filtre=non-lues »), pour que les onglets du téléphone soient des liens (FolderTabs).
  const route = useRoute();
  const router = useRouter();
  const filter = computed<"all" | "unread">(() => (route.query.filtre === "non-lues" ? "unread" : "all"));
  function setFilter(value: "all" | "unread"): void {
    void router.replace({ query: value === "unread" ? { filtre: "non-lues" } : {} });
  }
  // Ordinateur dès 1 024 px (planche NotificationsOrdinateur du 21.12) : le titre, les onglets et « Tout marquer lu » sur
  // une ligne, les jours en titres, les lignes sans icône.
  const { phone } = usePhone();
  const { phone: wideQuery } = usePhone("(min-width: 1024px)");
  const wide = computed(() => wideQuery.value && !phone.value);
  // « Toutes » / « Non lues » : la barre d'onglets de l'app au téléphone (planche Notifications du 18.12) comme sur
  // ordinateur (planches du 21.12), le nombre de non lues en pastille bleue, absente à 0.
  const tabs = computed<FolderTab[]>(() => [
    { value: "all", label: "Toutes", to: { query: {} }, test: "filter-all" },
    { value: "unread", label: "Non lues", to: { query: { filtre: "non-lues" } }, test: "filter-unread", count: unread.value },
  ]);
  const shown = computed(() => inbox.value.items.filter((item) => filter.value === "all" || !item.read_at));
  const groups = computed(() => {
    const found: { title: string; items: InboxItem[] }[] = [];
    for (const item of shown.value) {
      const title = wide.value ? dayGroup(item.created_at) : dayFamily(item.created_at);
      const group = found.find((g) => g.title === title);
      if (group) group.items.push(item);
      else found.push({ title, items: [item] });
    }
    return found;
  });

  // Téléphone : les feuilles de chaque jour (groupes en tête) ; l'indice va sur la 1re notification seule.
  const phoneGroups = computed(() => groups.value.map((group) => ({ title: group.title, entries: pileEntries(group.items) })));
  const hintId = computed(() => {
    for (const group of phoneGroups.value) {
      const first = group.entries.find((entry) => entry.type === "item");
      if (first?.type === "item") return first.item.id;
    }
    return null;
  });

  // Téléphone (planches Notifications du 17.12) : la feuille Archiver / Marquer comme lu, ouverte par le « ⋯ » ou l'appui
  // long ; l'indice de l'appui long sur la 1re carte, à la première visite seulement, jamais en mouvement réduit.
  const acting = ref<InboxItem | null>(null);
  const HINT_KEY = "jobbot-notifications-indice";
  const hint = ref(false);
  // Vu jusqu'au bout (le second anneau fini) : plus d'indice ensuite.
  function hintSeen(): void {
    hint.value = false;
    try {
      localStorage.setItem(HINT_KEY, "1");
    } catch {
      // Stockage refusé : l'indice reviendra, sans gêner.
    }
  }
  function archiveFrom(item: InboxItem): void {
    acting.value = null;
    archive(item);
  }
  function readFrom(item: InboxItem): void {
    acting.value = null;
    void markRead(item);
  }

  onMounted(() => {
    void refresh();
    try {
      hint.value = !localStorage.getItem(HINT_KEY) && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      // Stockage refusé (navigation privée) : pas d'indice.
    }
  });
  return {
    inbox,
    unread,
    refresh,
    markRead,
    readAllNow,
    confirmingAll,
    markingAll,
    toast,
    readAllError,
    readAllQuestion,
    confirmReadAll,
    archive,
    route,
    router,
    filter,
    setFilter,
    phone,
    wideQuery,
    wide,
    tabs,
    shown,
    groups,
    phoneGroups,
    hintId,
    acting,
    HINT_KEY,
    hint,
    hintSeen,
    archiveFrom,
    readFrom,
  };
}
