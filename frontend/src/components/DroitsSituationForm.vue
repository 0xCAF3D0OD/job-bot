<script setup lang="ts">
import { onMounted, ref } from "vue";

import { api } from "../api/client";
import type { Situation } from "../lib/droits/droits";
import AppIcon from "./AppIcon.vue";
import FormField from "./FormField.vue";

// « Ta situation » (planches DroitsSituation et DroitsSituationSombre, §72t et §72v) : les champs posés sur le fond,
// les choix en boutons de 48, la pastille verte et « Enregistrer ». Gardée dans le compte (D-1 sensible, C-1),
// jamais envoyée à l'IA (I-1) ni journalisée (J-1). Un champ vidé est retiré ; rien n'est deviné.
const emit = defineEmits<{ saved: [] }>();
defineExpose({ save });

const MONTHS = [
  { key: "12_17", label: "12 à 17" },
  { key: "18_21", label: "18 à 21" },
  { key: "22_24", label: "22 à 24" },
] as const;
const AGES = [
  { key: "moins_25", label: "Moins de 25" },
  { key: "25_54", label: "25 à 54" },
  { key: "55_plus", label: "55 et plus" },
] as const;

const inscription = ref("");
const mois = ref<Situation["mois"]>(null);
const age = ref<Situation["age"]>(null);
const enfants = ref<boolean | null>(null);
const gain = ref("");
const touchees = ref("");
const prises = ref("");
const busy = ref(false);
const error = ref("");

// Le gain affiché comme sur la planche, « 6 850 CHF par mois » ; seuls les chiffres sont enregistrés.
const UNIT = " CHF par mois";
function grouped(value: number | null | undefined): string {
  if (value === null || value === undefined) return "";
  return `${value.toLocaleString("fr-CH").replace(/[\u2019\u202f\u00a0']/g, " ")}${UNIT}`;
}
function number(text: string): number | null {
  const digits = text.replace(/\D/g, "");
  return digits ? Number(digits) : null;
}

onMounted(async () => {
  const { data } = await api.GET("/api/droits/situation");
  if (!data) return;
  inscription.value = data.inscription ?? "";
  mois.value = data.mois ?? null;
  age.value = data.age ?? null;
  enfants.value = data.enfants ?? null;
  gain.value = grouped(data.gain);
  touchees.value = data.touchees === null || data.touchees === undefined ? "" : String(data.touchees);
  prises.value = data.vacances_prises === null || data.vacances_prises === undefined ? "" : String(data.vacances_prises);
});

async function save(): Promise<void> {
  busy.value = true;
  error.value = "";
  const { data } = await api.PUT("/api/droits/situation", {
    body: {
      inscription: inscription.value || null,
      mois: mois.value,
      age: age.value,
      enfants: enfants.value,
      gain: number(gain.value),
      touchees: number(touchees.value),
      vacances_prises: number(prises.value),
    },
  });
  busy.value = false;
  if (!data) {
    error.value = "Ta situation n’a pas été enregistrée. Vérifie les chiffres et réessaie.";
    return;
  }
  emit("saved");
}
</script>

