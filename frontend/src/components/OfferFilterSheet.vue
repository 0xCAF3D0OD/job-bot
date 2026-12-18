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
import BottomSheet from "./BottomSheet.vue";
import GroupedList from "./GroupedList.vue";
import GroupedRow from "./GroupedRow.vue";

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

// La feuille du téléphone (paquet listes-pile du 18.12, planches Filtres et FiltresSombre) : chaque rubrique est une
// grille de pastilles de 44 px (3 colonnes, 2 pour 2 ou 4 choix), le nombre en 13 px sur la même ligne. Plus de
// « Toutes » ni de « Tous » : sans choix, rien n'est filtré, et toucher la pastille choisie l'enlève (Kevin, 18.12).
// Distance : « Partout » est le choix par défaut (Kevin, 18.12). Les mêmes filtres que l'ordinateur, gardés dans
// l'adresse et l'onglet.
type Choice = { key: string; label: string; count?: number; checked: boolean; test: string; pick: () => Partial<OfferFilters> };
type Group = { key: string; title: string; note?: string; multiple?: boolean; choices: Choice[] };

const VIEWS: { label: string; value: View }[] = [
  { label: "Nouvelles", value: "to_review" },
  { label: "Gardées", value: "later" },
  { label: "Préparation", value: "in_progress" },
];

