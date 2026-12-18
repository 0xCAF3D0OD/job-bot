<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import { api, type Application } from "../api/client";
import type { components } from "../api/schema";
import AppIcon from "../components/AppIcon.vue";
import AppToast from "../components/AppToast.vue";
import BusyButton from "../components/BusyButton.vue";
import EmptyState from "../components/EmptyState.vue";
import FaceState from "../components/FaceState.vue";
import FormField from "../components/FormField.vue";
import CopyButton from "../components/CopyButton.vue";
import DisclosureRow from "../components/DisclosureRow.vue";
import IconButton from "../components/IconButton.vue";
import LoadingBlocks, { type LoadingRow } from "../components/LoadingBlocks.vue";
import { usePageReady } from "../composables/usePageTransition";
import { onReturn, useHere } from "../composables/useReturn";
import MoreMenu, { type MoreMenuItem } from "../components/MoreMenu.vue";
import OrpMeetingEmpty from "../components/OrpMeetingEmpty.vue";
import NewMeetingSheet from "../components/NewMeetingSheet.vue";
import OrpMeetingForm from "../components/OrpMeetingForm.vue";
import OrpOutcomeSheet from "../components/OrpOutcomeSheet.vue";
import RendezVousDesktop from "../components/RendezVousDesktop.vue";
import HoverNote from "../components/HoverNote.vue";
import { dateInSentence, meetingDate } from "../lib/dates/dates";
import { formatMonth, plural } from "../lib/format/format";
import { usePlan } from "../composables/usePlan";
import SavedStatus from "../components/SavedStatus.vue";
import FieldSaveStatus from "../components/FieldSaveStatus.vue";
import { useSheetIdentity } from "../sheetIdentity";
// Ouverte à la demande (« Préparer l’entretien ») : chargée à ce moment-là, ce qui compense le poids des onglets
// gardés (Kevin, 30.11.2026).
const InterviewPreparation = defineAsyncComponent(() => import("../components/InterviewPreparation.vue"));
import RendezVousPhone from "../components/orp/RendezVousPhone.vue";
import OfferSearch from "../components/OfferSearch.vue";
import { appointmentMatches, interviewsToNote, meetingMatches, meetingsToNote, notedMeetings, searchWords, upcomingAppointments } from "../lib/orp/rendezVous";
import { usePhone } from "../composables/usePhone";
// La confirmation de suppression (paquet du 18.12), chargée seulement quand elle s'ouvre : poids des Rendez-vous.
const InlineConfirm = defineAsyncComponent(() => import("../components/InlineConfirm.vue"));

// Une case enregistrée tout de suite : « Enregistré », annoncé (WCAG 4.1.3).
const savedAt = ref(0);

const { aiNote } = usePlan();

// Le rendez-vous ORP (docs/83) : la feuille pour le conseiller, tirée de tes données, sans IA.
// Rien n'est envoyé à l'ORP : tu la télécharges, l'imprimes ou la lis toi-même.
type Page = components["schemas"]["MeetingPage"];
type Question = components["schemas"]["QuestionIO"];
type Meeting = components["schemas"]["MeetingOut"];

const page = ref<Page | null>(null);
usePageReady("orp-meeting", () => !!page.value);
const failed = ref(false);
const editing = ref(false);
const custom = ref("");
// « Ton nom sur la feuille » (§70, Kevin 18.11) : gardé dans le compte, enregistré quand on quitte la case (la page
// FeuilleNom sur téléphone ; ici, la case de la carte « La feuille », avec le même retour).
const identity = useSheetIdentity();
const name = computed({
  get: () => identity.values.name,
  set: (value: string) => {
    identity.values.name = value;
    identity.edit("name");
  },
});
const message = ref("");
// Le rendez-vous dont on note ce qui a été convenu (0.67.2).
const noting = ref<number | null>(null);
const writing = ref(false);
const writeMessage = ref("");

const meeting = computed(() => page.value?.meeting ?? null);
const prep = computed(() => page.value?.preparation ?? null);
// Ce qui reste à faire seulement (docs/131 §B.9) : le fait n'aide plus à décider.
function monthTitle(month: string): string {
  const name = formatMonth(month);
  return name.charAt(0).toUpperCase() + name.slice(1);
}
const pendingObligations = computed(() => (prep.value?.obligations ?? []).filter((o) => !o.done));
// Aucune candidature encore (docs/128 §3) : la feuille et le mois attendent.
const noApplications = computed(() => prep.value?.has_applications === false);
const started = computed(() => !!meeting.value && new Date(meeting.value.starts_at) <= new Date());

