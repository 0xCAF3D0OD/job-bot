<script setup lang="ts">
import { computed, ref } from "vue";

import { initials as initialsOf } from "../lib/format/format";

// Le logo d'une entreprise dans une carte (planches du 22.12) : l'image de 28 px dans une case de 32 px, sans cadre ; sans
// logo (ou s'il ne se charge pas), les initiales dans une tuile beige de 32 px, coins de 8 px, 13 px gras.
const props = defineProps<{ src: string | null; name: string }>();
const broken = ref(false);
const initials = computed(() => initialsOf(props.name));
</script>

<template>
  <span
    v-if="src && !broken"
    class="ui-logo"
  ><img
    :src="src"
    alt=""
    width="28"
    height="28"
    @error="broken = true"
  ></span>
  <span
    v-else
    class="ui-logo initiales"
    aria-hidden="true"
  >{{ initials }}</span>
</template>

<style scoped>
.ui-logo { flex: none; width: var(--logo-tile-compact); height: var(--logo-tile-compact); display: flex; align-items: center; justify-content: center; }
.ui-logo img { display: block; width: var(--logo-img); height: var(--logo-img); object-fit: contain; }
.ui-logo.initiales { border-radius: var(--radius-sm); background: var(--logo-tile-bg); color: var(--logo-tile-fg); font-size: var(--label-caps); font-weight: var(--weight-bold); }
</style>
