<script setup lang="ts">
import { ref } from "vue";

import { fold, unfold } from "../../lib/offers/pileFold";

// L'onglet d'une section des listes du téléphone (paquet listes-onglets du 18.12, décision de Kevin du 18.12) : un bouton
// dans le titre de la section, aria-expanded et aria-controls vers son contenu (`target`, l'id du corps de la section,
// classe `pile-body`). Toucher l'onglet replie ou rouvre la section ; tout est déplié à l'ouverture de l'écran et rien
// n'est enregistré. `count` : le nombre en gris (« 24 offres »), absent au chargement. `next` : l'onglet se pose sur la
// dernière feuille de la section du dessus. `level` : l'ordre d'empilement (les sections du dessous passent dessus).
// L'action à droite (« Sélectionner ») disparaît en fondu quand la section est repliée.
const props = withDefaults(defineProps<{ target: string; title: string; count?: string; next?: boolean; level?: number; inert?: boolean }>(), {
  count: undefined,
  next: false,
  level: 1,
  inert: false,
});
const open = ref(true);

function toggle(): void {
  if (props.inert) return;
  const body = document.getElementById(props.target);
  if (!body) return;
  if (open.value) {
    if (fold(body)) open.value = false;
  } else if (unfold(body)) {
    open.value = true;
  }
}
</script>

<template>
  <div
    :class="['pile-tab-row', { 'is-next': next }]"
    :style="{ zIndex: level * 10 }"
  >
    <h2 class="pile-tab-title">
      <button
        type="button"
        class="pile-tab"
        :aria-expanded="open"
        :aria-controls="target"
        data-test="pile-tab"
        @click="toggle"
      >
        {{ title }}<span
          v-if="count"
          class="pile-tab-count"
        >{{ count }}</span><svg
          :class="['pile-tab-chevron', { 'is-open': open }]"
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
        ><path d="M6 9l6 6 6-6" /></svg>
      </button>
    </h2>
    <div
      v-if="$slots.action"
      :class="['pile-tab-action', { 'is-hidden': !open }]"
    >
      <slot name="action" />
    </div>
  </div>
</template>

<style>
/* L'onglet (planches Candidatures, Envoyees, RendezVous et leurs états repliés du 18.12) : couleur des feuilles, collé au
   bord gauche, 64 px dont 44 visibles (la première feuille de la section le recouvre de 20), 160 px au moins, coin de
   16 en haut à droite, trait --line en haut et à droite, petite ombre vers le haut. Nom 15 px 700, nombre 13 px 600
   --text-secondary, chevron 16 px vers le haut quand la section est ouverte. Le nom à 20 px du bord. */
.pile-tab-row {
  --tab-h: 64px; --tab-w: 160px; --tab-r: 16px; --tab-over: 72px; --tab-16: 16px; --tab-15: 15px; --tab-13: 13px; --tab-2: 2px;
  --tab-shadow: 0 -4px 12px rgba(27, 31, 42, .06);
  position: relative; display: flex; align-items: flex-start; margin: var(--space-1) 0 0 calc(var(--space-5) * -1);
}
.pile-tab-row.is-next { margin-top: calc(var(--tab-over) * -1); }
.pile-tab-title { margin: 0; font-size: var(--tab-15); font-weight: var(--weight-bold); }
.pile-tab {
  display: flex; align-items: center; gap: var(--space-2); box-sizing: border-box; min-width: var(--tab-w); height: var(--tab-h);
  margin: 0; padding: 0 var(--space-4) var(--space-5) var(--space-5); background: var(--surface); border: 1px solid var(--line);
  border-bottom: 0; border-left: 0; border-radius: 0 var(--tab-r) 0 0; box-shadow: var(--tab-shadow);
  font: inherit; font-size: var(--tab-15); font-weight: var(--weight-bold); color: var(--text); cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.pile-tab-count { font-size: var(--tab-13); font-weight: var(--weight-semibold); color: var(--text-secondary); }
.pile-tab-chevron {
  flex: none; width: var(--tab-16); height: var(--tab-16); margin-left: var(--tab-2); color: var(--text-secondary); stroke-width: 2.2;
  transition: transform var(--motion-close) var(--ease-soft);
}
.pile-tab-chevron.is-open { transform: rotate(180deg); transition-duration: var(--motion-open); }
.pile-tab-action { display: flex; margin-left: auto; padding-right: var(--space-5); transition: opacity var(--t-fast) var(--ease-soft); }
.pile-tab-action > :is(a, button) { box-sizing: border-box; height: var(--tab-h); margin: 0; padding-bottom: var(--space-5); }
/* 320 px : l'onglet et « Sélectionner » tiennent sur la largeur (écarts et marges resserrés). */
@media (max-width: 359px) {
  .pile-tab { gap: var(--space-1); padding-right: var(--space-3); }
  .pile-tab-action { padding-right: var(--space-3); }
}
.pile-tab-action.is-hidden { opacity: 0; visibility: hidden; transition: opacity var(--t-fast) var(--ease-soft), visibility 0s var(--t-fast); }
/* Le corps de la section : recouvre l'onglet de 20 px. Replié, il ne reste que le contour de l'intercalaire : une bande
   de 16 px sous l'onglet, trait --line en haut, coin de 16 à droite (88 px dont 72 sous l'onglet suivant ; 36 pour la
   dernière section). Le bord vide est masqué aux lecteurs d'écran. La dernière feuille d'une section qui en a une autre
   dessous s'allonge de 52 px : l'onglet suivant s'y pose. */
.pile-body {
  --fold-h: 88px; --pile-tail: 52px;
  position: relative; display: flex; flex-direction: column; margin: calc(var(--space-5) * -1) calc(var(--space-5) * -1) 0;
  padding: 0 var(--space-5); border-top: 1px solid transparent; border-radius: 0 var(--tab-r, 16px) 0 0; list-style: none;
}
.pile-body.is-last { --fold-h: 36px; }
.pile-body.is-moving { overflow: hidden; }
.pile-body.is-folded { height: var(--fold-h); overflow: hidden; background: var(--surface); border-top-color: var(--line); }
.pile-body.is-folded > * { visibility: hidden; opacity: 0; }
.pile-body.is-moving.is-folding { background: var(--surface); border-top-color: var(--line); }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .pile-tab-row { --tab-shadow: 0 -4px 12px rgba(0, 0, 0, .35); } }
:root[data-theme="dark"] .pile-tab-row { --tab-shadow: 0 -4px 12px rgba(0, 0, 0, .35); }
@media (prefers-reduced-motion: reduce) { .pile-tab-chevron, .pile-tab-action { transition: none; } }
</style>
