<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

import { api, type OrpMonth } from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import DateField from "../components/DateField.vue";
import OrpSheet, { handedMonth } from "../components/OrpSheet.vue";
import { todayDay } from "../dates";
import { formatMonth, ofMonth, plural } from "../format";
import "../components/pile.css";

// « Remettre octobre » sur téléphone (Kevin, 02.12.2026, docs/decisions/2026-12-02-1215-remise-orp-pile.md ; planches
// OrpRemisePile et OrpRemisePileSombre, états e = 1, 2, 3) : la pile de l'alerte jobup (pile.css), en trois étapes.
// 1. « Exporte le formulaire » : « Exporter (PDF) » lance l'export du Bilan (OrpSheet), puis l'étape 2.
// 2. « Envoie-le à l'ORP » : l'aide « Ouvrir Job-Room ↗ » (nouvel onglet), « Je l'ai envoyé ».
// 3. « Confirme la date d'envoi » : aujourd'hui par défaut ; « Changer » ouvre le choix de date, du 1er du mois remis
//    à aujourd'hui. « Octobre est remis » enregistre la remise à cette date, puis le Bilan montre OrpRemisV2.
// Les étapes 1 et 2 n'enregistrent rien (hors la date d'export, comme l'export du Bilan) ; rouvrir repart de l'étape 1.
// Une étape faite reste au-dessus en bande (coche, titre, « Modifier ») ; la poignée des étapes 2 et 3 ramène à
// l'étape précédente, glissée d'au moins 80 px, d'un geste rapide, ou touchée.
const route = useRoute();
const router = useRouter();
// Le mois de l’adresse, figé : en quittant l’écran, la route change avant qu’il disparaisse.
const month = String(route.params.mois);
const data = ref<OrpMonth | null>(null);
const sheet = ref<InstanceType<typeof OrpSheet> | null>(null);

const STEPS = 3;
const BANDS = ["Exporte le formulaire", "Envoie-le à l’ORP"];
const JOB_ROOM = "https://www.job-room.ch";
const step = ref(1);
const live = ref("");
const title = ref<HTMLElement | null>(null);
const busy = ref(false);
const failed = ref("");

const name = computed(() => formatMonth(month).split(" ")[0]!.toLowerCase());
const Name = computed(() => name.value.replace(/^./, (c) => c.toUpperCase()));
const lead = computed(() => `Tes ${plural(data.value?.count ?? 0, "recherche", "recherches")} ${ofMonth(month)}, au format de l’ORP.`);

// La date d'envoi : aujourd'hui par défaut, bornée du 1er du mois remis à aujourd'hui.
const today = todayDay();
const first = computed(() => `${month}-01`);
const sentOn = ref(today);
const dayMonth = new Intl.DateTimeFormat("fr-CH", { day: "numeric", month: "long", timeZone: "UTC" });
const sentLabel = computed(() => dayMonth.format(new Date(`${sentOn.value}T12:00:00Z`)).replace(/^1 /, "1er "));

onMounted(async () => {
  const { data: loaded } = await api.GET("/api/orp", { params: { query: { month } } }).catch(() => ({ data: undefined }));
  data.value = loaded ?? null;
});

function show(next: number, announce = false): void {
  step.value = next;
  failed.value = "";
  void nextTick(() => {
    title.value?.focus({ preventScroll: true });
    if (announce) live.value = `Étape ${next} sur ${STEPS}`;
  });
}

function back(): void {
  if (window.history.state?.back) router.back();
  else void router.replace({ path: "/bilan", query: { vue: "orp", orp: month } });
}

async function exportPdf(): Promise<void> {
  if (busy.value || !data.value) return;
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
      params: { path: { month }, query: { sent_on: sentOn.value } },
    });
    if (error !== undefined) throw new Error();
    handedMonth.value = month;
    back();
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

// La poignée (étapes 2 et 3) : comme la pile de l'alerte (WelcomeAlertSteps).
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
        <span
          class="visually-hidden"
          role="status"
        >{{ live }}</span>
        <div class="wp orp-remise-pile">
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
                v-if="step > 1"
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
                v-else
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
                    @click="open"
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

              <div class="wp-actions">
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
                    {{ step === 2 ? "Je l’ai envoyé" : `${Name} est remis` }}<span
                      class="wp-guillemet"
                      aria-hidden="true"
                    >»</span>
                  </template>
                </button>
              </div>
            </section>
          </div>
        </div>
        <OrpSheet
          v-if="data"
          ref="sheet"
          :data="data"
        />
      </section>
    </template>
  </DateField>
</template>

<style>
/* Planche OrpRemisePile (390 px) : en-tête de 56 px (retour 44 px, « Bilan · ORP » 20/800), titre 26/32 à 10 et 18 px,
   le mois en Caveat Brush 34/32 ; la ligne de date de l'étape 3 : 56 px, rayon 14, fond --chip-soft. */
.orp-remise { --or-head: 56px; --or-20: 1.25rem; --or-26: 1.625rem; --or-32: 32px; --or-34: 2.125rem; --or-10: 10px; --or-18: 18px; --or-11: 11px; --or-14: 14px; display: flex; flex-direction: column; min-height: 100dvh; background: var(--bg); color: var(--text); }
.orp-remise-head { flex: none; display: flex; align-items: center; height: var(--or-head); padding: 0 var(--space-4); }
.orp-remise-head b { font-size: var(--or-20); font-weight: var(--weight-heavy); }
.orp-remise-back { display: flex; align-items: center; justify-content: center; width: var(--target-min); height: var(--target-min); margin-left: calc(-1 * var(--or-11)); padding: 0; border: 0; background: none; color: var(--text); }
.orp-remise-back .icon { width: 22px; height: 22px; }
.orp-remise h1 { margin: var(--or-10) var(--space-6) var(--or-18); font-size: var(--or-26); line-height: var(--or-32); font-weight: var(--weight-heavy); }
.orp-remise-hand { font-family: var(--font-hand); font-weight: var(--weight-regular); font-size: var(--or-34); line-height: var(--or-32); color: var(--primary-graphic); }
.orp-remise-pile { flex: 1; min-height: 0; }
.orp-remise-date { display: flex; align-items: center; gap: var(--space-2); min-height: 56px; margin: var(--space-5) var(--space-6) 0; padding: 0 var(--space-4); border-radius: var(--or-14); background: var(--chip-soft); font-size: var(--font-label); }
.orp-remise-date > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.orp-remise-date-label { color: var(--text-tertiary); }
.orp-remise-date b { font-weight: var(--weight-bold); }
@media screen { .orp-remise > .orp-sheet-tab { display: none; } }
.orp-remise-date button { flex: none; min-height: var(--target-min); padding: 0; border: 0; background: none; color: var(--primary-text); font: inherit; font-size: var(--font-small); font-weight: var(--weight-bold); }
</style>
