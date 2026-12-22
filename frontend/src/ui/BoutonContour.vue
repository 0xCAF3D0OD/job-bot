<script setup lang="ts">
// Le bouton à contour bleu sur toute la largeur (« Afficher 20 offres de plus », planche Candidatures du 22.12) : 48 px,
// trait de 1,5 px, coins ronds, 15 px gras.
// `petit` : le bouton « Ajouter » de la carte « Aucun rendez-vous à venir » (planche RendezVousAucunAVenir) : 44 px, à
// sa largeur, 20 px de chaque côté.
defineProps<{ petit?: boolean }>();
defineEmits<{ click: [] }>();
</script>

<template>
  <button
    type="button"
    class="ui-bouton-contour"
    :class="{ petit }"
    @click="$emit('click')"
  >
    <slot />
  </button>
</template>

<style scoped>
.ui-bouton-contour {
  all: unset; box-sizing: border-box; width: 100%; height: var(--btn-tertiary); display: flex; align-items: center; justify-content: center;
  border: var(--outline-w) solid var(--primary-graphic); border-radius: var(--target-half-l); background: var(--surface); color: var(--primary-text);
  font-size: var(--font-label); font-weight: var(--weight-bold); cursor: pointer; text-align: center;
}
.ui-bouton-contour.petit { flex: none; width: auto; height: var(--target-min); padding: 0 var(--space-5); }
.ui-bouton-contour:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>
