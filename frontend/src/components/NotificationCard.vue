<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";

import type { InboxItem } from "../api/client";
import { timeInCard } from "../lib/dates/dates";
import { notificationKind, notificationLine } from "../notificationKinds";
import AppIcon from "./AppIcon.vue";
import ArchiveIcon from "./ArchiveIcon.vue";

// Une notification sur téléphone (planche Notifications du 01.12.2026 ; décision de Kevin du 01.12, partie D) : une
// carte cliquable (D29), un seul arrêt de tabulation, toujours sur deux lignes et à hauteur fixe. L'icône du type
// (24 px, sans fond), le titre sur une ligne (700 non lue, 500 lue), coupé par « … », puis le sous-titre sur une ligne :
// la première ligne du message, « · » et l'heure ou la date. Le message se coupe par « … », l'heure jamais. « Non lue »
// est dit par le point bleu (nom accessible, la couleur n'est jamais le seul repère).
// Toucher la carte la marque lue et ouvre sa page ; sans page, elle la marque lue.
// Planches Notifications du 17.12 (paquet 1, B.1 ; accord de Kevin du 18.12) : le « ⋯ » de 44 px prend la place du
// chevron et ouvre la feuille Archiver / Marquer comme lu, la même que l'appui long. Glisser la carte vers la gauche
// découvre « Archiver » (104 px). `hint` : à la première visite, la 1re carte s'écarte de 44 px, puis un anneau de
// 48 px se pose deux fois en son centre (rien en mouvement réduit, où le « ⋯ » suffit).
const props = withDefaults(defineProps<{ item: InboxItem; hint?: boolean }>(), { hint: false });
const emit = defineEmits<{ open: [item: InboxItem]; actions: [item: InboxItem]; archive: [item: InboxItem]; hinted: [] }>();

const unread = computed(() => !props.item.read_at);
const text = computed(() => notificationLine(props.item.message));
const kind = computed(() => notificationKind(props.item.kind));

// Le geste : au-delà de la moitié de l'action (52 px), la carte reste ouverte sur « Archiver » ; sinon elle revient.
const REVEAL = 104;
const SLOP = 8;
const HOLD_MS = 500;
const offset = ref(0);
const dragging = ref(false);
const revealed = computed(() => offset.value <= -REVEAL && !dragging.value);
let start: { x: number; y: number; base: number } | null = null;
let horizontal = false;
let swallowClick = false;
let holdTimer: ReturnType<typeof setTimeout> | undefined;

function stopHold(): void {
  clearTimeout(holdTimer);
  holdTimer = undefined;
}

function onPointerDown(event: PointerEvent): void {
  if (!event.isPrimary || event.button !== 0) return;
  if ((event.target as HTMLElement).closest(".notif-card-more")) return;
  start = { x: event.clientX, y: event.clientY, base: offset.value };
  horizontal = false;
  swallowClick = false;
  // L'appui long ouvre la feuille d'actions (planche, état « appui »).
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
    // Un geste vertical fait défiler la page : la carte ne bouge pas.
    if (Math.abs(dy) >= Math.abs(dx)) {
      start = null;
      return;
    }
    horizontal = true;
    dragging.value = true;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  }
  offset.value = Math.min(0, Math.max(-REVEAL, start.base + dx));
}

function onPointerUp(): void {
  stopHold();
  if (start && horizontal) {
    offset.value = offset.value < -REVEAL / 2 ? -REVEAL : 0;
    swallowClick = true;
  }
  start = null;
  horizontal = false;
  dragging.value = false;
}

// Après un geste, le clic qui suit n'ouvre pas la notification ; carte ouverte, un toucher la referme.
function onClickCapture(event: MouseEvent): void {
  if ((event.target as HTMLElement).closest(".notif-card-more")) return;
  if (!swallowClick && offset.value === 0) return;
  event.preventDefault();
  event.stopPropagation();
  // Le clic qui termine un geste est avalé ; un toucher sur une carte ouverte la referme.
  if (swallowClick) swallowClick = false;
  else offset.value = 0;
}

function archiveNow(): void {
  offset.value = 0;
  emit("archive", props.item);
}

onBeforeUnmount(stopHold);
</script>

<template>
  <div
    :class="['notif-item', { hint, revealed, dragging }]"
    data-test="notification-item"
  >
    <!-- Derrière la carte : « Archiver », atteint au glisser (le « ⋯ » est l’équivalent sans geste, WCAG 2.5.1). -->
    <button
      type="button"
      class="notif-swipe-action"
      :inert="!revealed"
      data-test="notification-swipe-archive"
      @click="archiveNow"
    >
      <ArchiveIcon /><span class="notif-swipe-label">Archiver</span>
    </button>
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
        :class="['block-row', 'notif-card', { unread }]"
        data-test="notification"
        draggable="false"
        @click="emit('open', item)"
      >
        <!-- §48 du 17.11 : le point bleu « Non lue » à gauche ; sa place reste sur les lignes lues, les icônes restent alignées. -->
        <span class="notif-card-lead">
          <span class="notif-card-dot-slot"><span
            v-if="unread"
            class="notif-card-dot"
            role="img"
            aria-label="Non lue"
            data-test="unread-dot"
          /></span>
          <span
            :class="['notif-card-icon', { late: kind.late }]"
            :data-icon="kind.icon"
          ><AppIcon :name="kind.icon" /></span>
        </span>
        <span class="block-row-text">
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
/* Valeurs du HTML de Notifications (01.12.2026) : carte de 72 px au moins, 14,5 et 18,5 px de marge intérieure (avec
   la bordure de 1,5 px), 16 px entre les colonnes ; titre 16/22 et sous-titre 14/20 avec 2 px
   au-dessus, rendus par une hauteur de ligne de 22 px (la grille de 4 refuse une marge de 2 px), chacun sur une ligne : la carte a la même hauteur quel que soit le texte. */
