<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";

import CaseACocher from "./CaseACocher.vue";
import LogoEntreprise from "./LogoEntreprise.vue";
import ScoreCarre from "./ScoreCarre.vue";
import Icone from "./Icone.vue";

// Une feuille de la pile des offres au téléphone (planches Candidatures du 22.12) : 100 px de haut, coins de 28 px en
// haut, l'ombre vers le haut ; chaque feuille recouvre la précédente de 20 px. Le logo (ou la case en mode sélection), le
// titre et le signet « Gardée », la ligne « entreprise · lieu » (ou « entreprise · avertissement »), le carré de la note.
// La ligne de la liste porte `data-offer-row` et la feuille la classe `list-card-offer` : le geste « glisser pour
// écarter » et son indice (lib/offers/pileSwipe.ts) s'y accrochent.
export type Avertissement = { text: string; warn?: boolean };
const props = defineProps<{
  id: number;
  to: RouteLocationRaw;
  title: string;
  who: string | null;
  place: string | null;
  notice?: Avertissement | null;
  kept?: boolean;
  logo: string | null;
  name: string;
  score: number | null;
  provisional?: boolean;
  stale?: boolean;
  unratedLabel?: string;
  hideScore?: boolean;
  checked?: boolean | null;
  layer: number;
}>();
const emit = defineEmits<{ toggle: [] }>();
const sub = () => [props.who, props.notice ? null : props.place].filter(Boolean).join(" · ");
</script>

<template>
  <li
    class="ui-pile-ligne"
    :data-offer-row="id"
    :style="{ zIndex: layer }"
  >
    <button
      v-if="checked !== null && checked !== undefined"
      type="button"
      role="checkbox"
      :aria-checked="checked"
      :aria-label="`Sélectionner ${title}`"
      :class="['ui-pile-carte', 'list-card-offer', { coche: checked, garde: kept }]"
      data-test="offer"
      @click="emit('toggle')"
    >
      <CaseACocher :checked="checked" />
      <span class="ui-pile-texte">
        <span class="ui-pile-titre-ligne">
          <span class="ui-pile-titre">{{ title }}</span>
          <svg
            v-if="kept"
            class="ui-pile-signet"
            width="11"
            height="14"
            viewBox="0 0 12 15"
            role="img"
            aria-label="Gardée"
          ><path
            d="M1 1.5A1.5 1.5 0 0 1 2.5 0h7A1.5 1.5 0 0 1 11 1.5V15L6 11.5 1 15z"
            fill="currentColor"
          /></svg>
        </span>
        <span class="ui-pile-sous">{{ sub() }}</span>
      </span>
      <ScoreCarre
        v-if="!hideScore"
        :score="score"
        :provisional="provisional"
        :stale="stale"
        :unrated-label="unratedLabel"
      />
    </button>
    <RouterLink
      v-else
      :to="to"
      :class="['ui-pile-carte', 'list-card-offer', { garde: kept }]"
      data-test="offer"
    >
      <LogoEntreprise
        :src="logo"
        :name="name"
      />
      <span class="ui-pile-texte">
        <span class="ui-pile-titre-ligne">
          <span class="ui-pile-titre">{{ title }}</span>
          <svg
            v-if="kept"
            class="ui-pile-signet"
            width="11"
            height="14"
            viewBox="0 0 12 15"
            role="img"
            aria-label="Gardée"
            data-test="offer-kept"
          ><path
            d="M1 1.5A1.5 1.5 0 0 1 2.5 0h7A1.5 1.5 0 0 1 11 1.5V15L6 11.5 1 15z"
            fill="currentColor"
          /></svg>
        </span>
        <span class="ui-pile-sous">{{ sub() }}<template v-if="notice"><template v-if="who"> · </template><span
          :class="['ui-pile-avertissement', { warn: notice.warn }]"
          data-test="list-card-notice"
        ><Icone
          v-if="notice.warn"
          name="alerte"
          :size="14"
        />{{ notice.text }}</span></template></span>
      </span>
      <ScoreCarre
        v-if="!hideScore"
        :score="score"
        :provisional="provisional"
        :stale="stale"
        :unrated-label="unratedLabel"
      />
    </RouterLink>
  </li>
