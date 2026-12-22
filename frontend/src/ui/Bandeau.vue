<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";

import Icone from "./Icone.vue";

// Le bandeau d'avertissement sous les onglets (planche CandidaturesAlerteIllisible du 22.12) : 52 px au moins, fond et
// trait orange pâle, coins de 16 px ; l'icône d'alerte, la phrase en 15 px demi-gras, le chevron. C'est un lien.
defineProps<{ to: RouteLocationRaw; test?: string }>();
</script>

<template>
  <RouterLink
    :to="to"
    class="ui-bandeau"
    :data-test="test"
  >
    <Icone
      name="alerte"
      :size="20"
    />
    <span class="ui-bandeau-texte"><slot /></span>
    <Icone
      name="chevron-droite"
      :size="18"
    />
  </RouterLink>
</template>

<style scoped>
.ui-bandeau {
  all: unset; box-sizing: border-box; display: flex; align-items: center; gap: var(--space-3); min-height: var(--bandeau-min); padding: 0 var(--space-3) 0 var(--space-4);
  border-radius: var(--space-4); background: var(--warning-box-bg); border: 1px solid var(--warning-box-line); color: var(--warning-box-text);
  font-size: var(--font-label); font-weight: var(--weight-semibold); cursor: pointer;
}
.ui-bandeau:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
.ui-bandeau-texte { flex: 1; min-width: 0; }
.ui-bandeau > :deep(svg) { flex: none; }
</style>