// Une obligation dont l'échéance est passée (décision du 25/10) : elle rejoint la conclusion.
function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
// Sans candidature encore, pas d'alerte : les preuves d'un mois vide ne sont pas en retard.
const lateObligations = computed(() =>
  noApplications.value ? [] : pendingObligations.value.filter((o) => !!o.due && o.due < todayIso()),
);
function lateLine(text: string): string {
  const line = text.replace(" : ", ", ");
  return ` En retard : ${line.charAt(0).toLowerCase()}${line.slice(1)}`;
}
// La conclusion en haut (règles §3.2, 1.6.23) : la date, l'heure en accent, le lieu ; puis ce qui
// est en retard, en orange (ce qui demande d'agir, §4).
type Part = { text: string; strong?: boolean; late?: boolean };
const conclusion = computed<Part[]>(() => {
  const parts: Part[] = [];
  const m = meeting.value;
  if (m && !editing.value) {
    parts.push(
      { text: started.value ? "Rendez-vous du " : "Prochain rendez-vous " },
      // « à » et l'heure ne se séparent pas (espace insécable, 1.6.30).
      { text: meetingDate(m.starts_at).replace(" à ", " à\u00a0"), strong: true },
      { text: `${m.place ? `, ${m.place}` : ""}.` },
    );
  }
  for (const o of lateObligations.value) parts.push({ text: parts.length ? lateLine(o.text) : lateLine(o.text).trimStart(), late: true });
  return parts;
});
// Le résumé de chaque ligne du mois (règles §3.4).
const monthValue = computed(() => {
  const last = prep.value?.months?.at(-1);
  if (!last) return "";
  return last.target ? `${last.count} candidatures sur ${last.target}` : plural(last.count, "candidature", "candidatures");
});
// La phrase visible replié, comme dans le Bilan (règles §3) : sans point final.
const blockersLine = computed(() => {
  const first = prep.value?.blockers[0];
  const works = prep.value?.works ?? "";
  const line = first ?? (works ? `Ce qui marche : ${works.charAt(0).toLowerCase()}${works.slice(1)}` : "");
  return line.replace(/\.$/, "");
});
const dutiesValue = computed(() => {
  const late = lateObligations.value.length;
  const rest = pendingObligations.value.length - late;
  const parts = [late ? `${late} en retard` : "", rest ? plural(rest, "échéance", "échéances") : ""].filter(Boolean);
  return parts.join(", ");
});

// Un rendez-vous (dates.ts) : « jeudi 29 octobre à 9 h 30 ».
function dayText(iso: string): string {
  return meetingDate(iso);
}

// Ce qui a été convenu, en lignes courtes : pour le prochain rendez-vous et le carnet.
function agreed(item: Meeting): { label: string; text: string }[] {
  const lines: { label: string; text: string }[] = [];
  if (item.agreed_target) lines.push({ label: "Objectif", text: `${item.agreed_target} candidatures par mois` });
  if (item.measures.length) lines.push({ label: "Mesures", text: item.measures.map((m) => m.text).join(", ") });
  if (item.assignments) lines.push({ label: "Assignations", text: item.assignments });
  if (item.next_starts_at) lines.push({ label: "Rendez-vous suivant", text: dayText(item.next_starts_at) });
  if (item.note) lines.push({ label: "Note", text: item.note });
  return lines;
}

// Le rendez-vous ouvert dans la feuille « Ce qui a été convenu » (maquette du 7.11).
const notingMeeting = computed<Meeting | null>(() => {
  const id = noting.value;
  if (id === null || !page.value) return null;
  return [page.value.meeting, ...page.value.past].find((m) => m?.id === id) ?? null;
});
function outcomeSaved(data: Page): void {
  page.value = data;
  noting.value = null;
}

async function writeSheet(): Promise<void> {
  writing.value = true;
  writeMessage.value = "";
  try {
    const { data, error } = await api.POST("/api/orp-meeting/redaction");
    if (data) page.value = data;
    else writeMessage.value = (error as { detail?: string } | undefined)?.detail ?? "Impossible de rédiger pour l’instant.";
  } finally {
    writing.value = false;
  }
}

const sheetLink = computed(() => {
  const who = name.value.trim();
  return `/api/orp-meeting/feuille.pdf${who ? `?name=${encodeURIComponent(who)}` : ""}`;
});

function startEditing(): void {
  editing.value = true;
}

async function load(): Promise<void> {
  const { data } = await api.GET("/api/orp-meeting");
  if (data) page.value = data;
  else failed.value = true;
}

function meetingSaved(data: Page): void {
  page.value = data;
  editing.value = false;
}
// « Nouveau rendez-vous » (PR 41) : un seul panneau pour une entreprise ou l'ORP.
const adding = ref(false);
const addingKind = ref<"orp" | undefined>(undefined);
function openAdd(kind?: "orp"): void {
  addingKind.value = kind;
  adding.value = true;
  if (!applications.value.length) void loadApplications();
}
// Après l'ajout, un message de statut l'annonce (défaut du 13 novembre : rien ne disait que c'était enregistré).
const added = ref("");
function announce(at: string | null | undefined): void {
  added.value = at ? `Rendez-vous ajouté : ${meetingDate(at)}.` : "Rendez-vous ajouté.";
}
// Sélectionner le rendez-vous ajouté. Le panneau, en se fermant, revient d'un cran dans l'historique (il y avait posé
// une entrée pour le bouton « retour ») : changer l'adresse avant ce retour était annulé par lui, et la sélection
// restait sur l'ancienne fiche (?rdv=passe-2, défaut du 13 novembre). On attend donc la fin de ce retour.
async function selectAdded(key: string): Promise<void> {
  if (!wideView.value) return;
  await nextTick();
  await new Promise<void>((resolve) => {
    const done = (): void => {
      globalThis.removeEventListener?.("popstate", done);
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, 300);
    globalThis.addEventListener?.("popstate", done);
  });
  await router.replace({ query: { ...route?.query, rdv: key } });
}
function orpAdded(data: Page): void {
  adding.value = false;
  meetingSaved(data);
  announce(data.meeting?.starts_at);
  void selectAdded("orp");
}
async function interviewAdded(application: Application): Promise<void> {
  adding.value = false;
  await loadApplications();
  announce(application.interview_at);
  void selectAdded(`entretien-${application.id}`);
}

