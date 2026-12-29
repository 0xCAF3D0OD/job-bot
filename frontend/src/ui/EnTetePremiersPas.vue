<script setup lang="ts">
import BrandMark from "../components/BrandMark.vue";
import { FORMES_PREMIERS_PAS } from "./formesPremiersPas";
import Icone from "./Icone.vue";

// L'en-tête des premiers pas (planches OnboardingAlerte4*, OnboardingCV*, PremiersPasCompteur du 29.12) : 56 px, la
// flèche « Étape précédente » (cible de 44 px, alignée sur le bord par une marge de -10 px), le logo et « jobA1 » 18 px,
// « Passer » à droite. `inverse` : sur l'en-tête bleu de « Ton CV », en blanc.
defineProps<{ retour?: boolean; passer?: boolean; inverse?: boolean }>();
defineEmits<{ retour: []; passer: [] }>();
</script>

<template>
  <header
    class="ui-entete-pp"
    :class="{ inverse }"
  >
    <button
      v-if="retour"
      type="button"
      class="ui-entete-pp-retour"
      aria-label="Étape précédente"
      data-test="welcome-back"
      @click="$emit('retour')"
    >
      <Icone
        :formes="FORMES_PREMIERS_PAS"
        name="fleche-gauche"
      />
    </button>
    <span class="ui-entete-pp-marque"><BrandMark :size="30" />jobA1</span>
    <button
      v-if="passer"
      type="button"
      class="ui-entete-pp-passer"
      data-test="welcome-later"
      @click="$emit('passer')"
    >
      Passer
    </button>
  </header>
</template>

<style scoped>
.ui-entete-pp { --ui-entete-pp-retrait: -10px; display: flex; align-items: center; gap: var(--space-2); height: var(--sq-bloc); padding: 0 var(--space-5); color: var(--text); }
.ui-entete-pp.inverse { color: var(--on-primary); }
.ui-entete-pp.inverse :deep(.brand-logo) { --logo-line: var(--on-primary); }
.ui-entete-pp-retour {
  all: unset; display: flex; margin-left: var(--ui-entete-pp-retrait); width: var(--target-min); height: var(--target-min); align-items: center; justify-content: center; cursor: pointer;
}
.ui-entete-pp-marque { display: flex; align-items: center; gap: var(--space-2); font-size: var(--font-title); font-weight: var(--weight-heavy); }
.ui-entete-pp-passer {
  all: unset; margin-left: auto; min-height: var(--target-min); display: flex; align-items: center; font-size: var(--font-label);
  font-weight: var(--weight-bold); cursor: pointer;
}
.ui-entete-pp button:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>
