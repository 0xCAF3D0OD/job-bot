<script setup lang="ts">
// L'action texte en haut à droite d'un en-tête (« Sélectionner », planche Candidatures du 22.12) : 44 px de haut,
// 8 px de côté, 15 px gras bleu.
defineProps<{ label?: string; disabled?: boolean }>();
defineEmits<{ click: [] }>();
</script>

<template>
  <button
    type="button"
    class="ui-lien-texte"
    :aria-label="label"
    :aria-disabled="disabled ? 'true' : undefined"
    @click="!disabled && $emit('click')"
  >
    <slot />
  </button>
</template>

<style scoped>
.ui-lien-texte {
  all: unset; box-sizing: border-box; height: var(--target-min); padding: 0 var(--space-2); border-radius: var(--target-half);
  display: flex; align-items: center; font-size: var(--font-label); font-weight: var(--weight-bold); color: var(--primary-graphic); cursor: pointer;
}
.ui-lien-texte:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>