const groups = computed<Group[]>(() => {
  const f = props.filters;
  const list: Group[] = [
    {
      key: "view",
      title: "Statut",
      choices: VIEWS.map((c) => ({
        key: c.value, label: c.label, count: shownCounts.value[c.value], checked: f.view === c.value, test: `sheet-view-${c.value}`,
        pick: () => viewPatch(f.view === c.value ? "pending" : c.value, f.sort),
      })),
    },
    {
      key: "score",
      title: "Note minimale",
      note: "sur 100",
      // Une adresse d'avant (?note=60-90) garde ses bornes, et aucune pastille n'est marquée.
      choices: SCORE_CHOICES.filter((c) => c.min !== null).map((c) => {
        const on = f.maxScore === null && f.minScore === c.min;
        return { key: String(c.min), label: c.label, count: scoreCount(props.facets, c.min), checked: on, test: `sheet-score-${c.min}`, pick: () => ({ minScore: on ? null : c.min, maxScore: null }) };
      }),
    },
    {
      key: "basis",
      title: "Type de note",
      choices: basisChoices(shownFacets.value).filter((c) => c.value !== null).map((c) => ({
        key: String(c.value), label: c.value === "sure" ? "Définitives" : "Provisoires", count: c.count, checked: f.basis === c.value, test: `sheet-basis-${c.value}`,
        pick: () => ({ basis: f.basis === c.value ? null : c.value }),
      })),
    },
    {
      key: "rate",
      title: "Taux d’activité",
      choices: RATE_CHOICES.filter((c) => c.value !== null).map((c) => ({
        key: String(c.value), label: c.label, count: rateCount(shownFacets.value, c.value), checked: f.minRate === c.value, test: `sheet-rate-${c.value}`,
        pick: () => ({ minRate: f.minRate === c.value ? null : c.value }),
      })),
    },
    {
      key: "contract",
      title: "Contrat",
      note: "plusieurs choix",
      multiple: true,
      choices: CONTRACT_CHOICES.map((c) => ({
        key: c.value, label: c.label, count: contractCount(shownFacets.value, c.value), checked: f.contracts.includes(c.value), test: `sheet-contract-${c.value}`,
        pick: () => ({ contracts: toggleContract(f.contracts, c.value) }),
      })),
    },
  ];
  // « Distance depuis Renens » : absente sans commune connue. « Partout » (pas de filtre) en dernier, choisi par défaut ;
  // « Lieu non précisé » garde sa pastille, pour les offres sans lieu reconnu.
  if (props.facets.distance_from && props.facets.distances?.length) {
    const near = DISTANCE_CHOICES.filter((c) => c.value !== null).map((c) => ({
      key: String(c.value), label: c.label, count: distanceCount(shownFacets.value, c.value), checked: f.distance === c.value, test: `sheet-distance-${c.value}`,
      pick: () => ({ distance: f.distance === c.value ? null : c.value }),
    }));
    list.push({
      key: "distance",
      title: `Distance depuis ${props.facets.distance_from}`,
      choices: [
        ...near,
        { key: "all", label: "Partout", checked: f.distance === null, test: "sheet-distance-all", pick: () => ({ distance: null }) },
        {
          key: "unknown", label: UNKNOWN_PLACE_LABEL, count: distanceCount(shownFacets.value, "unknown"), checked: f.distance === "unknown", test: "sheet-distance-unknown",
          pick: () => ({ distance: f.distance === "unknown" ? null : "unknown" }),
        },
      ],
    });
  }
  return list;
});
// 3 colonnes, ou 2 pour 2 ou 4 choix (planche Filtres).
const columns = (group: Group) => (group.choices.length === 2 || group.choices.length === 4 ? 2 : 3);
// Une seule pastille dans l'ordre Tab par groupe à choix unique : la choisie, sinon la première.
const tabStop = (group: Group, choice: Choice) => (group.multiple || choice.checked || (!group.choices.some((c) => c.checked) && choice === group.choices[0]) ? 0 : -1);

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
      <section
        v-for="group in groups"
        :key="group.key"
        class="filter-group"
        :data-test="`sheet-group-${group.key}`"
      >
        <div class="filter-group-head">
          <h3 :id="`sheet-${group.key}-title`">
            {{ group.title }}
          </h3>
          <span
            v-if="group.note"
            class="filter-group-note"
          >{{ group.note }}</span>
        </div>
        <div
          :class="['filter-grid', `cols-${columns(group)}`]"
          :role="group.multiple ? 'group' : 'radiogroup'"
          :aria-labelledby="`sheet-${group.key}-title`"
          @keydown="group.multiple ? undefined : radioKey($event)"
        >
          <button
            v-for="choice in group.choices"
            :key="choice.key"
            type="button"
            :class="['filter-choice', { 'choice-empty': choice.count === 0 }]"
            :role="group.multiple ? 'checkbox' : 'radio'"
            :aria-checked="choice.checked"
            :tabindex="tabStop(group, choice)"
            :data-test="choice.test"
            @click="emit('update', choice.pick())"
          >
            <span class="filter-choice-label">{{ choice.label }}</span><span
              v-if="choice.count !== undefined"
              class="filter-choice-count"
            >{{ choiceCount(choice.count) }}</span>
          </button>
        </div>
      </section>

      <!-- « Trier » reste tant que la liste du téléphone n'est pas triée par note (PR de la liste en pile) ; il garde
           toujours un choix. -->
      <section class="filter-group">
        <div class="filter-group-head">
          <h3 id="sheet-sort-title">
            Trier
          </h3>
        </div>
        <div
          class="filter-grid cols-3"
          role="radiogroup"
          aria-labelledby="sheet-sort-title"
          @keydown="radioKey"
        >
          <button
            v-for="choice in SORTS"
            :key="choice.value"
            type="button"
            class="filter-choice"
            role="radio"
            :aria-checked="filters.sort === choice.value"
            :tabindex="filters.sort === choice.value ? 0 : -1"
            :data-test="`sheet-sort-${choice.value}`"
            @click="emit('update', { sort: choice.value })"
          >
            <span class="filter-choice-label">{{ choice.label }}</span>
          </button>
        </div>
      </section>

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
        class="secondary filters-clear"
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
/* Valeurs de la planche Filtres du 18.12 (et FiltresSombre) sans jeton : variables locales. */
.filters-dialog, .filter-sheet { --fs-13: 13px; --fs-16: 16px; --fs-20: 20px; --fs-52: 52px; --fs-56: 56px; --fs-switch-w: 52px; --fs-switch-h: 32px; --fs-thumb: 24px; --fs-thumb-gap: 4px; --fs-pill-gap: var(--space-1); --fs-2: 2px; }
/* La planche pose les rubriques à 20 px du bord (la feuille en met 24) et les colle l'une à l'autre : le trait seul les sépare. */
.filter-sheet { gap: 0; margin: calc(var(--space-2) * -1) calc(var(--space-1) * -1) 0; }
/* Une rubrique : un trait --line au-dessus, 20 px de marge, son titre 16 px gras et sa note à droite en 13 px gris. */
.filter-group { padding: var(--space-5) 0; border-top: 1px solid var(--line); }
.filter-group-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: var(--space-3); }
.filter-group-head h3 { margin: 0; font-size: var(--fs-16); font-weight: var(--weight-bold); color: var(--text); }
.filter-group-note { font-size: var(--fs-13); font-weight: var(--weight-semibold); color: var(--text-secondary); }
/* Les pastilles : une grille de colonnes égales, 8 px entre elles ; 44 px de haut, coins de 20, contour 1,5 px ;
   nombre en 13 px gris sur la même ligne. Choisie : --primary-soft, contour --action, texte --primary-text gras
   (jamais pleine, 16.12). */
