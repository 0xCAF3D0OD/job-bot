<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, ref } from "vue";
import { companyName } from "../lib/format/companyName";
import { useRoute, useRouter } from "vue-router";
import LinkedArrow from "./LinkedArrow.vue";
import LinkedPin from "./LinkedPin.vue";
// Les styles des cartes (ListCard) servent aussi à la carte épinglée : chargés avec cet onglet.
import "./ListCard.vue";

import type { Application } from "../api/client";
import type { components } from "../api/schema";
import { dateInSentence, inDays, meetingInLine, timeOfDay, todayDay } from "../lib/dates/dates";
import {
  checkedCount,
  countdown,
  dateText,
  interviewFormat,
  interviewPlace,
  interviewsToNote,
  interviewTitle,
  lastAgreed,
  meetingsToNote,
  notedInterviews,
  notedMeetings,
  notedSummary,
  pastTitle,
  pointDone,
  sheetLines,
  timeAndPlace,
  upcomingAppointments,
  upcomingLabel,
  upcomingWhen,
  upcomingWhere,
} from "../lib/orp/rendezVous";
import AjouterEntretienPanel from "./AjouterEntretienPanel.vue";
import AppIcon from "./AppIcon.vue";
import CalendarDate from "./CalendarDate.vue";
import EmptyState from "./EmptyState.vue";
import FairePointPanel from "./FairePointPanel.vue";
import LinkedDetail from "./LinkedDetail.vue";
import MoreMenu, { type MoreMenuItem } from "./MoreMenu.vue";
import OrpMeetingForm from "./OrpMeetingForm.vue";
import OrpOutcomeInline from "./OrpOutcomeInline.vue";
// La confirmation de suppression (paquet du 18.12), chargée seulement quand elle s'ouvre : poids des Rendez-vous.
const InlineConfirm = defineAsyncComponent(() => import("./InlineConfirm.vue"));

// Rendez-vous sur ordinateur, dès 1 024 px (maquette du 8 novembre, CandidaturesOrdinateurB, onglet Rendez-vous) :
// la liste de 480 px à gauche (À venir, À noter, Passés, en cartes de 104 px), le détail de ce qui est choisi à
// droite ; les deux colonnes défilent seules. Le choix est dans l'adresse (?rdv=orp, entretien-12, passe-3).
// Les dates sont dans l'icône calendrier (CalendarDate, D26). En tête de liste, « Aucun rendez-vous à venir » quand
// rien n'est prévu. Maquette du 14 novembre (§6) : plus de « + Nouveau rendez-vous » ici, le seul bouton d'ajout est
// le « + Ajouter » de l'en-tête (et « Prochain rendez-vous › Ajouter » dans une fiche ORP).
type Page = components["schemas"]["MeetingPage"];
type Question = components["schemas"]["QuestionIO"];
type Meeting = components["schemas"]["MeetingOut"];

const props = defineProps<{
  page: Page;
  applications: Application[];
  sheetLink: string;
  meetingItems: MoreMenuItem[];
  // « Supprimer » de ce « ⋯ » (paquet « confirmations » du 18.12) : la confirmation en bloc sous l'en-tête.
  meetingConfirm?: { message: string; detail: string; busy: boolean } | null;
  editing: boolean;
  // Enregistre la liste entière des questions (ajout, modification, suppression) ; vrai si le serveur l'a gardée.
  saveQuestions: (questions: Question[]) => Promise<boolean>;
  // Sous « Ton nom sur la feuille » : le nom et l'office enregistrés (vide : la ligne n'a que son titre).
  nameLine?: string;
  // Recharge les candidatures après un point enregistré (l'entretien passe de « À noter » à « Passés »).
  reloadApplications?: () => Promise<void>;
}>();
const emit = defineEmits<{
  toggle: [question: Question, checked: boolean];
  sheet: [];
  // « Ton nom sur la feuille » : la feuille s'ouvre sur la case du nom (pas de planche FeuilleNom sur ordinateur).
  name: [];
  prepare: [application: Application];
  note: [id: number];
  saved: [page: Page];
  cancel: [];
  // « orp » : depuis « Prochain rendez-vous » d'une fiche ORP, le panneau s'ouvre sur l'ORP.
  add: [kind?: "orp"];
  "remove-meeting": [];
  "keep-meeting": [];
}>();

const route = useRoute();
const router = useRouter();
const now = new Date();
const upcoming = computed(() => upcomingAppointments(props.page.meeting ?? null, props.applications, now));
const toNote = computed(() => meetingsToNote(props.page, now));
const noted = computed(() => notedMeetings(props.page, now));
// Faire le point sur ordinateur (planche FairePointOrdinateur, §72m ; accord de Kevin du 19.11.2026) : les entretiens
// passés sans point vont dans « À noter » (tuile orange), puis dans « Passés » une fois le point fait (tuile grise,
// « Point fait · Moyen »), mêlés aux rendez-vous ORP par date. Adresse : ?rdv=point-<candidature> ou retour-<retour>.
const pointsToNote = computed(() => interviewsToNote(props.applications, now));
const pointsNoted = computed(() => notedInterviews(props.applications, now));
type ToNoteRow =
  | { kind: "orp"; key: string; at: string; meeting: Meeting }
  | { kind: "point"; key: string; at: string; application: Application; planned?: Application["planned"][number] };
type NotedRow =
  | { kind: "orp"; key: string; at: string; meeting: Meeting }
  | { kind: "retour"; key: string; at: string; application: Application; interview: NonNullable<Application["interviews"]>[number] };
