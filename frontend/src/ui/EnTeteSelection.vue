<script setup lang="ts">
import Icone from "./Icone.vue";

// L'en-tête du mode sélection (planche CandidaturesSelection du 22.12) : la croix ronde « Quitter la sélection » (44 px,
// trait fin) et « N sélectionnées » en 24 px très gras ; dessous, la pastille-bouton « Toutes les expirées · N ».
defineProps<{ title: string; expired: number; allExpired: boolean }>();
defineEmits<{ quit: []; expired: [] }>();
</script>

<template>
  <div class="ui-selection-titre">
    <button
      type="button"
      class="ui-selection-quitter"
      aria-label="Quitter la sélection"
      data-test="multi-quit"
      @click="$emit('quit')"
    >
      <Icone
        name="croix"
        :size="20"
        :stroke="2.4"
      />
    </button>
    <h1
      class="ui-selection-nombre"
      aria-live="polite"
    >
      {{ title }}
    </h1>
  </div>
  <div
    v-if="expired > 0"
    class="ui-selection-outils"
  >
    <button
      type="button"
      class="ui-selection-expirees"
      :aria-pressed="allExpired"
      data-test="multi-expired"
      @click="$emit('expired')"
    >
      <Icone
        name="coche"
        :size="16"
        :stroke="3"
      />Toutes les expirées · {{ expired }}
    </button>
  </div>
</template>

<style scoped>
.ui-selection-titre { display: flex; align-items: center; gap: var(--space-3); height: var(--target-min); }
.ui-selection-quitter {
  all: unset; box-sizing: border-box; flex: none; width: var(--target-min); height: var(--target-min); border-radius: var(--target-half);
  border: var(--outline-w) solid var(--line); color: var(--text); display: flex; align-items: center; justify-content: center; cursor: pointer;
}
.ui-selection-nombre { margin: 0; font-size: var(--selection-titre); font-weight: var(--weight-heavy); letter-spacing: normal; color: var(--text); }
.ui-selection-outils { display: flex; }
.ui-selection-expirees {
  all: unset; box-sizing: border-box; height: var(--target-min); padding: 0 var(--space-4); border-radius: var(--target-half);
  border: var(--outline-w) solid var(--primary-graphic); background: var(--primary-soft); color: var(--primary-text);
  font-size: var(--font-small); font-weight: var(--weight-bold); display: flex; align-items: center; gap: var(--tab-gap); cursor: pointer;
}
.ui-selection-quitter:focus-visible, .ui-selection-expirees:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>
