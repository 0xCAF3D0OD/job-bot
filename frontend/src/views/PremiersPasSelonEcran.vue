<script setup lang="ts">
import { computed, defineAsyncComponent } from "vue";

import { usePhone } from "../composables/usePhone";

// Les premiers pas (/bienvenue) : la page neuve du téléphone (pages/PremiersPasTelephone.vue, planches du 29.12) sous
// 1 024 px, comme l'ancienne page qui y montrait sa version téléphone ; la page d'avant sur ordinateur (inchangée,
// refaite dans une PR à part). Chacune se charge seulement quand elle s'affiche.
const PremiersPasTelephone = defineAsyncComponent(() => import("../pages/PremiersPasTelephone.vue"));
const WelcomeView = defineAsyncComponent(() => import("./WelcomeView.vue"));
const { phone } = usePhone();
const { phone: large } = usePhone("(min-width: 1024px)");
const ordinateur = computed(() => large.value && !phone.value);
</script>

<template>
  <WelcomeView v-if="ordinateur" />
  <PremiersPasTelephone v-else />
</template>
