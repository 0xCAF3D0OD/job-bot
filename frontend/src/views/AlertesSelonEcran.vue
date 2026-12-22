<script setup lang="ts">
import { defineAsyncComponent } from "vue";

import { usePhone } from "../composables/usePhone";

// Candidatures › Alertes e-mail : la page neuve du téléphone (pages/AlertesTelephone.vue, planches du 22.12 soir, avec la
// page d'une recherche, /candidatures/alertes/:id), la page d'avant sur ordinateur (inchangée ; l'adresse d'une
// recherche y montre la liste). Chacune se charge seulement quand elle s'affiche.
const AlertesTelephone = defineAsyncComponent(() => import("../pages/AlertesTelephone.vue"));
const AlertsView = defineAsyncComponent(() => import("./AlertsView.vue"));
const { phone } = usePhone();
</script>

<template>
  <AlertesTelephone v-if="phone" />
  <AlertsView v-else />
</template>
