<script setup lang="ts">
import { computed } from "vue";

import type { InboxItem } from "../api/client";
import { timeInCard } from "../lib/dates/dates";
import { notificationKind, notificationLine } from "../notificationKinds";
import AppIcon from "./AppIcon.vue";

// Une notification sur ordinateur (maquette du 8 novembre, NotificationsOrdinateur ; décision de Kevin du 01.12.2026,
// partie D) : sans icône (D23), le point « non lue » à gauche, puis exactement deux lignes à hauteur fixe : le titre,
// coupé par « … », et le sous-titre, la première ligne du message suivie de « · heure » ou « · date » (le message se
// coupe, l'heure jamais). Le libellé de l'action et son chevron passent à droite, centrés, pour ne pas ajouter de
// troisième ligne. Toute la ligne est un seul lien, qui la marque lue et ouvre sa page (décision du 2026-11-04). Sans
// page, un bouton qui la marque lue, sans libellé. Sur téléphone : NotificationCard.
const props = defineProps<{ item: InboxItem }>();
const emit = defineEmits<{ open: [item: InboxItem] }>();

const unread = computed(() => !props.item.read_at);
// Un message sur plusieurs lignes (liste d'offres) garde sa première.
const text = computed(() => notificationLine(props.item.message));
const kind = computed(() => notificationKind(props.item.kind));
</script>

<template>
  <component
    :is="item.link ? 'RouterLink' : 'button'"
    v-bind="item.link ? { to: item.link } : { type: 'button' }"
    :class="['notif-row', 'notif-row-plain', { unread }]"
    data-test="notification"
    @click="emit('open', item)"
  >
    <span
      :class="['notif-row-mark', { on: unread }]"
      :role="unread ? 'img' : undefined"
      :aria-label="unread ? 'non lue' : undefined"
      :data-test="unread ? 'unread-dot' : undefined"
    />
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
</template>

<style>
/* Sorti de style.css (allègement du 16.11, issue #797) : ces règles ne servent qu'ici, chargées avec ce composant. */
/* Deux lignes, chacune coupée par « … » (décision de Kevin du 01.12.2026, partie D) : la ligne a la même hauteur
   quel que soit le texte. */
.notif-row.notif-row-plain { align-items: center; }
.notif-row-plain .notif-row-body { display: flex; flex-direction: column; }
.notif-row-plain .notif-row-title { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.notif-row.unread .notif-row-title { font-weight: var(--weight-bold); }
.notif-row-sub { display: flex; min-width: 0; margin-top: var(--notif-3); font-size: var(--font-small); line-height: var(--leading-normal); color: var(--text-secondary); white-space: nowrap; }
.notif-row-text { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.notif-row-time { flex: none; white-space: pre; }
.notif-row-plain .notif-row-mark { margin-top: 0; }
@media (prefers-color-scheme: dark) {
:root:not([data-theme="light"]) .notif-row { --notif-unread: var(--primary-soft); }
}
:root[data-theme="dark"] .notif-row { --notif-unread: var(--primary-soft); }
.notif-row.notif-row-plain:hover { background: var(--band); }
.notif-row-plain.unread .notif-row-title { font-weight: var(--weight-bold); }
.notif-row-plain .notif-row-action { flex: none; margin-top: 0; white-space: nowrap; }
</style>
