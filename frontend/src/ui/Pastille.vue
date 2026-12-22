<script setup lang="ts">
// Le nombre en pastille de 20 px (onglets, bouton des filtres ; planches du 22.12) : bleu, ou orange pour les
// rendez-vous à noter. `count` null : la pastille grise du chargement, sans nombre. `hint` : ce que le nombre veut dire,
// pour le lecteur d'écran.
defineProps<{ count: number | null; tone?: "bleu" | "orange"; hint?: string }>();
</script>

<template>
  <span :class="['ui-pastille', tone ?? 'bleu', { vide: count === null }]"><span aria-hidden="true">{{ count ?? "" }}</span><span
    v-if="hint && count !== null"
    class="ui-pastille-lu"
  >, {{ hint }}</span></span>
</template>

<style scoped>
.ui-pastille {
  min-width: var(--pastille); height: var(--pastille); padding: 0 var(--pastille-pad); box-sizing: border-box; border-radius: var(--pastille-r);
  display: inline-flex; align-items: center; justify-content: center; font-size: var(--font-caption); font-weight: var(--weight-heavy);
  background: var(--pastille-bleu); color: var(--on-primary);
}
.ui-pastille.orange { background: var(--warning); color: var(--on-warning); }
.ui-pastille.vide { background: var(--squelette); color: transparent; }
.ui-pastille-lu { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
