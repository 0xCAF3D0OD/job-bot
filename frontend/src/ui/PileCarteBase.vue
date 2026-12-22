<script setup lang="ts">
// Une feuille de pile au téléphone (planches Envoyees et RendezVous du 22.12) : 100 px de haut, coins de 28 px en haut,
// l'ombre vers le haut, chaque feuille recouvre la précédente de 20 px ; la dernière d'un groupe suivi d'un autre mesure
// 152 px, le titre du groupe suivant se pose sur son bas. Toute la feuille est la cible : un lien (`href`), dont le clic
// simple est rendu à la page (`select`), ou un bouton. Son contenu vient de la page (slot).
defineOptions({ inheritAttrs: false });
const props = defineProps<{
  href?: string;
  label?: string;
  fin?: boolean;
  selected?: boolean;
  layer: number;
  test?: string;
}>();
const emit = defineEmits<{ select: [] }>();
function click(event: MouseEvent): void {
  if (props.href && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)) return;
  if (props.href) event.preventDefault();
  emit("select");
}
</script>

<template>
  <li
    class="ui-carte-ligne"
    :style="{ zIndex: layer }"
  >
    <component
      :is="href ? 'a' : 'button'"
      :href="href"
      :type="href ? undefined : 'button'"
      :class="['ui-carte-pile', { fin }]"
      :aria-label="label"
      :aria-current="selected ? 'true' : undefined"
      :data-test="test"
      v-bind="$attrs"
      @click="click"
    >
      <slot />
    </component>
  </li>
</template>

<style scoped>
.ui-carte-ligne { position: relative; margin: 0 calc(-1 * var(--page-pad)); list-style: none; }
.ui-carte-ligne + .ui-carte-ligne { margin-top: calc(-1 * var(--pile-over)); }
.ui-carte-pile {
  all: unset; box-sizing: border-box; position: relative; width: 100%; display: flex; flex-wrap: nowrap; align-items: flex-start; gap: var(--space-3);
  height: var(--pile-h); padding: var(--page-pad) var(--page-pad) var(--space-4); background: var(--surface); border-top: 1px solid var(--line);
  border-radius: var(--pile-r) var(--pile-r) 0 0; box-shadow: 0 calc(-1 * var(--pile-lift)) var(--space-4) var(--pile-shadow); color: var(--text);
  font-family: inherit; text-align: left; cursor: pointer; -webkit-tap-highlight-color: transparent;
}
.ui-carte-pile.fin { height: var(--pile-h-fin); }
.ui-carte-pile:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: -2px; }
.ui-carte-pile[aria-current="true"] { background: var(--linked-selected-bg); }
</style>
