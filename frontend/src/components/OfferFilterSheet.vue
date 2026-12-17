<script setup lang="ts">
import { computed } from "vue";

import type { OfferFacets } from "../api/client";
import {
  basisChoices,
  choiceCount,
  CONTRACT_CHOICES,
  contractCount,
  DISTANCE_CHOICES,
  distanceCount,
  radioKey,
  rateCount,
  RATE_CHOICES,
  REMOTE_LABEL,
  SCORE_CHOICES,
  scoreCount,
  toggleContract,
  UNKNOWN_PLACE_LABEL,
  viewPatch,
  type OfferFilters,
  type Sort,
  type View,
} from "../composables/useOfferFilters";
import AppIcon from "./AppIcon.vue";
import BottomSheet from "./BottomSheet.vue";
import GroupedList from "./GroupedList.vue";
import GroupedRow from "./GroupedRow.vue";
import SegmentedControl, { type SegmentOption } from "./SegmentedControl.vue";

// La feuille « Filtres » du téléphone (maquette Filtres, docs/139 étape 5c ; C5 validé le 2026-11-02 ;
// décisions de Kevin du 2026-11-06 ; section 31 du 16.11) : la note minimale sur 100, le taux d'activité (un seul choix, 5e),
// le tri (C8), « Masquer les offres écartées », le télétravail. Sites et cantons se règlent dans Compte ;
// Contrat et Distance (issue 468, Kevin 18.11). Chaque choix s'applique tout de suite ;
// « Afficher N offres » referme. La feuille s'arrête sous les onglets (690 px sur 844 dans la maquette).
// `far` : les offres « Loin » que la liste cache (0 si elles se voient). Tant qu'elles sont cachées, les nombres des
// choix les retirent aussi (`facets.near` du serveur) : le choix actif égale toujours « Afficher n offres » (Kevin,
// 18.11, choix a).
const props = defineProps<{ open: boolean; filters: OfferFilters; facets: OfferFacets; total: number; counts: Record<View, number>; far?: number }>();
const near = computed(() => ((props.far ?? 0) > 0 ? props.facets.near ?? null : null));
const shownFacets = computed<OfferFacets>(() =>
  near.value
    ? {
        ...props.facets,
        sure: near.value.sure,
        provisional: near.value.provisional,
        rates: near.value.rates,
        contracts: near.value.contracts,
        distances: near.value.distances,
      }
    : props.facets,
);
const shownCounts = computed<Record<View, number>>(() => {
  if (!near.value) return props.counts;
  const views = Object.fromEntries(near.value.views.map((f) => [f.value, f.count]));
  return { ...props.counts, ...views };
});
const emit = defineEmits<{ update: [patch: Partial<OfferFilters>]; reset: []; close: [] }>();

// « Statut » en tête (Kevin, 17.11 0 h 33, docs/decisions/2026-11-16-1644-filtres-gardes.md) : un seul choix, les mêmes
// nombres que l'ordinateur, le même filtre que lui (gardé dans l'adresse et l'onglet) ; « Tout effacer » remet Toutes.
const VIEWS: { label: string; value: View }[] = [
  { label: "Toutes", value: "pending" },
  { label: "Nouvelles", value: "to_review" },
  { label: "Gardées", value: "later" },
  { label: "En préparation", value: "in_progress" },
];

// « Type de note » (PR 26 ; section 31 du 16.11) : Toutes, Définitives · n, Provisoires · n, un seul
// choix (role="radio"), les nombres du serveur, et la phrase qui dit ce qu'est une note provisoire.
const bases = computed(() => basisChoices(shownFacets.value));

