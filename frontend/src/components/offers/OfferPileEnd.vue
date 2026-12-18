<script setup lang="ts">
import { plural } from "../../lib/format/format";
import AppIcon from "../AppIcon.vue";
import PileTab from "./PileTab.vue";

// La section « Autres offres » de la pile des offres du téléphone (planches Candidatures du paquet listes-onglets du
// 18.12) : son onglet, sans nombre (des liens, pas des offres), puis une feuille : « Loin de ton profil » et « Expirées » s'ouvrent sur
// place, même titre, « n offres affichées », chevron vers le haut (Kevin, 10.11), masquées à 0 ; « Postuler
// spontanément » ouvre « Ajouter ». Chargée avec la fiche du téléphone (offerPhone.ts), à part de Candidatures.
// `far`, `expired` : les nombres, 0 pour masquer la ligne.
defineProps<{ far: number; farOpen: boolean; expired: number; expiredOpen: boolean }>();
defineEmits<{ far: []; expired: []; spontaneous: [] }>();
</script>

<template>
  <PileTab
    target="pile-autres"
    title="Autres offres"
    next
    :level="2"
  />
  <div
    id="pile-autres"
    class="pile-body is-last"
    :style="{ zIndex: 20 }"
  >
    <div class="offer-pile-end">
      <div
        class="offers-other"
        role="group"
        aria-label="Autres offres"
      >
        <button
          v-if="far"
          type="button"
          class="offers-other-row"
          :aria-expanded="farOpen"
          data-test="offers-far"
          @click="$emit('far')"
        >
          <span class="offers-other-text">
            <strong>Loin de ton profil</strong>
            <span><span class="visually-hidden">, </span>{{ plural(far, "offre", "offres") }}{{ farOpen ? (far > 1 ? " affichées" : " affichée") : ", notées plus bas" }}</span>
          </span>
          <span
            class="list-chevron"
            aria-hidden="true"
          ><AppIcon :name="farOpen ? 'chevron-up' : 'chevron'" /></span>
        </button>
        <button
          v-if="expired"
          type="button"
          class="offers-other-row"
          :aria-expanded="expiredOpen"
          data-test="offers-expired"
          @click="$emit('expired')"
        >
          <span class="offers-other-text">
            <strong>Expirées</strong>
            <span><span class="visually-hidden">, </span>{{ plural(expired, "offre", "offres") }}{{ expiredOpen ? (expired > 1 ? " affichées" : " affichée") : ", pour mémoire" }}</span>
          </span>
          <span
            class="list-chevron"
            aria-hidden="true"
          ><AppIcon :name="expiredOpen ? 'chevron-up' : 'chevron'" /></span>
        </button>
        <button
          type="button"
          class="offers-other-row"
          aria-haspopup="dialog"
          data-test="spontaneous-open"
          @click="$emit('spontaneous')"
        >
          <span class="offers-other-text">
            <strong>Postuler spontanément</strong>
            <span><span class="visually-hidden">, </span>À une entreprise sans offre publiée</span>
          </span>
          <span
            class="list-chevron"
            aria-hidden="true"
          ><AppIcon name="chevron" /></span>
        </button>
      </div>
    </div>
  </div>
</template>

<style>
/* « Autres offres » (planche Candidatures du paquet listes-onglets) : une feuille sans coins, sous l'onglet, 8 px en haut,
   20 sur les côtés, 120 en bas pour passer sous la barre du bas ; des lignes de 64 px au moins séparées par des traits
   --line, sans cadre, la flèche grise calée à droite. La feuille continue jusqu'en bas de l'écran (une ombre pleine sous ses coins, qui n'allonge pas la page).
   « Afficher N offres de plus » : la dernière feuille de « Les plus proches » (li.offer-pile-more), 24 px en haut, le
   bouton à contour --primary-graphic de 1,5 px, 48 px, plein largeur ; 126 px dessous, dont 72 sous l'onglet suivant. */
.offer-pile-end {
  --end-r: 28px; --end-shadow: 0 -6px 16px rgba(27, 31, 42, .06);
  position: relative; margin: 0 calc(var(--space-5) * -1); padding: var(--space-2) var(--space-5) calc(var(--space-6) * 5);
  background: var(--surface); border-top: 1px solid var(--line); border-radius: var(--end-r) var(--end-r) 0 0;
  box-shadow: var(--end-shadow), 0 calc(50vh + var(--end-r)) 0 50vh var(--surface);
}
.offer-pile > li.offer-pile-more {
  --more-bottom: 126px; --end-r: 28px; --end-shadow: 0 -6px 16px rgba(27, 31, 42, .06);
  padding: var(--space-6) var(--space-5) var(--more-bottom);
  background: var(--surface); border-top: 1px solid var(--line); border-radius: var(--end-r) var(--end-r) 0 0; box-shadow: var(--end-shadow);
}
.offers-more-phone { display: block; width: 100%; height: 48px; margin: 0; padding: 0 var(--space-4); border: 1.5px solid var(--primary-graphic); border-radius: var(--radius-pill); background: var(--surface); color: var(--primary-text); font: inherit; font-size: var(--font-label); }
.offers-more-phone strong { font-weight: var(--weight-bold); }
.offers-more-phone span { font-weight: var(--weight-regular); }
.offers-other { margin: 0 calc(var(--space-1) * -1); }
.offers-other-row { display: flex; align-items: center; gap: var(--space-3); width: 100%; box-sizing: border-box; min-height: 64px; margin: 0; padding: var(--space-2) var(--space-4); border: 0; border-radius: 0; background: transparent; color: var(--text); font: inherit; text-align: left; cursor: pointer; }
.offers-other-row > .list-chevron { place-items: center end; }
.offers-other-row + .offers-other-row { border-top: 1px solid var(--line); }
.offers-other-text { display: grid; flex: 1; min-width: 0; }
.offers-other-text strong { font-size: var(--font-body); font-weight: var(--weight-bold); }
.offers-other-text > span { font-size: var(--font-small); color: var(--text-secondary); }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) :is(.offer-pile-end, .offer-pile-more) { --end-shadow: 0 -6px 16px rgba(0, 0, 0, .35); } }
:root[data-theme="dark"] :is(.offer-pile-end, .offer-pile-more) { --end-shadow: 0 -6px 16px rgba(0, 0, 0, .35); }
</style>