const byDateDesc = (a: { at: string }, b: { at: string }) => Date.parse(b.at) - Date.parse(a.at);
const toNoteRows = computed<ToNoteRow[]>(() =>
  [
    ...toNote.value.map((m) => ({ kind: "orp" as const, key: pastKey(m), at: m.starts_at, meeting: m })),
    ...pointsToNote.value.map((p) => ({ kind: "point" as const, key: p.key, at: p.at, application: p.application, planned: p.planned })),
  ].sort(byDateDesc),
);
const notedRows = computed<NotedRow[]>(() =>
  [
    ...noted.value.map((m) => ({ kind: "orp" as const, key: pastKey(m), at: m.starts_at, meeting: m })),
    ...pointsNoted.value.map((p) => ({ kind: "retour" as const, key: p.key, at: p.at, application: p.application, interview: p.interview })),
  ].sort(byDateDesc),
);
const prep = computed(() => props.page.preparation);
const lines = computed(() => sheetLines(prep.value));
const checked = computed(() => prep.value.questions.filter((q) => q.checked).length);
const nextOrp = computed(() => upcoming.value.find((u) => u.kind === "orp") ?? null);

function pastKey(m: Meeting): string {
  return `passe-${m.id}`;
}
const keys = computed(() => [
  ...upcoming.value.map((u) => (u.kind === "orp" ? "orp" : u.key)),
  ...toNoteRows.value.map((r) => r.key),
  ...notedRows.value.map((r) => r.key),
]);
// Le rendez-vous de l'adresse (?rdv=). Rien d'ouvert à l'arrivée (§36 du 16 novembre, décision de Kevin du 16.11) :
// « Choisis un rendez-vous » à droite. PR 41 : un nouveau rendez-vous se saisit dans le panneau « Nouveau rendez-vous ».
// « Ajouter un entretien » (§72p) : ?rdv=ajouter-<candidature>, hors de la liste ; la candidature doit être connue.
const addingFor = computed(() => {
  const asked = route.query.rdv;
  const id = typeof asked === "string" && asked.startsWith("ajouter-") ? Number(asked.slice(8)) : NaN;
  return props.applications.find((a) => a.id === id) ?? null;
});
const selected = computed(() => {
  const asked = route.query.rdv;
  if (addingFor.value && typeof asked === "string") return asked;
  return typeof asked === "string" && keys.value.includes(asked) ? asked : "";
});
// L'entretien ajouté : les candidatures sont relues, puis il s'ouvre dans « À venir ».
async function interviewAdded(application: Application): Promise<void> {
  await props.reloadApplications?.();
  await nextTick();
  const at = props.applications.find((a) => a.id === application.id)?.interview_at;
  const row = upcoming.value.find((u) => u.kind === "entretien" && u.application.id === application.id && u.at === at);
  select(row?.key ?? `entretien-${application.id}`);
}
function select(key: string): void {
  void router.replace({ query: { ...route.query, rdv: key } });
}
const selectedInterview = computed(() => {
  const key = selected.value;
  if (!key.startsWith("entretien-")) return null;
  const found = upcoming.value.find((u) => u.kind === "entretien" && u.key === key);
  return found?.kind === "entretien" ? found : null;
});
// Un rendez-vous passé, à noter ou noté : son détail est le formulaire de ce qui a été convenu (lot 14).
const selectedPast = computed(() => [...toNote.value, ...noted.value].find((m) => pastKey(m) === selected.value) ?? null);
// L'entretien passé choisi : son point à faire, ou un retour fait (rouvert prérempli).
const selectedPoint = computed(() => {
  const row = [...toNoteRows.value, ...notedRows.value].find((r) => r.key === selected.value);
  if (!row || row.kind === "orp") return null;
  const withTime = row.kind === "point" || row.at === row.application.interview_at;
  // Un entretien prévu gardé à côté d'un suivant (§72p) : son point se fait sur sa propre ligne.
  if (row.kind === "point" && row.planned) {
    return { key: row.key, at: row.at, application: row.application, source: { kind: "interview" as const, id: row.planned.id }, done: false, withTime: true };
  }
  return row.kind === "point"
    ? { key: row.key, at: row.at, application: row.application, source: { kind: "application" as const, id: row.application.id }, done: false, withTime }
    : { key: row.key, at: row.at, application: row.application, source: { kind: "interview" as const, id: row.interview.id }, done: true, withTime };
});
// Le point enregistré : les candidatures sont relues, et le retour de ce jour-là reste ouvert dans « Passés ».
async function pointSaved(): Promise<void> {
  const point = selectedPoint.value;
  if (!point) return;
  await props.reloadApplications?.();
  // Les candidatures relues n'arrivent dans les props qu'au rendu suivant.
  await nextTick();
  if (point.done) return;
  // Le point d'un entretien prévu gardé à côté (§72p) en fait un retour, sur la même ligne.
  if (point.source.kind === "interview") {
    select(`retour-${point.source.id}`);
    return;
  }
  const day = todayDay(new Date(point.at));
  const fresh = props.applications.find((a) => a.id === point.application.id);
  const interview = fresh?.interviews?.find((i) => i.held_at === day);
  if (interview) select(`retour-${interview.id}`);
}
// « Vendredi 30 octobre, 11 h · EPFL ».
function pastLine(m: Meeting): string {
  return `${dateText(m.starts_at)}, ${timeAndPlace(m.starts_at, m.place)}`;
}
// « mercredi 12 nov., 14 h » (planche FairePointOrdinateur).
function pointWhen(iso: string): string {
  return meetingInLine(iso);
}
const lastNoted = computed(() => noted.value[0] ?? null);
// La carte compacte épinglée (LinkedPin, §18 du 15 novembre ; Kevin, 15.11) : le titre de la carte choisie,
// « <Entreprise> · Sélection affichée » (l'ORP pour ses rendez-vous), la date dans l'icône calendrier de la liste, à 40 px,
// du même ton que la carte représentée (Kevin, 15.11), et un nom de bouton qui dit la date complète.
const pinned = computed(() => {
  const key = selected.value;
  const interview = selectedInterview.value;
  const past = selectedPast.value;
  const point = selectedPoint.value;
  const found =
    key === "orp" && nextOrp.value
      ? { title: "Rendez-vous ORP", name: "ORP", at: nextOrp.value.at, tone: "orp" as const }
      : interview
        ? { title: interview.application.job_title || "Poste non indiqué", name: companyName(interview.application.company) || "Entreprise non indiquée", at: interview.at, tone: "blue" as const }
        : past
          ? { title: pastTitle(past.starts_at, now), name: "ORP", at: past.starts_at, tone: past.outcome_at ? ("past" as const) : ("orp" as const) }
          : point
            ? { title: interviewTitle(point.application), name: companyName(point.application.company) || "Entreprise non indiquée", at: point.at, tone: point.done ? ("past" as const) : ("orp" as const) }
            : null;
  if (!found) return null;
  return { ...found, label: `Revenir au rendez-vous du ${dateInSentence(found.at).slice(3)}, ${found.name}, dans la liste` };
});
// Le jour et le mois de l'icône calendrier.
function cal(iso: string): { day: number; month: number } {
  const d = new Date(iso);
  return { day: d.getDate(), month: d.getMonth() + 1 };
}

