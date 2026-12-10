<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { companyName } from "../lib/format/companyName";

import { api, type Application } from "../api/client";
import { todayDay } from "../lib/dates/dates";
import DateTimeField from "./DateTimeField.vue";
import DateTimePanel from "./DateTimePanel.vue";
import FormField from "./FormField.vue";

// « Ajouter un entretien » sur ordinateur, dans le panneau de droite de Rendez-vous (planches AjouterEntretienOrdinateur
// et AjouterEntretienOrdinateurSombre, §72p ; accord de Kevin du 19.11.2026) : le tour (1er, 2e, Final), la date et
// l'heure, le lieu ou le lien visio. Un entretien déjà prévu reste un élément à part (« À noter » jusqu'à son point) ;
// le nouveau va dans « À venir ». Le tour proposé suit le nombre d'entretiens déjà connus.
type Round = "1" | "2" | "final";

// `sheet` : dans la feuille îlot du téléphone (Kevin, 30.11 : le contenu du panneau, sans planche dédiée) ; le titre et
// la ligne du poste sont alors ceux de la feuille.
const props = defineProps<{ application: Application; sheet?: boolean }>();
const emit = defineEmits<{ added: [] }>();

const ROUNDS: { key: Round; label: string }[] = [
  { key: "1", label: "1er" },
  { key: "2", label: "2e" },
  { key: "final", label: "Final" },
];
// L'entretien prévu de la candidature compte, sauf si son retour est déjà fait (même jour).
const a = props.application;
const atDay = a.interview_at ? todayDay(new Date(a.interview_at)) : "";
const pending = atDay && !a.interviews?.some((i) => i.held_at === atDay) ? 1 : 0;
const known = (a.interviews?.length ?? 0) + (a.planned?.length ?? 0) + pending;
const round = ref<Round>(known === 0 ? "1" : known === 1 ? "2" : "final");
const day = ref("");
const time = ref("");
const place = ref("");
const picking = ref<"" | "date" | "time">("");
const dayError = ref("");
const timeError = ref("");
const message = ref("");
const busy = ref(false);
const form = ref<HTMLElement | null>(null);

const line = computed(() => `${props.application.job_title || "Poste non indiqué"} · ${companyName(props.application.company)}`);

function picked(value: { date: string; time: string }): void {
  day.value = value.date;
  time.value = value.time;
  const which = picking.value;
  picking.value = "";
  if (day.value) dayError.value = "";
  if (time.value) timeError.value = "";
  void nextTick(() => form.value?.querySelector<HTMLElement>(`[data-test=dt-${which || "date"}]`)?.focus());
}
function cancelPick(): void {
  const which = picking.value;
  picking.value = "";
  void nextTick(() => form.value?.querySelector<HTMLElement>(`[data-test=dt-${which || "date"}]`)?.focus());
}

async function add(): Promise<void> {
  dayError.value = day.value ? "" : "Indique la date de l’entretien.";
  timeError.value = time.value ? "" : "Indique l’heure.";
  if (dayError.value || timeError.value) {
    await nextTick();
    form.value?.querySelector<HTMLElement>(dayError.value ? "[data-test=dt-date]" : "[data-test=dt-time]")?.focus();
    return;
  }
  busy.value = true;
  message.value = "";
  const { response } = await api.POST("/api/applications/{application_id}/interview-plan", {
    params: { path: { application_id: props.application.id } },
    body: { round: round.value, at: new Date(`${day.value}T${time.value}`).toISOString(), place: place.value || null },
  });
  busy.value = false;
  if (!response.ok) {
    message.value = "Entretien non ajouté. Réessaie dans un instant.";
    return;
  }
  emit("added");
}
</script>

