<script setup lang="ts">
import AppIcon from "../components/AppIcon.vue";
import NotificationRow from "../components/NotificationRow.vue";
import { archiveNotification } from "../composables/inboxArchive";
import { useNotificationsGroupe } from "../composables/useNotificationsGroupe";
import type { GroupKey } from "../lib/notifications/groups";

// La page d'un groupe sur ordinateur (dès 1 024 px ; le téléphone : pages/NotificationsGroupeTelephone.vue, par
// NotificationsGroupeSelonEcran.vue). La logique est dans composables/useNotificationsGroupe.ts.
const props = defineProps<{ groupe: GroupKey }>();
const { markRead, group, back, items } = useNotificationsGroupe(props);
</script>

<template>
  <section class="band page-blocks-wide">
    <div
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
  </section>
</template>

<style>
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
</style>