// « Tes questions au conseiller » (planches RendezVousOrdinateurOuvert et PreparerRendezVousQuestion, §72 ; décision de
// Kevin du 18.11, §72b) : « + Ajouter une question » ouvre un champ dans la carte et se cache pendant la saisie ; sous le
// champ, « Annuler » (texte) et « Ajouter » (plein), 44 px ; Entrée ajoute aussi, Échap annule, un champ vide se ferme
// sans rien ajouter ; « Enregistré » est annoncé. Le ⋯ de chaque question : Modifier (le même champ, sur la
// ligne) ou Supprimer, confirmé sur place (décision du 18.12).
const adding = ref(false);
const custom = ref("");
const newField = ref<HTMLTextAreaElement | null>(null);
const editingKey = ref<string | null>(null);
const draft = ref("");
const savedNote = ref("");
const shownQuestions = computed(() => prep.value.questions);
function saved(ok: boolean): void {
  savedNote.value = ok ? "Enregistré" : "";
}
async function openField(): Promise<void> {
  editingKey.value = null;
  adding.value = true;
  await nextTick();
  newField.value?.focus();
}
function cancelField(): void {
  adding.value = false;
  custom.value = "";
  editingKey.value = null;
  draft.value = "";
}
async function addQuestion(): Promise<void> {
  const text = custom.value.trim();
  if (!text) {
    cancelField();
    return;
  }
  const ok = await props.saveQuestions([...prep.value.questions, { key: `custom:${Date.now()}`, text, checked: false }]);
  saved(ok);
  if (ok) cancelField();
}
async function saveEdit(question: Question): Promise<void> {
  const text = draft.value.trim();
  if (!text || text === question.text) {
    cancelField();
    return;
  }
  const ok = await props.saveQuestions(prep.value.questions.map((q) => (q.key === question.key ? { ...q, text } : q)));
  saved(ok);
  if (ok) cancelField();
}
// « Supprimer » (décision du 18.12, planche QuestionsEntretienConfirmerOrdinateur) : demandé sur place, à la place de
// la ligne, puis la liste part tout de suite et un toast le dit, sans bandeau « Annuler ».
const InlineConfirm = defineAsyncComponent(() => import("./InlineConfirm.vue"));
const AppToast = defineAsyncComponent(() => import("./AppToast.vue"));
const confirmingQuestion = ref<string | null>(null);
const removingQuestion = ref(false);
const questionError = ref("");
const questionToast = ref("");
async function removeQuestion(question: Question): Promise<void> {
  if (removingQuestion.value) return;
  removingQuestion.value = true;
  questionError.value = "";
  const ok = await props.saveQuestions(prep.value.questions.filter((q) => q.key !== question.key));
  removingQuestion.value = false;
  if (!ok) {
    questionError.value = "Suppression impossible : réessaie dans un instant.";
    return;
  }
  confirmingQuestion.value = null;
  questionToast.value = "Question supprimée";
}
// Pas de « ? » ni de « » » seul en début de ligne : l'espace qui les précède devient insécable.
function tidy(text: string): string {
  return text.replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
}
function questionItems(question: Question): MoreMenuItem[] {
  return [
    {
      label: "Modifier",
      test: `rdv-question-edit-${question.key}`,
      icon: "pencil",
      run: () => {
        adding.value = false;
        editingKey.value = question.key;
        draft.value = question.text;
        void nextTick(() => document.querySelector<HTMLTextAreaElement>("[data-test=question-edit]")?.focus());
      },
    },
    {
      label: "Supprimer",
      test: `rdv-question-delete-${question.key}`,
      icon: "trash",
      danger: true,
      run: () => {
        editingKey.value = null;
        questionError.value = "";
        confirmingQuestion.value = question.key;
      },
    },
  ];
}

// La liste reliée au détail (§14 du 15 novembre) : la hauteur des colonnes (--linked-top) et l'encoche sont
// calculées par LinkedDetail (useLinkedNotch).
const list = ref<HTMLElement | null>(null);
</script>

