<script setup lang="ts">
// La liste numérotée des parties d'une étape (StepList, planches OnboardingAlerte4* et OnboardingCestPret du 29.12) :
// toutes les parties visibles d'un coup, séparées par un trait (NN/g heuristique 6). Les parties : ui/PartieEtape.vue.
defineProps<{ label: string }>();
</script>

<template>
  <ol
    class="ui-liste-etapes"
    :aria-label="label"
  >
    <slot />
  </ol>
</template>

<style scoped>
.ui-liste-etapes { margin: 0; padding: 0; }
.ui-liste-etapes > :deep(li + li) { border-top: 1px solid var(--line); }
</style>
