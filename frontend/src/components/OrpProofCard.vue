<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from "vue";

import { api, type OrpMonth } from "../api/client";
import { dateInSentence, todayDay } from "../lib/dates/dates";
import { formatMonth, ofMonth, plural, shiftMonth } from "../lib/format/format";
import AppIcon from "./AppIcon.vue";
import BottomSheet from "./BottomSheet.vue";
import OrpSheet, { handedMonth } from "./OrpSheet.vue";
import TaskCheck from "./TaskCheck.vue";
// Le volet « Remettre octobre » (ordinateur) : chargé à l'ouverture, comme son choix de date.
const OrpRemisePile = defineAsyncComponent(() => import("./OrpRemisePile.vue"));
const DateField = defineAsyncComponent(() => import("./DateField.vue"));

// « Justificatifs déjà remis à l'ORP » (récapitulatif du 11 novembre, PR 29 ; maquettes Orp et BilanOrdinateur) :
// en tête du Bilan › ORP (ordinateur) et du Suivi ORP (téléphone), la carte du mois précédent. Tant qu'il n'est
// pas marqué remis : « Justificatifs d’octobre à remettre », le nombre de recherches et l'échéance, « Exporter le
// PDF » et « Déjà remis ». Ensuite : « Octobre remis à l’ORP », la date de remise, et « Annuler ».
// Rien à remettre (aucune recherche ce mois-là) : pas de carte.
// Bilan sur ordinateur (`wide`, maquette du 13.11 BilanOrdinateur, état octDone) : une fois remis, le bandeau vert
// « octobre est remis ! » en Caveat Brush, la date et le nombre de recherches, « Annuler », puis le personnage au dossier.
// Avant la remise, sur ordinateur (§63 du 17.11) : le bandeau pêche sans bordure, « Exporter le PDF » en bouton plein,
// « Déjà remis » en lien.
// Téléphone (§58 et §61 du 17.11, planches Orp et OrpSombre) : une tâche à cocher. La section « En retard » (ou « À
// remettre » avant l'échéance) et son badge, puis la ligne : le cercle coche le mois comme remis, le reste de la ligne
// ouvre la feuille « Exporter le PDF » / « Je l’ai déjà remis ». Remis : « Remis », « Remis le … » et « Annuler »,
// jamais de texte barré.
// Justificatifs remis (Kevin, 01.12.2026, partie F ; planches OrpRemisV2 et OrpRemisV2Sombre ; docs/decisions/
// 2026-12-01-1646-justificatifs-remis.md) : la remise s'enregistre tout de suite ; le bandeau « octobre est remis ! »
// montre « Annuler · 10 s » (de 10 à 1) et une barre de 4 px qui se vide en 10 s, en pause pendant le survol ou le
// focus (WCAG 2.2.1). À 0, le bandeau se replie (sans animation si reduced-motion) et le mois passe dans « Mois
// précédents », marqué « Remis le … » : la carte ne revient que si on regarde ce mois (`review`), avec « Annuler la
// remise » (même appel). Une seule annonce : « Octobre remis. Annuler disponible 10 secondes. »
// Mois ancien (Kevin, 02.12.2026, #3) : « Déjà remis » y lance le même compte à rebours (OrpRemisV2).
// Remise en pile (Kevin, 02.12.2026, décision 2026-12-02-1215) : « Remettre octobre » ouvre l'écran en pile
// (OrpRemiseView) ; de retour avec le mois remis (`handedMonth`), le bandeau et son compte à rebours s'affichent ici.
// `month` : le mois précédent déjà chargé par la page (Bilan › ORP). Donné, la carte arrive avec le reste de la page au
// lieu de la pousser vers le bas après coup (squelette à la taille finale, Kevin 30.11.2026) ; absent, elle le charge.
const props = defineProps<{ wide?: boolean; month?: OrpMonth | null; review?: boolean }>();
const emit = defineEmits<{ changed: [month: OrpMonth] }>();

