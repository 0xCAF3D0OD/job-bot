<script setup lang="ts">
import { defineAsyncComponent } from "vue";

import { usePhone } from "../composables/usePhone";

// Compte : la page neuve du téléphone (pages/CompteTelephone.vue, planches du 22.12 soir), la page d'avant sur
// ordinateur (inchangée). Chacune se charge seulement quand elle s'affiche.
const CompteTelephone = defineAsyncComponent(() => import("../pages/CompteTelephone.vue"));
const AccountView = defineAsyncComponent(() => import("./AccountView.vue"));
const { phone } = usePhone();
</script>

<template>
  <CompteTelephone v-if="phone" />
  <AccountView v-else />
</template>
