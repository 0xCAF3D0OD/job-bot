<script setup lang="ts">
// La barre du bas qui remplace la navigation en mode sélection (planche CandidaturesSelection du 22.12) : 12 px en haut,
// 16 sur les côtés, 24 en bas, un trait fin dessus, le fond de la page ; le bouton plein de 52 px sur toute la largeur.
// Désactivé tant que rien n'est choisi.
const props = defineProps<{ disabled?: boolean; test?: string }>();
const emit = defineEmits<{ click: [] }>();
const press = () => !props.disabled && emit("click");
</script>

<template>
  <div class="ui-barre-action">
    <button
      type="button"
      class="ui-barre-action-bouton"
      :aria-disabled="disabled ? 'true' : undefined"
      :data-test="test"
      @click="press"
    >
      <slot />
    </button>
  </div>
</template>

<style scoped>
.ui-barre-action {
  position: relative; z-index: 9; flex: none; display: flex; gap: var(--space-3);
  padding: var(--space-3) var(--space-4) calc(var(--space-6) + env(safe-area-inset-bottom, 0)); background: var(--barre-fond, var(--bg)); border-top: 1px solid var(--line);
}
.ui-barre-action-bouton {
  all: unset; box-sizing: border-box; flex: 1; height: var(--btn-secondary); border-radius: var(--btn-secondary-r); background: var(--action); color: var(--on-action);
  font-size: var(--font-body); font-weight: var(--weight-bold); text-align: center; cursor: pointer;
}
.ui-barre-action-bouton[aria-disabled="true"] { background: var(--line-soft); color: var(--text-secondary); cursor: default; }
.ui-barre-action-bouton:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>
