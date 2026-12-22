<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRoute } from "vue-router";

import AppIcon from "../components/AppIcon.vue";
import NotificationRow from "../components/NotificationRow.vue";
import { archiveNotification } from "../composables/inboxArchive";
import { usePhone } from "../composables/usePhone";
import { dayFamily, dayGroup, timeInCard } from "../lib/dates/dates";
import { dayFromSlug, GROUPS, type GroupKey } from "../lib/notifications/groups";
import { useInbox } from "../composables/useInbox";
import { notificationLine } from "../notificationKinds";
import "../lib/notifications/notifPile.css";

// La page d'un groupe de notifications (paquet notifications du 18.12, planche NotificationsRelances ; réponses de Kevin
// du 21.12, point 3) : ouverte par la feuille « Relances » ou « Nouvelles offres » de la pile, au lieu de la déplier sur
// place. En-tête de sous-page (retour aux Notifications, le nom du groupe), puis une feuille par notification du groupe
// et de son jour (« ?jour= »), avec un chevron ; la toucher la marque lue et ouvre sa page (une relance ouvre Envoyées).
// « ?filtre=non-lues » : seulement les non lues, comme la liste d'où l'on vient. Sur ordinateur (planche
// NotificationsGroupeOrdinateur du 22.12) : le lien « Notifications », le titre, une carte de lignes à 2 niveaux
// (NotificationRow, action en lien à droite, « ··· » qui archive) ; les jours y sont ceux de l'ordinateur (dayGroup).
const props = defineProps<{ groupe: GroupKey }>();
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
</script>

<template>
  <section :class="['band', { 'page-blocks-wide': wide }]">
    <div
      v-if="wide"
      class="container notif-group-wide"
      data-test="notifications-group"
    >
      <RouterLink
        :to="back"
        class="notif-group-back"
        data-test="notifications-back"
      >
        <AppIcon name="arrow-left" />Notifications
      </RouterLink>
      <h1>{{ group.title }}</h1>
      <ul
        v-if="items.length"
        class="notifications-card"
      >
        <li
          v-for="item in items"
          :key="item.id"
        >
          <NotificationRow
            :item="item"
            @open="markRead"
            @archive="archiveNotification"
          />
        </li>
      </ul>
    </div>
    <div
      v-else
      class="container notif-group-page"
      data-test="notifications-group"
    >
      <header class="notifications-head">
        <RouterLink
          :to="back"
          class="icon-button icon-only"
          aria-label="Retour aux notifications"
          data-test="notifications-back"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <h1>{{ group.title }}</h1>
      </header>
      <ol class="notif-group-list">
        <li
          v-for="item in items"
          :key="item.id"
          :class="['notif-sheet', { unread: !item.read_at }]"
        >
          <component
            :is="item.link ? 'RouterLink' : 'button'"
            v-bind="item.link ? { to: item.link } : { type: 'button' }"
            :class="['notif-card', 'notif-group', { unread: !item.read_at }]"
            data-test="notification"
            @click="markRead(item)"
          >
            <span
              v-if="!item.read_at"
              class="visually-hidden"
            >Non lue, </span>
            <span class="notif-card-icon"><AppIcon :name="group.icon" /></span>
            <span class="notif-card-text-col">
              <span class="notif-card-title">{{ item.title }}</span>
              <span class="notif-card-sub"><span
                v-if="notificationLine(item.message)"
                class="notif-card-text"
              ><span class="visually-hidden">, </span>{{ notificationLine(item.message) }}</span><span class="notif-card-time"><span class="visually-hidden">, </span><span
                v-if="notificationLine(item.message)"
                aria-hidden="true"
              > · </span>{{ timeInCard(item.created_at) }}</span></span>
            </span>
            <AppIcon
              class="notif-group-chevron"
              name="chevron"
            />
          </component>
        </li>
        <li
          class="notif-sheet notif-pile-end"
          aria-hidden="true"
        />
      </ol>
    </div>
  </section>
</template>

<style>
/* Planche NotificationsRelances : la première feuille à 16 px sous l'en-tête ; la dernière, vide, descend jusqu'en bas.
   Les feuilles et leurs lignes : lib/notifications/notifPile.css. */
.notif-group-page { display: flex; flex-direction: column; min-height: 100dvh; box-sizing: border-box; padding-bottom: 0; }
/* Ordinateur (planche NotificationsGroupeOrdinateur du 22.12) : 720 px de contenu ; « ← Notifications » 15/700 à 16 px du haut ; titre
   32 px à 8 px ; la carte à 24 px, comme celles de la page Notifications. */
.notif-group-wide { --notif-card-line: var(--surface-muted); --notif-card-shadow: 0 1px 2px rgba(27, 31, 42, .04), 0 4px 12px rgba(27, 31, 42, .04); display: grid; justify-items: start; max-width: 768px; padding-top: var(--space-4); padding-bottom: var(--space-12); }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .notif-group-wide { --notif-card-line: var(--line); --notif-card-shadow: none; } }
:root[data-theme="dark"] .notif-group-wide { --notif-card-line: var(--line); --notif-card-shadow: none; }
.notif-group-back { display: inline-flex; align-items: center; gap: var(--space-2); min-height: var(--space-6); color: var(--primary-text); font-size: var(--font-label); font-weight: var(--weight-bold); text-decoration: none; }
.notif-group-back .icon { width: var(--space-4); height: var(--space-4); }
.notif-group-wide h1 { margin: var(--space-2) 0 0; font-size: var(--font-page); line-height: var(--space-8); font-weight: var(--weight-heavy); }
.band.page-blocks-wide:has(> .notif-group-wide) { background: var(--bg); }
.page-blocks-wide .notif-group-wide ul.notifications-card { justify-self: stretch; min-width: 0; margin-top: var(--space-6); padding: 0 var(--space-5); border: 1px solid var(--notif-card-line); box-shadow: var(--notif-card-shadow); overflow: visible; }
.notif-group-wide .notifications-card li + li { border-top: 1px solid var(--line); }
.notif-group-list { display: flex; flex: 1 1 auto; flex-direction: column; margin: var(--space-4) 0 0; padding: 0; list-style: none; }
</style>
