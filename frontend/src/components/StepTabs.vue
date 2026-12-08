<script setup lang="ts">
// Les étapes d'une candidature (maquette Preparer, étape 7a). Sur téléphone, des onglets « dossier » (§47 du
// 17.11, planches MaCandidatureV2 et MaCandidatureCV) : chaque onglet porte un rond de 20 px avec son numéro (bleu
// plein pour l'étape ouverte, neutre sinon), ou une coche sur fond vert quand l'étape est faite. Les étapes
// partagent l'adresse (seul `?doc=` change) : seule l'étape ouverte est annoncée, par aria-current="step"
// (WCAG 4.1.2). Sur ordinateur aussi, depuis la décision de Kevin du 8.12 (planche PreparerOrdinateur du 1.12) : plus
// de contrôle segmenté « 1. Lettre · 2. CV · 3. Postuler ».
import type { RouteLocationRaw } from "vue-router";

import AppIcon from "./AppIcon.vue";
import FolderTabs from "./FolderTabs.vue";

export type Step = { key: string; label: string; to: RouteLocationRaw; done?: boolean; test?: string };

defineProps<{ steps: Step[]; current: string; label: string }>();
</script>

<template>
  <FolderTabs
    class="step-tabs"
    :tabs="steps.map((step) => ({ value: step.key, label: step.label, to: step.to, test: step.test ?? `step-${step.key}` }))"
    :selected="current"
    :label="label"
    current="step"
  >
    <template #tab="{ tab, selected }">
      <span
        :class="['step-dot', { done: steps.find((step) => step.key === tab.value)?.done, on: selected }]"
        aria-hidden="true"
      ><AppIcon
        v-if="steps.find((step) => step.key === tab.value)?.done"
        name="check"
      /><template v-else>{{ steps.findIndex((step) => step.key === tab.value) + 1 }}</template></span>
      <span class="folder-tab-label">{{ tab.label }}</span><span
        v-if="steps.find((step) => step.key === tab.value)?.done"
        class="visually-hidden"
        data-test="step-done"
      > (faite)</span>
    </template>
  </FolderTabs>
</template>

<style>
/* Les ronds des onglets (planches MaCandidatureV2 et MaCandidatureCV, + Sombre) : 20 px, chiffre 12 px gras. */
.step-tabs { --dot-off: #DAD6CC; --dot-off-text: var(--text); --dot-ring: #C9C5BA; }
.step-dot { display: inline-grid; place-items: center; flex: none; width: 20px; height: 20px; border-radius: var(--radius-pill); background: var(--dot-off); color: var(--dot-off-text); font-size: var(--font-caption); font-weight: var(--weight-bold); line-height: var(--leading-none); }
.step-dot.on { background: var(--action); color: var(--on-action); }
.step-dot.done { background: none; color: var(--success); --icon-on-fill: var(--on-action); }
.step-dot > .icon { width: 20px; height: 20px; }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .step-tabs { --dot-off: #4E473E; --dot-ring: #4E473E; }
}
:root[data-theme="dark"] .step-tabs { --dot-off: #4E473E; --dot-ring: #4E473E; }
/* Ordinateur (planche PreparerOrdinateur du 1.12, + Sombre) : l'étape à venir dans un rond cerclé de 1,5 px, chiffre gris. */
@media (min-width: 821px) {
  .step-dot:not(.on, .done) { box-sizing: border-box; border: 1.5px solid var(--dot-ring); background: none; color: var(--text-secondary); }
}
</style>