// « Supprimer » le rendez-vous (paquet « confirmations » du 18.12, planches RendezVousOrpConfirmer) : une
// confirmation à la place de la carte (téléphone) ou sous l'en-tête (ordinateur), puis un toast de 5 s, sans « Annuler ».
const confirmingMeeting = ref(false);
const removingMeeting = ref(false);
const meetingConfirm = computed(() =>
  confirmingMeeting.value && meeting.value
    ? {
        message: `Supprimer le rendez-vous ORP ${dateInSentence(meeting.value.starts_at).replace(/^le /, "du ")} ?`,
        detail: "Tes questions et tes notes de préparation sont effacées aussi.",
        busy: removingMeeting.value,
      }
    : null,
);
async function removeMeeting(): Promise<void> {
  if (removingMeeting.value) return;
  removingMeeting.value = true;
  message.value = "";
  try {
    const { data } = await api.DELETE("/api/orp-meeting");
    if (!data) {
      message.value = "Suppression impossible : réessaie dans un instant.";
      return;
    }
    confirmingMeeting.value = false;
    page.value = data;
    added.value = "Rendez-vous ORP supprimé";
  } catch {
    message.value = "Suppression impossible : réessaie dans un instant.";
  } finally {
    removingMeeting.value = false;
  }
}

// Vrai si le serveur a gardé la liste (le panneau de l'ordinateur annonce alors « Enregistré »).
async function saveQuestions(questions: Question[]): Promise<boolean> {
  const { data, error } = await api.PUT("/api/orp-meeting/questions", { body: { questions } });
  if (data) {
    page.value = data;
    message.value = "";
    savedAt.value = Date.now();
    return true;
  }
  message.value = (error as { detail?: string } | undefined)?.detail ?? "Impossible d’enregistrer pour l’instant.";
  return false;
}

function toggle(question: Question, checked: boolean): void {
  if (!prep.value) return;
  void saveQuestions(prep.value.questions.map((q) => (q.key === question.key ? { ...q, checked } : q)));
}

function addQuestion(text = custom.value.trim()): void {
  if (!text || !prep.value) return;
  void saveQuestions([...prep.value.questions, { key: `custom:${Date.now()}`, text, checked: true }]);
  custom.value = "";
}

// Le « ⋯ » de la carte ORP sur téléphone : les mêmes actions, nommées comme dans la maquette.
const phoneMeetingItems = computed<MoreMenuItem[]>(() => [
  { label: "Modifier le rendez-vous", test: "rdv-edit", run: startEditing, icon: "pencil" },
  { label: "Supprimer", test: "rdv-delete", icon: "trash", run: () => (confirmingMeeting.value = true) },
]);
const meetingItems = computed<MoreMenuItem[]>(() => [
  { label: "Modifier", test: "meeting-edit", run: startEditing, icon: "pencil" },
  { label: "Supprimer", test: "meeting-delete", icon: "trash", run: () => (confirmingMeeting.value = true) },
]);

