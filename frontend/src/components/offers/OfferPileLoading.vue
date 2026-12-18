<script setup lang="ts">
// Le chargement de la pile des offres au téléphone (paquet listes-pile du 18.12, planches CandidaturesChargement et
// CandidaturesChargementSombre) : « Les plus proches » avec « Sélectionner » caché mais sa place gardée, puis quatre
// feuilles de 92 px recouvertes de 20, chacune avec un bloc pour le logo (32 px), deux barres (62 % sur 16 px, 44 % sur
// 12 px) et un bloc pour la note (44 px) ; la dernière feuille garde la place de « Voir plus » et de la suite. Une seule annonce « Chargement… » (WCAG 4.1.3).
const SHEETS = 4;
</script>

<template>
  <div
    class="pile-loading"
    role="status"
    aria-busy="true"
    data-test="loading"
  >
    <span class="visually-hidden">Chargement…</span>
    <p
      class="pile-loading-title"
      aria-hidden="true"
    >
      Les plus proches<span class="pile-loading-select">Sélectionner</span>
    </p>
    <div
      v-for="n in SHEETS"
      :key="n"
      class="pile-loading-sheet"
      :style="{ zIndex: n }"
      aria-hidden="true"
    >
      <span class="pile-shine pile-loading-logo" />
      <span class="pile-loading-text">
        <span class="pile-shine pile-loading-name" />
        <span class="pile-shine pile-loading-place" />
      </span>
      <span class="pile-shine pile-loading-score" />
    </div>
    <div
      class="pile-loading-sheet pile-loading-end"
      :style="{ zIndex: SHEETS + 1 }"
      aria-hidden="true"
    >
      <span class="pile-shine pile-loading-more" />
      <span class="pile-shine pile-loading-label" />
      <span class="pile-shine pile-loading-block" />
    </div>
  </div>
</template>

<style>
.pile-loading {
  --pl-over: 20px; --pl-h: 92px; --pl-r: 28px; --pl-18: 18px; --pl-10: 10px; --pl-16: 16px; --pl-12: 12px; --pl-6: 6px; --pl-44: 44px; --pl-48: 48px; --pl-56: 56px; --pl-28: 28px; --pl-120: 120px;
  --pl-shine: #F3F1EB; --pl-shadow: 0 -6px 16px rgba(27, 31, 42, .06);
  margin: 0 calc(var(--space-5) * -1);
}
.pile-loading-title {
  display: flex; align-items: center; gap: var(--space-2); margin: 0; padding: var(--pl-10) var(--space-5) var(--space-2);
  font-size: var(--font-body); font-weight: var(--weight-bold); color: var(--text);
}
.pile-loading-select { visibility: hidden; margin-left: auto; font-size: var(--font-small); }
.pile-loading-sheet {
  position: relative; display: flex; align-items: flex-start; gap: var(--space-3); height: var(--pl-h); box-sizing: border-box;
  padding: var(--pl-18) var(--space-5); background: var(--surface); border-top: 1px solid var(--line);
  border-radius: var(--pl-r) var(--pl-r) 0 0; box-shadow: var(--pl-shadow);
}
.pile-loading-end { display: block; height: auto; padding: var(--space-6) var(--space-5) var(--pl-120); }
.pile-loading-more { width: 100%; height: var(--pl-48); border-radius: var(--radius-pill); }
.pile-loading-label { width: var(--pl-120); height: var(--pl-16); margin-top: var(--pl-28); border-radius: var(--radius-sm); }
.pile-loading-block { width: 100%; height: var(--pl-56); margin-top: var(--space-4); border-radius: var(--pl-12); }
.pile-loading-title + .pile-loading-sheet { margin-top: var(--space-2); }
.pile-loading-sheet + .pile-loading-sheet { margin-top: calc(var(--pl-over) * -1); }
.pile-shine {
  display: block; flex: none; background: linear-gradient(90deg, var(--surface-muted) 0%, var(--pl-shine) 50%, var(--surface-muted) 100%);
  background-size: 200% 100%; animation: loading-shine 1.4s linear infinite;
}
.pile-loading-logo { width: var(--logo-tile-compact); height: var(--logo-tile-compact); border-radius: var(--radius-sm); }
.pile-loading-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--space-2); padding-top: var(--space-1); }
.pile-loading-name { width: 62%; height: var(--pl-16); border-radius: var(--radius-sm); }
.pile-loading-place { width: 44%; height: var(--pl-12); border-radius: var(--pl-6); }
.pile-loading-score { width: var(--pl-44); height: var(--pl-44); border-radius: var(--pl-12); }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .pile-loading { --pl-shine: var(--line); --pl-shadow: 0 -6px 16px rgba(0, 0, 0, .35); }
}
:root[data-theme="dark"] .pile-loading { --pl-shine: var(--line); --pl-shadow: 0 -6px 16px rgba(0, 0, 0, .35); }
@media (prefers-reduced-motion: reduce) {
  .pile-shine { animation: none; }
}
</style>
