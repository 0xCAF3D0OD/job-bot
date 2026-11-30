<script setup lang="ts">
// Le temps du chargement (docs/43 n° 3, planche « vide et chargement ») : des blocs gris à la forme du contenu, tout
// de suite (Kevin, 30.11.2026 : plus de page vide pendant 300 ms), à la taille du contenu final, remplacés sans saut.
// Une seule annonce « Chargement… » par zone (WCAG 4.1.3).
withDefaults(defineProps<{ heights?: string[]; columns?: number }>(), {
  heights: () => ["6rem", "6rem", "6rem"],
  columns: 1,
});
</script>

<template>
  <div
    class="loading-blocks"
    :style="{ '--loading-columns': columns }"
    role="status"
    data-test="loading"
  >
    <span class="visually-hidden">Chargement…</span>
    <span
      v-for="(height, index) in heights"
      :key="index"
      class="loading-block"
      :style="{ height }"
      aria-hidden="true"
    />
  </div>
</template>

<style>
/* Sorti de style.css (allègement du 16.11, issue #797) : ces règles ne servent qu'ici, chargées avec ce composant. */
@media (prefers-reduced-motion: reduce) {
.loading-block { animation: none; }
}
</style>
