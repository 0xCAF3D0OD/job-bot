<script setup lang="ts">
import { computed, defineAsyncComponent } from "vue";
import { useRoute } from "vue-router";

import { usePhone } from "../composables/usePhone";

// Candidatures › Rendez-vous : la page neuve du téléphone (pages/RendezVousTelephone.vue, planches du 22.12), la page
// d'avant sur ordinateur (inchangée). La feuille complète (?feuille=, avec le Carnet ORP) reste la page d'avant, aussi
// au téléphone : elle n'est pas dans le paquet du 22.12. Chacune se charge seulement quand elle s'affiche.
const RendezVousTelephone = defineAsyncComponent(() => import("../pages/RendezVousTelephone.vue"));
const OrpMeetingView = defineAsyncComponent(() => import("./OrpMeetingView.vue"));
const { phone } = usePhone();
const route = useRoute();
const sheet = computed(() => typeof route.query.feuille === "string");
</script>

<template>
  <RendezVousTelephone v-if="phone && !sheet" />
  <OrpMeetingView v-else />
</template>
