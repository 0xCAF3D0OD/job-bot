<script setup lang="ts">
import { FORMES_PREMIERS_PAS } from "./formesPremiersPas";
import Icone from "./Icone.vue";

// L'adresse jobA1 en entier, jamais coupée (planches OnboardingAlerte4AFaire et …AttenteLongue du 29.12) : elle passe à
// la ligne si besoin ; « Copier » dans le champ, à droite, quand `copier` est demandé.
defineProps<{ valeur: string; copier?: boolean }>();
defineEmits<{ copie: [] }>();
</script>

<template>
  <div class="ui-champ-copie">
    <span
      class="ui-champ-copie-valeur"
      data-test="champ-copie"
    >{{ valeur }}</span>
    <button
      v-if="copier"
      type="button"
      class="ui-champ-copie-bouton"
      @click="$emit('copie')"
    >
      <Icone
        :formes="FORMES_PREMIERS_PAS"
        name="copier"
        :size="18"
        :stroke="2"
      />Copier
    </button>
  </div>
</template>

<style scoped>
.ui-champ-copie {
  --ui-champ-22: 22px;
  margin-top: var(--space-3); display: flex; align-items: center; gap: var(--space-2); min-height: var(--sq-bloc);
  padding: var(--space-2) var(--space-3) var(--space-2) var(--space-4); box-sizing: border-box; border-radius: var(--radius-sm); background: var(--statut-neutre-bg);
}
.ui-champ-copie-valeur { flex: 1; min-width: 0; font-size: var(--font-body); line-height: var(--ui-champ-22); font-weight: var(--weight-bold); color: var(--text); overflow-wrap: anywhere; }
.ui-champ-copie-bouton {
  all: unset; flex: none; display: inline-flex; align-items: center; gap: var(--space-2); min-height: var(--target-min); padding: 0 var(--space-1) 0 var(--space-3);
  font-size: var(--font-label); font-weight: var(--weight-bold); color: var(--primary-text); cursor: pointer;
}
.ui-champ-copie-bouton:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>
