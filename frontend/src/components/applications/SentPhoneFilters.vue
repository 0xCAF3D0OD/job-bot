<script setup lang="ts">
import { computed, ref } from "vue";

import AppIcon from "../AppIcon.vue";
import { usePhone } from "../../composables/usePhone";
import { useHere } from "../../composables/useReturn";
import BottomSheet from "../BottomSheet.vue";
import CountBadge from "../CountBadge.vue";
import OfferSearch from "../OfferSearch.vue";
import { radioKey } from "../../radioKey";
import { plural } from "../../lib/format/format";
import { SENT_FILTERS, type SentFilter, type SentSort } from "../../lib/applications/sentFilters";

// Les filtres des Envoyées sur téléphone (maquette du 14 novembre, Envoyees, §3 et §6 de docs/design/regles.md) :
// - le champ « Poste, entreprise, lieu » sous l'en-tête Candidatures, au-dessus des onglets (#jobs-tools), à la même
//   place que sur Offres ; lu « Rechercher une candidature » (décision de Kevin du 14.11) ;
// - l'icône Filtres dans l'en-tête, à côté d'« Alertes », qui ouvre la feuille Filtres ;
// - dans la feuille : les statuts (avant en puces sous la recherche) et le tri, « À relancer d'abord » par défaut ou
//   « Plus récentes d'abord » (décision de Kevin du 14.11) ; « Tout effacer » et « Afficher N candidatures » en bas.
// Alignée sur la planche FiltresEnvoyees (§10, paquet du 15 novembre ; décision de Kevin du 15.11 ; visuel refait d'après
// la planche du 18.11) : titre « Filtres des envoyées », statut choisi coché. Le tri : deux choix en contrôle segmenté,
// comme la planche (Kevin, 8.12, docs/decisions/2026-12-08-tri-envoyees.md ; « Plus anciennes d’abord » retiré).
// La logique (mots, statut et tri gardés dans l'adresse) reste dans ApplicationsView.
const props = defineProps<{ words: string; filter: SentFilter; sort: SentSort; counts: Record<SentFilter, number>; total: number }>();
const emit = defineEmits<{ "update:words": [value: string]; "update:filter": [value: SentFilter]; "update:sort": [value: SentSort]; reset: [] }>();

const open = ref(false);
// Un statut à 0 est masqué, sauf celui qui est choisi (pour pouvoir le quitter), comme sur ordinateur. Plus de « Toutes »
// (paquet listes-pile, Kevin 18.12) : sans choix, rien n'est filtré, et toucher le statut choisi l'enlève.
const shown = computed(() => SENT_FILTERS.filter((f) => f.value !== "toutes" && (props.counts[f.value] > 0 || f.value === props.filter)));
const pick = (value: SentFilter) => emit("update:filter", props.filter === value ? "toutes" : value);
const tabStop = (value: SentFilter) => (props.filter === value || (props.filter === "toutes" && value === shown.value[0]?.value) ? 0 : -1);
const SORTS: { value: SentSort; label: string; test: string }[] = [
  { value: "relancer", label: "À relancer d’abord", test: "sent-sort-relancer" },
  { value: "recentes", label: "Plus récentes d’abord", test: "sent-sort-recentes" },
];
const active = computed(() => (props.filter !== "toutes" ? 1 : 0) + (props.sort !== "relancer" ? 1 : 0));
const toggleLabel = computed(() => (active.value ? `Filtres, ${active.value} actif${active.value > 1 ? "s" : ""}` : "Filtres"));
const showLabel = computed(() => `Afficher ${plural(props.total, "candidature", "candidatures")}`);
// Partie (onglet gardé), ses outils quittent l’en-tête et #jobs-tools.
const here = useHere();
// Sous 360 px, l'exemple tient en entier : « Rechercher » (Kevin, 14.12, point 7 ; écart n° 6 de l'audit).
const { phone: tiny } = usePhone("(max-width: 359.98px)");
</script>