// Sur téléphone (maquettes RendezVous et RendezVousSombre, 6.11.2026) : « À venir » (ORP et entretiens d'embauche,
// par date), puis « Derniers rendez-vous ORP ». « Voir ma feuille » ouvre la page actuelle (?feuille), le carnet
// ouvert avec ?feuille=carnet. Sans candidature, l'écran reste celui d'avant. Dès 1 024 px, RendezVousDesktop.
const route = useRoute();
const router = useRouter();
// « + Ajouter » de l'en-tête (maquette du 14 novembre, §6) : ?ajouter=1 ouvre le panneau, puis l'adresse est nettoyée
// avant l'ouverture (le panneau pose sa propre entrée d'historique).
watch(
  () => route?.query.ajouter,
  async (value) => {
    if (value !== "1") return;
    await router.replace({ query: { ...route.query, ajouter: undefined } });
    openAdd();
  },
  { immediate: true },
);
// « Noter ce qui a été convenu » depuis le carnet du Bilan (Kevin, 14.12, réponse A) : ?convenu=<id> ouvre la feuille de
// ce rendez-vous ORP au-dessus de la page, une fois la page chargée ; l'adresse est nettoyée avant, comme ?ajouter.
watch(
  [() => route?.query.convenu, page],
  async ([value, loaded]) => {
    if (typeof value !== "string" || !loaded) return;
    await router.replace({ query: { ...route.query, convenu: undefined } });
    const id = Number(value);
    if ([loaded.meeting, ...loaded.past].some((m) => m?.id === id)) noting.value = id;
  },
  { immediate: true },
);
const { phone } = usePhone();
// Dès 1 024 px (maquette RendezVousOrdinateur) : la liste et le détail, côte à côte.
const { phone: wide } = usePhone("(min-width: 1024px)");
// Les tests montent la vue sans routeur : route peut manquer.
const sheetPart = computed(() => route?.query.feuille);
const sheetView = computed(() => typeof sheetPart.value === "string");
const compact = computed(() => phone.value && !!page.value && !noApplications.value && !sheetView.value);
const wideView = computed(() => wide.value && !phone.value && !!page.value && !noApplications.value && !sheetView.value);
const applications = ref<Application[]>([]);
const applicationsLoaded = ref(false);
const preparing = ref<Application | null>(null);
async function loadApplications(): Promise<void> {
  const { data } = await api.GET("/api/applications");
  if (Array.isArray(data)) applications.value = data;
  applicationsLoaded.value = true;
}
// Aucun rendez-vous du tout (§13 du 15 novembre, RendezVousOrdinateurVide / RendezVousVide) : ni ORP, ni entretien, ni
// rendez-vous passé. L’état vide commun, centré ; le formulaire (date, heure, lieu) n’apparaît qu’après « Ajouter un
// rendez-vous » (décision de Kevin du 15.11) : sans candidature, le formulaire ORP sur place ; sinon le panneau
// « Nouveau rendez-vous », comme le « + Ajouter » de l’en-tête.
const formOpen = ref(false);
const noMeetings = computed(
  () =>
    !!page.value &&
    !sheetView.value &&
    !formOpen.value &&
    !page.value.meeting &&
    !page.value.past.length &&
    // Entre les deux formats, la page entière (Préparer, Le mois) reste : seulement téléphone et ordinateur.
    (noApplications.value || ((phone.value || wide.value) && applicationsLoaded.value && !upcomingAppointments(null, applications.value).length)),
);
function addFirst(): void {
  if (noApplications.value) formOpen.value = true;
  else openAdd();
}
watch(() => phone.value || wide.value, (value) => value && void loadApplications(), { immediate: true });
// La recherche (maquette du 14 novembre, RendezVous, §6 ; décision de Kevin du 14.11) : « Poste, entreprise, lieu »
// au-dessus des onglets, comme sur Offres et Envoyées, lue « Rechercher un rendez-vous ». Elle filtre « À noter »,
// « À venir » et le dernier rendez-vous noté ; rien ne correspond : une phrase et « Effacer la recherche ».
const query = ref("");
const words = computed(() => searchWords(query.value));
const searchEmpty = computed(() => {
  if (!compact.value || !page.value || !words.value.length) return false;
  const now = new Date();
  const upcoming = upcomingAppointments(page.value.meeting ?? null, applications.value, now).some((item) => appointmentMatches(item, words.value));
  const past = [...meetingsToNote(page.value, now), ...notedMeetings(page.value, now)].some((m) => meetingMatches(m, words.value));
  const points = interviewsToNote(applications.value, now).some((item) => appointmentMatches({ ...item, kind: "entretien" }, words.value));
  return !upcoming && !past && !points;
});
function openSheet(part?: "carnet"): void {
  void router.push({ query: { ...route?.query, feuille: part ?? "1" } });
}
// « Ton nom sur la feuille » sur ordinateur (planche RendezVousOrdinateurOuvert, §72) : pas de planche FeuilleNom
// ordinateur, donc la feuille s'ouvre et le curseur va dans la case du nom de sa carte « La feuille ».
const nameLine = computed(() => [identity.values.name, identity.values.office].map((v) => v.trim()).filter(Boolean).join(" · "));
async function openName(): Promise<void> {
  await router.push({ query: { ...route?.query, feuille: "1" } });
  await nextTick();
  const field = document.querySelector<HTMLInputElement>("[data-test=sheet-name]");
  field?.scrollIntoView?.({ block: "center" });
  field?.focus();
}
// « Voir la feuille » de « Préparer le rendez-vous » (planche PreparerRendezVous, §71) : la feuille remplace l'entrée
// d'historique de la préparation, et Retour ramène aux rendez-vous (pas à une préparation déjà fermée).
function viewSheetFromPrep(): void {
  void router.replace({ query: { ...route?.query, feuille: "1" } });
}
// Le carnet ouvert depuis « Carnet ORP » : il descend jusqu'à lui.
const logRow = ref<{ $el?: HTMLElement } | null>(null);
watch(
  () => [sheetPart.value, page.value] as const,
  async ([part, loaded]) => {
    if (part !== "carnet" || !loaded) return;
    await nextTick();
    logRow.value?.$el?.scrollIntoView?.({ block: "start" });
  },
  { immediate: true },
);

