<script setup lang="ts">
import Squelette from "./Squelette.vue";

// Une feuille de la pile pendant le chargement (planche CandidaturesChargement du 22.12) : la place du logo (32 px), deux
// lignes (62 % et 44 %), le carré de la note (44 px), aux mêmes mesures que la feuille chargée.
defineProps<{ layer: number }>();
</script>

<template>
  <li
    class="ui-pile-ligne"
    :style="{ zIndex: layer }"
  >
    <div class="ui-pile-carte ui-pile-attente">
      <Squelette class="sq-logo" />
      <span class="sq-texte">
        <Squelette class="sq-titre" />
        <Squelette class="sq-sous" />
      </span>
      <Squelette class="sq-note" />
    </div>
  </li>
</template>

<style scoped>
.ui-pile-attente { cursor: default; }
.sq-logo { width: var(--logo-tile-compact); height: var(--logo-tile-compact); border-radius: var(--radius-sm); }
.sq-texte { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--space-2); padding-top: var(--space-1); }
.sq-titre { width: 62%; height: var(--space-4); border-radius: var(--radius-sm); }
.sq-sous { width: 44%; height: var(--space-3); border-radius: var(--tab-gap); }
.sq-note { width: var(--target-min); height: var(--target-min); border-radius: var(--tile-r); }
</style>
