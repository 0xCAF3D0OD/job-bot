<script setup lang="ts">
// L'action texte en haut à droite d'un en-tête (« Sélectionner », planche Candidatures du 22.12) : 44 px de haut,
// 8 px de côté, 15 px gras bleu. `fort` : le bleu des liens (« Tout marquer lu », planche Notifications du 22.12) ;
// `disabled` : grisé (planche NotificationsVide).
defineProps<{ label?: string; disabled?: boolean; fort?: boolean }>();
defineEmits<{ click: [] }>();
</script>

<template>
  <button
    type="button"
    :class="['ui-lien-texte', { fort }]"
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
.ui-lien-texte.fort { color: var(--primary-text); white-space: nowrap; }
.ui-lien-texte.fort[aria-disabled="true"] { color: var(--lien-off); cursor: default; }
.ui-lien-texte:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>
