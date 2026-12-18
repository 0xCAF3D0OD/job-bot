<script setup lang="ts">
import { computed } from "vue";

import type { InboxItem } from "../api/client";
import { timeInCard } from "../lib/dates/dates";
import { notificationLine } from "../notificationKinds";
import AppIcon from "./AppIcon.vue";
import ArchiveIcon from "./ArchiveIcon.vue";
import BottomSheet from "./BottomSheet.vue";

// La feuille d'une notification (planches Notifications du 17.12, état « appui » ; accord de Kevin du 18.12) : ouverte
// par le « ⋯ » de la carte ou par l'appui long. En-tête : titre de la notification, première ligne du message · heure,
// croix ronde. Puis « Archiver » et, si elle n'est pas lue, « Marquer comme lu » : lignes de 56 px, 16/600, icône
// de 22 px à l'encre, un trait --line-soft de 1 px entre les deux.
const props = defineProps<{ item: InboxItem | null }>();
const emit = defineEmits<{ close: []; archive: [item: InboxItem]; read: [item: InboxItem] }>();

const subtitle = computed(() => {
  if (!props.item) return "";
  const line = notificationLine(props.item.message);
  const time = timeInCard(props.item.created_at);
  return line ? `${line} · ${time}` : time;
});
</script>

<template>
  <BottomSheet
    :open="item !== null"
    :title="item?.title ?? ''"
    :subtitle="subtitle"
    class="notif-actions-sheet"
    data-test="notification-actions"
    @close="emit('close')"
  >
    <div
      v-if="item"
      class="notif-actions-list"
    >
      <button
        type="button"
        class="notif-action"
        data-test="notification-action-archive"
        @click="emit('archive', item)"
      >
        <ArchiveIcon />Archiver
      </button>
      <button
        v-if="!item.read_at"
        type="button"
        class="notif-action"
        data-test="notification-action-read"
        @click="emit('read', item)"
      >
        <AppIcon name="done" />Marquer comme lu
      </button>
    </div>
  </BottomSheet>
</template>

<style scoped>
.notif-actions-sheet :deep(.sheet-title) { font-size: var(--font-title); line-height: var(--space-6); }
.notif-actions-sheet :deep(.sheet-subtitle) { margin: 0; }
.notif-actions-sheet :deep(.sheet-body) { display: block; padding-top: var(--space-2); }
.notif-action {
  display: flex; align-items: center; gap: var(--space-3); width: 100%; min-height: 56px; padding: 0 var(--space-1);
  border: 0; border-radius: 0; background: transparent;
  color: var(--text); font-size: var(--font-body); font-weight: var(--weight-semibold); text-align: left;
}
.notif-action + .notif-action { border-top: 1px solid var(--line-soft); }
.notif-action:hover:not(:disabled) { background: transparent; box-shadow: none; }
.notif-action .icon { flex: none; width: 22px; height: 22px; stroke-width: 2; color: var(--text); }
</style>
