<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";

import Pastille from "./Pastille.vue";

// Les onglets en pastilles d'une rubrique au téléphone (planches du 22.12) : un rail de 48 px, trois onglets de même
// largeur, 40 px de haut ; l'onglet ouvert en blanc. Ce sont des liens (chaque onglet est une page) ; leur nombre en
// pastille de 20 px, bleu ou orange, rien à zéro. `loading` : les pastilles en gris, sans nombre (CandidaturesChargement).
export type Onglet = { value: string; label: string; to: RouteLocationRaw; count?: number; tone?: "bleu" | "orange"; hint?: string; test?: string };
defineProps<{ tabs: Onglet[]; selected: string; label: string; loading?: boolean }>();
</script>

<template>
  <nav
    class="ui-onglets"
    :aria-label="label"
  >
    <RouterLink
      v-for="tab in tabs"
      :key="tab.value"
      :to="tab.to"
      :class="['ui-onglet', { on: tab.value === selected }]"
      :aria-current="tab.value === selected ? 'page' : undefined"
      :data-test="tab.test"
    >
      {{ tab.label }}<Pastille
        v-if="loading ? tab.value !== 'suivi' && tab.count !== undefined : tab.count"
        :count="loading ? null : tab.count ?? null"
        :tone="tab.tone"
        :hint="tab.hint"
      />
    </RouterLink>
  </nav>
</template>

<style scoped>
.ui-onglets { display: flex; gap: var(--space-1); padding: var(--space-1); border-radius: var(--tabs-r); background: var(--tabs-bg); box-shadow: var(--tabs-ring); }
.ui-onglet {
  all: unset; box-sizing: border-box; flex: 1 1 0%; height: var(--btn-compact); padding: 0 var(--space-2); display: inline-flex; align-items: center;
  justify-content: center; gap: var(--tab-gap); border-radius: var(--tab-r); font-size: var(--font-label); font-weight: var(--weight-semibold);
  color: var(--text-tertiary); white-space: nowrap; cursor: pointer; position: relative;
}
/* La zone touchée fait 44 px de haut (contrôle f) ; le dessin de la planche garde ses 40 px. */
.ui-onglet::before { content: ""; position: absolute; inset: calc(var(--space-1) * -0.5) 0; }
.ui-onglet.on { background: var(--tab-on-bg); box-shadow: var(--tab-on-shadow); font-weight: var(--weight-bold); color: var(--text); }
.ui-onglet:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>