const data = ref<OrpMonth | null>(props.month ?? null);
const busy = ref(false);
const failed = ref(false);
const sheet = ref<InstanceType<typeof OrpSheet> | null>(null);

function previousMonth(): string {
  const now = new Date();
  return shiftMonth(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`, -1);
}
async function load(month = data.value?.month ?? previousMonth()): Promise<void> {
  const { data: loaded } = await api.GET("/api/orp", { params: { query: { month } } }).catch(() => ({ data: undefined }));
  data.value = loaded ?? null;
}
onMounted(() => {
  if (props.month === undefined) void load(previousMonth());
});
watch(
  () => props.month,
  (month) => {
    if (month !== undefined) data.value = month;
  },
);

// Le compte à rebours d'« Annuler » (partie F) : 10 secondes, en pause au survol ou au focus.
const UNDO_SECONDS = 10;
const justMarked = ref(false);
const left = ref(UNDO_SECONDS);
const paused = ref(false);
const folding = ref(false);
const announce = ref("");
let tick: ReturnType<typeof setInterval> | null = null;
function stopCountdown(): void {
  if (tick !== null) clearInterval(tick);
  tick = null;
}
function startCountdown(): void {
  stopCountdown();
  left.value = UNDO_SECONDS;
  paused.value = false;
  justMarked.value = true;
  tick = setInterval(() => {
    if (paused.value) return;
    left.value -= 1;
    if (left.value <= 0) fold();
  }, 1000);
}
// À 0 : le bandeau se replie, puis la carte s'efface ; le mois est désormais dans « Mois précédents ».
function fold(): void {
  stopCountdown();
  const still = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  folding.value = true;
  setTimeout(
    () => {
      folding.value = false;
      justMarked.value = false;
      announce.value = "";
      if (data.value) emit("changed", data.value);
    },
    still ? 0 : 200,
  );
}
onBeforeUnmount(stopCountdown);

const shown = computed(() =>
  data.value && data.value.count > 0 && data.value.state !== "en_cours" && (data.value.state !== "remis" || justMarked.value || props.review) ? data.value : null,
);
const done = computed(() => shown.value?.state === "remis");
const banner = computed(() => done.value && justMarked.value);
const undoLabel = computed(() => (shown.value ? `Annuler la remise ${ofMonth(shown.value.month)}, ${plural(left.value, "seconde", "secondes")}` : ""));
const searches = computed(() => plural(shown.value?.count ?? 0, "recherche", "recherches"));
const monthName = computed(() => (shown.value ? formatMonth(shown.value.month).split(" ")[0]!.replace(/^./, (c) => c.toUpperCase()) : ""));
const dueLine = computed(() => {
  const d = shown.value;
  if (!d) return "";
  const due = new Date(`${d.due_date}T23:59:59`);
  return `${searches.value} · échéance ${due.getTime() < Date.now() ? "passée " : ""}${dateInSentence(`${d.due_date}T12:00:00`)}`;
});
const doneLine = computed(() => {
  const d = shown.value;
  if (!d?.submitted_at) return searches.value;
  return `${dateInSentence(d.submitted_at).replace(/^l/, "L")} · ${searches.value}`;
});

const late = computed(() => !!shown.value?.due_date && new Date(`${shown.value.due_date}T23:59:59`).getTime() < Date.now());
const dueDay = computed(() => (shown.value?.due_date ? dateInSentence(`${shown.value.due_date}T12:00:00`) : ""));
const taskName = computed(() => (shown.value ? `Justificatifs ${ofMonth(shown.value.month)}` : ""));
const taskLine = computed(() => {
  const d = shown.value;
  if (!d) return "";
  if (done.value) return d.submitted_at ? `Remis ${dateInSentence(d.submitted_at)}` : "Remis";
  return late.value ? `En retard depuis ${dueDay.value}` : `À remettre avant ${dueDay.value}`;
});
const sheetLine = computed(() => `${searches.value} à remettre à ton ORP. L’échéance ${late.value ? "était" : "est"} ${dueDay.value}.`);
const sheetOpen = ref(false);
function markFromSheet(): void {
  sheetOpen.value = false;
  void mark(true);
}

// Retour de l'écran « Remettre … » : le mois vient d'être remis, une seule fois.
watch(
  data,
  (d) => {
    if (!d || d.state !== "remis" || handedMonth.value !== d.month) return;
    handedMonth.value = null;
    startCountdown();
    announce.value = `${monthName.value} remis. Annuler disponible ${UNDO_SECONDS} secondes.`;
  },
  { immediate: true },
);

// Remise en pile sur ordinateur (Kevin, 02.12.2026, décision 2026-12-02-1215, points 5 et 6 ; planches BilanOrdinateur
// remise 1 à 3) : « Remettre octobre » ouvre le volet de 440 px (la feuille BottomSheet, comme la relance) avec la même
// pile ; le bouton bleu du pied fait avancer. Chaque ouverture repart de l'étape 1, date d'envoi = aujourd'hui. La remise
// faite, le volet se ferme et le bandeau « octobre est remis ! » montre son compte à rebours.
const remiseOpen = ref(false);
const remiseStep = ref(1);
const remiseDate = ref(todayDay());
const pile = ref<{ primary: () => void; primaryLabel: string; busy: boolean } | null>(null);
function openRemise(): void {
  remiseStep.value = 1;
  remiseDate.value = todayDay();
  remiseOpen.value = true;
}
async function remiseDone(): Promise<void> {
  const d = shown.value;
  remiseOpen.value = false;
  if (!d) return;
  await load(d.month);
  startCountdown();
  announce.value = `${monthName.value} remis. Annuler disponible ${UNDO_SECONDS} secondes.`;
}

async function mark(submitted: boolean): Promise<void> {
  const d = shown.value;
  if (!d || busy.value) return;
  busy.value = true;
  failed.value = false;
  try {
    const params = { params: { path: { month: d.month } } };
    const { error } = submitted ? await api.PUT("/api/orp/{month}/submission", params) : await api.DELETE("/api/orp/{month}/submission", params);
    if (error !== undefined) throw new Error();
    await load(d.month);
    if (submitted) {
      startCountdown();
      announce.value = `${monthName.value} remis. Annuler disponible ${UNDO_SECONDS} secondes.`;
      return;
    }
    stopCountdown();
    justMarked.value = false;
    announce.value = "";
    if (data.value) emit("changed", data.value);
  } catch {
    failed.value = true;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div
    v-if="shown"
    class="orp-proof"
  >
    <!-- Une seule annonce à l'apparition du bandeau (partie F) : le décompte, lui, n'est pas relu chaque seconde. -->
    <span
      class="visually-hidden"
      role="status"
      data-test="orp-proof-announce"
    >{{ announce }}</span>
    <section
      v-if="shown && banner"
      :class="['orp-proof-card', 'banner', { wide, folding }]"
      aria-labelledby="orp-proof-title"
      data-test="orp-proof"
      @mouseenter="paused = true"
      @mouseleave="paused = false"
      @focusin="paused = true"
      @focusout="paused = false"
    >
      <div class="orp-proof-text">
        <h2
          id="orp-proof-title"
          data-test="orp-proof-title"
        >
          {{ monthName.toLowerCase() }} est remis !
        </h2>
        <p data-test="orp-proof-line">
          {{ doneLine }}
        </p>
        <!-- Téléphone (OrpRemisV2) : sous la ligne ; ordinateur (BilanOrdinateur, état remis) : à droite. -->
        <button
          v-if="!wide"
          type="button"
          class="orp-proof-undo"
          :disabled="busy"
          :aria-label="undoLabel"
          data-test="orp-proof-undo"
          @click="mark(false)"
        >
          Annuler · {{ left }} s
        </button>
        <p
          v-if="failed"
          class="orp-proof-error"
          role="alert"
        >
          Rien n’a été enregistré. Réessaie.
        </p>
      </div>
      <button
        v-if="wide"
        type="button"
        class="orp-proof-undo"
        :disabled="busy"
        :aria-label="undoLabel"
        data-test="orp-proof-undo"
        @click="mark(false)"
      >
        Annuler · {{ left }} s
      </button>
      <img
        class="orp-proof-art"
        src="/troupe/remis-224.webp"
        width="113"
        height="112"
        alt=""
        aria-hidden="true"
        data-test="orp-proof-art"
      >
      <span
        :class="['orp-proof-drain', { paused }]"
        aria-hidden="true"
        data-test="orp-proof-drain"
      />
    </section>
    <!-- Téléphone, mois ancien pas encore remis (Kevin, 02.12.2026, #3 ; planches OrpMoisAncien et OrpMoisAncienSombre) :
         sous la carte du mois, l’encart orange, « Déjà remis » à contour et « Exporter (PDF) » plein. -->
    <section
      v-else-if="shown && !wide && review && !done"
      class="orp-late"
      role="status"
      aria-labelledby="orp-late-title"
      data-test="orp-proof"
    >
      <h2
        id="orp-late-title"
        data-test="orp-proof-title"
      >
        Pas encore remis à l’ORP
      </h2>
      <p data-test="orp-proof-line">
        Trois étapes : exporter, envoyer, confirmer.
      </p>
      <p
        v-if="failed"
        class="orp-task-error"
        role="alert"
      >
        Rien n’a été enregistré. Réessaie.
      </p>
      <div class="orp-late-actions">
        <button
          type="button"
          class="orp-late-mark cible"
          :disabled="busy"
          data-test="orp-proof-mark"
          @click="mark(true)"
        >
          Déjà remis
        </button>
        <RouterLink
          :to="`/bilan/remettre/${shown.month}`"
          class="orp-late-go cible"
          data-test="orp-proof-handover"
        >
          Remettre {{ monthName.toLowerCase() }}
        </RouterLink>
      </div>
    </section>
    <section
      v-else-if="shown && !wide"
      class="orp-task"
      role="status"
      aria-labelledby="orp-task-title"
      data-test="orp-proof"
    >
      <h2
        id="orp-task-title"
        class="orp-task-title"
        data-test="orp-proof-title"
      >
        {{ done ? "Remis" : late ? "En retard" : "À remettre" }}<span
          v-if="!done"
          class="orp-task-count"
        >1</span>
      </h2>
      <div :class="['orp-task-row', { done }]">
        <TaskCheck
          :checked="done"
          :label="done ? `Annuler : ${taskName.toLowerCase()} pas encore remis` : `Marquer les ${taskName.toLowerCase()} comme remis`"
          tone="late"
          :busy="busy"
          data-test="orp-proof-check"
          @toggle="mark"
        />
        <span
          v-if="done"
          class="orp-task-text"
        >
          <strong>{{ taskName }}</strong>
          <span data-test="orp-proof-line">{{ taskLine }}</span>
        </span>
        <button
          v-else
          type="button"
          class="orp-task-open"
          aria-haspopup="dialog"
          data-test="orp-proof-open"
          @click="sheetOpen = true"
        >
          <span class="orp-task-text">
            <strong>{{ taskName }}</strong>
            <span data-test="orp-proof-line">{{ taskLine }}</span>
          </span>
          <AppIcon name="chevron" />
        </button>
        <button
          v-if="done"
          type="button"
          class="orp-proof-undo"
          :disabled="busy"
          data-test="orp-proof-undo"
          @click="mark(false)"
        >
          {{ review ? "Annuler la remise" : "Annuler" }}
        </button>
      </div>
      <p
        v-if="failed"
        class="orp-task-error"
        role="alert"
      >
        Rien n’a été enregistré. Réessaie.
      </p>
      <BottomSheet
        :open="sheetOpen"
        :title="taskName"
        data-test="orp-proof-sheet"
        @close="sheetOpen = false"
      >
        <p class="orp-task-sheet-line">
          {{ sheetLine }}
        </p>
        <button
          type="button"
          class="primary orp-task-sheet-action"
          data-test="orp-proof-export"
          @click="sheetOpen = false; sheet?.printPdf()"
        >
          Exporter le PDF
        </button>
        <button
          type="button"
          class="orp-task-sheet-link"
          data-test="orp-proof-mark"
          @click="markFromSheet"
        >
          Je l’ai déjà remis
        </button>
      </BottomSheet>
    </section>
    <section
      v-else-if="shown"
      :class="['orp-proof-card', { done }]"
      role="status"
      aria-labelledby="orp-proof-title"
      data-test="orp-proof"
    >
      <AppIcon :name="done ? 'check-circle' : 'alert-circle'" />
      <div class="orp-proof-text">
        <h2
          id="orp-proof-title"
          data-test="orp-proof-title"
        >
          {{ done ? `${monthName} remis à l’ORP` : `Justificatifs ${ofMonth(shown.month)} à remettre` }}
        </h2>
        <p data-test="orp-proof-line">
          {{ done ? doneLine : dueLine }}
        </p>
        <p
          v-if="failed"
          class="orp-proof-error"
          role="alert"
        >
          Rien n’a été enregistré. Réessaie.
        </p>
      </div>
      <button
        v-if="done"
        type="button"
        class="orp-proof-undo"
        :disabled="busy"
        data-test="orp-proof-undo"
        @click="mark(false)"
      >
        {{ review ? "Annuler la remise" : "Annuler" }}
      </button>
      <div
        v-else
        class="orp-proof-actions"
      >
        <button
          type="button"
          class="primary"
          aria-haspopup="dialog"
          data-test="orp-proof-handover"
          @click="openRemise"
        >
          Remettre {{ monthName.toLowerCase() }}
        </button>
        <button
          type="button"
          class="orp-proof-mark"
          :disabled="busy"
          data-test="orp-proof-mark"
          @click="mark(true)"
        >
          Déjà remis
        </button>
      </div>
    </section>
    <BottomSheet
      v-if="wide && shown"
      :open="remiseOpen"
      :title="`Remettre ${monthName.toLowerCase()}`"
      class="orp-remise-sheet"
      data-test="orp-remise-sheet"
      @close="remiseOpen = false"
    >
      <template #title>
        Remettre <span class="orp-remise-sheet-hand">{{ monthName.toLowerCase() }}</span>
      </template>
      <DateField
        v-if="remiseOpen"
        v-model="remiseDate"
        label="Date d’envoi"
        :min="`${shown.month}-01`"
        :max="todayDay()"
      >
        <template #trigger="{ open }">
          <OrpRemisePile
            ref="pile"
            v-model:step="remiseStep"
            v-model:sent-on="remiseDate"
            :month="shown.month"
            :data="shown"
            :pick-date="open"
            desk
            @done="remiseDone"
          />
        </template>
      </DateField>
      <template #actions>
        <button
          v-if="pile"
          type="button"
          class="primary orp-remise-sheet-go"
          :aria-disabled="pile.busy ? 'true' : undefined"
          :data-test="`remise-primary-${remiseStep}`"
          @click="pile.primary()"
        >
          {{ pile.primaryLabel }}<AppIcon
            v-if="remiseStep === 1"
            name="download"
          />
        </button>
      </template>
    </BottomSheet>
    <OrpSheet
      v-if="shown"
      ref="sheet"
      :data="shown"
      @reload="load"
    />
  </div>
</template>

<style>
/* Ordinateur : la carte du mois précédent (récapitulatif du 11 novembre, PR 29 ; planche BilanOrdinateur). Avant la
   remise (§63 du 17.11) : bandeau pêche sans bordure, « Exporter le PDF » plein, « Déjà remis » en lien. Remis : le
   bandeau vert « octobre est remis ! ». Sorti de style.css : ces règles ne servent qu'ici. */
.orp-proof-card { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-4) var(--space-5); border: 0; border-radius: var(--radius-card); background: var(--peach-soft); }
.orp-proof-card > .icon { flex: none; width: 20px; height: 20px; stroke-width: 2.2; color: var(--peach-text); }
.orp-proof-text { flex: 1; min-width: 0; }
.orp-proof-text h2 { margin: 0; font-size: var(--font-body); line-height: calc(var(--space-5) + var(--space-1) / 2); font-weight: var(--weight-bold); }
.orp-proof-text p { margin: var(--space-1) 0 0; font-size: var(--font-small); line-height: var(--space-5); font-weight: var(--weight-semibold); color: var(--peach-text); }
.orp-proof-text p.orp-proof-error, .orp-task-error { font-weight: var(--weight-regular); color: var(--danger-text, var(--danger)); }
/* Le volet « Remettre octobre » (planches BilanOrdinateur remise 1 à 3) : 440 px sur toute la hauteur, titre 24/30, le
   mois en Caveat Brush ; la pile en carte entière (wp-desk) ; au pied, sous un trait, le bouton bleu de 52 px. */
@media (min-width: 821px) {
  .orp-remise-sheet { --rs-title: 1.5rem; --rs-lh: 30px; --rs-hand: 2rem; --rs-go: 52px; --rs-go-font: 1rem; --rs-28: 28px; height: calc(100dvh - 2 * var(--panel-float)); }
  .orp-remise-sheet .sheet-inner { display: flex; flex-direction: column; height: 100%; }
  .orp-remise-sheet .sheet-title { font-size: var(--rs-title); line-height: var(--rs-lh); }
  .orp-remise-sheet .sheet-body { flex: 1; min-height: 0; overflow-y: auto; padding-top: var(--space-1); }
  .orp-remise-sheet .wp-desk .wp-pile { margin-top: 0; }
  .orp-remise-sheet .sheet-actions { padding: var(--space-4) var(--space-6) var(--rs-28); border-top: 1px solid var(--line-soft); }
  .orp-remise-sheet-go { display: flex; align-items: center; justify-content: center; gap: var(--space-2); width: 100%; height: var(--rs-go); border-radius: var(--radius-pill); font-size: var(--rs-go-font); font-weight: var(--weight-bold); }
  .orp-remise-sheet-go .icon { width: 18px; height: 18px; }
}
.orp-remise-sheet-hand { font-family: var(--font-hand); font-weight: var(--weight-regular); font-size: var(--rs-hand, 2rem); color: var(--primary-graphic); }
.orp-proof-actions { display: flex; align-items: center; gap: var(--space-2); }
.orp-proof-actions button { height: var(--target-min); min-height: var(--target-min); padding: 0 var(--space-5); border-radius: var(--radius-pill); font-size: var(--font-label); font-weight: var(--weight-bold); white-space: nowrap; }
.orp-proof-actions button.orp-proof-mark, button.orp-proof-mark:hover:not(:disabled) { padding: 0 var(--space-3); border: 0; background: transparent; color: var(--primary-text); box-shadow: none; }
button.orp-proof-undo, button.orp-proof-undo:hover:not(:disabled) { flex: none; height: var(--target-min); min-height: var(--target-min); padding: 0 var(--space-3); border: 0; background: transparent; color: var(--primary-text); font-size: var(--font-label); font-weight: var(--weight-bold); box-shadow: none; }
.orp-proof-card.banner { gap: var(--space-5); padding: var(--space-5) var(--space-6); border-radius: var(--space-5); background: var(--success-wash); }
.orp-proof-card.banner h2 { display: inline-block; font-family: var(--font-hand); font-size: var(--space-8); line-height: calc(var(--space-8) + var(--space-1)); font-weight: var(--weight-regular); color: var(--success); transform: rotate(-2deg); transform-origin: left center; }
.orp-proof-card.banner .orp-proof-text p { margin-top: var(--space-3); font-size: var(--font-label); line-height: calc(var(--space-5) + var(--space-1) / 2); font-weight: var(--weight-regular); color: var(--text-lead); }
.orp-proof-art { flex: none; width: auto; height: 112px; }
/* Le bandeau « remis » et son « Annuler · 10 s » (Kevin, 01.12.2026, partie F ; planches OrpRemisV2 et OrpRemisV2Sombre) :
   la barre de 4 px en bas se vide en 10 s (#1F7A4D à 55 %, #62D497 en sombre), en pause au survol ou au focus ; par
   pas d'une seconde si le mouvement est réduit. À 0, le bandeau sort (opacité et transformation seulement). */
.orp-proof-card.banner { --drain: #1F7A4D; --drain-h: 4px; position: relative; overflow: hidden; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .orp-proof-card.banner { --drain: #62D497; } }
:root[data-theme="dark"] .orp-proof-card.banner { --drain: #62D497; }
.orp-proof-drain { position: absolute; left: 0; bottom: 0; width: 100%; height: var(--drain-h); background: var(--drain); opacity: 0.55; transform-origin: left center; animation: orp-drain 10s linear forwards; }
.orp-proof-drain.paused { animation-play-state: paused; }
@keyframes orp-drain { from { transform: scaleX(1); } to { transform: scaleX(0); } }
@media (prefers-reduced-motion: reduce) { .orp-proof-drain { animation-timing-function: steps(10, end); } }
.orp-proof-card.banner.folding { animation: motion-out var(--motion-exit) forwards; }
@media (prefers-reduced-motion: reduce) { .orp-proof-card.banner.folding { animation: none; } }
.orp-proof-card.banner:not(.wide) button.orp-proof-undo { --undo-shift: -10px; height: var(--target-min); min-height: var(--target-min); margin: var(--space-1) 0 var(--undo-shift) calc(var(--space-1) / -2); padding: 0 calc(var(--space-1) / 2); }
/* Téléphone (planche OrpRemisV2) : marges 16 16 16 20, rayon 20, titre 26 px, ligne 15/22, personnage de 104 px. */
.orp-proof-card.banner:not(.wide) { --banner-title: 1.625rem; --banner-art: 104px; gap: var(--space-3); padding: var(--space-4) var(--space-4) var(--space-4) var(--space-5); border-radius: var(--space-5); }
.orp-proof-card.banner:not(.wide) h2 { font-size: var(--banner-title); line-height: var(--banner-title); transform: rotate(-2deg); }
.orp-proof-card.banner:not(.wide) .orp-proof-text p { margin-top: var(--space-3); }
.orp-proof-card.banner:not(.wide) .orp-proof-art { height: var(--banner-art); }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .orp-proof-card.banner { background: var(--success-soft); } }
:root[data-theme="dark"] .orp-proof-card.banner { background: var(--success-soft); }
@media screen { .orp-proof > .orp-sheet-tab { display: none; } }

/* Téléphone, mois ancien pas encore remis (#3, planches OrpMoisAncien et OrpMoisAncienSombre) : encart 14/16, rayon 16,
   filet de 1 px, texte 14/20 ; boutons de 40 px alignés à droite, 12 px sous le texte, 8 px entre eux. */
.orp-late { --late-btn: 40px; padding: calc(var(--space-3) + var(--space-1) / 2) var(--space-4); border: 1px solid var(--warning-box-line); border-radius: var(--space-4); background: var(--warning-box-bg); color: var(--warning-box-text); font-size: var(--font-small); line-height: var(--space-5); }
.orp-late h2 { margin: 0; font-size: inherit; line-height: inherit; font-weight: var(--weight-bold); }
.orp-late p { margin: 0; }
.orp-late-actions { display: flex; justify-content: flex-end; gap: var(--space-2); margin-top: var(--space-3); }
.orp-late-go { display: inline-flex; align-items: center; border: 1px solid var(--action); background: var(--action); color: var(--on-action); text-decoration: none; }
.orp-late-actions :is(button, a) { gap: var(--space-2); height: var(--late-btn); min-height: var(--late-btn); padding: 0 var(--space-4); border-radius: var(--radius-pill); font-size: var(--font-small); font-weight: var(--weight-bold); white-space: nowrap; }
.orp-late-actions .icon { width: 16px; height: 16px; }
button.orp-late-mark, button.orp-late-mark:hover:not(:disabled) { border: 1.5px solid var(--warning-box-text); background: transparent; color: var(--warning-box-text); box-shadow: none; }

/* Téléphone (§58 du 17.11, planches Orp et OrpSombre) : titre 18/24 800 et badge de 22 px ; ligne-tâche de 76 px,
   blanche, filet de 1,5 px, rayon 18 ; nom 16/22 gras, ligne 14/20 brun. Mis sur la grille de 4 : 12 px sous le titre
   (10 sur la planche), marges intérieures 6,5 et 14,5 (+ le filet) au lieu de −9 et 14, 4 px entre les deux lignes. */
.orp-task { --task-badge: #B4631F; --task-badge-text: #FFFFFF; --task-row: 76px; --task-badge-size: 22px; --task-pad-l: 6.5px; --task-pad-r: 14.5px; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .orp-task { --task-badge: var(--peach-text); --task-badge-text: var(--on-action); } }
:root[data-theme="dark"] .orp-task { --task-badge: var(--peach-text); --task-badge-text: var(--on-action); }
.orp-page-head + .orp-proof { margin-bottom: var(--space-3); }
.orp-task-title { display: flex; align-items: center; gap: var(--space-2); margin: 0 var(--space-1) var(--space-3); font-size: var(--font-title); line-height: var(--space-6); font-weight: var(--weight-heavy); }
.orp-task-count { display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; min-width: var(--task-badge-size); height: var(--task-badge-size); padding: 0 var(--space-2); border-radius: var(--radius-pill); background: var(--task-badge); color: var(--task-badge-text); font-size: var(--font-caption); font-weight: var(--weight-heavy); }
.orp-task-row { display: flex; align-items: center; gap: var(--space-1); box-sizing: border-box; min-height: var(--task-row); padding: 0 var(--task-pad-r) 0 var(--task-pad-l); border: 1.5px solid var(--card-line); border-radius: var(--radius-card); background: var(--surface); }
.orp-task-open, .orp-task-open:hover:not(:disabled) { flex: 1; min-width: 0; display: flex; align-items: center; gap: var(--space-3); min-height: var(--task-row); padding: 0; border: 0; border-radius: 0; background: none; box-shadow: none; color: var(--text); font: inherit; text-align: left; white-space: normal; }
.orp-task-open > .icon { flex: none; width: 20px; height: 20px; stroke-width: 2.4; color: #8C8478; }
.orp-task-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--space-1); }
.orp-task-text > strong { font-size: var(--font-body); line-height: calc(var(--space-5) + var(--space-1) / 2); font-weight: var(--weight-bold); color: var(--text); }
.orp-task-text > span { font-size: var(--font-small); line-height: var(--space-5); color: var(--peach-text); }
.orp-task-row.done .orp-task-text > span { color: var(--text-secondary); }
.orp-task-row button.orp-proof-undo { padding: 0 var(--space-2); }
.orp-task-error { margin: var(--space-2) var(--space-1) 0; font-size: var(--font-small); }
.orp-task-sheet-line { margin: 0 0 var(--space-4); font-size: var(--font-label); line-height: calc(var(--space-5) + var(--space-1) / 2); color: var(--text-secondary); }
.orp-task-sheet-action, .orp-task-sheet-link { --task-sheet-h: 52px; width: 100%; height: var(--task-sheet-h); min-height: var(--task-sheet-h); border-radius: var(--radius-pill); font-size: var(--font-body); font-weight: var(--weight-bold); }
button.orp-task-sheet-link, button.orp-task-sheet-link:hover:not(:disabled) { margin-top: var(--space-2); border: 0; background: transparent; box-shadow: none; color: var(--primary-text); }
</style>