/* Le titre d'une notification lue : 500, valeur de la maquette (pas de jeton). */
/* 14,5 px en haut et en bas, 18,5 px sur les côtés : 76 px avec la bordure, comme la planche. À droite, 56 px : la place
   du « ⋯ » de 44 px posé à 4 px du bord (planches du 17.12). */
.notif-card { --notif-read: 500; --notif-pad: 14.5px 56px 14.5px 18.5px; }
.notifications-families .block-row.notif-card { padding: var(--notif-pad); }
.notif-card .notif-card-icon { display: flex; flex: none; color: var(--primary-graphic); }
.notif-card .notif-card-icon.late { color: var(--peach-text); }
.notif-card .notif-card-icon .icon { width: 24px; height: 24px; }
.notif-card-title { min-width: 0; font-size: var(--font-body); line-height: var(--row-title-lh); font-weight: var(--notif-read); color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.notif-card.unread .notif-card-title { font-weight: var(--weight-bold); }
.notif-card-sub { display: flex; min-width: 0; font-size: var(--font-small); line-height: var(--row-title-lh); color: var(--text-secondary); white-space: nowrap; }
.notif-card-text { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.notif-card-time { flex: none; white-space: pre; }
.notif-card-dot { flex: none; width: 8px; height: 8px; border-radius: var(--radius-pill); background: var(--primary-graphic); }
.notif-card-lead { display: flex; flex: none; align-items: center; gap: var(--space-2); }
.notif-card-dot-slot { display: flex; flex: none; width: 8px; height: 8px; }
.blocks-page .block-row.notif-card.unread, .notif-card.unread { background: color-mix(in srgb, var(--primary-soft) 50%, var(--surface)); }
/* Planches Notifications du 17.12 : « ⋯ » 44 × 44 à 4 px du bord droit, points de 20 px en --text-secondary ; derrière la
   carte, « Archiver » sur --swipe-under-bg (#ECE9E1, sombre #3A342D), 13 px 700, icône 22 px, 4 px entre les deux. */
.notif-item { --notif-swipe-font: 13px; position: relative; overflow: hidden; border-radius: var(--radius-sm); background: var(--swipe-under-bg); }
.notif-slide { position: relative; transition: transform var(--t-fast) var(--ease-standard); touch-action: pan-y; -webkit-touch-callout: none; user-select: none; }
.notif-item.dragging .notif-slide { transition: none; }
.notif-item.revealed .notif-slide, .notif-item.dragging .notif-slide { box-shadow: 4px 0 12px rgb(0 0 0 / 14%); }
.notif-card-more { position: absolute; top: 50%; right: var(--space-1); display: flex; align-items: center; justify-content: center; width: var(--target-min); height: var(--target-min); padding: 0; border: 0; border-radius: var(--radius-pill); background: transparent; color: var(--text-secondary); transform: translateY(-50%); }
.notif-card-more:hover:not(:disabled) { background: transparent; box-shadow: none; }
.notif-card-more .icon { width: 20px; height: 20px; stroke-width: 3; }
.notif-swipe-action { position: absolute; top: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--space-1); width: 104px; padding: 0; border: 0; border-radius: 0; background: transparent; color: var(--text); font-size: var(--notif-swipe-font); font-weight: var(--weight-bold); }
.notif-swipe-action:hover:not(:disabled) { background: transparent; box-shadow: none; }
.notif-swipe-action .icon { width: 22px; height: 22px; stroke-width: 2; }
/* L'indice de la première visite : la carte s'écarte de 44 px (1,1 s, après 0,8 s), « Archiver » réduit à son icône sur
   ces 44 px ; puis l'anneau --action de 48 px, trait de 3 px, se pose deux fois au centre (0,9 s chacun, après 2,2 s). */
.notif-item.hint .notif-swipe-action { width: var(--target-min); }
.notif-item.hint .notif-swipe-label { display: none; }
.notif-item.hint .notif-slide { animation: notif-nudge 1.1s cubic-bezier(0.2, 0, 0, 1) 0.8s 1 both; }
.notif-hold { position: absolute; top: 50%; left: 50%; width: 48px; height: 48px; box-sizing: border-box; border: 3px solid var(--action); border-radius: var(--radius-pill); opacity: 0; pointer-events: none; transform: translate(-50%, -50%); animation: notif-hold 0.9s ease-out 2.2s 2 both; }
@keyframes notif-nudge { 0%, 100% { transform: none; } 35%, 55% { transform: translateX(-44px); } }
@keyframes notif-hold { 0% { opacity: 0; transform: translate(-50%, -50%) scale(0.4); } 15% { opacity: 0.9; } 70% { opacity: 0.9; transform: translate(-50%, -50%) scale(1); } 100% { opacity: 0; transform: translate(-50%, -50%) scale(1.15); } }
@media (prefers-reduced-motion: reduce) {
  .notif-item.hint .notif-slide { animation: none; }
  .notif-hold { display: none; }
  .notif-slide { transition: none; }
}
</style>
