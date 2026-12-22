<script setup lang="ts">
import Icone from "./Icone.vue";

// Le bouton rond à contour bleu de 48 px (« Ajouter une offre », planche Candidatures du 22.12).
defineProps<{ icon: string; label: string }>();
defineEmits<{ click: [] }>();
</script>

<template>
  <button
    type="button"
    class="ui-bouton-rond"
    :aria-label="label"
    @click="$emit('click')"
  >
    <Icone
      :name="icon"
      :size="22"
      :stroke="2.4"
    />
  </button>
</template>

<style scoped>
.ui-bouton-rond {
  all: unset; box-sizing: border-box; flex: none; width: var(--btn-tertiary); height: var(--btn-tertiary); display: flex; align-items: center;
  justify-content: center; border: var(--outline-w) solid var(--primary-graphic); border-radius: 50%; background: var(--surface); color: var(--primary-text); cursor: pointer;
}
.ui-bouton-rond:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>
