<script setup lang="ts">
import { computed, ref } from "vue";

import type { AlertStep } from "../composables/useJobA1Extension";
import AppIcon from "./AppIcon.vue";
import "./pile.css";

// Premiers pas, l'alerte jobup avec l'extension, en pile (Kevin, 2.12.2026, paquet alerte_pile_complet, planches
// OnboardingOrdinateurAlerteExtPileInstaller, …ExtPile et …ExtPileSuivi, clair et sombre ; ordinateur seulement). Même
// modèle que la pile à la main (WelcomeAlertSteps) : l'étape en cours prend la place, l'étape faite reste en bande au-dessus,
// l'action principale est au pied.
// - Extension absente : « 1 sur 3 », installer l'extension (la boutique).
// - Extension installée : « 1 sur 2 », ouvrir jobup ; puis « 2 sur 2 », le suivi en direct que l'extension envoie à la
//   page (l'étape seulement, jamais le code), une liste à traits avec l'état à droite (coche ou rond qui tourne). Pas de
//   bouton principal : la vue passe à la suite à « created ».
const props = defineProps<{ searchLabel: string; url: string | null; installed: boolean; progress: AlertStep | null }>();
const emit = defineEmits<{ back: []; later: [] }>();

// La fiche de la boutique (la même que Réglages › Extension, docs/71 §8).
const STORE_URL = "https://addons.mozilla.org/addon/joba1-remplir-mes-candidatures/";

const opened = ref(false);
const started = computed(() => props.installed && (opened.value || !!props.progress));
const RANK: Record<AlertStep, number> = { filled: 1, sent: 2, "code-pasted": 3, fallback: 3, created: 4 };
const rank = computed(() => (props.progress ? RANK[props.progress] : 0));

type Mark = "done" | "now" | "next";
const TRACK = ["Formulaire rempli", "Alerte envoyée à jobup", "Code collé dans jobup", "Confirme sur jobup"];
const track = computed(() =>
  TRACK.map((label, i) => ({
    label: i === 2 && props.progress === "fallback" ? "Le code est dans la fenêtre de l’extension" : label,
    mark: (i < rank.value ? "done" : i === rank.value ? "now" : "next") as Mark,
  })),
);
</script>

<template>
  <div
    class="wp wp-desk"
    data-test="welcome-alert-extension"
  >
    <div class="wp-pile">
      <div
        v-if="started"
        class="wp-band wp-band-1"
        data-test="welcome-ext-band"
      >
        <span
          class="wp-ok"
          aria-hidden="true"
        ><AppIcon name="tick" /></span>
        <b>Ouvre jobup</b><span class="visually-hidden"> : fait</span>
        <a
          v-if="url"
          :href="url"
          target="_blank"
          rel="noopener noreferrer"
          class="wp-mod"
          data-test="welcome-ext-reopen"
        >Rouvrir<span class="visually-hidden"> jobup (nouvel onglet)</span></a>
      </div>
      <section
        class="wp-sheet"
        aria-labelledby="wp-ext-title"
      >
        <div class="wp-eyebrow">
          <span data-test="welcome-ext-count">{{ !installed ? "1 sur 3" : started ? "2 sur 2" : "1 sur 2" }}</span>
          <svg
            v-if="!installed"
            class="wp-icon wp-icon-1"
            viewBox="0 0 24 24"
            aria-hidden="true"
          ><path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z" /></svg>
          <svg
            v-else-if="!started"
            class="wp-icon wp-icon-1"
            viewBox="0 0 24 24"
            aria-hidden="true"
          ><rect
            x="3"
            y="4"
            width="18"
            height="16"
            rx="3"
          /><path d="M3 9h18M7 6.5h.01M10 6.5h.01" /></svg>
          <svg
            v-else
            class="wp-icon wp-icon-2"
            viewBox="0 0 24 24"
            aria-hidden="true"
          ><circle
            cx="8"
            cy="15"
            r="4"
          /><path d="M11 12l8-8M16 7l2 2M14 9l2 2" /></svg>
        </div>
        <template v-if="!installed">
          <h2 id="wp-ext-title">
            Installe l’extension jobA1
          </h2>
          <p class="wp-lead">
            Gratuite, pour Firefox. Elle n’agit que sur les pages d’alerte que tu ouvres.
          </p>
        </template>
        <template v-else-if="!started">
          <h2 id="wp-ext-title">
            Ouvre jobup
          </h2>
          <p class="wp-lead">
            L’extension remplit l’alerte avec ta recherche et ton adresse jobA1.
          </p>
          <p class="wp-note">
            <AppIcon name="info" />Après jobup, reviens ici : rien n’est perdu.
          </p>
        </template>
        <template v-else>
          <h2 id="wp-ext-title">
            Crée l’alerte, puis confirme le code
          </h2>
          <p class="wp-lead">
            L’extension colle le code, tu cliques sur jobup.
          </p>
          <ul
            class="wp-track"
            role="status"
            data-test="welcome-ext-track"
          >
            <li
              v-for="item in track"
              :key="item.label"
              :class="item.mark"
            >
              <component :is="item.mark === 'now' ? 'b' : 'span'">
                {{ item.label }}
              </component>
              <span v-if="item.mark === 'done'"><AppIcon name="tick" /><span class="visually-hidden">Fait</span></span><svg
                v-else-if="item.mark === 'now'"
                class="wp-spinner"
                viewBox="0 0 24 24"
                role="img"
                aria-label="En attente"
              ><circle
                cx="12"
                cy="12"
                r="8"
              /><path d="M12 4a8 8 0 0 1 8 8" /></svg><span
                v-else
                class="visually-hidden"
              >À venir</span>
            </li>
          </ul>
        </template>
      </section>
    </div>
    <div class="wdk-foot wp-foot">
      <button
        type="button"
        class="secondary wdk-back"
        data-test="welcome-back"
        @click="emit('back')"
      >
        Retour
      </button>
      <span class="wdk-foot-end">
        <button
          type="button"
          class="wdk-link"
          data-test="welcome-alert-later"
          @click="emit('later')"
        >
          Plus tard
        </button>
        <a
          v-if="!installed"
          :href="STORE_URL"
          target="_blank"
          rel="noopener noreferrer"
          class="button-link primary-link wdk-cta wp-cta"
          data-test="welcome-ext-install"
        >Installer l’extension<span class="visually-hidden"> (nouvel onglet)</span></a>
        <a
          v-else-if="!started && url"
          :href="url"
          target="_blank"
          rel="noopener noreferrer"
          class="button-link primary-link wdk-cta wp-cta"
          data-test="welcome-ext-open"
          @click="opened = true"
        ><AppIcon name="external" />Ouvrir jobup<span class="visually-hidden"> (nouvel onglet)</span></a>
      </span>
    </div>
  </div>
</template>

<style>
/* Le suivi (planche OnboardingOrdinateurAlerteExtPileSuivi) : une liste à traits, 44 px par ligne, l'état à droite. */
.wp-track { margin: var(--space-4) var(--wp-24) 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
.wp-track > li { display: flex; align-items: center; justify-content: space-between; min-height: 44px; border-bottom: 1px solid var(--line); font-size: var(--font-label); }
.wp-track > li.next { color: var(--text-secondary); }
.wp-track > li b { font-weight: var(--weight-bold); }
.wp-track .icon { width: 20px; height: 20px; stroke-width: 2.6; color: var(--pile-ok); }
.wp-track .wp-spinner { width: 20px; height: 20px; margin: 0; stroke-width: 2.6; }
</style>
