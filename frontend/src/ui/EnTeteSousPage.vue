<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";

import { FORMES_NOTIFICATION } from "./formesNotification";
import Icone from "./Icone.vue";

// L'en-tête d'une sous-page au téléphone (planches Notifications et NotificationsRelances du 22.12) : la flèche de
// retour dans un rond de 48 px, le titre 22 px gras sur une ligne, l'action de la page à droite (slot).
defineProps<{ title: string; back: RouteLocationRaw; backLabel: string; backTest?: string }>();
</script>

<template>
  <header class="ui-sous-entete">
    <RouterLink
      :to="back"
      class="ui-sous-entete-retour"
      :aria-label="backLabel"
      :data-test="backTest"
    >
      <Icone
        :formes="FORMES_NOTIFICATION"
        name="fleche-gauche"
        :stroke="2.2"
      />
    </RouterLink>
    <h1 class="ui-sous-entete-titre">
      {{ title }}
    </h1>
    <slot />
  </header>
</template>

<style scoped>
.ui-sous-entete { flex: none; display: flex; align-items: center; gap: var(--space-1); padding: var(--space-3) var(--space-2) var(--space-1); }
.ui-sous-entete-retour {
  flex: none; box-sizing: border-box; width: var(--btn-tertiary); height: var(--btn-tertiary); display: flex; align-items: center; justify-content: center;
  border-radius: var(--radius-pill); color: var(--text); -webkit-tap-highlight-color: transparent;
}
.ui-sous-entete-retour:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: -2px; }
.ui-sous-entete-titre {
  flex: 1; min-width: 0; margin: 0; font-size: var(--font-section); line-height: normal; font-weight: var(--weight-bold); letter-spacing: normal;
  color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
</style>
