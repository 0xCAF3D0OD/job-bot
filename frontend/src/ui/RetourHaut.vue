<script setup lang="ts">
import Icone from "./Icone.vue";

// « Retour en haut » (planches Candidatures du 22.12) : la pastille sombre de 48 px en bas à droite de la liste, qui
// paraît quand la liste a défilé de plus de 360 px.
defineEmits<{ click: [] }>();
</script>

<template>
  <button
    type="button"
    class="ui-retour-haut"
    data-test="back-to-top"
    @click="$emit('click')"
  >
    <Icone
      name="fleche-haut"
      :size="18"
    />Retour en haut
  </button>
</template>

<style scoped>
.ui-retour-haut {
  all: unset; box-sizing: border-box; position: absolute; right: var(--space-4); bottom: var(--space-4); z-index: 50; height: var(--btn-tertiary);
  padding: 0 var(--retour-pad-fin) 0 var(--retour-pad); border-radius: var(--target-half-l); background: var(--retour-bg); color: var(--retour-texte);
  font-size: var(--font-label); font-weight: var(--weight-bold); display: flex; align-items: center; gap: var(--space-2); box-shadow: var(--retour-ombre); cursor: pointer;
}
.ui-retour-haut:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>
