<script setup lang="ts">
import { ref, watch } from "vue";

import Icone from "./Icone.vue";

// Le champ de recherche d'une page au téléphone (planches du 22.12) : 48 px, fond de carte, trait fin, coins de 14 px,
// la loupe à gauche ; un outil à droite (slot), comme le bouton des filtres d'Offres. La recherche part 300 ms après
// la dernière lettre, ou tout de suite avec Entrée.
const props = defineProps<{ value: string; label: string; placeholder: string }>();
const emit = defineEmits<{ search: [q: string] }>();
const text = ref(props.value);
watch(
  () => props.value,
  (value) => (text.value = value),
);
let timer: ReturnType<typeof setTimeout> | undefined;
function typed(): void {
  clearTimeout(timer);
  timer = setTimeout(() => emit("search", text.value.trim()), 300);
}
function now(): void {
  clearTimeout(timer);
  emit("search", text.value.trim());
}
</script>

<template>
  <label class="ui-recherche">
    <Icone
      name="loupe"
      :size="20"
    />
    <span class="ui-visuellement-cache">{{ label }}</span>
    <input
      v-model="text"
      type="search"
      class="ui-recherche-champ"
      :placeholder="placeholder"
      enterkeyhint="search"
      @input="typed"
      @keydown.enter.prevent="now"
    >
    <slot />
  </label>
</template>

<style scoped>
.ui-recherche {
  position: relative; flex: 1; min-width: 0; display: flex; align-items: center; gap: var(--marque-gap); height: var(--btn-tertiary);
  box-sizing: content-box; padding: 0 var(--search-pad); background: var(--surface); border: 1px solid var(--line); border-radius: var(--search-r);
  color: var(--text-secondary); font-size: var(--font-body);
}
.ui-recherche-champ {
  all: unset; flex: 1; min-width: 0; align-self: stretch; font: inherit; font-size: var(--font-body); color: var(--text);
}
.ui-recherche-champ::placeholder { color: var(--text-secondary); opacity: 1; }
.ui-recherche-champ::-webkit-search-cancel-button { display: none; }
.ui-recherche:focus-within { outline: 2px solid var(--primary-graphic); outline-offset: 1px; }
.ui-visuellement-cache { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
