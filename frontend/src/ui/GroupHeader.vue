<script setup lang="ts">
import Icone from "./Icone.vue";

// Le titre d'un groupe de cartes au téléphone (décision de Kevin du 22.12, étiquettes en petites capitales) : un h2 qui
// contient un bouton de 44 px sur toute la largeur, sans fond, sans bord, sans ombre ; le titre en capitales à gauche,
// le nombre (« 24 offres ») puis le chevron à droite. Commun aux pages Offres, Envoyées, Rendez-vous et Notifications.
defineProps<{ title: string; count?: string | null; expanded: boolean; controls: string }>();
defineEmits<{ toggle: [] }>();
</script>

<template>
  <div class="ui-group-header">
    <h2 class="ui-group-header-title">
      <button
        type="button"
        class="ui-group-header-button"
        :aria-expanded="expanded"
        :aria-controls="controls"
        @click="$emit('toggle')"
      >
        <span class="ui-group-header-name">{{ title }}</span>
        <span class="ui-group-header-space" />
        <span
          v-if="count"
          class="ui-group-header-count"
        >{{ count }}</span>
        <Icone
          name="chevron-bas"
          :size="16"
          :class="['ui-group-header-chevron', { open: expanded }]"
        />
      </button>
    </h2>
    <slot />
  </div>
</template>

<style scoped>
.ui-group-header { position: relative; display: flex; align-items: center; }
.ui-group-header-title { flex: 1; margin: 0; font: inherit; letter-spacing: normal; }
.ui-group-header-button {
  all: unset; box-sizing: border-box; width: 100%; height: var(--target-min); display: flex; align-items: center; gap: var(--space-2);
  cursor: pointer; -webkit-tap-highlight-color: transparent;
}
.ui-group-header-button:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; border-radius: var(--radius-sm); }
.ui-group-header-name { font-size: var(--label-caps); font-weight: var(--weight-bold); letter-spacing: var(--caps-spacing); text-transform: uppercase; color: var(--text-tertiary); }
.ui-group-header-space { flex: 1; }
.ui-group-header-count { font-size: var(--label-caps); font-weight: var(--weight-semibold); color: var(--text-secondary); }
.ui-group-header-chevron { margin-left: var(--hairline-2); color: var(--text-secondary); transition: transform var(--motion-close) var(--ease-soft); }
.ui-group-header-chevron.open { transform: rotate(180deg); transition-duration: var(--motion-open); }
@media (prefers-reduced-motion: reduce) { .ui-group-header-chevron { transition: none; } }
</style>