<template>
  <Teleport
    to="#jobs-tools"
    :disabled="!here"
    defer
  >
    <OfferSearch
      class="sent-phone-search"
      :value="words"
      :placeholder="tiny ? 'Rechercher' : 'Poste, entreprise, lieu'"
      label="Rechercher une candidature"
      @search="emit('update:words', $event)"
    />
  </Teleport>
  <Teleport
    to="#topbar-page-tools"
    :disabled="!here"
    defer
  >
    <button
      type="button"
      class="icon-button offers-filter-icon"
      :aria-label="toggleLabel"
      :aria-expanded="open"
      data-test="sent-filters-toggle"
      @click="open = true"
    >
      <AppIcon name="settings" />
      <CountBadge
        v-if="active"
        aria-hidden="true"
        :count="active"
      />
    </button>
  </Teleport>
  <BottomSheet
    :open="open"
    title="Filtres des envoyées"
    size="large"
    class="filters-dialog"
    data-test="sent-filters-sheet"
    @close="open = false"
  >
    <div class="filter-sheet">
      <section class="filter-group">
        <div class="filter-group-head">
          <h3 id="sent-sheet-status">
            Statut
          </h3>
        </div>
        <div
          class="filter-grid"
          role="radiogroup"
          aria-labelledby="sent-sheet-status"
          @keydown="radioKey"
        >
          <button
            v-for="choice in shown"
            :key="choice.value"
            type="button"
            class="filter-choice"
            role="radio"
            :aria-checked="filter === choice.value"
            :tabindex="tabStop(choice.value)"
            :data-test="`sent-status-${choice.value}`"
            @click="pick(choice.value)"
          >
            <span class="filter-choice-label">{{ choice.label }}</span><span class="filter-choice-count">{{ counts[choice.value] }}</span>
          </button>
        </div>
      </section>
      <section class="filter-group">
        <div class="filter-group-head">
          <h3 id="sent-sheet-sort">
            Trier
          </h3>
        </div>
        <div
          class="filter-grid"
          role="radiogroup"
          aria-labelledby="sent-sheet-sort"
          @keydown="radioKey"
        >
          <button
            v-for="choice in SORTS"
            :key="choice.value"
            type="button"
            class="filter-choice"
            role="radio"
            :aria-checked="sort === choice.value"
            :tabindex="sort === choice.value ? 0 : -1"
            :data-test="choice.test"
            @click="emit('update:sort', choice.value)"
          >
            <span class="filter-choice-label">{{ choice.label }}</span>
          </button>
        </div>
      </section>
    </div>
    <template #actions>
      <button
        type="button"
        class="secondary filters-clear"
        data-test="sent-sheet-reset"
        @click="emit('reset')"
      >
        Tout effacer
      </button>
      <button
        type="button"
        class="primary filters-show"
        data-test="sent-sheet-show"
        @click="open = false"
      >
        {{ showLabel }}
      </button>
    </template>
  </BottomSheet>
</template>

<style scoped>
/* Planche FiltresEnvoyees du 18.12 (et FiltresEnvoyeesSombre) : la construction de la feuille Filtres des Offres.
   Statut et Trier en grille de 2 colonnes (les libellés ne tiennent pas sur 3), pastilles de 44 px, coins de 20,
   contour 1,5 px ; la choisie --primary-soft, contour --action, texte --primary-text gras. */
.filters-dialog, .filter-sheet { --fs-13: 13px; --fs-16: 16px; --fs-20: 20px; --fs-52: 52px; --fs-pill-gap: var(--space-1); }
.filter-sheet { gap: 0; margin: calc(var(--space-2) * -1) calc(var(--space-1) * -1) 0; }
.filter-group { padding: var(--space-5) 0; border-top: 1px solid var(--line); }
.filter-group-head { margin-bottom: var(--space-3); }
.filter-group-head h3 { margin: 0; font-size: var(--fs-16); font-weight: var(--weight-bold); color: var(--text); }
.filter-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-2); }
.filter-choice {
  display: flex; align-items: center; justify-content: center; gap: var(--fs-pill-gap); min-width: 0; height: var(--target-min); min-height: 0; margin: 0; padding: 0 var(--space-1);
  border: 1.5px solid var(--button-outline); border-radius: var(--fs-20); background: transparent; color: var(--text);
  font-size: var(--font-label); font-weight: var(--weight-regular); white-space: nowrap; overflow: hidden; box-shadow: none;
}
.filter-choice-label { overflow: hidden; text-overflow: ellipsis; }
.filter-choice-count { flex: none; font-size: var(--fs-13); font-weight: var(--weight-semibold); color: var(--text-secondary); }
.filter-choice[aria-checked="true"] { border-color: var(--action); background: var(--primary-soft); color: var(--primary-text); font-weight: var(--weight-bold); }
.filter-choice[aria-checked="true"] .filter-choice-count { color: var(--primary-text); }
.filters-dialog :deep(.sheet-actions) { gap: var(--space-3); margin: 0; padding: var(--space-3) var(--space-4) 0; border-top: 1px solid var(--line); }
.filters-clear { min-height: var(--fs-52); padding: 0 var(--space-5); border-radius: var(--radius-pill); font-size: var(--fs-16); font-weight: var(--weight-bold); }
.filters-show { flex: 1 1 0; min-width: 0; padding: 0 var(--space-2); white-space: nowrap; min-height: var(--fs-52); justify-content: center; border-radius: var(--radius-pill); font-size: var(--fs-16); font-weight: var(--weight-bold); }
</style>
