<script setup lang="ts">
import { computed, defineAsyncComponent } from "vue";

import { usePhone } from "../composables/usePhone";

// Les Notifications : la page neuve du téléphone (pages/NotificationsTelephone.vue, planches du 22.12) sous 1 024 px,
// là où l'ancienne pile s'affichait ; l'ordinateur garde la page d'avant (inchangée). Chacune se charge seulement quand elle s'affiche.
const NotificationsView = defineAsyncComponent(() => import("./NotificationsView.vue"));
const NotificationsTelephone = defineAsyncComponent(() => import("../pages/NotificationsTelephone.vue"));
const { phone } = usePhone();
const { phone: wideQuery } = usePhone("(min-width: 1024px)");
const wide = computed(() => wideQuery.value && !phone.value);
</script>

<template>
  <NotificationsView v-if="wide" />
  <NotificationsTelephone v-else />
</template>
