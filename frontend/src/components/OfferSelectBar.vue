<script setup lang="ts">
// Téléphone (§72q ; planche CandidaturesSelection du paquet listes-80 du 18.12) : en mode sélection, cette barre remplace
// la navigation du bas. « Écarter N offres » seul, sur toute la largeur ; désactivé tant que rien n'est coché. On quitte
// la sélection par le × du haut.
const props = defineProps<{ count: number }>();
const emit = defineEmits<{ discard: [] }>();

function discard(): void {
  if (props.count > 0) emit("discard");
}
</script>

<template>
  <div
    class="multi-bar"
    data-test="multi-bar"
  >
    <button
      type="button"
      class="multi-bar-discard"
      :aria-disabled="count === 0 ? 'true' : undefined"
      data-test="multi-discard"
      @click="discard"
    >
      {{ count > 1 ? `Écarter ${count} offres` : `Écarter ${count} offre` }}
    </button>
  </div>
</template>

<style>
/* 12 px en haut, 16 sur les côtés, 24 en bas (plus la zone sûre), trait de 1 px --line, fond de page ; bouton de 52 px
   sur toute la largeur, texte 16 px gras. */
.multi-bar {
  --sb-bottom: calc(var(--space-6) + env(safe-area-inset-bottom, 0px)); --sb-h: 52px;
  position: fixed; inset: auto 0 0; z-index: 30; display: flex;
  padding: var(--space-3) var(--space-4) var(--sb-bottom); background: var(--bg); border-top: 1px solid var(--line);
}
.multi-bar > button { height: var(--sb-h); border: 0; border-radius: var(--radius-pill); font-size: var(--font-body); font-weight: var(--weight-bold); }
.multi-bar-discard { flex: 1; background: var(--action); color: var(--on-action); }
.multi-bar-discard[aria-disabled="true"] { background: var(--line-soft); color: var(--text-secondary); cursor: default; }
</style>