<template>
  <div
    class="rdv-grid"
    data-test="rdv-desktop"
  >
    <div
      ref="list"
      class="rdv-list linked-list"
      aria-label="Liste des rendez-vous"
      role="region"
    >
      <LinkedPin
        v-if="pinned"
        side="top"
        :title="pinned.title"
        :sub="pinned.name"
        :label="pinned.label"
      >
        <template #logo>
          <CalendarDate
            v-bind="cal(pinned.at)"
            :tone="pinned.tone"
            :size="40"
          />
        </template>
      </LinkedPin>
      <div class="linked-cards">
        <!-- Aucun rendez-vous à venir, mais des rendez-vous passés ou à noter (planche RendezVousOrdinateurAucunAVenir du
             18.12) : « À venir » sans nombre, une ligne sans bouton (« + Ajouter » est déjà dans l’en-tête). -->
        <template v-if="!upcoming.length">
          <h2 class="rdv-list-title">
            À venir
          </h2>
          <div
            class="rdv-item rdv-none"
            data-test="rdv-list-empty"
          >
            <div class="rdv-item-text">
              <b>Aucun rendez-vous à venir</b>
              <span>jobA1 prépare ta feuille la veille.</span>
            </div>
          </div>
        </template>
        <template v-if="upcoming.length">
          <h2 class="rdv-list-title">
            À venir<span>{{ upcoming.length }}</span>
          </h2>
          <button
            v-for="item in upcoming"
            :key="item.key"
            type="button"
            class="rdv-item list-card"
            :aria-current="selected === (item.kind === 'orp' ? 'orp' : item.key) ? 'true' : undefined"
            :data-test="item.kind === 'orp' ? 'rdv-item-orp' : `rdv-item-${item.key}`"
            :aria-label="upcomingLabel(item, item.kind === 'orp' ? (lines.length ? 'Feuille prête' : 'Feuille à compléter') : 'À préparer', now)"
            @click="select(item.kind === 'orp' ? 'orp' : item.key)"
          >
            <CalendarDate
              v-bind="cal(item.at)"
              :tone="item.kind === 'orp' ? 'orp' : 'blue'"
              :size="44"
            />
            <!-- Deux lignes au plus (demande de Kevin du 16.11, planche RendezVous) : le titre et sa pastille, puis
                 « 9 h · dans 3 jours · lieu ». -->
            <span class="rdv-item-text">
              <span class="rdv-item-line">
                <span class="rdv-item-title">{{ item.kind === "orp" ? "Rendez-vous ORP" : item.application.job_title || "Poste non indiqué" }}</span>
                <span
                  v-if="item.kind === 'orp'"
                  :class="['rdv-chip', lines.length ? 'green' : '']"
                >{{ lines.length ? "Feuille prête" : "Feuille à compléter" }}</span>
                <span
                  v-else
                  class="rdv-chip peach"
                >À préparer</span>
              </span>
              <span class="rdv-item-sub rdv-when"><span>{{ upcomingWhen(item, now) }}</span><span v-if="upcomingWhere(item)">&nbsp;· {{ upcomingWhere(item) }}</span></span>
            </span>
            <LinkedArrow v-if="selected === (item.kind === 'orp' ? 'orp' : item.key)" />
          </button>
        </template>
        <template v-if="toNoteRows.length">
          <h2 class="rdv-list-title">
            À noter<span>{{ toNoteRows.length }}</span>
          </h2>
          <button
            v-for="item in toNoteRows"
            :key="item.key"
            type="button"
            class="rdv-item list-card"
            :aria-current="selected === item.key ? 'true' : undefined"
            :data-test="item.kind === 'orp' ? `rdv-to-note-${item.meeting.id}` : `rdv-to-note-${item.key}`"
            @click="select(item.key)"
          >
            <CalendarDate
              v-bind="cal(item.at)"
              tone="orp"
              :size="44"
            />
            <span
              v-if="item.kind === 'orp'"
              class="rdv-item-text"
            >
              <span class="rdv-item-title">{{ pastTitle(item.at, now) }}</span>
              <span class="rdv-item-sub">{{ pastLine(item.meeting) }}</span>
            </span>
            <span
              v-else
              class="rdv-item-text"
            >
              <span class="rdv-item-title">{{ interviewTitle(item.application) }}</span>
              <span class="rdv-item-sub">{{ [companyName(item.application.company), pointWhen(item.at)].filter(Boolean).join(" · ") }}</span>
            </span>
            <LinkedArrow v-if="selected === item.key" />
          </button>
        </template>
        <template v-if="notedRows.length">
          <h2 class="rdv-list-title">
            Passés<span>{{ notedRows.length }}</span>
          </h2>
          <button
            v-for="item in notedRows"
            :key="item.key"
            type="button"
            class="rdv-item list-card"
            :aria-current="selected === item.key ? 'true' : undefined"
            :data-test="item.kind === 'orp' ? `rdv-item-passe-${item.meeting.id}` : `rdv-item-retour-${item.interview.id}`"
            @click="select(item.key)"
          >
            <CalendarDate
              v-bind="cal(item.at)"
              tone="past"
              :size="44"
            />
            <span class="rdv-item-text">
              <span class="rdv-item-title">{{ item.kind === "orp" ? pastTitle(item.at, now) : interviewTitle(item.application) }}</span>
              <span class="rdv-item-sub">{{ item.kind === "orp" ? notedSummary(item.meeting) : pointDone(item.interview) }}</span>
            </span>
            <LinkedArrow v-if="selected === item.key" />
          </button>
        </template>
      </div>
      <LinkedPin
        v-if="pinned"
        side="bottom"
        :title="pinned.title"
        :sub="pinned.name"
        :label="pinned.label"
      >
        <template #logo>
          <CalendarDate
            v-bind="cal(pinned.at)"
            :tone="pinned.tone"
            :size="40"
          />
        </template>
      </LinkedPin>
    </div>

    <LinkedDetail
      v-if="selected || (editing && page.meeting)"
      class="rdv-detail"
      :list="list"
      data-test="rdv-detail"
    >
      <!-- Le rendez-vous ORP prévu, refait d'après la planche RendezVousOrdinateurOuvert (§72, 18.11) : la tuile date, le
           titre, « Voir la feuille » (le seul, §72b) ; « Où tu en es » ; « Tes questions au conseiller » (⋯ par question) ; « La feuille ».
           Gardés de main (absents de la planche) : le ⋯ du rendez-vous (Modifier, Supprimer) et « Convenu la dernière fois ». -->
      <article
        v-if="selected === 'orp' && nextOrp?.kind === 'orp' && !editing"
        aria-labelledby="rdv-detail-title"
        class="rdv-open"
        data-test="rdv-detail-orp"
      >
        <div class="rdv-open-head">
          <CalendarDate
            v-bind="cal(nextOrp.at)"
            tone="orp"
            :size="56"
          />
          <div class="rdv-open-head-text">
            <h2 id="rdv-detail-title">
              Rendez-vous ORP
            </h2>
            <p data-test="rdv-open-when">
              {{ [`${dateText(nextOrp.at)}, ${timeOfDay(nextOrp.at)}`, nextOrp.meeting.place, inDays(nextOrp.at, now).replace(/ /g, "\u00a0")].filter(Boolean).join(" · ") }}
            </p>
          </div>
          <button
            type="button"
            class="primary rdv-open-sheet"
            data-test="rdv-sheet"
            @click="emit('sheet')"
          >
            Voir la feuille
          </button>
          <MoreMenu
            v-if="meetingItems.length"
            :items="meetingItems"
            label="Plus d’actions sur le rendez-vous ORP"
            test-id="rdv-more"
          />
        </div>
        <InlineConfirm
          v-if="meetingConfirm"
          block
          class="rdv-open-confirm"
          :message="meetingConfirm.message"
          :detail="meetingConfirm.detail"
          :busy="meetingConfirm.busy"
          @confirm="emit('remove-meeting')"
          @cancel="emit('keep-meeting')"
        />
        <section
          v-if="lines.length"
          aria-labelledby="rdv-brings"
        >
          <h3
            id="rdv-brings"
            class="rdv-open-title"
          >
            Où tu en es
          </h3>
          <ul
            class="rdv-open-card"
            data-test="rdv-open-lines"
          >
            <li
              v-for="line in lines"
              :key="line.label"
              class="rdv-open-line"
            >
              <span class="rdv-open-key">{{ line.label }}</span>
              <span class="rdv-open-value">{{ line.text }}</span>
            </li>
          </ul>
        </section>
        <section
          aria-labelledby="rdv-questions"
          data-test="rdv-questions"
        >
          <h3
            id="rdv-questions"
            class="rdv-open-title"
          >
            Tes questions au conseiller · {{ checkedCount(checked) }}
          </h3>
          <ul class="rdv-open-card">
            <li
              v-for="question in shownQuestions"
              :key="question.key"
              class="rdv-open-question"
            >
              <form
                v-if="editingKey === question.key"
                class="rdv-open-field"
                @submit.prevent="saveEdit(question)"
              >
                <span
                  class="rdv-open-box"
                  :class="{ on: question.checked }"
                  aria-hidden="true"
                />
                <div>
                  <textarea
                    v-model="draft"
                    rows="2"
                    maxlength="300"
                    aria-label="Modifier la question"
                    data-test="question-edit"
                    @keydown.enter.exact.prevent="saveEdit(question)"
                    @keydown.esc.prevent.stop="cancelField"
                  />
                  <p class="rdv-open-actions">
                    <button
                      type="button"
                      class="link"
                      data-test="question-cancel"
                      @click="cancelField"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      class="primary"
                      data-test="question-save"
                    >
                      Enregistrer
                    </button>
                  </p>
                </div>
              </form>
              <template v-else-if="confirmingQuestion === question.key">
                <InlineConfirm
                  class="rdv-open-question-confirm"
                  :message="`Supprimer la question « ${question.text} » ?`"
                  :busy="removingQuestion"
                  @confirm="removeQuestion(question)"
                  @cancel="confirmingQuestion = null; questionError = ''"
                />
                <p
                  v-if="questionError"
                  class="field-error"
                  role="alert"
                  data-test="question-remove-error"
                >
                  {{ questionError }}
                </p>
              </template>
              <template v-else>
                <button
                  type="button"
                  role="checkbox"
                  class="rdv-open-check"
                  :aria-checked="question.checked ? 'true' : 'false'"
                  :data-test="`rdv-question-${question.key}`"
                  @click="emit('toggle', question, !question.checked)"
                >
                  <span
                    class="rdv-open-box"
                    :class="{ on: question.checked }"
                    aria-hidden="true"
                  ><AppIcon
                    v-if="question.checked"
                    name="done"
                  /></span>
                  <span class="rdv-open-question-text">{{ tidy(question.text) }}</span>
                </button>
                <MoreMenu
                  :items="questionItems(question)"
                  :inline="false"
                  label="Actions sur la question"
                  :test-id="`rdv-question-more-${question.key}`"
                />
              </template>
            </li>
            <li
              v-if="adding"
              class="rdv-open-question"
            >
              <form
                class="rdv-open-field"
                @submit.prevent="addQuestion"
              >
                <span
                  class="rdv-open-box"
                  aria-hidden="true"
                />
                <div>
                  <textarea
                    ref="newField"
                    v-model="custom"
                    rows="2"
                    maxlength="300"
                    placeholder="Ta question"
                    aria-label="Nouvelle question"
                    data-test="question-new"
                    @keydown.enter.exact.prevent="addQuestion"
                    @keydown.esc.prevent.stop="cancelField"
                  />
                  <p class="rdv-open-actions">
                    <button
                      type="button"
                      class="link"
                      data-test="question-cancel"
                      @click="cancelField"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      class="primary"
                      data-test="question-add"
                    >
                      Ajouter
                    </button>
                  </p>
                </div>
              </form>
            </li>
            <li
              v-show="!adding && !editingKey"
              class="rdv-open-add-row"
            >
              <button
                type="button"
                class="rdv-open-add"
                data-test="rdv-question-open"
                @click="openField"
              >
                + Ajouter une question
              </button>
              <span
                class="rdv-open-saved"
                role="status"
                data-test="rdv-question-saved"
              >{{ savedNote }}</span>
            </li>
          </ul>
        </section>
        <section aria-labelledby="rdv-sheet-title">
          <h3
            id="rdv-sheet-title"
            class="rdv-open-title"
          >
            La feuille
          </h3>
          <ul class="rdv-open-card">
            <li>
              <button
                type="button"
                class="rdv-open-link"
                data-test="rdv-name"
                @click="emit('name')"
              >
                <span><b>Ton nom sur la feuille</b><span
                  v-if="nameLine"
                  class="rdv-open-sub"
                  data-test="rdv-name-line"
                >{{ nameLine }}</span></span><AppIcon name="chevron" />
              </button>
            </li>
            <li>
              <a
                class="rdv-open-link"
                :href="sheetLink"
                download
                data-test="rdv-pdf"
              ><span><b>Imprimer ou télécharger en PDF</b></span><AppIcon name="chevron" /></a>
            </li>
          </ul>
        </section>
        <section
          v-if="lastNoted"
          aria-labelledby="rdv-last"
        >
          <h3
            id="rdv-last"
            class="rdv-open-title"
          >
            Convenu la dernière fois
          </h3>
          <p
            class="rdv-open-card rdv-open-line rdv-open-value"
            data-test="rdv-last-agreed"
          >
            {{ lastAgreed(lastNoted, now) }}
          </p>
        </section>
      </article>

      <!-- Un entretien d'embauche : où, quand, et la préparation. -->
      <article
        v-else-if="selectedInterview"
        aria-labelledby="rdv-detail-title"
        class="rdv-detail-body"
        data-test="rdv-detail-interview"
      >
        <div class="rdv-detail-head rdv-card">
          <CalendarDate
            v-bind="cal(selectedInterview.at)"
            :size="56"
          />
          <div>
            <span class="rdv-detail-kicker">Entretien d’embauche · {{ countdown(selectedInterview.at, now).toLowerCase() }}</span>
            <h1 id="rdv-detail-title">
              {{ selectedInterview.application.job_title || "Poste non indiqué" }}
            </h1>
            <p>{{ [companyName(selectedInterview.application.company), `${dateText(selectedInterview.at)}, ${timeOfDay(selectedInterview.at)}`].filter(Boolean).join(" · ") }}</p>
            <p
              v-if="interviewFormat(selectedInterview.application) || interviewPlace(selectedInterview.application)"
              data-test="rdv-interview-where"
            >
              {{ [interviewFormat(selectedInterview.application), interviewPlace(selectedInterview.application)].filter(Boolean).join(" · ") }}
            </p>
          </div>
        </div>
        <div class="rdv-detail-actions rdv-card">
          <button
            type="button"
            class="primary"
            data-test="rdv-prepare"
            @click="emit('prepare', selectedInterview.application)"
          >
            Préparer l’entretien
          </button>
        </div>
      </article>

      <!-- Un rendez-vous ORP passé, à noter ou noté (lot 14) : l'en-tête, puis ce qui a été convenu en deux colonnes. -->
      <article
        v-else-if="selectedPast"
        aria-labelledby="rdv-detail-title"
        class="rdv-detail-body rdv-detail-past"
        data-test="rdv-detail-past"
      >
        <div class="rdv-detail-head rdv-card">
          <CalendarDate
            v-bind="cal(selectedPast.starts_at)"
            :tone="selectedPast.outcome_at ? 'past' : 'orp'"
            :size="56"
          />
          <div>
            <h2 id="rdv-detail-title">
              {{ pastTitle(selectedPast.starts_at, now) }}
            </h2>
            <p>{{ pastLine(selectedPast) }}</p>
          </div>
        </div>
        <OrpOutcomeInline
          :key="selectedPast.id"
          class="rdv-card"
          :meeting="selectedPast"
          :target="page.target"
          :next="nextOrp?.kind === 'orp' ? page.meeting : null"
          @saved="emit('saved', $event)"
          @add="emit('add', 'orp')"
        />
      </article>

      <!-- Ajouter un entretien à une candidature (planche AjouterEntretienOrdinateur, §72p). -->
      <AjouterEntretienPanel
        v-else-if="addingFor"
        :key="`ajouter-${addingFor.id}`"
        :application="addingFor"
        @added="interviewAdded(addingFor)"
      />

      <!-- Faire le point sur un entretien passé, ou rouvrir un retour fait (planche FairePointOrdinateur, §72m). -->
      <FairePointPanel
        v-else-if="selectedPoint"
        :key="selectedPoint.key"
        :source="selectedPoint.source"
        :done="selectedPoint.done"
        :with-time="selectedPoint.withTime"
        @saved="pointSaved"
      />

      <!-- Modifier le rendez-vous prévu. -->
      <OrpMeetingForm
        v-else-if="editing && page.meeting"
        :meeting="page.meeting"
        inline
        @saved="emit('saved', $event)"
        @cancel="emit('cancel')"
      />
    </LinkedDetail>
    <LinkedDetail
      v-else-if="keys.length"
      class="rdv-detail"
      :list="list"
    >
      <EmptyState
        class="choose-detail"
        data-test="choose-detail"
        scene="choisis-rendez-vous"
        title="Choisis un rendez-vous"
        :width="340"
        :desktop-width="340"
      />
    </LinkedDetail>
    <AppToast
      v-if="questionToast"
      :message="questionToast"
      @close="questionToast = ''"
    />
  </div>
