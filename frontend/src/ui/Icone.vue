<script setup lang="ts">
// Les icônes des pages neuves (méthode du 22.12) : les tracés exacts des planches du 22.12, au trait (currentColor).
// Chaque icône dit sa taille et son épaisseur de trait, comme sur la planche ; décorative par défaut.
import type { Formes } from "./formes";

// `formes` : une autre table de tracés (ui/formesNotification.ts), chargée seulement par les pages qui s'en servent.
const SHAPES: Formes = {
  loupe: [{ circle: [11, 11, 7] }, { d: "m20 20-3.5-3.5" }],
  reglages: [{ d: "M4 7h10M18 7h2M4 17h4M12 17h8" }, { circle: [16, 7, 2] }, { circle: [10, 17, 2] }],
  plus: [{ d: "M12 5v14M5 12h14" }],
  "chevron-bas": [{ d: "M6 9l6 6 6-6" }],
  "chevron-droite": [{ d: "m9 6 6 6-6 6" }],
  "chevron-haut": [{ d: "m6 15 6-6 6 6" }],
  croix: [{ d: "M6 6l12 12M18 6 6 18" }],
  coche: [{ d: "M5 12l5 5 9-10" }],
  alerte: [{ circle: [12, 12, 9] }, { d: "M12 7.5v5.5M12 16.5v.01" }],
  "fleche-haut": [{ d: "M12 19V5M6 11l6-6 6 6" }],
  "fleche-droite": [{ d: "M5 12h14M13 6l6 6-6 6" }],
  cloche: [{ d: "M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" }, { d: "M10 20a2 2 0 0 0 4 0" }],
  "loupe-fine": [{ circle: [11, 11, 6.5] }, { d: "m20 20-4.2-4.2" }],
  "lien-externe": [{ d: "M8 16 17 7M9 7h8v8" }],
  envoi: [{ d: "M21 3 10 14" }, { d: "M21 3l-7 18-4-7-7-4z" }],
  recharger: [{ d: "M20 11a8 8 0 1 0-2.3 5.7" }, { d: "M20 5v6h-6" }],
};
withDefaults(defineProps<{ name: string; size?: number; stroke?: number; label?: string; formes?: Formes }>(), {
  size: 24,
  stroke: 2.2,
  label: undefined,
  formes: undefined,
});
</script>

<template>
  <svg
    class="ui-icone"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    :stroke-width="stroke"
    stroke-linecap="round"
    stroke-linejoin="round"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
    focusable="false"
  >
    <template
      v-for="(shape, index) in (formes ?? SHAPES)[name] ?? []"
      :key="index"
    >
      <path
        v-if="shape.d"
        :d="shape.d"
      />
      <circle
        v-else-if="shape.circle"
        :cx="shape.circle[0]"
        :cy="shape.circle[1]"
        :r="shape.circle[2]"
        :fill="shape.plein ? 'currentColor' : undefined"
        :stroke="shape.plein ? 'none' : undefined"
      />
      <rect
        v-else-if="shape.rect"
        :x="shape.rect[0]"
        :y="shape.rect[1]"
        :width="shape.rect[2]"
        :height="shape.rect[3]"
        :rx="shape.rect[4]"
      />
    </template>
  </svg>
</template>

<style scoped>
.ui-icone { flex: none; display: block; }
</style>
