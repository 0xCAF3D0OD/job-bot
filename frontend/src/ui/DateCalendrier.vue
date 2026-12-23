<script setup lang="ts">
import { computed } from "vue";

import { monthCaps } from "../lib/dates/dates";

// La date d'un rendez-vous dans l'icône calendrier (planches RendezVous du 22.12) : 48 × 52, le mois en capitales
// en haut, le jour en grand. Orange pour l'ORP et ce qui est à noter, bleu pour un entretien à venir, gris pour le
// dernier rendez-vous noté (point 14 du 22.12).
const props = defineProps<{ day: number; month: number; tone: "orp" | "bleu" | "gris" }>();
const mois = computed(() => monthCaps(props.month));
</script>

<template>
  <svg
    :class="['ui-calendrier', tone]"
    width="48"
    height="52"
    viewBox="0 0 48 52"
    aria-hidden="true"
  >
    <rect
      x="3"
      y="7"
      width="42"
      height="42"
      rx="10"
      class="fond"
    />
    <path
      d="M3 21 H45"
      class="trait"
    />
    <path
      d="M14 2.5 V9 M34 2.5 V9"
      class="anneaux"
    />
    <text
      x="24"
      y="18"
      text-anchor="middle"
      font-size="8.5"
      font-weight="800"
      letter-spacing="0.4"
      class="mois"
    >{{ mois }}</text>
    <text
      x="24"
      y="42"
      text-anchor="middle"
      font-size="18"
      font-weight="800"
      class="jour"
    >{{ day }}</text>
  </svg>
</template>

<style scoped>
.ui-calendrier { --cal: var(--icon-peach); flex: none; }
.ui-calendrier.bleu { --cal: var(--cal-bleu); }
.ui-calendrier.gris { --cal: var(--text-secondary); }
.fond { fill: var(--surface); stroke: var(--cal); stroke-width: 2.5; }
.trait { stroke: var(--cal); stroke-width: 2; }
.anneaux { stroke: var(--cal); stroke-width: 3; stroke-linecap: round; }
/* Tailles et graisses en unités du dessin (attributs du SVG), comme CalendarDate. */
.mois { font-family: inherit; fill: var(--cal); }
.jour { font-family: inherit; fill: var(--text); }
</style>
