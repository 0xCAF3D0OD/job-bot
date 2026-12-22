<script setup lang="ts">
// Une feuille de fin de pile (planches Candidatures du 22.12) : « Afficher N offres de plus » sous les cartes, ou les
// liens d'« Autres offres ». Elle recouvre la feuille d'avant de 20 px (`suite`), sauf en tête de groupe.
// `hauteur` : la hauteur fixe de la planche (149 px avec le bouton, 205 px pendant le chargement).
defineProps<{ suite?: boolean; liens?: boolean; hauteur?: "plus" | "chargement" }>();
</script>

<template>
  <div :class="['ui-feuille', { suite, liens }, hauteur]">
    <slot />
  </div>
</template>

<style scoped>
.ui-feuille {
  position: relative; z-index: 5; flex: none; margin: 0 calc(-1 * var(--page-pad)); padding: var(--space-6) var(--page-pad); background: var(--surface);
  border-top: 1px solid var(--line); border-radius: var(--pile-r) var(--pile-r) 0 0; box-shadow: 0 calc(-1 * var(--pile-lift)) var(--space-4) var(--pile-shadow);
  display: flex; flex-direction: column;
}
.ui-feuille.suite { margin-top: calc(-1 * var(--pile-over)); }
.ui-feuille.liens { padding: var(--space-2) var(--page-pad) var(--space-6); }
.ui-feuille.plus { height: var(--feuille-plus); box-sizing: content-box; }
.ui-feuille.chargement { height: var(--feuille-chargement); box-sizing: content-box; }
</style>
