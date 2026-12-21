<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";

import type { InboxItem } from "../api/client";
import { timeInCard } from "../lib/dates/dates";
import { notificationKind, notificationLine } from "../notificationKinds";
import AppIcon from "./AppIcon.vue";
import ArchiveIcon from "./ArchiveIcon.vue";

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
const props = withDefaults(defineProps<{ item: InboxItem; hint?: boolean }>(), { hint: false });
const emit = defineEmits<{ open: [item: InboxItem]; actions: [item: InboxItem]; archive: [item: InboxItem]; hinted: [] }>();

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
</script>

<template>
  <div
    ref="root"
    :class="['notif-item', { hint, dragging, leaving }]"
    data-test="notification-item"
  >
    <!-- Derrière la ligne : la bande « Archiver », découverte au glisser. Ce n’est pas un bouton : le « ⋯ » est
         l’équivalent sans geste (WCAG 2.5.1). -->
    <span
      class="notif-under"
      aria-hidden="true"
      data-test="notification-swipe-band"
    ><span
      :class="['notif-under-label', { 'is-short': -offset < LABEL_MIN }]"
      :style="offset ? { width: `${-offset}px` } : undefined"
    ><ArchiveIcon /><span class="notif-swipe-label">Archiver</span></span></span>
    <div
      class="notif-slide"
      :style="offset ? { transform: `translateX(${offset}px)` } : undefined"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @click.capture="onClickCapture"
      @contextmenu.prevent
    >
      <component
        :is="item.link ? 'RouterLink' : 'button'"
        v-bind="item.link ? { to: item.link } : { type: 'button' }"
        :class="['notif-card', { unread }]"
        data-test="notification"
        draggable="false"
        @click="emit('open', item)"
      >
        <span
          v-if="unread"
          class="visually-hidden"
          data-test="unread-label"
        >Non lue, </span>
        <span
          :class="['notif-card-icon', { late: kind.late }]"
          :data-icon="kind.icon"
        ><AppIcon :name="kind.icon" /></span>
        <span class="notif-card-text-col">
          <span class="notif-card-title">{{ item.title }}</span>
          <span class="notif-card-sub"><span
            v-if="text"
            class="notif-card-text"
          ><span class="visually-hidden">, </span>{{ text }}</span><span class="notif-card-time"><span class="visually-hidden">, </span><span
            v-if="text"
            aria-hidden="true"
          > · </span>{{ timeInCard(item.created_at) }}</span></span>
        </span>
      </component>
      <button
        type="button"
        class="notif-card-more"
        :aria-label="`Plus d’actions : ${item.title}`"
        aria-haspopup="dialog"
        data-test="notification-more"
        @click="emit('actions', item)"
      >
        <AppIcon name="more" />
      </button>
      <span
        v-if="hint"
        class="notif-hold"
        aria-hidden="true"
        data-test="notification-hint"
        @animationend="emit('hinted')"
      />
    </div>
  </div>
</template>

<style>
/* La ligne et ses textes : lib/notifications/notifPile.css. Ici, le glisser et l'indice. */
.notif-item { --notif-swipe-font: 13px; --notif-item-r: 26px; position: relative; overflow: hidden; border-radius: var(--notif-item-r) var(--notif-item-r) 0 0; }
/* La ligne glisse sur sa bande : le fond de la feuille, sans ombre (la limite avec la bande reste nette). */
.notif-slide { position: relative; background: var(--sheet-bg, var(--surface)); transition: transform 200ms var(--ease-soft); touch-action: pan-y; -webkit-touch-callout: none; user-select: none; }
.notif-item.dragging .notif-slide { transition: none; }
.notif-item.leaving .notif-slide { transition: transform 220ms var(--ease-soft); }
.notif-card-more { position: absolute; top: 50%; right: var(--space-1); display: flex; align-items: center; justify-content: center; width: var(--target-min); height: var(--target-min); padding: 0; border: 0; border-radius: var(--radius-pill); background: transparent; color: var(--text-secondary); transform: translateY(-50%); }
.notif-card-more:hover:not(:disabled) { background: transparent; box-shadow: none; }
.notif-card-more .icon { width: 20px; height: 20px; stroke-width: 3; }
/* La bande (planche NotificationsGlisser) : --swipe-discard (#1B1F2A, sombre #171411), texte blanc (sombre #F3EEE6), la
   hauteur de la ligne, l'arrondi de la feuille en haut. L'icône 22 px au-dessus de « Archiver » 13 px 700, 4 px entre
   les deux, centrés dans la place découverte ; sur moins de 88 px, l'icône seule. */
.notif-under { position: absolute; inset: 0; display: flex; justify-content: flex-end; background: var(--swipe-discard); color: var(--swipe-text, #FFFFFF); transition: opacity 150ms linear; }
.notif-item.leaving .notif-under { opacity: 0; transition-delay: 220ms; }
.notif-under-label { display: flex; flex: none; flex-direction: column; align-items: center; justify-content: center; gap: var(--space-1); width: var(--target-min); font-size: var(--notif-swipe-font); font-weight: var(--weight-bold); }
.notif-under-label.is-short .notif-swipe-label { display: none; }
.notif-under-label .icon { width: 22px; height: 22px; stroke-width: 2; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .notif-under { --swipe-text: #F3EEE6; } }
:root[data-theme="dark"] .notif-under { --swipe-text: #F3EEE6; }
/* L'indice de la première visite : la ligne se décale de 44 px (1,1 s, après 0,8 s) et montre le bord foncé avec
   l'icône ; puis l'anneau --action de 48 px, trait de 3 px, se pose deux fois au centre (0,9 s chacun, après 2,2 s). */
.notif-item.hint .notif-slide { animation: notif-nudge 1.1s cubic-bezier(0.2, 0, 0, 1) 0.8s 1 both; }
.notif-hold { position: absolute; top: 50%; left: 50%; width: 48px; height: 48px; box-sizing: border-box; border: 3px solid var(--action); border-radius: var(--radius-pill); opacity: 0; pointer-events: none; transform: translate(-50%, -50%); animation: notif-hold 0.9s ease-out 2.2s 2 both; }
@keyframes notif-nudge { 0%, 100% { transform: none; } 35%, 55% { transform: translateX(-44px); } }
@keyframes notif-hold { 0% { opacity: 0; transform: translate(-50%, -50%) scale(0.4); } 15% { opacity: 0.9; } 70% { opacity: 0.9; transform: translate(-50%, -50%) scale(1); } 100% { opacity: 0; transform: translate(-50%, -50%) scale(1.15); } }
@media (prefers-reduced-motion: reduce) {
  .notif-item.hint .notif-slide { animation: none; }
  .notif-hold { display: none; }
  .notif-slide, .notif-item.leaving .notif-slide { transition: none; }
}
</style>
