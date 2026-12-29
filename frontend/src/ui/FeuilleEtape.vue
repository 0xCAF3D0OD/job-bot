<script setup lang="ts">
// La feuille blanche des premiers pas (planches OnboardingAlerte4* et OnboardingCestPret du 29.12) : elle prend le reste
// de l'écran, coins de 24 px en haut, ombre douce vers le haut ; le contenu défile dedans (slot), les boutons restent en
// bas (slot « actions »). La phrase d'ouverture est en haut de la feuille, pas sur le fond.
</script>

<template>
  <section class="ui-feuille-etape">
    <div class="ui-feuille-etape-corps">
      <slot />
    </div>
    <div class="ui-feuille-etape-actions">
      <slot name="actions" />
    </div>
  </section>
</template>

<style scoped>
.ui-feuille-etape {
  flex: 1; min-height: 0; display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--line); border-bottom: 0;
  border-radius: var(--tabs-r) var(--tabs-r) 0 0; box-shadow: 0 -4px 16px var(--pile-shadow);
}
.ui-feuille-etape-corps { flex: 1; min-height: 0; overflow-y: auto; padding: var(--space-5) var(--space-6) 0; }
.ui-feuille-etape-actions { padding: var(--space-3) var(--space-5) var(--space-5); }
.ui-feuille-etape-actions:empty { display: none; }
</style>
