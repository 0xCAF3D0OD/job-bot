<script setup lang="ts">
// Un bloc gris qui attend son contenu (planche CandidaturesChargement du 22.12) : le reflet passe de gauche à droite en
// 1,4 s ; immobile si le téléphone demande moins d'animations. Taille et coins donnés par la page (classe).
</script>

<template>
  <span
    class="ui-squelette"
    aria-hidden="true"
  />
</template>

<style scoped>
.ui-squelette {
  display: block; flex: none; background: linear-gradient(90deg, var(--squelette) 0%, var(--squelette-reflet) 50%, var(--squelette) 100%) 0 0 / 200% 100%;
  animation: ui-reflet var(--squelette-ms) linear infinite;
}
@keyframes ui-reflet { from { background-position: 100% 0; } to { background-position: -100% 0; } }
@media (prefers-reduced-motion: reduce) { .ui-squelette { animation: none; } }
</style>