<template>
  <form
    id="droits-situation-form"
    class="droits-situation"
    :aria-busy="busy"
    data-test="droits-situation"
    @submit.prevent="save"
  >
    <p class="droits-lock">
      <AppIcon name="lock" />Gardé dans ton compte · jamais envoyé à l’IA
    </p>
    <FormField
      v-slot="{ id }"
      label="Inscrit à l’ORP depuis"
      hint="La date exacte est sur la décision de ta caisse"
    >
      <input
        :id="id"
        v-model="inscription"
        type="date"
        data-test="situation-inscription"
      >
    </FormField>
    <fieldset class="droits-choice">
      <legend>Mois cotisés sur 2 ans</legend>
      <div class="droits-seg droits-seg-3">
        <button
          v-for="item in MONTHS"
          :key="item.key"
          type="button"
          :aria-pressed="mois === item.key"
          :class="{ on: mois === item.key }"
          :data-test="`situation-mois-${item.key}`"
          @click="mois = mois === item.key ? null : item.key"
        >
          {{ item.label }}
        </button>
      </div>
    </fieldset>
    <fieldset class="droits-choice">
      <legend>Ton âge</legend>
      <div class="droits-seg droits-seg-3">
        <button
          v-for="item in AGES"
          :key="item.key"
          type="button"
          :aria-pressed="age === item.key"
          :class="{ on: age === item.key }"
          :data-test="`situation-age-${item.key}`"
          @click="age = age === item.key ? null : item.key"
        >
          {{ item.label }}
        </button>
      </div>
    </fieldset>
    <fieldset class="droits-choice">
      <legend>Enfants à charge</legend>
      <div class="droits-seg">
        <button
          type="button"
          :aria-pressed="enfants === true"
          :class="{ on: enfants === true }"
          data-test="situation-enfants-oui"
          @click="enfants = enfants === true ? null : true"
        >
          Oui
        </button>
        <button
          type="button"
          :aria-pressed="enfants === false"
          :class="{ on: enfants === false }"
          data-test="situation-enfants-non"
          @click="enfants = enfants === false ? null : false"
        >
          Non
        </button>
      </div>
    </fieldset>
    <FormField
      v-slot="{ id, describedby }"
      label="Gain assuré"
      hint="Sur ta décision de la caisse de chômage"
    >
      <input
        :id="id"
        v-model="gain"
        inputmode="numeric"
        autocomplete="off"
        maxlength="24"
        :aria-describedby="describedby"
        data-test="situation-gain"
        @focus="gain = gain.replace(UNIT, '')"
        @blur="gain = grouped(number(gain))"
      >
    </FormField>
    <FormField
      v-slot="{ id, describedby }"
      label="Indemnités déjà touchées · facultatif"
      hint="Sur ton dernier décompte"
    >
      <input
        :id="id"
        v-model="touchees"
        inputmode="numeric"
        autocomplete="off"
        maxlength="4"
        :aria-describedby="describedby"
        data-test="situation-touchees"
      >
    </FormField>
    <FormField
      v-slot="{ id, describedby }"
      label="Jours de vacances déjà pris · facultatif"
      hint="Depuis ton inscription"
    >
      <input
        :id="id"
        v-model="prises"
        inputmode="numeric"
        autocomplete="off"
        maxlength="3"
        :aria-describedby="describedby"
        data-test="situation-prises"
      >
    </FormField>
    <p
      v-if="error"
      class="field-error"
      role="alert"
      data-test="situation-error"
    >
      {{ error }}
    </p>
  </form>
</template>

<style>
/* Valeurs du HTML de la planche DroitsSituation (§72v) : 18 entre les blocs, pastille verte 13/700 sur
   --success-soft, titres des choix 15/700 à 8 du bouton et 4 du bord, boutons de 48 (rayon 24, 15/700) : trait 1.5
   --card-line, choisi --primary-soft avec trait 2 --primary-graphic ; 8 entre eux. */
.droits-situation { --ds-4: 4px; --ds-6: 6px; --ds-13: 13px; --ds-15: 15px; --ds-16: 16px; --ds-18: 18px; --ds-24: 24px; --ds-48: 48px; --ds-52: 52px; display: flex; flex-direction: column; gap: var(--ds-18); }
.droits-lock { align-self: flex-start; display: inline-flex; align-items: center; gap: var(--ds-6); margin: 0; padding: var(--ds-6) var(--space-3); border-radius: var(--radius-pill); background: var(--success-soft); color: var(--success); font-size: var(--ds-13); font-weight: var(--weight-bold); }
.droits-lock .icon { width: var(--ds-16); height: var(--ds-16); }
.droits-choice { margin: 0; padding: 0; border: 0; min-width: 0; }
.droits-choice legend { margin: 0 0 var(--space-2) var(--ds-4); padding: 0; font-size: var(--ds-15); font-weight: var(--weight-bold); color: var(--text); }
.droits-seg { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-2); }
.droits-seg-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.droits-seg button { display: flex; align-items: center; justify-content: center; text-align: center; min-height: var(--ds-48); padding: var(--space-1) var(--space-2); border: 0; border-radius: var(--ds-24); white-space: normal; line-height: var(--space-5); overflow-wrap: anywhere; background: var(--surface); box-shadow: inset 0 0 0 1.5px var(--card-line); color: var(--text); font: inherit; font-size: var(--ds-15); font-weight: var(--weight-bold); }
.droits-seg button.on { background: var(--primary-soft); color: var(--primary-text); box-shadow: inset 0 0 0 2px var(--primary-graphic); }
</style>
