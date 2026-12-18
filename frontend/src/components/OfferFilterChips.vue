<script setup lang="ts">
import type { FilterChip, OfferFilters } from "../composables/useOfferFilters";
import { usePhone } from "../composables/usePhone";
import AppIcon from "./AppIcon.vue";

// Les filtres actifs sous la barre d'outils des Offres (1.6.55) : une pastille « Nom : valeur » par
// filtre, sa croix le retire ; « Tout effacer » les retire tous. Rien sans filtre actif. Téléphone (paquet listes-80
// du 18.12, planche CandidaturesFiltre) : « Tout effacer » seulement à partir de 2 filtres, la croix suffit pour un.
const props = defineProps<{ chips: FilterChip[] }>();
const { phone } = usePhone();
const emit = defineEmits<{ update: [patch: Partial<OfferFilters>]; reset: [] }>();
</script>

<template>
  <div
    v-if="chips.length"
    :class="['offers-chips', { 'offers-chips-phone': phone }]"
    data-test="filter-chips"
  >
    <ul class="offers-chips-list">
      <li
        v-for="chip in chips"
        :key="chip.key"
        :class="['offers-chip', { 'offers-chip-phone': phone }]"
        :data-test="`chip-${chip.key}`"
      >
        <!-- Téléphone (CandidaturesFiltre) : la puce entière est le bouton qui retire le filtre. -->
        <button
          v-if="phone"
          type="button"
          class="offers-chip-button cible"
          :aria-label="`Retirer le filtre ${chip.label}`"
          :data-test="`chip-remove-${chip.key}`"
          @click="emit('update', chip.patch)"
        >
          {{ chip.label }}<AppIcon name="close" />
        </button>
        <template v-else>
          <span>{{ chip.label }}</span>
          <button
            type="button"
            class="offers-chip-remove cible"
            :aria-label="`Retirer le filtre ${chip.label}`"
            :data-test="`chip-remove-${chip.key}`"
            @click="emit('update', chip.patch)"
          >
            <AppIcon name="close" />
          </button>
        </template>
      </li>
    </ul>
    <button
      v-if="!phone || props.chips.length > 1"
      type="button"
      class="link offers-chips-clear cible"
      data-test="chips-reset"
      @click="emit('reset')"
    >
      Tout effacer
    </button>
  </div>
</template>

<style>
/* Téléphone (planche CandidaturesFiltre du paquet listes-80) : puce de 36 px, 10 px à droite et 14 à gauche, fond
   --primary-soft, texte --primary-text 14 px 600, croix de 14 px à 8 px du texte, zone de toucher de 44 px ; la ligne
   à 14 px des onglets et à 16 px de l'onglet de la section. */
.offers-chips-phone { --chips-dy: 6px; margin: var(--chips-dy) 0 var(--space-2); }
.offers-chip.offers-chip-phone { display: contents; }
.offers-chip-button {
  --chip-h: 36px; --chip-x: 10px; --chip-l: 14px; --chip-icon: 14px;
  display: inline-flex; align-items: center; gap: var(--space-2); height: var(--chip-h); padding: 0 var(--chip-x) 0 var(--chip-l);
  border: 0; border-radius: var(--radius-pill); background: var(--primary-soft); color: var(--primary-text);
  font: inherit; font-size: var(--font-small); font-weight: var(--weight-semibold); white-space: nowrap;
}
.offers-chip-button .icon { width: var(--chip-icon); height: var(--chip-icon); stroke-width: 2.6; }
</style>
