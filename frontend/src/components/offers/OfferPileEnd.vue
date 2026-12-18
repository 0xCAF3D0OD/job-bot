<script setup lang="ts">
import { plural } from "../../lib/format/format";
import AppIcon from "../AppIcon.vue";

// La dernière feuille de la pile des offres du téléphone (planches Candidatures et CandidaturesSombre du 18.12) :
// « Afficher N offres de plus » (PR 35), puis « Autres offres » : « Loin de ton profil » et « Expirées » s'ouvrent sur
// place, même titre, « n offres affichées », chevron vers le haut (Kevin, 10.11), masquées à 0 ; « Postuler
// spontanément » ouvre « Ajouter ». Chargée avec la fiche du téléphone (offerPhone.ts), à part de Candidatures.
// `more` : le libellé du bouton, vide quand tout est affiché ; `far`, `expired` : les nombres, 0 pour masquer la ligne.
defineProps<{ more: string; rest: string; far: number; farOpen: boolean; expired: number; expiredOpen: boolean }>();
defineEmits<{ more: []; far: []; expired: []; spontaneous: [] }>();
</script>

<template>
  <div class="offer-pile-end">
    <button
      v-if="more"
      type="button"
      class="offers-more-phone"
      data-test="offers-more"
      @click="$emit('more')"
    >
      <strong>{{ more }}</strong><span>{{ rest }}</span>
    </button>
    <h2
      id="offers-other-title"
      class="offers-other-cap"
    >
      Autres offres
    </h2>
    <div
      class="offers-other"
      role="group"
      aria-labelledby="offers-other-title"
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
</template>

<style>
/* Une feuille de la pile (offerPile.css) : recouvre la dernière offre de 20 px, coins de 28 en haut, trait --line, ombre
   vers le haut ; 24 px dedans, 120 en bas pour passer sous la barre du bas. Le bouton : contour --primary-graphic de
   1,5 px, 48 px, plein largeur. « Autres offres » : 15 px 800, puis des lignes de 64 px au moins séparées par des
   traits --line, sans cadre ; la flèche grise calée à droite. */
.offer-pile-end {
  --end-r: 28px; --end-over: 20px; --end-15: 15px; --end-shadow: 0 -6px 16px rgba(27, 31, 42, .06);
  position: relative; margin: calc(var(--end-over) * -1) calc(var(--space-5) * -1) 0; padding: var(--space-6) var(--space-5) calc(var(--space-6) * 5);
  background: var(--surface); border-top: 1px solid var(--line); border-radius: var(--end-r) var(--end-r) 0 0; box-shadow: var(--end-shadow);
}
.offers-more-phone { display: block; width: 100%; height: 48px; margin: 0; padding: 0 var(--space-4); border: 1.5px solid var(--primary-graphic); border-radius: var(--radius-pill); background: var(--surface); color: var(--primary-text); font: inherit; font-size: var(--font-label); }
.offers-more-phone strong { font-weight: var(--weight-bold); }
.offers-more-phone span { font-weight: var(--weight-regular); }
.offers-other-cap { margin: var(--space-6) var(--space-1) var(--space-2); font-size: var(--end-15); font-weight: var(--weight-heavy); color: var(--text); }
.offer-pile-end > .offers-other-cap:first-child { margin-top: 0; }
.offers-other { margin: 0 calc(var(--space-1) * -1); border-top: 1px solid var(--line); }
.offers-other-row { display: flex; align-items: center; gap: var(--space-3); width: 100%; box-sizing: border-box; min-height: 64px; margin: 0; padding: var(--space-2) var(--space-4); border: 0; border-radius: 0; background: transparent; color: var(--text); font: inherit; text-align: left; cursor: pointer; }
.offers-other-row > .list-chevron { place-items: center end; }
.offers-other-row + .offers-other-row { border-top: 1px solid var(--line); }
.offers-other-text { display: grid; flex: 1; min-width: 0; }
.offers-other-text strong { font-size: var(--font-body); font-weight: var(--weight-bold); }
.offers-other-text > span { font-size: var(--font-small); color: var(--text-secondary); }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .offer-pile-end { --end-shadow: 0 -6px 16px rgba(0, 0, 0, .35); } }
:root[data-theme="dark"] .offer-pile-end { --end-shadow: 0 -6px 16px rgba(0, 0, 0, .35); }
</style>