// « Note minimale, sur 100 » (section 31 du 16.11) : un contrôle segmenté à 4 cases, un seul choix, mêmes seuils que
// l'ordinateur. Une adresse d'avant (?note=60-90) garde ses bornes, et aucune case n'est marquée.
// Sous chaque choix, son nombre d'offres (§65 du 17.11).
const SCORES = computed<SegmentOption[]>(() =>
  SCORE_CHOICES.map((c) => {
    // « Toutes » : sans les offres « Loin » tant qu'elles sont cachées ; les autres seuils les excluent déjà.
    const n = scoreCount(props.facets, c.min) - (c.min === null ? (props.far ?? 0) : 0);
    return { value: String(c.min ?? "all"), label: c.label, test: `sheet-score-${c.min ?? "all"}`, sub: choiceCount(n), empty: n === 0 };
  }),
);
const score = computed({
  get: () => (props.filters.maxScore !== null ? "" : String(props.filters.minScore ?? "all")),
  set: (value: string) => emit("update", { minScore: value === "all" ? null : Number(value), maxScore: null }),
});
// Le taux d'activité, un seul choix (5e) : le serveur garde une offre dont le taux maximum l'atteint, ou au
// taux inconnu. Un contrôle segmenté, pas des puces qui ont l'air de se cumuler.
const RATES = computed<SegmentOption[]>(() =>
  RATE_CHOICES.map((c) => {
    const n = rateCount(shownFacets.value, c.value);
    return { value: String(c.value ?? "all"), label: c.label, test: `sheet-rate-${c.value ?? "all"}`, sub: choiceCount(n), empty: n === 0 };
  }),
);
const rate = computed({
  get: () => (props.filters.minRate === null ? "all" : String(props.filters.minRate)),
  set: (value: string) => emit("update", { minRate: value === "all" ? null : Number(value) }),
});
// « Contrat » (issue 468, Kevin 18.11) : plusieurs choix, « CDI · 120 » comme Statut, « Non précisé » compris ; un
// choix à 0 reste visible et cliquable, grisé.
const contracts = computed(() => CONTRACT_CHOICES.map((c) => ({ ...c, count: contractCount(shownFacets.value, c.value) })));
// « Distance depuis Renens » (issue 468, Kevin 18.11) : un seul choix à vol d'oiseau, le nombre sous chaque choix comme
// Note et Taux ; « Lieu non précisé · n » à part, pour les offres sans lieu reconnu. Absent sans commune connue.
const DISTANCES = computed<SegmentOption[]>(() =>
  DISTANCE_CHOICES.map((c) => {
    const n = distanceCount(shownFacets.value, c.value);
    return { value: c.value ?? "all", label: c.label, test: `sheet-distance-${c.value ?? "all"}`, sub: choiceCount(n), empty: n === 0 };
  }),
);
const distance = computed({
  get: () => props.filters.distance ?? "all",
  set: (value: string) => emit("update", { distance: value === "all" ? null : (value as "15" | "30" | "50") }),
});
const unknownPlaces = computed(() => distanceCount(shownFacets.value, "unknown"));
const SORTS: { label: string; value: Sort }[] = [
  { label: "Par date", value: "day" },
  { label: "Note", value: "score" },
  { label: "Récentes", value: "recent" },
];

const showLabel = computed(() => (props.total <= 1 ? `Afficher ${props.total} offre` : `Afficher ${props.total} offres`));
</script>

