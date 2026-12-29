<script setup lang="ts">
// Les six cases du code de jobup (planches OnboardingAlerte4Recu et …CodeExpire du 29.12) : un groupe nommé « Code de
// jobup », un chiffre par case ; sans code (expiré), six points dans des cases en pointillé gris.
const props = withDefaults(defineProps<{ code?: string; longueur?: number }>(), { code: "", longueur: 6 });
const cases = (): string[] => Array.from({ length: props.longueur }, (_, i) => props.code[i] ?? "·");
</script>

<template>
  <div
    role="group"
    aria-label="Code de jobup"
    class="ui-code"
    :class="{ vide: !code }"
  >
    <span
      v-for="(chiffre, i) in cases()"
      :key="i"
      class="ui-code-case"
    >{{ chiffre }}</span>
  </div>
</template>

<style scoped>
.ui-code { margin-top: var(--space-3); display: flex; gap: var(--space-2); }
.ui-code-case {
  flex: 1; height: var(--sq-bloc); box-sizing: border-box; border: var(--outline-w) solid var(--success); border-radius: var(--radius-sm);
  background: var(--surface); display: flex; align-items: center; justify-content: center;
  font-weight: var(--weight-heavy); font-size: var(--title-sub); color: var(--text);
}
.ui-code.vide .ui-code-case { border-style: dashed; border-color: var(--tile-dash); background: none; color: var(--text-secondary); }
</style>