</template>

<style>
/* Valeurs de la planche CandidaturesOrdinateurB, onglet Rendez-vous (maquette du 15 novembre, §14) : la même liaison
   qu'Offres et Envoyées (LinkedDetail, liste de 504 px, rail et pointe du §18). Cartes de 80 au minimum, marges 14/16, deux lignes au plus (§39 du 16.11), contour de 1,5
   (--card-line), coins de 18, écart 10 ; la carte choisie en 16 avec un contour de 2. Titres de groupe à 14/4/8. Le
   détail : une carte en-tête (24/28/24/32, coins de 24) puis chaque bloc en carte (marge de 32), 16 px entre elles. */
.rdv-grid {
  --rdv-2: 2px; --rdv-3: 3px; --rdv-14: 14px; --rdv-17: 17px; --rdv-18: 18px; --rdv-21: 21px; --rdv-24: 24px; --rdv-28: 28px; --rdv-30: 30px;
  --rdv-15: 15px; --rdv-lh-text: 1.45;
  display: flex; align-items: stretch; gap: 0; height: calc(100dvh - var(--linked-top, 0px)); min-height: 20rem; box-sizing: border-box; padding-top: var(--space-1);
}
.rdv-list.linked-list > .linked-cards { display: flex; flex-direction: column; }
/* Carte épinglée : l'icône calendrier de la liste, à 40 px, à la place du logo. */
.linked-pin-card > .calendar-date { flex: none; }
/* Un titre de groupe est plus près de ses cartes que du groupe d'avant (audit des espacements du 17.12, n° 11) : 24 px
   au-dessus quand une carte le précède, 12 px dessous (4 px ici et la marge de 8 px de la carte). */
