<script setup lang="ts">
import Icone from "./Icone.vue";

// La case d'une carte en mode sélection (planche CandidaturesSelection du 22.12) : 24 px dans une zone de 44 px, coins de
// 6 px, trait de 2 px ; cochée, bleue pleine avec la coche blanche. Décorative : la carte porte le rôle de case.
defineProps<{ checked: boolean }>();
</script>

<template>
  <span
    class="ui-case"
    aria-hidden="true"
  ><span :class="['ui-case-boite', { on: checked }]"><Icone
    v-if="checked"
    name="coche"
    :size="16"
    :stroke="3.2"
  /></span></span>
</template>

<style scoped>
.ui-case { flex: none; width: var(--target-min); height: var(--target-min); display: flex; align-items: center; justify-content: center; }
.ui-case-boite { width: var(--case); height: var(--case); border-radius: var(--case-r); box-sizing: border-box; border: 2px solid var(--case-trait); display: flex; align-items: center; justify-content: center; color: var(--on-action); }
.ui-case-boite.on { border-color: var(--action); background: var(--action); }
</style>