<template>
  <BottomSheet
    :open="open"
    title="Filtres"
    size="large"
    class="filters-dialog"
    data-test="filters-sheet"
    @close="emit('close')"
  >
    <div class="filter-sheet">
      <fieldset class="filter-choices filter-status">
        <legend id="sheet-view-title">
          Statut
        </legend>
        <div
          class="filter-choices-row"
          role="radiogroup"
          aria-labelledby="sheet-view-title"
          @keydown="radioKey"
        >
          <button
            v-for="choice in VIEWS"
            :key="choice.value"
            type="button"
            :class="['filter-choice', { 'choice-empty': shownCounts[choice.value] === 0 }]"
            role="radio"
            :aria-checked="filters.view === choice.value"
            :tabindex="filters.view === choice.value ? 0 : -1"
            :data-test="`sheet-view-${choice.value}`"
            @click="emit('update', viewPatch(choice.value, filters.sort))"
          >
            <AppIcon
              v-if="filters.view === choice.value"
              name="tick"
            />{{ choice.label }} · {{ shownCounts[choice.value] }}
          </button>
        </div>
      </fieldset>

      <div class="filter-choices">
        <h3 id="sheet-score-title">
          Note minimale, sur 100
        </h3>
        <SegmentedControl
          v-model="score"
          :options="SCORES"
          label="Note minimale, sur 100"
          aria-labelledby="sheet-score-title"
          full
        />
      </div>

      <div class="filter-choices">
        <h3 id="sheet-basis-title">
          Type de note
        </h3>
        <div
          class="filter-choices-row"
          role="radiogroup"
          aria-labelledby="sheet-basis-title"
          @keydown="radioKey"
        >
          <button
            v-for="choice in bases"
            :key="choice.value ?? 'all'"
            type="button"
            :class="['filter-choice', { 'choice-empty': choice.count === 0 }]"
            role="radio"
            :aria-checked="filters.basis === choice.value"
            :tabindex="filters.basis === choice.value ? 0 : -1"
            :data-test="`sheet-basis-${choice.value ?? 'all'}`"
            @click="emit('update', { basis: choice.value })"
          >
            <AppIcon
              v-if="filters.basis === choice.value"
              name="tick"
            />{{ choice.label }}
          </button>
        </div>
      </div>

      <div class="filter-choices">
        <h3 id="sheet-rate-title">
          Taux d’activité
        </h3>
        <SegmentedControl
          v-model="rate"
          :options="RATES"
          label="Taux d’activité"
          aria-labelledby="sheet-rate-title"
          full
        />
      </div>

      <fieldset class="filter-choices filter-status">
        <legend id="sheet-contract-title">
          Contrat
        </legend>
        <div class="filter-choices-row">
          <button
            v-for="choice in contracts"
            :key="choice.value"
            type="button"
            :class="['filter-choice', { 'choice-empty': choice.count === 0 }]"
            :aria-pressed="filters.contracts.includes(choice.value)"
            :data-test="`sheet-contract-${choice.value}`"
            @click="emit('update', { contracts: toggleContract(filters.contracts, choice.value) })"
          >
            <AppIcon
              v-if="filters.contracts.includes(choice.value)"
              name="tick"
            />{{ choice.label }} · {{ choiceCount(choice.count) }}
          </button>
        </div>
      </fieldset>

      <div
        v-if="facets.distance_from && facets.distances?.length"
        class="filter-choices"
      >
        <h3 id="sheet-distance-title">
          {{ `Distance depuis ${facets.distance_from}` }}
        </h3>
        <SegmentedControl
          v-model="distance"
          :options="DISTANCES"
          :label="`Distance depuis ${facets.distance_from}`"
          aria-labelledby="sheet-distance-title"
          full
        />
        <div class="filter-choices-row">
          <button
            type="button"
            :class="['filter-choice', { 'choice-empty': unknownPlaces === 0 }]"
            :aria-pressed="filters.distance === 'unknown'"
            data-test="sheet-distance-unknown"
            @click="emit('update', { distance: filters.distance === 'unknown' ? null : 'unknown' })"
          >
            <AppIcon
              v-if="filters.distance === 'unknown'"
              name="tick"
            />{{ UNKNOWN_PLACE_LABEL }} · {{ choiceCount(unknownPlaces) }}
          </button>
        </div>
      </div>

      <div
        class="filter-choices"
        role="group"
        aria-labelledby="sheet-sort-title"
      >
        <h3 id="sheet-sort-title">
          Trier
        </h3>
        <div class="filter-choices-row">
          <button
            v-for="choice in SORTS"
            :key="choice.value"
            type="button"
            class="filter-choice"
            :aria-pressed="filters.sort === choice.value"
            :data-test="`sheet-sort-${choice.value}`"
            @click="emit('update', { sort: choice.value })"
          >
            {{ choice.label }}
          </button>
        </div>
      </div>

      <!-- Les offres écartées (Kevin, 6.11) : un interrupteur « Masquer », allumé par défaut, comme la maquette ;
           Télétravail reste. Sites et cantons se règlent dans Compte (critères de recherche, sites suivis). -->
      <GroupedList :level="3">
        <GroupedRow
          v-if="filters.view === 'pending'"
          title="Masquer les offres écartées"
          description="Éteins ce réglage pour les voir dans la liste"
          label
          data-test="sheet-filtered-out"
        >
          <template #end>
            <input
              type="checkbox"
              role="switch"
              :checked="!filters.showFilteredOut"
              @change="emit('update', { showFilteredOut: !filters.showFilteredOut })"
            >
          </template>
        </GroupedRow>
        <GroupedRow
          :title="REMOTE_LABEL"
          label
          data-test="sheet-remote"
        >
          <template #end>
            <input
              type="checkbox"
              role="switch"
              :checked="filters.remote !== null"
              @change="emit('update', { remote: filters.remote === null ? 'partial' : null })"
            >
          </template>
        </GroupedRow>
        <!-- Section 35 du 16.11 (Filtres) : en dernier, après le télétravail (Kevin, section 31), avec « Seulement les employeurs directs ». -->
        <GroupedRow
          title="Masquer les agences de placement"
          description="Seulement les employeurs directs"
          label
          data-test="sheet-agencies"
        >
          <template #end>
            <input
              type="checkbox"
              role="switch"
              :checked="filters.hideAgencies"
              @change="emit('update', { hideAgencies: !filters.hideAgencies })"
            >
          </template>
        </GroupedRow>
      </GroupedList>
    </div>

    <template #actions>
      <button
        type="button"
        class="link filters-clear"
        data-test="sheet-reset"
        @click="emit('reset')"
      >
        Tout effacer
      </button>
      <button
        type="button"
        class="primary filters-show"
        data-test="sheet-show"
        @click="emit('close')"
      >
        {{ showLabel }}
      </button>
    </template>
  </BottomSheet>
</template>