onMounted(() => {
  void load();
  void identity.load();
});
onReturn(load);
// Partie (onglet gardé), ses outils quittent l’en-tête et #jobs-tools.
const here = useHere();
// Le squelette de Rendez-vous (Kevin, 30.11.2026 : à la taille du contenu final), mesuré sur la démo à 390 et 1440 px :
// téléphone, « À noter » et ses cartes puis « Derniers rendez-vous ORP » ; ordinateur, la colonne de la liste.
const LOADING_PHONE: LoadingRow[] = [
  { h: 21, gap: 8, w: "40%" }, { h: 94, gap: 8 }, { h: 94, gap: 8 }, { h: 21, gap: 40, w: "60%" }, { h: 241, gap: 8 }, { h: 52, gap: 8 },
];
const COLUMN = "min(480px, 100%)";
const LOADING_DESK: LoadingRow[] = [
  { h: 28, gap: 8, w: "213px" }, { h: 46, gap: 10, w: "180px", bar: 20 }, { h: 80, gap: 8, w: COLUMN }, { h: 80, gap: 10, w: COLUMN },
  { h: 46, w: "180px", bar: 20 }, { h: 80, gap: 8, w: COLUMN }, { h: 80, gap: 10, w: COLUMN }, { h: 80, gap: 10, w: COLUMN },
];
</script>

