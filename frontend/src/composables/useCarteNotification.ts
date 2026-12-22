import { computed, onBeforeUnmount, ref } from "vue";

import type { InboxItem } from "../api/client";
import { notificationKind, notificationLine } from "../notificationKinds";

// Une notification sur téléphone : la ligne d'une feuille de la pile (paquet notifications du 18.12, planches
// Notifications, NotificationsGlisser et NotificationsArchivee ; réponses de Kevin du 21.12). Un seul arrêt de
// tabulation, toujours sur deux lignes et à hauteur fixe : l'icône du type (24 px, sans fond), le titre sur une ligne
// (700 non lue, 500 lue) et le sous-titre (la première ligne du message, « · » et l'heure ou la date), chacun coupé par
// « … », l'heure jamais. « Non lue » est dit aux lecteurs d'écran ; à la vue, par la feuille (bord bleu, fond bleuté).
// Toucher la ligne la marque lue et ouvre sa page ; sans page, elle la marque lue.
// Le « ⋯ » de 44 px et l'appui long ouvrent la feuille Archiver / Marquer comme lu (planches du 17.12, accord du 18.12).
// Glisser vers la gauche : une bande foncée « Archiver » apparaît derrière la ligne (ce n'est pas un bouton). Au-delà
// de 40 % de la largeur, au lâcher, la ligne sort en 220 ms, la bande s'efface, la place se referme en 300 ms, puis la
// notification est archivée (bandeau « Notification archivée · Annuler », 6 s). En dessous, la ligne revient.
// Mouvement réduit : un fondu de 150 ms. `hint` : à la première visite, la 1re ligne se décale de 44 px et montre le
// bord foncé avec l'icône, puis un anneau de 48 px se pose deux fois en son centre (rien en mouvement réduit).
// La logique (déplacée telle quelle depuis components/NotificationCard.vue le 22.12), partagée par l'ancienne carte et la
// carte neuve du téléphone (ui/CarteNotification.vue). `props` et `emit` : ceux de la carte.
type Emit = {
  (e: "open", item: InboxItem): void;
  (e: "actions", item: InboxItem): void;
  (e: "archive", item: InboxItem): void;
  (e: "hinted"): void;
};
export function useCarteNotification(props: { item: InboxItem; hint: boolean }, emit: Emit) {
  const unread = computed(() => !props.item.read_at);
  const text = computed(() => notificationLine(props.item.message));
  const kind = computed(() => notificationKind(props.item.kind));

  const THRESHOLD = 0.4;
  const SLOP = 8;
  const HOLD_MS = 500;
  const OUT_MS = 220;
  const CLOSE_MS = 300;
  const REDUCED_MS = 150;
  const LABEL_MIN = 88;
  const root = ref<HTMLElement | null>(null);
  const offset = ref(0);
  const dragging = ref(false);
  const leaving = ref(false);
  let start: { x: number; y: number } | null = null;
  let horizontal = false;
  let swallowClick = false;
  let holdTimer: ReturnType<typeof setTimeout> | undefined;

  function stopHold(): void {
    clearTimeout(holdTimer);
    holdTimer = undefined;
  }
  function width(): number {
    return root.value?.getBoundingClientRect().width || 390;
  }
  function reduced(): boolean {
    return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  }

  function onPointerDown(event: PointerEvent): void {
    if (leaving.value || !event.isPrimary || event.button !== 0) return;
    if ((event.target as HTMLElement).closest(".notif-card-more")) return;
    start = { x: event.clientX, y: event.clientY };
    horizontal = false;
    swallowClick = false;
    // L'appui long ouvre la feuille d'actions (planche du 17.12, état « appui »).
    holdTimer = setTimeout(() => {
      holdTimer = undefined;
      start = null;
      swallowClick = true;
      emit("actions", props.item);
    }, HOLD_MS);
  }

  function onPointerMove(event: PointerEvent): void {
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!horizontal) {
      if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return;
      stopHold();
      // Un geste vertical fait défiler la page : la ligne ne bouge pas.
      if (Math.abs(dy) >= Math.abs(dx)) {
        start = null;
        return;
      }
      horizontal = true;
      dragging.value = true;
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    }
    offset.value = Math.min(0, Math.max(-width(), dx));
  }

  function onPointerUp(): void {
    stopHold();
    if (start && horizontal) {
      swallowClick = true;
      if (-offset.value >= width() * THRESHOLD) leave();
      else offset.value = 0;
    }
    start = null;
    horizontal = false;
    dragging.value = false;
  }

  // La ligne sort, la bande s'efface, la feuille se referme sur la feuille du dessous, puis l'archivage.
  function leave(): void {
    leaving.value = true;
    const sheet = root.value?.closest<HTMLElement>("li");
    if (reduced() || !sheet) {
      if (sheet) {
        sheet.style.transition = `opacity ${REDUCED_MS}ms linear`;
        sheet.style.opacity = "0";
      }
      setTimeout(done, REDUCED_MS);
      return;
    }
    offset.value = -width();
    setTimeout(() => {
      const over = Number.parseFloat(getComputedStyle(sheet).getPropertyValue("--sheet-over")) || 20;
      sheet.style.height = `${sheet.getBoundingClientRect().height}px`;
      sheet.style.overflow = "hidden";
      void sheet.offsetHeight;
      sheet.style.transition = `height ${CLOSE_MS}ms cubic-bezier(.2, 0, 0, 1)`;
      sheet.style.height = `${over}px`;
      setTimeout(done, CLOSE_MS);
    }, OUT_MS);
  }
  function done(): void {
    emit("archive", props.item);
  }

  // Après un geste, le clic qui suit n'ouvre pas la notification.
  function onClickCapture(event: MouseEvent): void {
    if ((event.target as HTMLElement).closest(".notif-card-more")) return;
    if (!swallowClick && !leaving.value) return;
    event.preventDefault();
    event.stopPropagation();
    swallowClick = false;
  }

  onBeforeUnmount(stopHold);
  return {
    unread,
    text,
    kind,
    THRESHOLD,
    SLOP,
    HOLD_MS,
    OUT_MS,
    CLOSE_MS,
    REDUCED_MS,
    LABEL_MIN,
    root,
    offset,
    dragging,
    leaving,
    start,
    horizontal,
    swallowClick,
    holdTimer,
    stopHold,
    width,
    reduced,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    leave,
    done,
    onClickCapture,
  };
}