.rdv-list-title { display: flex; align-items: baseline; gap: var(--space-2); margin: 0; padding: var(--rdv-14) var(--space-1) var(--space-1); font-size: var(--font-body); font-weight: var(--weight-bold); }
.rdv-item + .rdv-list-title { padding-top: var(--space-6); }
.rdv-list-title span { font-size: var(--label-caps); font-weight: var(--weight-semibold); color: var(--text-secondary); }
.rdv-item + .rdv-item { margin-top: calc(var(--space-2) + var(--rdv-2)); }
.rdv-item {
  flex: none; display: flex; align-items: center; gap: var(--space-2) var(--rdv-14); box-sizing: border-box; min-height: 80px; padding: var(--rdv-14) var(--space-4);
  background: var(--surface); border: 1.5px solid var(--card-line); border-radius: var(--rdv-18); color: var(--text); font: inherit; text-align: left;
}
button.rdv-item { cursor: pointer; }
button.rdv-item:hover { border-color: var(--field-border); }
.rdv-item[aria-current="true"], button.rdv-item[aria-current="true"]:hover { max-width: none; border-color: var(--primary-graphic); }
.rdv-item-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--rdv-3); }
.rdv-item-line { display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
.rdv-item-title, .rdv-item-sub { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.rdv-item-title { font-size: var(--font-body); line-height: var(--rdv-21); font-weight: var(--weight-bold); }
.rdv-item-sub { font-size: var(--font-small); color: var(--text-secondary); }
/* L'heure et le délai ne sont jamais coupés ; seul ce qui suit l'est (§39, Kevin 16.11). */
.rdv-when { display: flex; }
.rdv-when > * + * { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.rdv-chip {
  flex: none; padding: var(--rdv-2) var(--space-2); border-radius: var(--radius-pill); white-space: nowrap; font-size: var(--font-caption);
  font-weight: var(--weight-bold); background: color-mix(in srgb, var(--surface-muted) 70%, var(--surface)); color: var(--text-tertiary);
}
.rdv-chip.green { background: var(--success-soft); color: var(--success); }
.rdv-chip.peach { background: var(--peach-soft); color: var(--peach-text); }
/* « Aucun rendez-vous à venir » (RendezVousOrdinateurAucunAVenir, 18.12) : une carte de la liste, sans action ; titre 16/20
   700, phrase 14/20 --text-secondary, 4 px entre eux. */
.rdv-none { gap: var(--space-1); }
.rdv-none .rdv-item-text { gap: var(--space-1); }
.rdv-none b { font-size: var(--font-body); line-height: var(--space-5); }
.rdv-none span { font-size: var(--font-small); line-height: var(--space-5); color: var(--text-secondary); }
.rdv-none + .rdv-list-title { padding-top: var(--space-6); }
.rdv-detail-body { flex: none; display: flex; flex-direction: column; gap: var(--space-4); }
.rdv-card { box-sizing: border-box; padding: var(--space-6) var(--space-8); background: var(--surface); border: 1px solid var(--line); border-radius: var(--rdv-24); }
.rdv-detail-head.rdv-card { flex: none; display: flex; align-items: flex-start; gap: var(--space-4); margin-top: var(--space-6); padding: var(--space-6) var(--rdv-28) var(--space-6) var(--space-8); }
.rdv-detail-head > div:not(.more-menu) { flex: 1; min-width: 0; }
.rdv-detail-head .more-button { min-width: var(--target-min); min-height: var(--target-min); }
.rdv-detail-kicker { display: block; margin-bottom: var(--space-1); font-size: var(--font-small); font-weight: var(--weight-bold); color: var(--text-secondary); }
.rdv-detail-head :is(h1, h2) { margin: 0; font-size: var(--rdv-24); line-height: var(--rdv-30); font-weight: var(--weight-heavy); color: var(--text); }
.rdv-detail-head p { margin: var(--space-1) 0 0; font-size: var(--font-label); color: var(--text-secondary); overflow-wrap: anywhere; }
.rdv-detail-actions { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
.rdv-detail-actions :is(button, a) { min-height: var(--btn-secondary); padding: 0 var(--space-5); border-radius: var(--radius-pill); font-size: var(--font-body); font-weight: var(--weight-bold); }
/* Le rendez-vous ORP ouvert : valeurs du HTML de la planche RendezVousOrdinateurOuvert (§72, 18.11). Contenu de 680 au
   plus (8 px après le début de la zone), 24 entre les blocs ; en tête, la tuile date de 56, le titre 24/30/800, la ligne
   15 grise, « Voir la feuille » plein de 44 ; titres de bloc 18/24/800 à 4 px du bord ; cartes blanches au trait 1,5
   (--card-line), coins de 18 ; lignes 12/18, libellé 13 gris sur une valeur 16/22 ; questions de 56 avec une case de 24
   (coins de 6) et un ⋯ de 44 ; « + Ajouter une question » 15/700 sur 52 ; lignes de « La feuille » de 60, 16/700. Le
   champ d'ajout (planche PreparerRendezVousQuestion) : trait 2 bleu, coins de 14, aide 13 grise, « Enregistré » vert. */
.rdv-open {
  --ro-2: 2px; --ro-6: 6px; --ro-10: 10px; --ro-14: 14px; --ro-15: 15px; --ro-18: 18px; --ro-22: 22px; --ro-24: 24px; --ro-30: 30px;
  --ro-52: 52px; --ro-56: 56px; --ro-60: 60px; --ro-680: 680px;
  flex: none; display: flex; flex-direction: column; gap: var(--space-6); max-width: var(--ro-680); padding: var(--space-6) var(--space-6) var(--space-12) var(--space-2);
}
.rdv-open-head { display: flex; align-items: center; gap: var(--space-4); }
.rdv-open-head-text { flex: 1; min-width: 0; }
.rdv-open-head h2 { margin: 0; font-size: var(--ro-24); line-height: var(--ro-30); font-weight: var(--weight-heavy); color: var(--text); }
.rdv-open-head p { margin: var(--ro-2) 0 0; font-size: var(--ro-15); color: var(--text-secondary); overflow-wrap: anywhere; }
.rdv-open-head .rdv-open-sheet { flex: none; min-height: var(--target-min); height: var(--target-min); padding: 0 var(--space-5); border-radius: var(--ro-22); font-size: var(--ro-15); font-weight: var(--weight-bold); }
.rdv-open-head .more-button { min-width: var(--target-min); min-height: var(--target-min); }
.rdv-open-title { margin: 0 0 var(--ro-10) var(--space-1); font-size: var(--font-title); line-height: var(--ro-24); font-weight: var(--weight-heavy); color: var(--text); }
.rdv-open-card { margin: 0; padding: 0; list-style: none; background: var(--surface); border: 1.5px solid var(--card-line); border-radius: var(--ro-18); overflow: hidden; }
.rdv-open-card > li + li { border-top: 1px solid var(--line); }
.rdv-open-line { display: flex; flex-direction: column; gap: var(--ro-2); padding: var(--space-3) var(--ro-18); }
.rdv-open-key { font-size: var(--label-caps); color: var(--text-secondary); }
.rdv-open-value { font-size: var(--font-body); line-height: var(--ro-22); color: var(--text); overflow-wrap: anywhere; }
.rdv-open-question { display: flex; align-items: center; }
.rdv-open .rdv-open-check { flex: 1; min-width: 0; display: flex; align-items: center; gap: var(--ro-14); min-height: var(--ro-56); padding: var(--ro-10) 0 var(--ro-10) var(--ro-18); border: 0; border-radius: 0; background: transparent; box-shadow: none; color: var(--text); font: inherit; font-size: var(--font-body); font-weight: var(--weight-regular); line-height: var(--ro-22); text-align: left; cursor: pointer; }
.rdv-open-question-text { flex: 1; min-width: 0; white-space: normal; overflow-wrap: anywhere; }
.rdv-open-box { flex: none; display: flex; align-items: center; justify-content: center; box-sizing: border-box; width: var(--ro-24); height: var(--ro-24); border-radius: var(--ro-6); border: var(--ro-2) solid var(--field-border); color: var(--surface); }
.rdv-open-box.on { border: 0; background: var(--primary-graphic); }
.rdv-open-box .icon { width: var(--space-4); height: var(--space-4); stroke-width: 3; }
.rdv-open-question > .more-menu { flex: none; margin-right: var(--space-2); }
.rdv-open-question .more-button { width: var(--target-min); height: var(--target-min); color: var(--text-secondary); }
.rdv-open-field { flex: 1; display: flex; align-items: flex-start; gap: var(--ro-14); padding: var(--space-3) var(--ro-18); }
.rdv-open-field > .rdv-open-box { margin-top: var(--ro-14); }
.rdv-open-field > div { flex: 1; min-width: 0; }
.rdv-open .rdv-open-field textarea { display: block; box-sizing: border-box; width: 100%; min-height: var(--ro-52); padding: var(--space-3) var(--ro-14); border: var(--ro-2) solid var(--primary-graphic); border-radius: var(--ro-14); background: var(--surface); color: var(--text); font: inherit; font-size: var(--font-body); line-height: var(--ro-22); resize: none; outline: 0; }
.rdv-open-actions { display: flex; justify-content: flex-end; align-items: center; gap: var(--space-2); margin: var(--space-2) 0 0; }
.rdv-open .rdv-open-actions button { min-height: var(--target-min); height: var(--target-min); padding: 0 var(--space-4); border-radius: var(--ro-22); font-size: var(--ro-15); font-weight: var(--weight-bold); }
.rdv-open-add-row { display: flex; min-height: var(--ro-52); box-sizing: border-box; align-items: center; justify-content: space-between; gap: var(--space-2); padding-right: var(--ro-18); }
.rdv-open .rdv-open-add { display: flex; align-items: center; min-height: var(--ro-52); padding: 0 var(--ro-18); border: 0; border-radius: 0; background: transparent; box-shadow: none; color: var(--primary-text); font-size: var(--ro-15); font-weight: var(--weight-bold); cursor: pointer; }
.rdv-open-saved { font-size: var(--label-caps); font-weight: var(--weight-bold); color: var(--success); }
.rdv-open .rdv-open-link { display: flex; align-items: center; gap: var(--space-3); box-sizing: border-box; width: 100%; min-height: var(--ro-60); padding: var(--ro-10) var(--ro-18); border: 0; border-radius: 0; background: transparent; box-shadow: none; color: var(--text); font: inherit; text-align: left; text-decoration: none; cursor: pointer; }
.rdv-open-link > span { flex: 1; min-width: 0; }
.rdv-open-link b { display: block; font-size: var(--font-body); font-weight: var(--weight-bold); }
.rdv-open-sub { display: block; margin-top: var(--ro-2); font-size: var(--font-small); color: var(--text-secondary); }
.rdv-open-link > .icon { flex: none; width: var(--space-5); height: var(--space-5); color: var(--text-secondary); }
/* « Ce qui a été convenu » : la carte de contenu (4/32/0), sans le trait qui l'ouvrait ; « Enregistrer » collé en bas. */
.outcome-inline.rdv-card { flex: none; margin: 0; padding: var(--space-1) var(--space-8) 0; border: 1px solid var(--line); }
.outcome-inline.rdv-card > .detail-overline { padding-top: var(--space-6); }
.outcome-inline.rdv-card .outcome-inline-actions { border-bottom-left-radius: var(--rdv-24); border-bottom-right-radius: var(--rdv-24); }
.rdv-detail .rdv-form { max-width: 560px; margin-top: var(--space-6); }
</style>
