<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from "vue";

import type { InboxItem } from "../api/client";
import { timeInCard } from "../lib/dates/dates";
import { notificationKind, notificationLine } from "../notificationKinds";
import AppIcon from "./AppIcon.vue";
import ArchiveIcon from "./ArchiveIcon.vue";

// Une notification sur ordinateur (planches NotificationsPageOrdinateur du 22.12, paquet ordinateur-4 ; 2 niveaux, décision
// de Kevin du 01.12.2026, partie D) : sans icône (D23), le point bleu « non lue » à gauche et le titre en gras, puis deux
// lignes : le titre, coupé par « … », et la première ligne du message suivie de « · heure » ou « · date » (le message se
// coupe, l'heure jamais). L'action et son chevron à droite, en lien. Toute la ligne est un seul lien, qui la marque lue et
// ouvre sa page (décision du 2026-11-04) ; sans page, un bouton qui la marque lue, sans libellé. Au survol et au focus
// clavier, « ··· » ouvre un menu avec « Archiver » (NotificationsPageOrdinateurMenu ; réponses de Maquette du 22.12, 3) :
// il reste ouvert tant que le pointeur ou le focus y est, Échap le ferme. Sur téléphone : NotificationCard.
const props = defineProps<{ item: InboxItem }>();
const emit = defineEmits<{ open: [item: InboxItem]; archive: [item: InboxItem] }>();

const unread = computed(() => !props.item.read_at);
// Un message sur plusieurs lignes (liste d'offres) garde sa première.
const text = computed(() => notificationLine(props.item.message));
const kind = computed(() => notificationKind(props.item.kind));

const open = ref(false);
const line = ref<HTMLElement | null>(null);
const more = ref<HTMLButtonElement | null>(null);
const first = ref<HTMLButtonElement | null>(null);

function outside(event: PointerEvent): void {
  if (!line.value?.contains(event.target as Node)) close(false);
}
function close(refocus: boolean): void {
  if (!open.value) return;
  open.value = false;
  document.removeEventListener("pointerdown", outside);
  if (refocus) more.value?.focus();
}
async function toggle(): Promise<void> {
  if (open.value) return close(true);
  open.value = true;
  document.addEventListener("pointerdown", outside);
  await nextTick();
  first.value?.focus();
}
// Le focus quitte la ligne (Tab) : le menu se ferme.
function leave(event: FocusEvent): void {
  if (!line.value?.contains(event.relatedTarget as Node | null)) close(false);
}
function archive(): void {
  close(false);
  emit("archive", props.item);
}
onBeforeUnmount(() => document.removeEventListener("pointerdown", outside));
</script>

<template>
  <div
    ref="line"
    :class="['notif-line', { 'is-open': open }]"
    @keydown.esc="close(true)"
    @focusout="leave"
  >
    <component
      :is="item.link ? 'RouterLink' : 'button'"
      v-bind="item.link ? { to: item.link } : { type: 'button' }"
      :class="['notif-row', 'notif-row-plain', { unread }]"
      data-test="notification"
      @click="emit('open', item)"
    >
      <span
        class="notif-row-mark"
        aria-hidden="true"
      />
      <span
        v-if="unread"
        class="visually-hidden"
        data-test="unread-label"
      >Non lue, </span>
      <span class="notif-row-body">
        <strong class="notif-row-title">{{ item.title }}</strong>
        <span class="notif-row-sub"><span
          v-if="text"
          class="notif-row-text"
        ><span class="visually-hidden">, </span>{{ text }}</span><span class="notif-row-time"><span class="visually-hidden">, </span><span
          v-if="text"
          aria-hidden="true"
        > · </span>{{ timeInCard(item.created_at) }}</span></span>
      </span>
      <span
        v-if="item.link && kind.action"
        class="notif-row-action"
        data-test="notification-action"
      >{{ kind.action }}<AppIcon name="chevron" /></span>
    </component>
    <div class="notif-line-more">
      <button
        ref="more"
        type="button"
        class="notif-line-more-button"
        aria-haspopup="menu"
        :aria-expanded="open"
        aria-label="Plus d’actions sur la notification"
        data-test="notification-more"
        @click="toggle"
      >
        <AppIcon name="more" />
      </button>
      <div
        v-if="open"
        class="notif-line-menu"
        role="menu"
        data-test="notification-menu"
      >
        <button
          ref="first"
          type="button"
          role="menuitem"
          class="notif-line-menu-item"
          data-test="notification-archive"
          @click="archive"
        >
          <ArchiveIcon />Archiver
        </button>
      </div>
    </div>
  </div>
</template>

