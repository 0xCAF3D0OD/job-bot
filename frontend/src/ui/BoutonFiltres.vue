<script setup lang="ts">
import Icone from "./Icone.vue";

// Le bouton des filtres, au bout du champ de recherche (planches Candidatures et CandidaturesFiltre du 22.12) : 44 px,
// un trait fin à gauche, l'icône des réglages ; le nombre de filtres actifs en pastille bleue en haut à droite.
const props = defineProps<{ count: number; expanded?: boolean }>();
defineEmits<{ click: [] }>();
const label = () => (props.count ? `Filtres, ${props.count} ${props.count > 1 ? "actifs" : "actif"}` : "Filtres");
</script>

<template>
  <button
    type="button"
    class="ui-bouton-filtres"
    :aria-label="label()"
    aria-haspopup="dialog"
    :aria-expanded="expanded"
    data-test="filters-open"
    @click="$emit('click')"
  >
    <Icone
      name="reglages"
      :size="22"
    />
    <span
      v-if="count"
      class="ui-bouton-filtres-nombre"
      aria-hidden="true"
    >{{ count }}</span>
  </button>
</template>

<style scoped>
.ui-bouton-filtres {
  all: unset; box-sizing: border-box; position: relative; flex: none; width: var(--target-min); height: var(--target-min); margin-right: calc(-1 * var(--space-2));
  display: flex; align-items: center; justify-content: center; color: var(--text); border-left: 1px solid var(--line); cursor: pointer;
}
.ui-bouton-filtres:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: -2px; }
.ui-bouton-filtres-nombre {
  position: absolute; top: var(--space-1); right: var(--space-1); min-width: var(--pastille); height: var(--pastille); padding: 0 var(--space-1);
  box-sizing: border-box; border-radius: var(--radius-pill); background: var(--pastille-bleu); color: var(--on-primary);
  font-size: var(--font-caption); font-weight: var(--weight-bold); display: flex; align-items: center; justify-content: center;
}
</style>
