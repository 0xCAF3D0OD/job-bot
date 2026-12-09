<script setup lang="ts">
import { computed, ref, watch } from "vue";

import { parts, type Prepared } from "../lib/droits/droits";
import { deliver, letterPdf, LETTER_FILE } from "../lib/droits/droitsPdf";
import BottomSheet from "./BottomSheet.vue";

// L'action d'un détail de « Tes droits » (Kevin 19.11, points 1 et 2) : la feuille « Message prêt », comme la relance
// conseillée. Le message est écrit par l'app, sans IA ; les champs à compléter sont surlignés. « Copier » est le
// bouton plein : rien n'est envoyé par jobA1 (§72r).
const props = defineProps<{ open: boolean; prepared: Prepared | null }>();
defineEmits<{ close: [] }>();

const copied = ref(false);
const failed = ref(false);
const pieces = computed(() => (props.prepared ? parts(props.prepared.text) : []));
watch(
  () => props.open,
  () => {
    copied.value = false;
    failed.value = false;
  },
);

// La lettre d'opposition en PDF (Kevin 19.11, point 2) : même générateur que l'export, sur l'appareil, rien d'envoyé ni
// compté.
async function download(): Promise<void> {
  if (!props.prepared) return;
  try {
    await deliver(letterPdf(props.prepared.text), LETTER_FILE);
    failed.value = false;
  } catch {
    failed.value = true;
  }
}

async function copy(): Promise<void> {
  if (!props.prepared) return;
  try {
    await navigator.clipboard.writeText(props.prepared.text);
    copied.value = true;
    failed.value = false;
  } catch {
    failed.value = true;
  }
}
</script>

<template>
  <BottomSheet
    :open="open"
    :title="prepared?.letter ? 'Ta lettre est prête' : 'Message prêt'"
    @close="$emit('close')"
  >
    <div
      v-if="prepared"
      class="droits-prepared"
      data-test="droits-prepared"
    >
      <p
        v-if="prepared.to"
        class="droits-prepared-to"
        data-test="droits-prepared-to"
      >
        À : <b>{{ prepared.to }}</b>
      </p>
      <p
        v-if="prepared.letter"
        class="droits-prepared-pill-line"
      >
        <span
          class="droits-pill"
          data-test="droits-prepared-pill"
        >À signer, dans les 30 jours</span>
      </p>
      <div
        class="droits-prepared-text"
        data-test="droits-prepared-text"
      >
        <template
          v-for="(piece, i) in pieces"
          :key="i"
        >
          <mark v-if="piece.fill">{{ piece.text }}</mark>
          <template v-else>
            {{ piece.text }}
          </template>
        </template>
      </div>
      <p class="droits-prepared-note">
        Complète ce qui est surligné, puis envoie-le toi-même.
      </p>
      <p
        v-if="failed"
        class="field-error"
        role="alert"
      >
        {{ prepared.letter ? "La copie ou le PDF a échoué sur cet appareil. Sélectionne le texte pour le copier." : "La copie a été refusée par le navigateur. Sélectionne le texte pour le copier." }}
      </p>
    </div>
    <template #actions>
      <button
        v-if="prepared?.letter"
        type="button"
        class="droits-prepared-pdf"
        data-test="droits-prepared-pdf"
        @click="download"
      >
        Télécharger en PDF
      </button>
      <button
        type="button"
        class="primary droits-prepared-copy"
        data-test="droits-prepared-copy"
        @click="copy"
      >
        {{ copied ? "Copié" : "Copier" }}
      </button>
      <span
        class="visually-hidden"
        role="status"
      >{{ copied ? "Texte copié" : "" }}</span>
    </template>
  </BottomSheet>
</template>

<style>
/* La feuille « Relance » (EnvoyeeDetailRelance) : ligne « À : » 15/22, message en boîte (trait 1.5 --card-line, rayon de
   carte, 16/24), bouton plein de 52. Les champs à compléter sur --primary-soft. */
.droits-prepared { --dp-2: 2px; --dp-4: 4px; --dp-22: 22px; --dp-52: 52px; --dp-18-5: 18.5px; display: flex; flex-direction: column; gap: var(--space-4); }
.droits-prepared-to { margin: 0; font-size: var(--font-label); line-height: var(--dp-22); color: var(--text-secondary); }
.droits-prepared-to b { color: var(--text); }
.droits-prepared-pill-line { margin: 0; }
.droits-prepared-text { padding: var(--dp-18-5); background: var(--surface); border: 1.5px solid var(--card-line); border-radius: var(--radius-card); color: var(--text); font-size: var(--font-body); line-height: var(--space-6); white-space: pre-line; overflow-wrap: anywhere; }
.droits-prepared-text mark { padding: 0 var(--dp-2); border-radius: var(--dp-4); background: var(--primary-soft); color: var(--primary-text); font-weight: var(--weight-semibold); }
.droits-prepared-note { margin: 0; font-size: var(--font-small); line-height: var(--space-5); color: var(--text-secondary); }
.sheet .droits-prepared-pdf { --dp-52: 52px; flex: 1; justify-content: center; min-height: var(--dp-52); padding: 0 var(--space-3); border: 0; border-radius: var(--radius-pill); background: var(--surface); box-shadow: inset 0 0 0 1.5px var(--primary-graphic); color: var(--primary-text); font: inherit; font-weight: var(--weight-bold); }
.sheet .droits-prepared-copy.primary { --dp-52: 52px; flex: 1; width: 100%; justify-content: center; min-height: var(--dp-52); border-radius: var(--radius-pill); font-weight: var(--weight-bold); }
</style>
