<script setup lang="ts">
import { computed, defineAsyncComponent } from "vue";

import { usePhone } from "../composables/usePhone";
import type { GroupKey } from "../lib/notifications/groups";

// La page d'un groupe de notifications : la page neuve du téléphone (pages/NotificationsGroupeTelephone.vue, planche
// NotificationsRelances du 22.12) sous 1 024 px ; l'ordinateur garde la page d'avant (inchangée).
defineProps<{ groupe: GroupKey }>();
const NotificationsGroupeTelephone = defineAsyncComponent(() => import("../pages/NotificationsGroupeTelephone.vue"));
const NotificationsGroupView = defineAsyncComponent(() => import("./NotificationsGroupView.vue"));
const { phone } = usePhone();
const { phone: wideQuery } = usePhone("(min-width: 1024px)");
const wide = computed(() => wideQuery.value && !phone.value);
</script>

<template>
  <NotificationsGroupView
    v-if="wide"
    :groupe="groupe"
  />
  <NotificationsGroupeTelephone
    v-else
    :groupe="groupe"
  />
</template>
