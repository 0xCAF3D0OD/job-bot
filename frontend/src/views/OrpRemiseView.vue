<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

import { api, type OrpMonth } from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import DateField from "../components/DateField.vue";
import OrpRemisePile from "../components/OrpRemisePile.vue";
import { handedMonth } from "../components/OrpSheet.vue";
import { todayDay } from "../lib/dates/dates";
import { formatMonth } from "../lib/format/format";

// « Remettre octobre » sur téléphone (Kevin, 02.12.2026, docs/decisions/2026-12-02-1215-remise-orp-pile.md ; planches
// OrpRemisePile et OrpRemisePileSombre) : l'en-tête « ← Bilan · ORP », le titre avec le mois en Caveat Brush, puis la
// pile en trois étapes (OrpRemisePile). La remise faite, retour au Bilan, qui montre OrpRemisV2 (`handedMonth`).
const route = useRoute();
const router = useRouter();
// Le mois de l’adresse, figé : en quittant l’écran, la route change avant qu’il disparaisse.
const month = String(route.params.mois);
const data = ref<OrpMonth | null>(null);
const step = ref(1);
const name = computed(() => formatMonth(month).split(" ")[0]!.toLowerCase());

// La date d'envoi : aujourd'hui par défaut, bornée du 1er du mois remis à aujourd'hui.
const today = todayDay();
const first = `${month}-01`;
const sentOn = ref(today);

onMounted(async () => {
  const { data: loaded } = await api.GET("/api/orp", { params: { query: { month } } }).catch(() => ({ data: undefined }));
  data.value = loaded ?? null;
});

function back(): void {
  if (window.history.state?.back) router.back();
  else void router.replace({ path: "/bilan", query: { vue: "orp", orp: month } });
}
function done(): void {
  handedMonth.value = month;
  back();
}
</script>

<template>
  <!-- « Changer » (étape 3) : le choix de date de DateField prend tout l’écran à la place de la pile, puis rend la main
       à « Changer ». -->
  <DateField
    v-model="sentOn"
    label="Date d’envoi"
    :min="first"
    :max="today"
    data-test="remise-picker"
  >
    <template #trigger="{ open }">
      <section
        class="orp-remise"
        aria-labelledby="orp-remise-title"
        data-test="orp-remise"
        :data-step="step"
      >
        <header class="orp-remise-head">
          <button
            type="button"
            class="orp-remise-back"
            aria-label="Retour au Bilan"
            data-test="orp-remise-back"
            @click="back"
          >
            <AppIcon name="arrow-left" />
          </button>
          <b>Bilan · ORP</b>
        </header>
        <h1 id="orp-remise-title">
          Remettre <span class="orp-remise-hand">{{ name }}</span>
        </h1>
        <OrpRemisePile
          v-model:step="step"
          v-model:sent-on="sentOn"
          :month="month"
          :data="data"
          :pick-date="open"
          @done="done"
        />
      </section>
    </template>
  </DateField>
</template>

<style>
/* Planche OrpRemisePile (390 px) : en-tête de 56 px (retour 44 px, « Bilan · ORP » 20/800), titre 26/32 à 10 et 18 px,
   le mois en Caveat Brush 34/32. */
.orp-remise { --or-head: 56px; --or-20: 1.25rem; --or-26: 1.625rem; --or-32: 32px; --or-34: 2.125rem; --or-10: 10px; --or-18: 18px; --or-11: 11px; display: flex; flex-direction: column; min-height: 100dvh; background: var(--bg); color: var(--text); }
.orp-remise-head { flex: none; display: flex; align-items: center; height: var(--or-head); padding: 0 var(--space-4); }
.orp-remise-head b { font-size: var(--or-20); font-weight: var(--weight-heavy); }
.orp-remise-back { display: flex; align-items: center; justify-content: center; width: var(--target-min); height: var(--target-min); margin-left: calc(-1 * var(--or-11)); padding: 0; border: 0; background: none; color: var(--text); }
.orp-remise-back .icon { width: 22px; height: 22px; }
.orp-remise h1 { margin: var(--or-10) var(--space-6) var(--or-18); font-size: var(--or-26); line-height: var(--or-32); font-weight: var(--weight-heavy); }
.orp-remise-hand { font-family: var(--font-hand); font-weight: var(--weight-regular); font-size: var(--or-34); line-height: var(--or-32); color: var(--primary-graphic); }
</style>