<style scoped>
/* Valeurs de la planche Filtres du 2.12 (et FiltresSombre) sans jeton : variables locales. */
.filters-dialog, .filter-sheet { --fs-15: 15px; --fs-13: 13px; --fs-10: 10px; --fs-14: 14px; --fs-16: 16px; --fs-22: 22px; --fs-52: 52px; --fs-60: 60px; --fs-switch-w: 52px; --fs-switch-h: 32px; --fs-thumb: 26px; --fs-thumb-gap: 3px; }
/* « Statut » : un fieldset sans cadre, sa légende comme le titre des autres groupes. */
.filter-status { min-width: 0; margin: 0; padding: 0; border: 0; }
.filter-status > legend { float: left; width: 100%; padding: 0; }
/* Titres de groupe (planche Filtres du 2.12) : « Statut », 15 px, gras, couleur du texte, sans capitales. */
.filter-status > legend, .filter-choices > h3 { font-size: var(--fs-15); font-weight: var(--weight-bold); color: var(--text); }
/* Le contour des puces non choisies : 1,5 px, gris des boutons secondaires (planche Filtres, --button-outline). */
.filter-choice { border-width: 1.5px; }
.filter-choice:not([aria-checked="true"], [aria-pressed="true"]) { border-color: var(--button-outline); }
/* Statut et Type de note en 15 px (planche) ; Contrat et les autres puces restent en 14 px. */
.filter-choice[role="radio"] { font-size: var(--fs-15); }
/* Le pied (maquette Filtres) : un trait au-dessus, « Tout effacer » en --primary-text, « Afficher N offres » en pilule de 52 px. */
.filters-dialog :deep(.sheet-actions) { margin: 0; padding: var(--space-3) var(--space-5) 0; border-top: 1px solid var(--line); }
.filters-clear { min-height: var(--btn-secondary); padding: 0 var(--space-5); color: var(--primary-text); font-size: var(--font-body); font-weight: var(--weight-bold); }
/* Un nombre sous le libellé (planche Filtres, §65) : segment de 56 px, libellé et nombre l'un sous l'autre. Ici
   plutôt que dans style.css : la feuille est seule à en montrer. */
:deep(.segmented > button:has(.segmented-sub)) { flex-direction: column; gap: 1px; min-height: 3.5rem; line-height: var(--leading-tight); }
:deep(.segmented-sub) { font-size: var(--font-caption); font-weight: var(--weight-medium); color: var(--text-secondary); }
/* Contrôle segmenté de la planche : piste --surface-muted aux coins de 14 px, choix en carte blanche sans bord, coins de 10 px. */
.filter-sheet :deep(.segmented) { border-radius: var(--fs-14); }
.filter-sheet :deep(.segmented > button) { border-radius: var(--fs-10); }
.filter-sheet :deep(.segmented > button[aria-checked="true"]) { border-color: transparent; }
/* Un choix à 0 offre reste visible et cliquable, grisé sur le même fond (Kevin, 18.11) ; le choix actif garde son style. */
:deep(.choice-empty:not([aria-checked="true"], [aria-pressed="true"])) { color: var(--text-secondary); }
/* Contrat : la coche devant un contrat choisi, comme Statut. */
.filter-choice[aria-pressed] { display: inline-flex; align-items: center; gap: var(--space-2); }
.filter-choice[aria-pressed] .icon { width: 16px; height: 16px; }
.filters-show { flex: 1 1 0; min-width: 0; justify-content: center; min-height: var(--fs-52); border-radius: var(--radius-pill); font-size: var(--font-body); font-weight: var(--weight-bold); }
/* Les interrupteurs (planche) : une carte par ligne, bord 1 px --line, coins de 16 px, 60 px au moins, 22 px entre elles ;
   titre 16 px demi-gras, phrase 13 px ; interrupteur de 52 × 32, bouton de 26 px couleur de la carte. */
.filter-sheet :deep(.grouped-card) { display: flex; flex-direction: column; gap: var(--fs-22); overflow: visible; background: none; border: 0; border-radius: 0; }
.filter-sheet :deep(.grouped-item) { background: var(--surface); border: 1px solid var(--line); border-radius: var(--fs-16); }
.filter-sheet :deep(.grouped-row) { min-height: var(--fs-60); padding: var(--space-2) var(--fs-14); }
.filter-sheet :deep(.grouped-row-title) { font-size: var(--font-body); font-weight: var(--weight-semibold); line-height: var(--leading-tight); }
.filter-sheet :deep(.grouped-row-description) { font-size: var(--fs-13); line-height: var(--leading-tight); }
.filter-sheet :deep(input[type="checkbox"][role="switch"]) { width: var(--fs-switch-w); height: var(--fs-switch-h); }
.filter-sheet :deep(input[type="checkbox"][role="switch"]::after) { top: var(--fs-thumb-gap); left: var(--fs-thumb-gap); width: var(--fs-thumb); height: var(--fs-thumb); background: var(--surface); }
.filter-sheet :deep(input[type="checkbox"][role="switch"]:checked::after) { transform: translateX(calc(var(--fs-switch-w) - var(--fs-thumb) - 2 * var(--fs-thumb-gap))); }
</style>