<style>
/* Sorti de style.css (allègement du 16.11, issue #797) : ces règles ne servent qu'ici, chargées avec ce composant.
   Planches NotificationsPageOrdinateur du 22.12 : ligne de 12 px en haut et en bas, point de 8 px (--action) à 8 px du haut,
   12 px avant le texte ; titre 15/22 (800 non lue, 600 lue), détail 13/20 à 2 px ; action 14/700 et chevron de 16 px. */
.notif-row.notif-row-plain { --notif-line-title: 15px; --notif-line-sub: 13px; --notif-line-2: 2px; --notif-dot: 8px; }
.notif-line { --notif-more: 44px; --notif-menu-w: 220px; --notif-menu-shadow: 0 12px 32px rgba(27, 31, 42, .16); --notif-menu-r: 16px; --notif-item-r: 12px; position: relative; display: flex; align-items: center; gap: var(--space-3); }
.notif-row.notif-row-plain { display: flex; flex: 1; min-width: 0; align-items: flex-start; gap: var(--space-3); padding: var(--space-3) 0; background: transparent; }
.notif-row.notif-row-plain:hover, .notif-row.notif-row-plain.unread, .notif-row.notif-row-plain.unread:hover { background: transparent; }
.notif-row-plain .notif-row-mark { flex: none; width: var(--notif-dot); height: var(--notif-dot); margin-top: var(--space-2); border-radius: var(--radius-pill); }
.notif-row-plain.unread .notif-row-mark { background: var(--action); }
.notif-row-plain .notif-row-body { display: flex; flex: 1; flex-direction: column; gap: 0; min-width: 0; }
.notif-row-plain .notif-row-title { flex: 0 1 auto; min-width: 0; font-size: var(--notif-line-title); line-height: var(--space-5); font-weight: var(--weight-semibold); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.notif-row-plain.unread .notif-row-title { font-weight: var(--weight-heavy); }
.notif-row-plain:hover .notif-row-title { text-decoration: underline; }
.notif-row-plain .notif-row-sub { display: flex; min-width: 0; margin-top: var(--notif-line-2); font-size: var(--notif-line-sub); line-height: var(--space-5); color: var(--text-secondary); white-space: nowrap; }
.notif-row-text { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.notif-row-time { flex: none; white-space: pre; }
.notif-row-plain .notif-row-action { flex: none; align-self: flex-start; gap: var(--space-1); margin-top: var(--notif-line-2); font-size: var(--font-small); white-space: nowrap; }
/* « ··· » : 44 px, au survol et au focus de la ligne (et tant que le menu est ouvert), 12 px après l'action. */
.notif-line-more { position: relative; display: none; flex: none; }
.notif-line:is(:hover, :focus-within, .is-open) .notif-line-more { display: block; }
.notif-line-more-button, .notif-line-more-button:hover:not(:disabled) { width: var(--notif-more); height: var(--notif-more); min-height: var(--notif-more); justify-content: center; padding: 0; border: 0; border-radius: var(--radius-pill); background: transparent; color: var(--text); box-shadow: none; }
.notif-line-more-button:hover:not(:disabled) { background: var(--band); }
.notif-line-more-button:focus-visible, .notif-line.is-open .notif-line-more-button { outline: 2px solid var(--action); outline-offset: -2px; }
/* Le menu (planche NotificationsPageOrdinateurMenu) : 220 px, 8 px de marge, contour --line-strong, coins de 16, ombre ;
   l'entrée de 44 px, coins de 12, --primary-soft au survol et au focus. */
.notif-line-menu { position: absolute; top: 100%; left: calc(-1 * var(--space-4)); z-index: 30; width: var(--notif-menu-w); box-sizing: border-box; padding: var(--space-2); border: 1px solid var(--line-strong); border-radius: var(--notif-menu-r); background: var(--surface); box-shadow: var(--notif-menu-shadow); }
.notif-line-menu-item, .notif-line-menu-item:hover:not(:disabled) { display: flex; width: 100%; min-height: var(--target-min); gap: var(--space-3); padding: 0 var(--space-3); border: 0; border-radius: var(--notif-item-r); background: transparent; color: var(--text); font-size: var(--font-label); font-weight: var(--weight-medium); box-shadow: none; }
.notif-line-menu-item:is(:hover, :focus-visible) { background: var(--primary-soft); outline: none; }
.notif-line-menu-item .icon { width: var(--space-5); height: var(--space-5); color: var(--primary-text); }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .notif-line { --notif-menu-shadow: 0 12px 32px rgba(0, 0, 0, .5); } }
:root[data-theme="dark"] .notif-line { --notif-menu-shadow: 0 12px 32px rgba(0, 0, 0, .5); }
</style>
