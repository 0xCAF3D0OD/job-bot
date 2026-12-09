<script setup lang="ts">
import { reactive, ref, watch } from "vue";

import type { Droits } from "../lib/droits/droits";
import { countExport, deliver, droitsPdf, EXPORT_FILE } from "../lib/droits/droitsPdf";
import AppIcon from "./AppIcon.vue";
import BottomSheet from "./BottomSheet.vue";

// « Exporter tes droits » (planche DroitsExport, §72s). Le PDF est écrit sur l'appareil, sans appel au serveur ni à l'IA,
// puis remis au téléchargement ou à la feuille de partage du téléphone ; rien n'est gardé. Seul le total du jour de
// « export_droits » est compté, après la remise, sans cookie ni contenu (accord de Kevin du 19.11).
const props = defineProps<{ open: boolean; droits: Droits | null }>();
const emit = defineEmits<{ close: [] }>();

const PARTS = [
  { key: "summary", title: "Résumé de tes droits", sub: "Jours restants, montant, délai-cadre" },
  { key: "duties", title: "Ce que tu dois faire", sub: "Recherches, rendez-vous, vacances" },
  { key: "sources", title: "Sources", sub: "Articles de loi et pages officielles" },
] as const;
const choice = reactive({ summary: true, duties: true, sources: false, hide: true });
const failed = ref(false);
watch(
  () => props.open,
  () => (failed.value = false),
);

async function exportPdf(): Promise<void> {
  if (!props.droits) return;
  try {
    const delivered = await deliver(droitsPdf(props.droits, { ...choice }), EXPORT_FILE);
    if (!delivered) return;
    countExport();
    emit("close");
  } catch {
    failed.value = true;
  }
}
</script>

<template>
  <BottomSheet
    :open="open"
    title="Exporter tes droits"
    @close="$emit('close')"
  >
    <div
      class="droits-export"
      data-test="droits-export"
    >
      <ul class="droits-export-list">
        <li
          v-for="part in PARTS"
          :key="part.key"
        >
          <label class="droits-export-row">
            <input
              v-model="choice[part.key]"
              type="checkbox"
              class="droits-export-box"
              :data-test="`droits-export-${part.key}`"
            >
            <span class="droits-export-text">
              <span class="droits-export-title">{{ part.title }}</span>
              <span class="droits-export-sub">{{ part.sub }}</span>
            </span>
          </label>
        </li>
      </ul>
      <label class="droits-export-row droits-export-hide">
        <span class="droits-export-text">
          <span class="droits-export-title">Masquer les montants</span>
          <span class="droits-export-sub">Pour le partager sans tes chiffres</span>
        </span>
        <input
          v-model="choice.hide"
          type="checkbox"
          role="switch"
          data-test="droits-export-hide"
        >
      </label>
      <p class="droits-export-pill-line">
        <span class="droits-export-pill"><AppIcon name="lock" />Créé sur ton appareil · jamais envoyé</span>
      </p>
      <p
        v-if="failed"
        class="field-error"
        role="alert"
      >
        Le PDF n’a pas pu être créé sur cet appareil. Réessaie.
      </p>
    </div>
    <template #actions>
      <button
        type="button"
        class="primary droits-export-go"
        data-test="droits-export-go"
        :disabled="!choice.summary && !choice.duties && !choice.sources"
        @click="exportPdf"
      >
        Exporter en PDF
      </button>
    </template>
  </BottomSheet>
</template>

<style>
/* Planche DroitsExport : lignes à case de 60 px (case 24, rayon 6, 14 px d'écart), filet --line entre elles,
   interrupteur 52 × 32, pastille verte à cadenas, bouton plein de 56. */
.droits-export { --de-2: 2px; --de-13: 13px; --de-18l: 18px; --de-4: 4px; --de-6: 6px; --de-16: 16px; --de-18: 18px; --de-20: 20px; --de-14: 14px; --de-24: 24px; --de-32: 32px; --de-52: 52px; --de-56: 56px; --de-60: 60px; display: flex; flex-direction: column; gap: var(--space-4); }
.droits-export-list { margin: 0; padding: 0; list-style: none; }
.droits-export-list li + li { border-top: 1px solid var(--line); }
.droits-export-row { display: flex; align-items: center; gap: var(--de-14); width: 100%; box-sizing: border-box; min-height: var(--de-60); padding: var(--space-2) 0; color: var(--text); cursor: pointer; }
.droits-export-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.droits-export-title { font-size: var(--font-body); font-weight: var(--weight-semibold); }
.droits-export-sub { font-size: var(--de-13); line-height: var(--de-18l); color: var(--text-secondary); }
:root .droits-export input[type="checkbox"].droits-export-box { appearance: none; -webkit-appearance: none; flex: none; width: var(--de-24); height: var(--de-24); margin: 0; box-sizing: border-box; border: var(--de-2) solid var(--field-border); border-radius: var(--de-6); background: transparent; cursor: pointer; }
:root .droits-export input[type="checkbox"].droits-export-box:checked { border-color: var(--action); background: var(--action); }
:root .droits-export input[type="checkbox"].droits-export-box:checked::after { width: var(--de-16); height: var(--de-16); background: var(--on-action); }
.droits-export .droits-export-box:focus-visible { outline: var(--de-2) solid var(--primary-graphic); outline-offset: var(--de-2); }
.droits-export-hide { border-top: 1px solid var(--line); }
:root .droits-export input[type="checkbox"][role="switch"] { width: var(--de-52); height: var(--de-32); }
.droits-export input[type="checkbox"][role="switch"]::after { top: var(--de-4); left: var(--de-4); width: var(--de-24); height: var(--de-24); }
.droits-export input[type="checkbox"][role="switch"]:checked { background: var(--action); }
.droits-export input[type="checkbox"][role="switch"]:checked::after { transform: translateX(var(--de-20)); background: var(--on-action); }
.droits-export-pill-line { margin: 0; }
.droits-export-pill { display: inline-flex; align-items: center; gap: var(--de-6); padding: var(--de-6) var(--space-3); border-radius: var(--radius-pill); background: var(--success-soft); color: var(--success); font-size: var(--de-13); font-weight: var(--weight-bold); }
.droits-export-pill .icon { width: var(--de-18); height: var(--de-18); }
.sheet .droits-export-go.primary { --de-56: 56px; flex: 1; width: 100%; justify-content: center; min-height: var(--de-56); border-radius: var(--radius-pill); font-weight: var(--weight-bold); }
</style>
