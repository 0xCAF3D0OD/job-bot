<script setup lang="ts">
import { computed, nextTick, ref } from "vue";

import { api, type OrpMonth } from "../api/client";
import { todayDay } from "../dates";
import { formatMonth, ofMonth, plural } from "../format";
import AppIcon from "./AppIcon.vue";
import OrpSheet from "./OrpSheet.vue";
import "./pile.css";

// La remise ORP en pile (Kevin, 02.12.2026, docs/decisions/2026-12-02-1215-remise-orp-pile.md ; planches OrpRemisePile
// et BilanOrdinateur, états remise 1 à 3) : la pile de l'alerte jobup (pile.css), en trois étapes, la même sur téléphone
// (écran « Remettre octobre », OrpRemiseView) et sur ordinateur (volet de 440 px du Bilan, `desk`).
// 1. « Exporte le formulaire » : « Exporter (PDF) » lance l'export du Bilan (OrpSheet), puis l'étape 2.
// 2. « Envoie-le à l'ORP » : l'aide « Ouvrir Job-Room ↗ » (nouvel onglet), « Je l'ai envoyé ».
// 3. « Confirme la date d'envoi » : aujourd'hui par défaut ; « Changer » ouvre le choix de date (`pickDate`, celui de
//    DateField autour, du 1er du mois remis à aujourd'hui). « Octobre est remis » enregistre la remise à cette date,
//    puis `done`.
// Les étapes 1 et 2 n'enregistrent rien (hors la date d'export, comme l'export du Bilan) ; rouvrir repart de l'étape 1.
// Une étape faite reste au-dessus en bande (coche, titre, « Modifier »). Téléphone : la poignée des étapes 2 et 3 ramène
// à l'étape précédente (glissée d'au moins 80 px, geste rapide, ou touchée) et le bouton noir est en bas de la carte ;
// ordinateur : pas de poignée, le bouton bleu est au pied du volet (le parent appelle `primary`).
// L'étape et la date vivent chez le parent : le choix de date remplace la pile le temps du choix.
const props = defineProps<{ month: string; data: OrpMonth | null; desk?: boolean; pickDate: () => void }>();
const emit = defineEmits<{ done: [] }>();
const step = defineModel<number>("step", { default: 1 });
const sentOn = defineModel<string>("sentOn", { required: true });

const sheet = ref<InstanceType<typeof OrpSheet> | null>(null);
const STEPS = 3;
const BANDS = ["Exporte le formulaire", "Envoie-le à l’ORP"];
const JOB_ROOM = "https://www.job-room.ch";
const live = ref("");
const title = ref<HTMLElement | null>(null);
const busy = ref(false);
const failed = ref("");

const name = computed(() => formatMonth(props.month).split(" ")[0]!.toLowerCase());
const lead = computed(() => `Tes ${plural(props.data?.count ?? 0, "recherche", "recherches")} ${ofMonth(props.month)}, au format de l’ORP.`);
const primaryLabel = computed(() =>
  step.value === 1 ? "Exporter (PDF)" : step.value === 2 ? "Je l’ai envoyé" : `${name.value.replace(/^./, (c) => c.toUpperCase())} est remis`,
);

const today = todayDay();
const first = computed(() => `${props.month}-01`);
const dayMonth = new Intl.DateTimeFormat("fr-CH", { day: "numeric", month: "long", timeZone: "UTC" });
const sentLabel = computed(() => dayMonth.format(new Date(`${sentOn.value}T12:00:00Z`)).replace(/^1 /, "1er "));

function show(next: number, announce = false): void {
  step.value = next;
  failed.value = "";
  void nextTick(() => {
    title.value?.focus({ preventScroll: true });
    if (announce) live.value = `Étape ${next} sur ${STEPS}`;
  });
}

async function exportPdf(): Promise<void> {
  if (busy.value || !props.data) return;
  busy.value = true;
  try {
    await sheet.value?.printPdf();
  } catch {
    // L'export reste possible depuis le Bilan ; la pile avance quand même.
  } finally {
    busy.value = false;
  }
  show(2);
}

