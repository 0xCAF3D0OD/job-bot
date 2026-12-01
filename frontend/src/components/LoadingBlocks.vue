<script setup lang="ts">
// Le temps du chargement (docs/43 n° 3, planche « vide et chargement ») : des blocs gris à la forme du contenu, tout
// de suite (Kevin, 30.11.2026 : plus de page vide pendant 300 ms), à la taille du contenu final, remplacés sans saut.
// Une seule annonce « Chargement… » par zone (WCAG 4.1.3).
// `rows` (Kevin, 30.11.2026 : « le squelette a exactement la taille du contenu final ») : chaque ligne du contenu, en
// px, mesurée sur la page chargée : sa hauteur `h`, l'écart au-dessus `gap`, sa largeur `w` ; `bar` pour une ligne de
// texte (un titre de section) : la place de la ligne, le gris à la hauteur du texte.
export type LoadingRow = { h: number; gap?: number; w?: string; bar?: number };
withDefaults(defineProps<{ heights?: string[]; columns?: number; rows?: LoadingRow[] }>(), {
  heights: () => ["6rem", "6rem", "6rem"],
  columns: 1,
  rows: undefined,
});
const px = (n: number | undefined): string | undefined => (n === undefined ? undefined : `${n}px`);
</script>

<template>
  <div
    :class="['loading-blocks', { 'loading-rows': rows }]"
    :style="{ '--loading-columns': columns }"
    role="status"
    data-test="loading"
  >
    <span class="visually-hidden">Chargement…</span>
    <template v-if="rows">
      <span
        v-for="(row, index) in rows"
        :key="index"
        :class="['loading-block', { 'loading-bar': row.bar }]"
        :style="{ height: px(row.h), marginTop: px(row.gap), width: row.w, '--loading-pad': px(row.bar ? (row.h - row.bar) / 2 : 0) }"
        aria-hidden="true"
      />
    </template>
    <template v-else>
      <span
        v-for="(height, index) in heights"
        :key="index"
        class="loading-block"
        :style="{ height }"
        aria-hidden="true"
      />
    </template>
  </div>
</template>

<style>
/* Sorti de style.css (allègement du 16.11, issue #797) : ces règles ne servent qu'ici, chargées avec ce composant. */
.loading-rows { display: block; }
.loading-bar { box-sizing: border-box; padding-block: var(--loading-pad); background-clip: content-box; }
@media (prefers-reduced-motion: reduce) {
.loading-block { animation: none; }
}
</style>