<template>
  <section :class="['jobs-body', 'orp-meeting', { 'jobs-empty': noMeetings }]">
    <Teleport
      v-if="phone && !sheetView && !noMeetings"
      to="#jobs-tools"
      :disabled="!here"
      defer
    >
      <OfferSearch
        class="rdv-search"
        :value="query"
        placeholder="Poste, entreprise, lieu"
        label="Rechercher un rendez-vous"
        @search="query = $event"
      />
    </Teleport>
    <p
      v-if="failed"
      class="notice error"
    >
      Impossible de préparer le rendez-vous pour l’instant.
    </p>
    <LoadingBlocks
      v-else-if="!page"
      :class="{ 'rdv-loading': !phone }"
      :rows="phone ? LOADING_PHONE : LOADING_DESK"
    />
    <EmptyState
      v-else-if="noMeetings"
      scene="rendez-vous-vide"
      :width="117"
      :desktop-width="180"
      title="Aucun rendez-vous"
      pill="jobA1 prépare ta feuille la veille"
      pill-icon="calendar"
      data-test="rdv-none-yet"
    >
      <template #actions>
        <button
          type="button"
          class="primary"
          data-test="rdv-none-add"
          @click="addFirst"
        >
          <AppIcon name="plus" />Ajouter un rendez-vous
        </button>
      </template>
      <!-- Sans candidature : le lien vers les offres d’avant reste, sous le bouton (texte hors carte = lien). -->
      <RouterLink
        v-if="noApplications"
        to="/candidatures/offres"
        class="link"
        data-test="see-offers"
      >
        Voir les offres
      </RouterLink>
    </EmptyState>
    <RendezVousDesktop
      v-else-if="wideView"
      :page="page"
      :applications="applications"
      :sheet-link="sheetLink"
      :meeting-items="editing ? [] : meetingItems"
      :meeting-confirm="meetingConfirm"
      :editing="editing"
      :save-questions="saveQuestions"
      :name-line="nameLine"
      :reload-applications="loadApplications"
      @remove-meeting="removeMeeting"
      @keep-meeting="confirmingMeeting = false"
      @toggle="toggle"
      @sheet="openSheet()"
      @name="openName"
      @prepare="preparing = $event"
      @note="noting = $event"
      @saved="meetingSaved"
      @cancel="editing = false"
      @add="openAdd"
    />
    <template v-else>
      <!-- Ordre de la planche RendezVous du 18.11 (Kevin, 18.11) : « À venir », puis « À noter », puis les derniers
           rendez-vous ORP. Avant : « À noter » en premier (corrections du 9 novembre). -->
      <RendezVousPhone
        v-if="compact"
        part="upcoming"
        :page="page"
        :applications="applications"
        :sheet-link="sheetLink"
        :meeting-items="editing ? [] : phoneMeetingItems"
        :meeting-confirm="meetingConfirm"
        :words="words"
        :save-questions="saveQuestions"
        @remove-meeting="removeMeeting"
        @keep-meeting="confirmingMeeting = false"
        @toggle="toggle"
        @sheet="viewSheetFromPrep"
        @prepare="preparing = $event"
      />
      <RendezVousPhone
        v-if="compact"
        part="to-note"
        :page="page"
        :applications="applications"
        :sheet-link="sheetLink"
        :words="words"
        @note="noting = $event"
      />
      <div
        v-if="searchEmpty"
        class="sent-none"
        role="status"
        data-test="rdv-search-none"
      >
        <p>Aucun rendez-vous ne correspond</p>
        <button
          type="button"
          class="secondary"
          data-test="rdv-search-clear"
          @click="query = ''"
        >
          Effacer la recherche
        </button>
      </div>
      <!-- La conclusion d'abord (règles §3.2, décision du 25/10) : date, heure et lieu, et le « ⋯ » du rendez-vous à
           droite (dessous sur téléphone). Plus de lien « Préparer » : il menait à la section juste en dessous (K30,
           décision de Kevin du 17.11). -->
      <div
        v-if="conclusion.length && !compact"
        class="orp-conclusion"
      >
        <p
          class="offers-sentence"
          data-test="meeting-when"
        >
          <component
            :is="part.strong ? 'strong' : 'span'"
            v-for="(part, index) in conclusion"
            :key="index"
            :class="{ 'orp-late': part.late }"
          >
            {{ part.text }}
          </component>
        </p>
        <div class="orp-conclusion-actions">
          <MoreMenu
            v-if="meeting && !editing"
            :items="meetingItems"
            label="Plus d’actions sur le rendez-vous"
            test-id="meeting-more"
          />
        </div>
      </div>
      <InlineConfirm
        v-if="meetingConfirm && !compact"
        block
        class="orp-meeting-confirm"
        :message="meetingConfirm.message"
        :detail="meetingConfirm.detail"
        :busy="meetingConfirm.busy"
        @confirm="removeMeeting"
        @cancel="confirmingMeeting = false"
      />
      <!-- Préparer (docs/130 §B, docs/133 §4) : ce qu'on modifie, chaque carte sur toute la
           largeur pour que le texte respire : les questions, la feuille. -->
      <!-- Sans candidature, seul le formulaire du rendez-vous reste : pas de titre (1.6.24, comme Figma). -->
      <h2
        v-if="prep && !noApplications && !compact"
        class="section-title orp-section"
      >
        Préparer
      </h2>
      <div class="orp-meeting-sheet">
        <!-- Aucun rendez-vous à venir (maquette RendezVous, état `vide`) : le personnage, le formulaire compact ;
             pas avec l’écran « Pas encore de candidature », un seul des trois par écran. -->
        <OrpMeetingEmpty
          v-if="!meeting && !editing && !noApplications"
          @add="openAdd"
        />
        <OrpMeetingForm
          v-else-if="!meeting || editing"
          :meeting="editing ? meeting : null"
          @saved="meetingSaved"
          @cancel="editing = false"
        />
        <div
          v-else-if="started && !compact"
          class="form-card"
          data-test="meeting"
        >
          <div class="orp-meeting-when">
            <h2>Ce qui a été convenu</h2>
          </div>
          <dl
            v-if="meeting.outcome_at"
            class="orp-agreed"
            data-test="meeting-agreed"
          >
            <template
              v-for="line in agreed(meeting)"
              :key="line.label"
            >
              <dt>{{ line.label }}</dt>
              <dd>{{ line.text }}</dd>
            </template>
          </dl>
          <div class="form-actions">
            <button
              type="button"
              :class="{ secondary: !!meeting.outcome_at }"
              data-test="meeting-outcome"
              @click="noting = meeting.id"
            >
              {{ meeting.outcome_at ? "Modifier ce qui a été convenu" : "Noter ce qui a été convenu" }}
            </button>
          </div>
        </div>
        <template v-if="prep && !noApplications && !compact">
          <section
            class="form-card"
            data-test="sheet-questions"
          >
            <h2>Questions au conseiller</h2>
            <p
              v-if="!meeting"
              class="hint"
            >
              Indique d’abord la date du rendez-vous : tes questions lui seront rattachées.
            </p>
            <ul class="orp-meeting-questions">
              <li
                v-for="question in prep.questions"
                :key="question.key"
              >
                <label>
                  <input
                    type="checkbox"
                    :checked="question.checked"
                    :disabled="!meeting"
                    :data-test="`question-${question.key}`"
                    @change="toggle(question, ($event.target as HTMLInputElement).checked)"
                  >
                  {{ question.text }}
                </label>
              </li>
            </ul>
            <SavedStatus :at="savedAt" />
            <FormField
              v-if="meeting"
              v-slot="{ id, describedby, invalid }"
              label="Une autre question"
              class="orp-question-new"
            >
              <form
                class="inline-field"
                @submit.prevent="addQuestion()"
              >
                <input
                  :id="id"
                  v-model="custom"
                  class="field-compact"
                  type="text"
                  maxlength="300"
                  :aria-describedby="describedby"
                  :aria-invalid="invalid"
                  data-test="question-new"
                >
                <IconButton
                  type="submit"
                  icon="plus"
                  label="Ajouter la question"
                  data-test="question-add"
                />
              </form>
            </FormField>
            <p
              v-if="message"
              role="status"
              class="notice error"
            >
              {{ message }}
            </p>
            <p class="hint">
              Sur tes droits, c’est ton conseiller qui répond.
            </p>
          </section>

          <section
            class="form-card orp-sheet-wide"
            data-test="sheet-download"
          >
            <h2>La feuille</h2>
            <p class="setting-desc">
              Rien n’est envoyé à l’ORP : tu la télécharges, ou tu l’envoies toi-même.
            </p>
            <FormField
              v-slot="{ id, describedby, invalid }"
              class="orp-sheet-name"
              label="Ton nom sur la feuille"
              optional
              :width="20"
            >
              <input
                :id="id"
                v-model="name"
                type="text"
                maxlength="120"
                autocomplete="name"
                :aria-describedby="`${describedby ?? ''} ${id}-save`.trim()"
                :aria-invalid="invalid"
                data-test="sheet-name"
                @change="identity.save('name')"
              >
              <FieldSaveStatus
                :id="`${id}-save`"
                :state="identity.states.name"
                reserve
                @retry="identity.save('name')"
              />
            </FormField>
            <!-- Une colonne (décision du 25/10) : la seule action principale, puis l'IA en contour. -->
            <div class="form-actions orp-sheet-actions">
              <a
                class="button-link primary-link"
                :href="sheetLink"
                download
                data-test="sheet-pdf"
              ><span class="with-icon"><AppIcon name="download" />Télécharger la feuille (PDF)</span></a>
              <BusyButton
                v-if="meeting"
                class="secondary"
                :busy="writing"
                busy-label="Rédaction…"
                data-test="sheet-write"
                @click="writeSheet"
              >
                <HoverNote :text="aiNote('Environ 0,02 CHF.')">
                  <span class="with-icon"><AppIcon name="ai" />{{ meeting.sheet_text ? "Rédiger à nouveau" : "Rédiger avec l’IA" }}</span>
                </HoverNote>
              </BusyButton>
            </div>
            <!-- Le même contenu en message, rédigé par l'IA (docs/130 §B). -->
            <div
              v-if="meeting"
              class="orp-sheet-message"
              data-test="sheet-ai"
            >
              <p
                v-if="meeting.sheet_text"
                class="orp-sheet-text"
                data-test="sheet-text"
              >
                {{ meeting.sheet_text }}
              </p>
              <CopyButton
                v-if="meeting.sheet_text"
                :value="meeting.sheet_text"
                label="Copier le message"
                test-id="sheet-copy"
              />
              <p
                v-if="writeMessage"
                role="status"
                class="notice error"
              >
                {{ writeMessage }}
              </p>
              <p class="hint">
                Ni ton nom, ni le lieu, ni ton conseiller ne partent à l’IA.
              </p>
            </div>
          </section>
        </template>
      </div>
      <!-- Aucune candidature encore (docs/128 §3) : la feuille se remplira avec elles. -->
      <FaceState
        v-if="noApplications"
        title="Pas encore de candidature"
        data-test="sheet-none-yet"
      >
        <p>Ta feuille ORP se remplit avec tes candidatures.</p>
        <div class="face-state-actions">
          <!-- Un lien (décision du 25/10) : « Enregistrer » reste la seule action principale. -->
          <RouterLink
            to="/candidatures/offres"
            class="link"
            data-test="see-offers"
          >
            Voir les offres
          </RouterLink>
        </div>
      </FaceState>
      <!-- Le mois (règles §3.4, décision du 25/10) : une ligne repliable par partie, avec son résumé ;
           « Le mois en bref » ouvert ; une partie vide ne s’affiche pas (docs/131 §B.8). -->
      <RendezVousPhone
        v-if="compact"
        part="past"
        :page="page"
        :applications="applications"
        :sheet-link="sheetLink"
        :words="words"
        @note="noting = $event"
        @log="openSheet('carnet')"
      />
      <template v-if="((prep && !noApplications) || page.past.length) && !compact">
        <h2 class="section-title orp-section">
          Le mois
        </h2>
        <div
          class="orp-month-rows"
          data-test="sheet-facts"
        >
          <template v-if="prep && !noApplications">
            <DisclosureRow
              title="Le mois en bref"
              icon="stats"
              :description="monthValue || 'Le résumé de tes derniers mois'"
              start-open
              data-test="sheet-summary"
            >
              <!-- Une ligne de chiffres par mois (docs/131 §A.5) ; le texte complet va à la feuille. -->
              <ul
                v-if="prep.months?.length"
                class="orp-month-lines"
              >
                <li
                  v-for="month in prep.months"
                  :key="month.month"
                >
                  <strong>{{ monthTitle(month.month) }}</strong> · {{ plural(month.count, "candidature", "candidatures") }}{{ month.target ? ` sur ${month.target}` : "" }} · {{ plural(month.answered, "réponse", "réponses") }} · {{ plural(month.interviews, "entretien", "entretiens") }}
                </li>
              </ul>
              <template v-else>
                <p
                  v-for="line in prep.summaries"
                  :key="line"
                >
                  {{ line }}
                </p>
              </template>
            </DisclosureRow>
            <DisclosureRow
              v-if="prep.blockers.length || prep.works"
              title="Ce qui bloque"
              icon="alert"
              :description="blockersLine"
              data-test="sheet-blockers"
            >
              <ul v-if="prep.blockers.length">
                <li
                  v-for="line in prep.blockers"
                  :key="line"
                >
                  {{ line }}
                </li>
              </ul>
              <p
                v-if="prep.works"
                class="orp-meeting-works"
              >
                Ce qui marche : {{ prep.works }}
              </p>
            </DisclosureRow>
            <DisclosureRow
              v-if="prep.missing.length"
              title="Compétences demandées qui manquent"
              icon="book"
              :description="`Le plus demandé : ${prep.missing[0]!.skill}`"
              data-test="sheet-missing"
            >
              <ul v-if="prep.missing.length">
                <li
                  v-for="item in prep.missing"
                  :key="item.skill"
                >
                  <strong>{{ item.skill }}</strong> : demandé dans {{ item.count }} des
                  {{ plural(prep.offers, "offre bien notée", "offres bien notées") }} des 3 derniers mois.
                  <RouterLink
                    v-if="item.training_title"
                    to="/bilan/formations"
                  >
                    {{ item.training_title }}
                  </RouterLink>
                </li>
              </ul>
            </DisclosureRow>
            <DisclosureRow
              v-if="pendingObligations.length"
              title="Obligations et échéances"
              icon="clock"
              :description="dutiesValue"
              data-test="sheet-obligations"
            >
              <ul class="orp-meeting-duties">
                <li
                  v-for="item in pendingObligations"
                  :key="item.text"
                >
                  {{ item.text }}
                </li>
              </ul>
            </DisclosureRow>
          </template>
          <!-- Le carnet, replié (docs/130 §B) : « Modifier » sur la ligne de chaque rendez-vous. -->
          <DisclosureRow
            v-if="page.past.length"
            ref="logRow"
            class="orp-log"
            :start-open="sheetPart === 'carnet'"
            title="Le carnet"
            icon="calendar"
            :description="`${plural(page.past.length, 'rendez-vous', 'rendez-vous')}, le dernier ${dateInSentence(page.past[0]!.starts_at)}`"
            data-test="meeting-log"
          >
            <ul>
              <li
                v-for="item in page.past"
                :key="item.id"
              >
                <div class="orp-log-head">
                  <h3>{{ dayText(item.starts_at) }}<span v-if="item.place"> · {{ item.place }}</span></h3>
                  <button
                    v-if="item.outcome_at"
                    type="button"
                    class="link"
                    :data-test="`log-outcome-${item.id}`"
                    @click="noting = item.id"
                  >
                    Modifier
                  </button>
                </div>
                <dl
                  v-if="item.outcome_at"
                  class="orp-agreed"
                >
                  <template v-if="item.asked.length">
                    <dt>Questions</dt>
                    <dd>{{ item.asked.join(" · ") }}</dd>
                  </template>
                  <template
                    v-for="line in agreed(item)"
                    :key="line.label"
                  >
                    <dt>{{ line.label }}</dt>
                    <dd>{{ line.text }}</dd>
                  </template>
                </dl>
                <button
                  v-if="!item.outcome_at"
                  type="button"
                  class="orp-log-note"
                  :data-test="`log-outcome-${item.id}`"
                  @click="noting = item.id"
                >
                  Noter ce qui a été convenu
                </button>
              </li>
            </ul>
          </DisclosureRow>
        </div>
      </template>
    </template>
    <OrpOutcomeSheet
      v-if="page"
      :meeting="notingMeeting"
      :target="page.target"
      @saved="outcomeSaved"
      @close="noting = null"
    />
    <InterviewPreparation
      v-if="preparing"
      :application="preparing"
      @close="preparing = null"
    />
    <NewMeetingSheet
      :open="adding"
      :kind="addingKind"
      :applications="applications"
      :planned="meeting && !started ? meeting : null"
      @close="adding = false"
      @orp="orpAdded"
      @interview="interviewAdded"
    />
    <AppToast
      v-if="added"
      :message="added"
      data-test="meeting-added"
      @close="added = ''"
    />
  </section>