async function handOver(): Promise<void> {
  if (busy.value) return;
  if (sentOn.value < first.value || sentOn.value > today) {
    failed.value = "Choisis une date entre le 1er du mois remis et aujourd’hui.";
    return;
  }
  busy.value = true;
  failed.value = "";
  try {
    const { error } = await api.PUT("/api/orp/{month}/submission", {
      params: { path: { month: props.month }, query: { sent_on: sentOn.value } },
    });
    if (error !== undefined) throw new Error();
    emit("done");
  } catch {
    failed.value = "Rien n’a été enregistré. Réessaie.";
  } finally {
    busy.value = false;
  }
}

function primary(): void {
  if (step.value === 1) void exportPdf();
  else if (step.value === 2) show(3);
  else void handOver();
}

// La poignée (téléphone, étapes 2 et 3) : comme la pile de l'alerte (WelcomeAlertSteps).
const DRAG_MIN = 80;
const FLICK = 0.6; // px/ms
const drag = ref(0);
let from: { y: number; t: number; id: number } | null = null;
let moved = false;
function previous(): void {
  if (step.value > 1) show(step.value - 1, true);
}
function onDown(event: PointerEvent): void {
  from = { y: event.clientY, t: event.timeStamp, id: event.pointerId };
  moved = false;
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
}
function onMove(event: PointerEvent): void {
  if (!from || event.pointerId !== from.id) return;
  const dy = event.clientY - from.y;
  if (Math.abs(dy) > 4) moved = true;
  drag.value = Math.max(0, dy);
  event.preventDefault();
}
function onUp(event: PointerEvent): void {
  if (!from || event.pointerId !== from.id) return;
  const dy = event.clientY - from.y;
  const speed = dy / Math.max(1, event.timeStamp - from.t);
  from = null;
  drag.value = 0;
  if (dy >= DRAG_MIN || (dy > 16 && speed >= FLICK)) previous();
}
function onCancel(): void {
  from = null;
  drag.value = 0;
}
function onHandleClick(): void {
  if (moved) {
    moved = false;
    return;
  }
  previous();
}
defineExpose({ primary, primaryLabel, busy });
</script>

