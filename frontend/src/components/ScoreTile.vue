<script setup lang="ts">
import { computed } from "vue";

import { tileTone, type TileTone } from "../lib/format/format";

// La note dans un carré plein (décision de Kevin du 01.12.2026, docs/decisions/2026-12-01-1515-score-sobre.md ;
// paquet docs/maquette/2026-12-01/score-sobre) : remplace l'anneau partout (listes, Aujourd'hui, fiche, tri, préparer).
// - Carré de la taille de l'ancien anneau (--tile, posé par la page), coins à 28 % du côté, chiffre à 42 % du côté,
//   Figtree 800, chiffres tabulaires.
// - Fond pâle et chiffre foncé de la même couleur : 75 et + vert, 50 à 74 orange, moins de 50 gris (Kevin, 01.12 au
//   soir). Le ton vient de tileTone (format.ts), les couleurs des jetons --tile-* (tableau du lot 5 du 02.12).
// - Lecteur d'écran : « Note : N sur 100 ».
// - Sans note : le carré en pointillés et « ? » à la même place, « Pas encore notée » pour les lecteurs d'écran (la
//   raison précise, `pending`, au survol). La pastille « Pas encore notée » de la carte disparaît (une information une
//   fois par carte).
// `unratedLabel` : le nom du carré « ? » quand l'offre ne sera pas notée (« Pas de note »).
// `provisional` et `stale` : la note est dite provisoire ou calculée avec un ancien profil, dans le nom seulement.
const props = defineProps<{
  score: number | null;
  pending?: string;
  stale?: boolean;
  provisional?: boolean;
  unratedLabel?: string;
}>();

const value = computed(() =>
  props.score === null || props.score === undefined ? null : Math.max(0, Math.min(100, Math.round(props.score))),
);
const tone = computed<TileTone | null>(() => (value.value === null ? null : tileTone(value.value)));
const label = computed(() =>
  value.value === null
    ? (props.unratedLabel ?? "Pas encore notée")
    : `Note : ${value.value} sur 100${props.provisional ? ", provisoire" : ""}${props.stale ? ", calculée avec un ancien profil" : ""}`,
);
const title = computed(() => (value.value === null ? (props.pending ?? label.value) : label.value));
</script>

<template>
  <span
    :class="['score-tile-wrap', { stale, provisional: provisional && value !== null }]"
    role="img"
    :aria-label="label"
    :title="title"
    data-test="score"
  >
    <span
      :class="['score-tile', tone ?? 'unrated']"
      aria-hidden="true"
    >{{ value ?? "?" }}</span>
  </span>
</template>

<style>
/* Carré de la note (décision du 01.12). La page règle la taille par --tile, celle de l'ancien anneau. */
.score-tile-wrap { --tile-default: 2.6rem; display: inline-grid; justify-items: center; flex: none; }
.score-tile {
  --tile-fg: var(--tile-high-fg); --tile-bg: var(--tile-high-bg);
  box-sizing: border-box; display: flex; align-items: center; justify-content: center;
  width: var(--tile, var(--tile-default)); height: var(--tile, var(--tile-default));
  border-radius: calc(var(--tile, var(--tile-default)) * 0.28);
  background: var(--tile-bg); color: var(--tile-fg);
  font-family: inherit; font-size: calc(var(--tile, var(--tile-default)) * 0.42); font-weight: var(--weight-heavy);
  line-height: var(--leading-none); font-variant-numeric: tabular-nums;
}
.score-tile.mid { --tile-fg: var(--tile-mid-fg); --tile-bg: var(--tile-mid-bg); }
.score-tile.low { --tile-fg: var(--tile-low-fg); --tile-bg: var(--tile-low-bg); }
/* Pas encore notée : « ? » en #596070 (sombre #ABA398, 4,5:1), pointillés décoratifs #D5D1C7 (sombre #4A443C). */
.score-tile.unrated { --tile-fg: var(--text-secondary); --tile-bg: transparent; border: 2px dashed var(--tile-dash); }
.score-tile-wrap.stale .score-tile { opacity: 0.6; }
</style>