</template>

<style>
/* Liste Rendez-vous sur téléphone (planche RendezVous du 18.11) : le bloc « Préparer » vide de la vue téléphone ne
   doit pas ajouter un écart de grille de 16 px avant « Derniers rendez-vous ORP » (16 px sur la planche, 40 avant). */
.orp-meeting-sheet:empty { display: none; }
/* Ordinateur, le temps du chargement (contrôle du 17.12, CLS) : la liste et le détail chargés remplissent la fenêtre
   jusqu'en bas (useLinkedNotch) ; le squelette aussi, pour que le pied de page ne passe pas de l'écran au-dessous. Le
   haut de la grille est à 200 px environ (en-tête, onglets, bandeau de démo). */
.rdv-loading { --rdv-loading-top: 200px; min-height: calc(100dvh - var(--rdv-loading-top)); }
/* « Noter ce qui a été convenu » dans le carnet (K28 de l'audit du 17.11) : la pilule bleu pâle de 48 px des planches
   BilanResultats et RendezVousPreparer, texte centré, 12 px sous la ligne du rendez-vous ; à sa largeur sur ordinateur. */
.orp-log .orp-log-note {
  display: flex; align-items: center; justify-content: center; min-height: var(--btn-tertiary); margin-top: var(--space-3);
  padding: 0 var(--space-6); border: 0; border-radius: var(--radius-pill); background: var(--primary-soft); color: var(--primary-text);
  font-size: var(--font-label); font-weight: var(--weight-bold);
}
</style>
