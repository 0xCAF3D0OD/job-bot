<script setup lang="ts">
import Icone from "./Icone.vue";

// Un filtre actif, sous les onglets (planche CandidaturesFiltre du 22.12) : une pastille-bouton de 36 px, bleu pâle,
// 14 px demi-gras, la croix de 14 px ; la toucher retire le filtre.
defineProps<{ label: string; croix?: boolean }>();
defineEmits<{ click: [] }>();
</script>

<template>
  <button
    type="button"
    class="ui-puce"
    :aria-label="croix === false ? undefined : `Retirer le filtre ${label}`"
    data-test="offer-filter-chip"
    @click="$emit('click')"
  >
    {{ label }}<Icone
      v-if="croix !== false"
      name="croix"
      :size="14"
      :stroke="2.6"
    />
  </button>
</template>

<style scoped>
.ui-puce {
  all: unset; box-sizing: border-box; height: var(--puce-h); padding: 0 var(--puce-pad-fin) 0 var(--puce-pad); border-radius: var(--puce-r);
  background: var(--primary-soft); color: var(--primary-text); font-size: var(--font-small); font-weight: var(--weight-semibold);
  display: inline-flex; align-items: center; gap: var(--space-2); white-space: nowrap; cursor: pointer;
}
.ui-puce:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>