.filter-grid { display: grid; gap: var(--space-2); }
.filter-grid.cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.filter-grid.cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.filter-choice {
  display: flex; align-items: center; justify-content: center; gap: var(--fs-pill-gap); min-width: 0; height: var(--target-min); min-height: 0; margin: 0; padding: 0 var(--space-1);
  border: 1.5px solid var(--button-outline); border-radius: var(--fs-20); background: transparent; color: var(--text);
  font-size: var(--font-label); font-weight: var(--weight-regular); white-space: nowrap; overflow: hidden; box-shadow: none;
}
.filter-choice-label { overflow: hidden; text-overflow: ellipsis; }
.filter-choice-count { flex: none; font-size: var(--fs-13); font-weight: var(--weight-semibold); color: var(--text-secondary); }
.filter-choice[aria-checked="true"] { border-color: var(--action); background: var(--primary-soft); color: var(--primary-text); font-weight: var(--weight-bold); }
.filter-choice[aria-checked="true"] .filter-choice-count { color: var(--primary-text); }
/* Un choix à 0 offre reste visible et cliquable, grisé (Kevin, 18.11) ; le choix actif garde son style. */
.choice-empty:not([aria-checked="true"]) { color: var(--text-secondary); }
/* Le pied : un trait au-dessus, « Tout effacer » à contour, « Afficher N offres » plein, 52 px. */
.filters-dialog :deep(.sheet-actions) { gap: var(--space-3); margin: 0; padding: var(--space-3) var(--space-4) 0; border-top: 1px solid var(--line); }
.filters-clear { min-height: var(--fs-52); padding: 0 var(--space-5); border-radius: var(--radius-pill); font-size: var(--fs-16); font-weight: var(--weight-bold); }
.filters-show { flex: 1 1 0; min-width: 0; justify-content: center; min-height: var(--fs-52); border-radius: var(--radius-pill); font-size: var(--fs-16); font-weight: var(--weight-bold); }
/* Les interrupteurs : des lignes séparées par un trait, sans carte ; titre 16 px gras, phrase 14 px grise ;
   interrupteur de 52 × 32, bouton de 24 px à 4 px du bord. */
.filter-sheet :deep(.grouped-list) { margin: 0; }
.filter-sheet :deep(.grouped-card) { display: block; overflow: visible; background: none; border: 0; border-radius: 0; box-shadow: none; }
.filter-sheet :deep(.grouped-item) { background: none; border: 0; border-top: 1px solid var(--line); border-radius: 0; }
.filter-sheet :deep(.grouped-row) { gap: var(--space-4); min-height: var(--fs-56); padding: var(--space-3) 0; }
.filter-sheet :deep(.grouped-row-title) { font-size: var(--fs-16); font-weight: var(--weight-bold); line-height: var(--leading-tight); }
.filter-sheet :deep(.grouped-row-description) { margin-top: var(--fs-2); font-size: var(--font-small); line-height: var(--leading-tight); color: var(--text-secondary); }
.filter-sheet :deep(input[type="checkbox"][role="switch"]) { width: var(--fs-switch-w); height: var(--fs-switch-h); }
.filter-sheet :deep(input[type="checkbox"][role="switch"]::after) { top: var(--fs-thumb-gap); left: var(--fs-thumb-gap); width: var(--fs-thumb); height: var(--fs-thumb); background: var(--surface); }
.filter-sheet :deep(input[type="checkbox"][role="switch"]:checked::after) { transform: translateX(calc(var(--fs-switch-w) - var(--fs-thumb) - 2 * var(--fs-thumb-gap))); }
</style>
