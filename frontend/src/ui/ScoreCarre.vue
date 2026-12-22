<script setup lang="ts">
// Le carré de la note d'une offre (planches du 22.12) : 44 px, coins de 12 px, chiffre de 18 px très gras. Proche (85 et
// plus, 75 à 84) en vert sur fond vert pâle ; à creuser en orange ; loin en gris ; provisoire : le contour de 2 px de la
// couleur du chiffre, sans fond ; sans note : « ? » dans un contour en pointillés.
import { computed } from "vue";

import { tileTone } from "../lib/format/format";

// `label` : le nom du carré sans note (« Pas encore notée », « Pas de note »). Avec une note : « Proche : 92 sur 100 ».
const props = defineProps<{ score: number | null; provisional?: boolean; stale?: boolean; unratedLabel?: string }>();
const WORD = { high: "Proche", mid: "À creuser", low: "Loin" } as const;
const TONE = { high: "proche", mid: "creuser", low: "loin" } as const;
const tone = computed(() => (props.score === null ? "sans" : TONE[tileTone(props.score)]));
const label = computed(() => {
  if (props.score === null) return props.unratedLabel ?? "Pas encore notée";
  const word = WORD[tileTone(props.score)];
  return `${word} : ${Math.round(props.score)} sur 100${props.provisional ? ", provisoire" : ""}${props.stale ? ", calculée avec un ancien profil" : ""}`;
});
</script>

<template>
  <span
    role="img"
    :aria-label="label"
    :class="['ui-score', tone, { provisoire: provisional && props.score !== null, ancienne: stale }]"
  >{{ props.score === null ? "?" : Math.round(props.score) }}</span>
</template>

<style scoped>
.ui-score {
  flex: none; display: flex; width: var(--target-min); height: var(--target-min); box-sizing: border-box; border-radius: var(--tile-r);
  align-items: center; justify-content: center; font-size: var(--font-title); font-weight: var(--weight-heavy); font-variant-numeric: tabular-nums;
}
.ui-score.proche { background: var(--success-soft); color: var(--success); }
.ui-score.creuser { background: var(--warning-soft); color: var(--warning); }
.ui-score.loin { background: var(--neutral-soft); color: var(--text-secondary); }
.ui-score.provisoire { background: transparent; border: 2px solid currentColor; }
.ui-score.ancienne { opacity: 0.6; }
.ui-score.sans { border: 2px dashed var(--tile-dash); color: var(--text-secondary); }
</style>
