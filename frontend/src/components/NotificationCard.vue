<script setup lang="ts">
import type { InboxItem } from "../api/client";
import { useCarteNotification } from "../composables/useCarteNotification";
import { timeInCard } from "../lib/dates/dates";
import AppIcon from "./AppIcon.vue";
import ArchiveIcon from "./ArchiveIcon.vue";

// La logique est dans composables/useCarteNotification.ts, partagée avec la carte neuve du téléphone.
const props = withDefaults(defineProps<{ item: InboxItem; hint?: boolean }>(), { hint: false });
const emit = defineEmits<{ open: [item: InboxItem]; actions: [item: InboxItem]; archive: [item: InboxItem]; hinted: [] }>();
const { unread, text, kind, LABEL_MIN, root, offset, dragging, leaving, onPointerDown, onPointerMove, onPointerUp, onClickCapture } = useCarteNotification(props, emit);
// `root` : la référence du gabarit (ref="root").
void root;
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
