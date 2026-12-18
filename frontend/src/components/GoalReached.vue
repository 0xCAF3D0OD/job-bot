<script setup lang="ts">
import { ref } from "vue";

import type { OrpMonth } from "../api/client";
import { ofMonth } from "../lib/format/format";
import AppIcon from "./AppIcon.vue";
import InlineConfirm from "./InlineConfirm.vue";
import TroupeScene from "./TroupeScene.vue";
import OrpSheet from "./OrpSheet.vue";

// « C'est fait ! » (maquette ObjectifAtteint, docs/139 étape 8c ; B10 à B12, Kevin, 2026-11-04) : quand
// « J'ai postulé » ou « Marquer comme envoyée » atteint l'objectif ORP du mois, cet écran remplace
// « Candidature envoyée. ». Les 4 personnages du logo qui fêtent (scène « objectif », §15 du 9 novembre ; 340 px,
// 473 sur ordinateur), « n recherches à faire » barré une fois, « C'est fait ! » en Caveat Brush (un sous-ensemble partagé
// avec les titres des premiers pas, 3,8 Ko), l'export de la feuille, puis l'accueil.
// « Je n'ai pas postulé » reste, en lien discret.
withDefaults(defineProps<{ data: OrpMonth; cancellable?: boolean; cancelBusy?: boolean; cancelError?: string }>(), {
  cancellable: true,
  cancelBusy: false,
  cancelError: "",
});
const asking = ref(false);
const emit = defineEmits<{ cancel: [] }>();
const sheet = ref<InstanceType<typeof OrpSheet> | null>(null);

// Le gribouillis qui barre « à faire » : le tracé de la maquette.
const SCRIBBLE =
  "M2 22 10.3 3.9 14.3 34.2 18.8 6 25.4 31.4 32 8 37.6 34.8 43 5.4 46.3 36.2 51.3 3.7 58.9 32.1 65.3 5.2 69.4 31.4 76.8 5.6 83.5 33.7 91 7.2 97.9 34.2 104 4.7 107.5 33.5 111.6 5.9 119.2 35.6 126.6 4.9 132.6 34.5 140 8.7 146.7 31.4 152.9 9 157.4 33.3 161.2 5.8 166.3 31.4 170.3 4.5 178 31.5 184.3 8.3 191.1 32.7 196.7 8.3 198 32.1M196 14C150 30 90 6 40 26S8 18 4 30";

</script>

<template>
  <section
    class="goal-reached"
    data-test="goal-reached"
  >
    <RouterLink
      to="/"
      class="icon-button icon-only goal-reached-close"
      aria-label="Fermer"
      data-test="goal-close"
    >
      <AppIcon name="close" />
    </RouterLink>
    <div
      class="goal-reached-body"
      role="status"
    >
      <TroupeScene
        scene="objectif"
        full
        class="goal-reached-art"
      />
      <p class="goal-reached-todo">
        <span>
          <s>{{ data.target }} recherches à faire</s>
          <svg
            viewBox="0 0 200 40"
            preserveAspectRatio="none"
            aria-hidden="true"
          ><path
            pathLength="1"
            :d="SCRIBBLE"
          /></svg>
        </span>
      </p>
      <h1 class="goal-reached-title">
        C’est <span class="goal-reached-hand">fait !</span>
      </h1>
      <p class="goal-reached-line">
        Objectif ORP {{ ofMonth(data.month) }} atteint, {{ data.count }} recherches sur {{ data.target }}.
        Ta feuille est prête pour le rendez-vous.
      </p>
    </div>
    <div class="goal-reached-actions">
      <button
        type="button"
        class="primary"
        data-test="goal-export"
        @click="sheet?.printPdf()"
      >
        <AppIcon name="download" />Exporter ma feuille ORP
      </button>
      <RouterLink
        to="/"
        class="goal-reached-home"
        data-test="goal-home"
      >
        Retour à l’accueil
      </RouterLink>
      <!-- « Je n'ai pas postulé » demande d'abord sur place (décision du 18.12, planche PreparerConfirmer). -->
      <InlineConfirm
        v-if="cancellable && asking"
        class="cancel-applied-confirm"
        message="Retirer cette candidature ?"
        detail="L’offre revient en préparation et sort de tes recherches ORP."
        confirm-label="Retirer"
        :busy="cancelBusy"
        block
        @confirm="emit('cancel')"
        @cancel="asking = false"
      />
      <button
        v-else-if="cancellable"
        type="button"
        class="link goal-reached-cancel"
        data-test="cancel-applied"
        @click="asking = true"
      >
        Je n’ai pas postulé
      </button>
      <p
        v-if="cancelError"
        class="field-error cancel-applied-error"
        role="alert"
        data-test="cancel-applied-error"
      >
        {{ cancelError }}
      </p>
    </div>
    <OrpSheet
      ref="sheet"
      :data="data"
    />
  </section>
</template>

<style>
/* « Je n'ai pas postulé » confirmé sur place (planche PreparerConfirmer, 18.12) : le bloc sous les boutons, sur toute
   la ligne, jamais plus large que la carte de 480 px. */
.cancel-applied-confirm, .cancel-applied-error { order: 3; flex-basis: 100%; box-sizing: border-box; --ca-width: 480px; margin-inline: max(0%, calc((100% - var(--ca-width)) / 2)); text-align: left; }
.cancel-applied-error { order: 4; margin-block: 0; }
/* Sorti de style.css (allègement du 16.11, issue #797) : ces règles ne servent qu'ici, chargées avec ce composant. */
.goal-reached-todo s { text-decoration: none; }
@media (max-width: 820px) {
.goal-reached-close { top: calc(var(--space-3) + env(safe-area-inset-top)); }
}
@media (min-width: 1024px) {
.goal-reached-hand { font-family: var(--font-hand); font-weight: var(--weight-regular); font-size: 1.45em; line-height: 0; color: var(--primary-graphic); }
.goal-reached { max-width: 880px; padding-top: var(--space-6); color: var(--text-secondary); }
.goal-reached-close, .goal-reached-todo { display: none; }
.goal-reached-body { flex: 0 0 auto; padding: 0; }
.goal-reached-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--state-10); width: auto; margin-top: var(--state-28-gap); }
}
</style>