</template>

<style>
/* Hors portée (scoped) : le geste ajoute ses propres éléments (.pile-swipe-under, .pile-swipe-finger) à la ligne. */
.ui-pile { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.ui-pile-ligne { position: relative; margin: 0 calc(-1 * var(--page-pad)); }
.ui-pile-ligne + .ui-pile-ligne { margin-top: calc(-1 * var(--pile-over)); }
.ui-pile-carte {
  all: unset; box-sizing: border-box; position: relative; z-index: 1; width: 100%; display: flex; flex-wrap: nowrap; align-items: flex-start;
  gap: var(--space-3); height: var(--pile-h); padding: var(--page-pad) var(--page-pad) var(--space-4); background: var(--surface);
  border-top: 1px solid var(--line); border-radius: var(--pile-r) var(--pile-r) 0 0; box-shadow: 0 calc(-1 * var(--pile-lift)) var(--space-4) var(--pile-shadow);
  color: var(--text); cursor: pointer; -webkit-tap-highlight-color: transparent;
}
.ui-pile-carte:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: -2px; }
.ui-pile-carte.coche { background: var(--linked-selected-bg); border-top: var(--outline-w) solid var(--primary-graphic); }
.ui-pile-texte { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--hairline-2); }
.ui-pile-carte.garde .ui-pile-texte { padding-top: var(--hairline-2); }
.ui-pile-titre-ligne { display: flex; align-items: center; gap: var(--tab-gap); min-width: 0; }
.ui-pile-titre { min-width: 0; font-size: var(--font-body); line-height: var(--pile-titre-lh); font-weight: var(--weight-bold); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-pile-signet { flex: none; color: var(--icon-peach); }
.ui-pile-sous { font-size: var(--font-small); line-height: var(--pile-sous-lh); color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-pile-avertissement { display: inline-flex; align-items: center; gap: var(--space-1); vertical-align: top; }
.ui-pile-avertissement.warn { color: var(--warning); font-weight: var(--weight-semibold); }
.ui-pile-carte > .ui-score { align-self: flex-start; }
/* Glisser pour écarter (planche CandidaturesGlisser) : la couche sombre découverte sous la feuille, « ✕ Écarter » en haut
   à droite, à 28 px du bord ; au seuil, le libellé passe à 108 %. */
.ui-pile-ligne.is-swiping .ui-pile-carte { box-shadow: none; }
.ui-pile-ligne .pile-swipe-under {
  position: absolute; inset: 0; z-index: 0; display: flex; justify-content: flex-end; align-items: flex-start; box-sizing: border-box;
  padding: 0 var(--swipe-pad); border-radius: var(--pile-r) var(--pile-r) 0 0; background: var(--swipe-discard); color: var(--swipe-text); pointer-events: none;
}
.ui-pile-ligne .pile-swipe-label {
  height: var(--swipe-label-h); display: flex; align-items: center; gap: var(--space-2); font-size: var(--font-body); font-weight: var(--weight-bold);
  opacity: 0; transition: transform var(--t-fast) var(--ease-soft);
}
.ui-pile-ligne.is-armed .pile-swipe-label { transform: scale(var(--swipe-armed)); }
.ui-pile-ligne .pile-swipe-finger {
  position: absolute; left: var(--finger-x); top: var(--finger-y); z-index: 2; width: var(--target-min); height: var(--target-min); box-sizing: border-box;
  border-radius: 50%; background: var(--finger-bg); border: 2px solid var(--finger-line); box-shadow: var(--finger-shadow); pointer-events: none;
  opacity: 0; transform: scale(var(--finger-scale));
}
</style>
