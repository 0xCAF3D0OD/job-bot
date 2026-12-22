<script setup lang="ts">
import Icone from "./Icone.vue";

// Les lignes-liens d'une feuille (« Autres offres », planche Candidatures du 22.12) : 64 px au moins, le titre en 16 px
// gras et sa phrase en 14 px gris, le chevron à droite ; un trait fin entre deux lignes.
export type LigneLien = { key: string; title: string; sub: string; pressed?: boolean; test?: string };
defineProps<{ lignes: LigneLien[] }>();
defineEmits<{ pick: [key: string] }>();
</script>

<template>
  <div class="ui-lignes">
    <button
      v-for="ligne in lignes"
      :key="ligne.key"
      type="button"
      class="ui-ligne"
      :aria-pressed="ligne.pressed"
      :data-test="ligne.test"
      @click="$emit('pick', ligne.key)"
    >
      <span class="ui-ligne-texte">
        <b class="ui-ligne-titre">{{ ligne.title }}</b>
        <span class="ui-ligne-sous">{{ ligne.sub }}</span>
      </span>
      <span
        class="ui-ligne-chevron"
        aria-hidden="true"
      ><Icone
        name="chevron-droite"
        :size="20"
        :stroke="2.4"
      /></span>
    </button>
  </div>
</template>

<style scoped>
.ui-lignes { margin: 0 calc(-1 * var(--space-1)); display: flex; flex-direction: column; }
.ui-ligne {
  all: unset; box-sizing: content-box; display: flex; align-items: center; gap: var(--space-3); min-height: var(--ligne-min); padding: var(--space-2) var(--space-4);
  color: var(--text); cursor: pointer; text-align: left;
}
.ui-ligne + .ui-ligne { border-top: 1px solid var(--lignes-trait, var(--line)); }
.ui-ligne:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: -2px; border-radius: var(--radius-sm); }
.ui-ligne-texte { flex: 1; min-width: 0; }
.ui-ligne-titre { display: block; font-size: var(--font-body); font-weight: var(--weight-bold); }
.ui-ligne-sous { display: block; font-size: var(--font-small); color: var(--text-secondary); }
.ui-ligne-chevron { flex: none; width: var(--icone-24); height: var(--icone-24); display: flex; align-items: center; justify-content: center; color: var(--chevron); }
</style>
