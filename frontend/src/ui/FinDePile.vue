<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";

// La dernière feuille d'une pile (planches Notifications et NotificationsRelances du 22.12) : elle recouvre la feuille
// précédente de 20 px et descend jusqu'en bas de l'écran, au moins 200 px ; son lien éventuel (« Choisir tes
// notifications ») centré, 48 px, 15 px gras bleu. Sans lien, elle ne dit rien (aria-hidden).
defineProps<{ to?: RouteLocationRaw; label?: string; layer: number; test?: string }>();
</script>

<template>
  <div
    :class="['ui-fin-pile', { vide: !to }]"
    :style="{ zIndex: layer }"
    :aria-hidden="to ? undefined : 'true'"
  >
    <RouterLink
      v-if="to"
      :to="to"
      class="ui-fin-pile-lien"
      :data-test="test"
    >
      {{ label }}
    </RouterLink>
  </div>
</template>

<style scoped>
.ui-fin-pile {
  position: relative; flex: 1 0 auto; box-sizing: border-box; min-height: var(--fond-min); margin: calc(-1 * var(--pile-over)) calc(-1 * var(--page-pad)) 0;
  padding: var(--notif-fin-haut) var(--page-pad) var(--space-6); background: var(--surface); border-top: 1px solid var(--line);
  border-radius: var(--pile-r) var(--pile-r) 0 0; box-shadow: 0 calc(-1 * var(--pile-lift)) var(--space-4) var(--pile-shadow);
}
.ui-fin-pile-lien {
  min-height: var(--btn-tertiary); display: flex; align-items: center; justify-content: center; color: var(--primary-text); font-size: var(--font-label);
  font-weight: var(--weight-bold); text-decoration: none;
}
.ui-fin-pile-lien:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; border-radius: var(--radius-sm); }
</style>
