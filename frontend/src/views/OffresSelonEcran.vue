<script setup lang="ts">
import { defineAsyncComponent } from "vue";

import { usePhone } from "../composables/usePhone";

// Candidatures › Offres : la page neuve du téléphone (pages/OffresTelephone.vue, planches du 22.12), la page d'avant sur
// ordinateur (inchangée). Chacune se charge seulement quand elle s'affiche.
const OffresTelephone = defineAsyncComponent(() => import("../pages/OffresTelephone.vue"));
const OffersView = defineAsyncComponent(() => import("./OffersView.vue"));
const { phone } = usePhone();
</script>

<template>
  <OffresTelephone v-if="phone" />
  <OffersView v-else />
</template>