<template>
  <div
    :class="['wp', 'orp-remise-pile', { 'wp-desk': desk }]"
    :data-step="step"
  >
    <span
      class="visually-hidden"
      role="status"
    >{{ live }}</span>
    <div class="wp-pile">
      <div
        v-for="(band, i) in BANDS.slice(0, step - 1)"
        :key="band"
        :class="['wp-band', `wp-band-${i + 1}`]"
        :data-test="`remise-band-${i + 1}`"
      >
        <span
          class="wp-ok"
          aria-hidden="true"
        ><AppIcon name="tick" /></span>
        <b>{{ band }}</b><span class="visually-hidden"> : fait</span>
        <button
          type="button"
          class="wp-mod"
          :data-test="`remise-edit-${i + 1}`"
          @click="show(i + 1, true)"
        >
          Modifier<span class="visually-hidden"> « {{ band }} »</span>
        </button>
      </div>
      <section
        class="wp-sheet"
        :style="drag ? { transform: `translateY(${drag}px)` } : undefined"
        :class="{ 'wp-dragging': drag > 0 }"
        aria-labelledby="remise-step-title"
        data-test="remise-sheet"
      >
        <button
          v-if="!desk && step > 1"
          type="button"
          class="wp-handle"
          aria-label="Revenir à l’étape précédente"
          data-test="remise-handle"
          @pointerdown="onDown"
          @pointermove="onMove"
          @pointerup="onUp"
          @pointercancel="onCancel"
          @click="onHandleClick"
        >
          <i aria-hidden="true" />
        </button>
        <span
          v-else-if="!desk"
          class="wp-handle wp-handle-off"
          aria-hidden="true"
        ><i /></span>
        <div class="wp-eyebrow">
          <span data-test="remise-count">{{ step }} sur {{ STEPS }}</span>
          <svg
            v-if="step === 1"
            class="wp-icon wp-icon-1"
            viewBox="0 0 24 24"
            aria-hidden="true"
          ><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
          <svg
            v-else-if="step === 2"
            class="wp-icon wp-icon-2"
            viewBox="0 0 24 24"
            aria-hidden="true"
          ><path d="M21 3 10 14" /><path d="M21 3l-7 18-4-7-7-4z" /></svg>
          <svg
            v-else
            class="wp-icon wp-icon-3"
            viewBox="0 0 24 24"
            aria-hidden="true"
          ><rect
            x="3"
            y="5"
            width="18"
            height="16"
            rx="3"
          /><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4" /></svg>
        </div>

        <template v-if="step === 1">
          <h2
            id="remise-step-title"
            ref="title"
            tabindex="-1"
          >
            Exporte le formulaire
          </h2>
          <p
            class="wp-lead"
            data-test="remise-lead"
          >
            {{ lead }}
          </p>
        </template>
        <template v-else-if="step === 2">
          <h2
            id="remise-step-title"
            ref="title"
            tabindex="-1"
          >
            Envoie-le à l’ORP
          </h2>
          <p class="wp-lead">
            Sur Job-Room, ou par e-mail à ton conseiller.
          </p>
          <a
            :href="JOB_ROOM"
            target="_blank"
            rel="noopener noreferrer"
            class="wp-aid"
            data-test="remise-job-room"
          >Ouvrir Job-Room<AppIcon name="external" /><span class="visually-hidden"> (nouvel onglet)</span></a>
        </template>
        <template v-else>
          <h2
            id="remise-step-title"
            ref="title"
            tabindex="-1"
          >
            Confirme la date d’envoi
          </h2>
          <p class="wp-lead">
            Elle apparaît dans ton suivi ORP.
          </p>
          <div
            class="orp-remise-date"
            data-test="remise-date"
          >
            <span><span class="orp-remise-date-label">Envoyé le</span> <b>{{ sentLabel }}</b></span>
            <button
              type="button"
              data-test="remise-change"
              data-date-trigger
              @click="pickDate"
            >
              Changer<span class="visually-hidden"> la date d’envoi</span>
            </button>
          </div>
          <p
            v-if="failed"
            class="wp-expired"
            role="alert"
            data-test="remise-error"
          >
            {{ failed }}
          </p>
        </template>

        <div
          v-if="!desk"
          class="wp-actions"
        >
          <button
            type="button"
            class="wp-primary"
            :aria-disabled="busy ? 'true' : undefined"
            :data-test="`remise-primary-${step}`"
            @click="primary"
          >
            <template v-if="step === 1">
              Exporter (PDF)<AppIcon name="download" />
            </template>
            <template v-else>
              {{ primaryLabel }}<span
                class="wp-guillemet"
                aria-hidden="true"
              >»</span>
            </template>
          </button>
        </div>
      </section>
    </div>
    <OrpSheet
      v-if="data"
      ref="sheet"
      :data="data"
    />
  </div>
</template>

<style>
/* La ligne de date de l'étape 3 (planches OrpRemisePile et BilanOrdinateur) : 56 px, rayon 14, fond --chip-soft. */
.orp-remise-pile { --or-14: 14px; flex: 1; min-height: 0; }
.orp-remise-date { display: flex; align-items: center; gap: var(--space-2); min-height: 56px; margin: var(--space-5) var(--space-6) 0; padding: 0 var(--space-4); border-radius: var(--or-14); background: var(--chip-soft); font-size: var(--font-label); }
.orp-remise-date > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.orp-remise-date-label { color: var(--text-tertiary); }
.orp-remise-date b { font-weight: var(--weight-bold); }
.orp-remise-date button { flex: none; min-height: var(--target-min); padding: 0; border: 0; background: none; color: var(--primary-text); font: inherit; font-size: var(--font-small); font-weight: var(--weight-bold); }
@media screen { .orp-remise-pile > .orp-sheet-tab { display: none; } }
</style>
