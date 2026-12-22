<script setup lang="ts">
import { LOGO_EYE, LOGO_ONE, LOGO_SMILE, LOGO_SPARK, LOGO_TILT, LOGO_VIEWBOX } from "../brandPaths";

// L'en-tête d'une page d'onglet au téléphone (planches du 22.12) : le logo de 28 px et le titre de 30 px, l'action de la
// page à droite (slot). Replié au défilement (planche CandidaturesDefilee), il laisse sa place aux outils dessous.
// `basse` : sans action, la rangée n'a que la hauteur du titre (planche EnvoyeesVide).
defineProps<{ title: string; folded?: boolean; basse?: boolean }>();
</script>

<template>
  <div
    :class="['ui-entete', { folded, basse }]"
    :aria-hidden="folded ? 'true' : undefined"
    :inert="folded || undefined"
  >
    <div class="ui-entete-marque">
      <svg
        class="ui-entete-logo"
        width="28"
        height="28"
        :viewBox="LOGO_VIEWBOX"
        role="img"
        aria-label="jobA1"
      >
        <g :transform="LOGO_TILT">
          <path :d="LOGO_ONE" />
          <circle
            :cx="LOGO_EYE.x"
            :cy="LOGO_EYE.y"
            :r="LOGO_EYE.r"
          />
          <circle
            class="spark"
            :cx="LOGO_SPARK.x"
            :cy="LOGO_SPARK.y"
            :r="LOGO_SPARK.r"
          />
          <path :d="LOGO_SMILE" />
        </g>
      </svg>
      <h1 class="ui-entete-titre">
        {{ title }}
      </h1>
    </div>
    <div class="ui-entete-action">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.ui-entete {
  display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-1) var(--space-2);
  padding-left: var(--space-1); max-height: var(--entete-max); overflow: hidden;
  transition: max-height var(--t-fast) var(--ease-soft), margin-bottom var(--t-fast) var(--ease-soft), opacity var(--t-fast);
}
.ui-entete.folded { max-height: 0; opacity: 0; margin-bottom: calc(-1 * var(--entete-gap)); }
.ui-entete-marque { display: flex; align-items: center; gap: var(--marque-gap); }
.ui-entete-logo { flex: none; }
.ui-entete-logo path { fill: none; stroke: var(--primary-graphic); stroke-width: 14; stroke-linecap: round; stroke-linejoin: round; }
.ui-entete-logo circle { fill: var(--primary-graphic); }
.ui-entete-logo circle.spark { fill: var(--spark); }
.ui-entete-titre { margin: 0; font-size: var(--title-tab); line-height: var(--title-tab-lh); font-weight: var(--weight-bold); letter-spacing: var(--title-tab-spacing); color: var(--text); }
.ui-entete-action { display: flex; align-items: center; gap: var(--space-2); margin-left: auto; min-height: var(--target-min); }
.ui-entete.basse .ui-entete-action { min-height: 0; }
@media (prefers-reduced-motion: reduce) { .ui-entete { transition: opacity var(--t-fast); } }
</style>