<template>
  <DateTimePanel
    v-if="picking"
    :date="day"
    :time="time"
    title="Ajouter un entretien"
    @confirm="picked"
    @cancel="cancelPick"
  />
  <article
    v-else
    ref="form"
    :class="['aje', sheet ? 'aje-sheet' : 'rdv-open']"
    :aria-labelledby="sheet ? undefined : 'aje-title'"
    data-test="rdv-detail-add"
  >
    <div
      v-if="!sheet"
      class="rdv-open-head"
    >
      <div class="rdv-open-head-text">
        <h2 id="aje-title">
          Ajouter un entretien
        </h2>
        <p data-test="aje-line">
          {{ line }}
        </p>
      </div>
    </div>
    <section aria-labelledby="aje-round">
      <h3
        id="aje-round"
        class="aje-h3"
      >
        Quel entretien ?
      </h3>
      <div
        class="aje-seg"
        role="radiogroup"
        aria-labelledby="aje-round"
      >
        <button
          v-for="item in ROUNDS"
          :key="item.key"
          type="button"
          role="radio"
          :aria-checked="round === item.key"
          :class="{ on: round === item.key }"
          :data-test="`aje-round-${item.key}`"
          @click="round = item.key"
        >
          {{ item.label }}
        </button>
      </div>
    </section>
    <div>
      <DateTimeField
        :date="day"
        :time="time"
        :open="picking"
        outlined
        :aria-invalid="dayError || timeError ? 'true' : undefined"
        @open="picking = $event"
      />
      <p
        v-if="dayError || timeError"
        class="field-error"
        data-test="aje-when-error"
      >
        {{ dayError || timeError }}
      </p>
    </div>
    <FormField
      v-slot="field"
      label="Lieu ou lien visio"
    >
      <input
        :id="field.id"
        v-model="place"
        type="text"
        maxlength="1000"
        autocomplete="off"
        data-test="aje-place"
      >
    </FormField>
    <p
      v-if="message"
      class="aje-error"
      role="alert"
      data-test="aje-error"
    >
      {{ message }}
    </p>
    <div class="aje-foot">
      <button
        type="button"
        class="primary aje-save"
        :disabled="busy"
        data-test="aje-add"
        @click="add"
      >
        Ajouter
      </button>
    </div>
  </article>
</template>

<style>
/* Valeurs du HTML de la planche AjouterEntretienOrdinateur (§72p). Sur ordinateur, le cadre de Rendez-vous ouvert
   (.rdv-open : 680 au plus, 24 entre les blocs). Titre de bloc 18/24/800 à 10 au-dessus des boutons ; trois boutons de
   48 (coins de 24, 16/700, écart 10) posés sur le fond ; date et heure côte à côte (1fr 160, écart 16), champs de 56 au
   trait 1,5, coins de 12, libellé flottant ; « Ajouter » plein de 48 (0 28, coins de 24), à gauche. Les mêmes valeurs
   dans la feuille îlot du téléphone (Kevin, 30.11), où l'heure prend 120 et la feuille donne le titre. Styles propres
   au composant : il s'affiche aussi hors de Rendez-vous. */
.aje { --aje-10: 10px; --aje-24: 24px; --aje-28: 28px; --aje-48: 48px; }
.aje-sheet { display: flex; flex-direction: column; gap: var(--space-6); }
.aje .aje-h3 { margin: 0 0 var(--aje-10) var(--space-1); font-size: var(--font-title); line-height: var(--aje-24); font-weight: var(--weight-heavy); color: var(--text); }
.aje-seg { display: flex; gap: var(--aje-10); }
.aje .aje-seg button {
  flex: 1; display: flex; align-items: center; justify-content: center; height: var(--aje-48); min-height: var(--aje-48); padding: 0; border: 0; border-radius: var(--aje-24);
  background: var(--surface); box-shadow: inset 0 0 0 1.5px var(--card-line); color: var(--text); font: inherit; font-size: var(--font-body); font-weight: var(--weight-bold);
}
.aje .aje-seg button.on { background: var(--primary-soft); color: var(--primary-text); box-shadow: inset 0 0 0 2px var(--primary-graphic); }
.aje-error { margin: 0; font-size: var(--font-small); color: var(--danger); }
.aje-foot { display: flex; }
.aje .aje-save { height: var(--aje-48); min-height: var(--aje-48); padding: 0 var(--aje-28); border-radius: var(--aje-24); font-size: var(--font-body); font-weight: var(--weight-bold); }
.aje .dt-field.dt-field-outlined { gap: var(--space-4); }
.aje .dt-field-outlined .dt-field-date { flex: 1 1 0; }
.aje .dt-field-outlined .dt-field-time { flex: 0 0 160px; }
.aje-sheet .dt-field-outlined .dt-field-time { flex: 0 0 120px; }
.aje .dt-field-outlined .dt-pill > .icon:last-child { display: none; }
</style>
