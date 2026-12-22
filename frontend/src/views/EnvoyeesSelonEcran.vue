<script setup lang="ts">
import { defineAsyncComponent } from "vue";

import { usePhone } from "../composables/usePhone";

// Candidatures › Envoyées : la page neuve du téléphone (pages/EnvoyeesTelephone.vue, planches du 22.12), la page d'avant
// sur ordinateur (inchangée ; elle sert aussi le Suivi ORP, /bilan/orp). Chacune se charge seulement quand elle s'affiche.
const EnvoyeesTelephone = defineAsyncComponent(() => import("../pages/EnvoyeesTelephone.vue"));
const ApplicationsView = defineAsyncComponent(() => import("./ApplicationsView.vue"));
const { phone } = usePhone();
</script>

<template>
  <EnvoyeesTelephone v-if="phone" />
  <ApplicationsView v-else />
</template>
