<script setup lang="ts">
import SceneIllustration from "../SceneIllustration.vue";
import { companyName } from "../../lib/format/companyName";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import { ACCOUNT_CHANGED_EVENT, accountHeaders } from "../../api/accountTag";
import { api, type ChatAction, PROFILE_HEADER, storedProfile, UNAUTHORIZED_EVENT } from "../../api/client";
import { dateInList } from "../../lib/dates/dates";
import type { components } from "../../api/schema";
import { blocks, readEvents } from "../../lib/assistant/assistantText";
import { focusBody, greetingText, shortCompany, suggestionsFor, useAssistant, useAssistantPlace } from "../../composables/useAssistant";
import { useDailyDose } from "../../composables/useDailyDose";
import { announceDataChanged } from "../../composables/useDataChanged";
import { useDismissLayer } from "../../composables/useDismissLayer";
import { usePhone } from "../../composables/usePhone";
import AppIcon from "../AppIcon.vue";
import BrandMark from "../BrandMark.vue";
import Composer from "../Composer.vue";
import CopyButton from "../CopyButton.vue";
import IconButton from "../IconButton.vue";
import InlineConfirm from "../InlineConfirm.vue";
import AssistantMascot, { type MascotMood } from "../AssistantMascot.vue";
import EngagementMoment from "../EngagementMoment.vue";
import MoreMenu, { type MoreMenuItem } from "../MoreMenu.vue";
import PlanLimit from "../PlanLimit.vue";
import { usePlan } from "../../composables/usePlan";

type Conversation = components["schemas"]["ConversationOut"];
// Propositions de l'assistant (docs/52) : affichées sous sa réponse, faites sur un clic.
// Une réponse qui a lu les règles de « Tes droits » (§72r) : le lien vers la page, une action au plus, la source.
type RightsLink = { subject: string; to: string; action?: string | null; source: string; verified: string };
type Line = { role: "user" | "assistant"; content: string; error?: boolean; retry?: string; wait?: number; actions?: ChatAction[]; droits?: RightsLink | null };

// Une panne de l'Assistant se dit en une phrase écrite d'avance, jamais avec le texte reçu (règle 20.12), dans
// une bulle de réponse, « Réessayer » dessous (planches AssistantErreur*, décision de Kevin du 21.12) :
// - le fournisseur donne une durée (60 s au plus, côté serveur) : « Réessayer dans N s », inactif, puis actif ;
// - une panne qu'un essai ne règle pas (« assistant_hors_service » : clé refusée, crédit épuisé) et un code qui a
//   sa phrase (question refusée, plafond atteint…) : la bulle sans bouton (lib/erreursPhrases.ts, chargé ici).
const ASSISTANT_DOWN = "L’Assistant est indisponible pour le moment.";
let ticker: ReturnType<typeof setInterval> | undefined;
onBeforeUnmount(() => clearInterval(ticker));
async function failed(line: Line, received: unknown, question: string, wait: unknown = 0): Promise<void> {
  Object.assign(line, { error: true, content: ASSISTANT_DOWN, retry: received === "assistant_hors_service" ? undefined : question, wait: Math.max(0, Math.ceil(Number(wait)) || 0) });
  const text = received === "reseau" ? ASSISTANT_DOWN : (await import("../../lib/erreursPhrases")).phrase(received, {}, ASSISTANT_DOWN);
  if (text !== ASSISTANT_DOWN) Object.assign(line, { content: text, retry: undefined });
  // Un seul minuteur, lancé au premier décompte, qui fait baisser chaque décompte d'une seconde.
  if (line.wait) ticker ??= setInterval(() => {
    for (const each of lines.value) if (each.wait) each.wait--;
  }, 1000);
}

const route = useRoute();
const router = useRouter();
const { available, open, focus, fresh, pending, prefill, check, setFocus } = useAssistant();
const suggestions = computed(() => suggestionsFor(String(route.name ?? ""), focus.value));
const lines = ref<Line[]>([]);
const conversationId = ref<number | null>(null);
const recent = ref<Conversation[]>([]);
const draft = ref("");
const busy = ref(false);
const scroller = ref<HTMLElement | null>(null);
const input = ref<{ focus: () => void } | null>(null);
const fab = ref<HTMLButtonElement | null>(null);
let controller: AbortController | null = null;

// Les visages de la mascotte (docs/99) : elle réfléchit pendant la réponse, puis « a trouvé »
// sur la réponse qui vient d'arriver (2 s dans l'en-tête, jusqu'à la question suivante en ligne).
const replying = ref<Line | null>(null);
const found = ref<Line | null>(null);
const headFound = ref(false);
let headTimer: ReturnType<typeof setTimeout> | undefined;
const headMood = computed<MascotMood>(() => (busy.value ? "thinking" : headFound.value ? "found" : "listening"));
const waiting = computed(() => busy.value && !replying.value?.content && !replying.value?.actions?.length);
function lineMood(line: Line): MascotMood {
  if (line.error) return "listening";
  if (busy.value && line === replying.value) return "thinking";
  return line === found.value ? "found" : "listening";
}
function showFound(reply: Line): void {
  found.value = reply;
  headFound.value = true;
  clearTimeout(headTimer);
  headTimer = setTimeout(() => (headFound.value = false), 2000);
}

// Ordinateur (maquette du 8 novembre, docs/143, D24) : le panneau latéral non modal de 480 px passe par la couche
// commune : un seul panneau à la fois, clic à l'extérieur et Échap le ferment, le focus revient au bouton flottant.
const layer = useDismissLayer("assistant", () => (open.value = false));
watch(open, (value) => {
  if (value && !phone.value) layer.show(fab.value);
  else if (!value) layer.hide(false);
});
// Sous l'en-tête : le haut du panneau suit le bas de l'en-tête.
const panelTop = ref(0);
watch(open, (value) => {
  if (!value) return;
  panelTop.value = Math.max(0, document.querySelector<HTMLElement>("[data-test=app-header]")?.getBoundingClientRect().bottom ?? 0);
});

onMounted(() => void check());
onBeforeUnmount(() => clearTimeout(headTimer));

async function loadRecent(): Promise<void> {
  const { data } = await api.GET("/api/assistant/conversations");
  recent.value = data ?? [];
  void loadCv();
}

watch(open, async (value) => {
  if (!value) return;
  if (!conversationId.value) await loadRecent();
  await nextTick();
  input.value?.focus();
});
// Raccourci « Demander à l'assistant » : nouvelle discussion sur l'élément choisi.
watch(fresh, () => {
  if (lines.value.length && !busy.value) startOver();
});

function followLink(): void {
  // Sur téléphone, le panneau couvre la page : on le ferme pour la montrer.
  if (globalThis.matchMedia?.("(max-width: 640px)").matches) open.value = false;
}

function scrollDown(): void {
  void nextTick(() => {
    if (scroller.value) scroller.value.scrollTop = scroller.value.scrollHeight;
  });
}
watch(() => lines.value.length, scrollDown);

function onKey(event: KeyboardEvent): void {
  if (event.key !== "Escape" || page.value) return;
  // Ne ferme que le panneau, pas l'offre ouverte derrière ; le focus revient au bouton flottant.
  event.stopPropagation();
  layer.hide(true);
}

async function resume(conversation: Conversation): Promise<void> {
  const { data } = await api.GET("/api/assistant/conversations/{conversation_id}", {
    params: { path: { conversation_id: conversation.id } },
  });
  if (!data) return;
  conversationId.value = data.id;
  const rows: Line[] = data.messages.map((m) => ({
    role: m.role === "user" ? "user" : "assistant",
    content: m.content,
    droits: m.droits ?? null,
  }));
  // Chaque proposition va sous la réponse qui l'a faite : la première écrite après elle.
  for (const action of data.actions) {
    const index = data.messages.findIndex((m) => m.role === "assistant" && m.created_at >= action.created_at);
    const line = rows[index >= 0 ? index : rows.length - 1];
    if (line) (line.actions ??= []).push(action);
  }
  lines.value = rows;
  scrollDown();
}

// Effacer ne se rattrape pas : la confirmation s'ouvre sur place, sous la tête (règles §4, Menu « ⋯ »).
const confirmingErase = ref(false);

function startOver(): void {
  confirmingErase.value = false;
  controller?.abort();
  conversationId.value = null;
  lines.value = [];
  found.value = null;
  void loadRecent();
  input.value?.focus();
}

async function erase(): Promise<void> {
  if (conversationId.value) {
    await api.DELETE("/api/assistant/conversations/{conversation_id}", {
      params: { path: { conversation_id: conversationId.value } },
    });
  }
  startOver();
}

// « Envoyer » reste actif (docs/29 §3) : sans question, il rend la main au champ.
const emptyHint = ref(false);

// « + » (PR 19, décision de Kevin du 10 novembre ; maquette AssistantOrdinateur, états plus et file) : importer un
// fichier, joindre son CV, ou une candidature de sa liste. Le fichier est déposé dans Documents comme les autres (E-5) ;
// la question nomme le document, l'IA en lit le texte sans les coordonnées (outil `document`, I-1).
type Attached = { id: string; label: string; documentId: number };
type Pick = { id: number; label: string };
const attached = ref<Attached | null>(null);
const attachError = ref("");
const uploading = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);
const cvDocument = ref<{ id: number; filename: string } | null>(null);
const picking = ref<Pick[] | null>(null);
const ACCEPT = "application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown";
const plusItems = computed(() => [
  { id: "file", label: "Importer un fichier", hint: "PDF, Word ou texte, 10 Mo maximum", icon: "upload" as const },
  ...(cvDocument.value ? [{ id: "cv", label: "Joindre mon CV", hint: cvDocument.value.filename, icon: "file" as const }] : []),
  { id: "application", label: "Joindre une offre de ma liste", hint: "Choisir parmi tes candidatures", icon: "briefcase" as const },
]);
async function loadCv(): Promise<void> {
  const { data } = await api.GET("/api/documents").catch(() => ({ data: undefined }));
  const cvs = (data ?? []).filter((doc) => doc.kind !== "certificate").sort((a, b) => b.uploaded_at.localeCompare(a.uploaded_at));
  cvDocument.value = cvs[0] ? { id: cvs[0].id, filename: cvs[0].filename } : null;
}
async function upload(file: File): Promise<void> {
  attachError.value = "";
  uploading.value = true;
  try {
    const { data, response } = await api.POST("/api/documents", {
      body: { file: "" },
      bodySerializer: () => {
        const form = new FormData();
        form.append("file", file);
        return form;
      },
    });
    let doc: { id: number; filename: string } | undefined = data;
    // Déjà déposé : le même fichier, retrouvé dans Documents.
    if (!doc && response.status === 409) {
      const list = await api.GET("/api/documents");
      doc = (list.data ?? []).find((d) => d.filename === file.name && d.size === file.size);
    }
    if (doc) attached.value = { id: `doc-${doc.id}`, label: doc.filename, documentId: doc.id };
    else attachError.value = response.status === 415 ? "Ce fichier n’est pas lisible : PDF, Word ou texte seulement." : "Le fichier n’a pas pu être joint, réessaie.";
  } catch {
    attachError.value = "Le fichier n’a pas pu être joint, réessaie.";
  } finally {
    uploading.value = false;
  }
}
function onFile(event: Event): void {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  target.value = "";
  if (file) void upload(file);
}
async function onAttach(item: string | File): Promise<void> {
  if (item instanceof File) return upload(item);
  if (item === "file") fileInput.value?.click();
  else if (item === "cv" && cvDocument.value) {
    attached.value = { id: `doc-${cvDocument.value.id}`, label: cvDocument.value.filename, documentId: cvDocument.value.id };
  } else if (item === "application") {
    const { data } = await api.GET("/api/applications").catch(() => ({ data: undefined }));
    picking.value = (data ?? [])
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 20)
      .map((a) => ({ id: a.id, label: `${a.job_title} · ${shortCompany(companyName(a.company))}` }));
  }
}
function pickApplication(choice: Pick): void {
  setFocus({ applicationId: choice.id, label: choice.label });
  picking.value = null;
  input.value?.focus();
}

// Les messages du mois (docs/125) : le compteur suit chaque réponse.
const { reached, refresh: refreshPlan } = usePlan();

function withDocument(body: Record<string, unknown> | null, documentId: number | null): Record<string, unknown> | null {
  return documentId ? { ...(body ?? {}), document_id: documentId } : body;
}

// Repose la question d'une réponse en panne : la panne, et la question juste au-dessus, partent ; les trois points
// de l'attente prennent leur place. Rien pendant le décompte ni pendant un autre envoi (pas de double envoi).
function retry(line: Line): void {
  if (line.wait || busy.value) return;
  const at = lines.value.indexOf(line);
  const asked = lines.value[at - 1]?.content === line.retry ? 1 : 0;
  lines.value.splice(at - asked, asked + 1);
  void send(line.retry);
}

async function send(text: string = draft.value): Promise<void> {
  const question = text.trim();
  if (busy.value) return;
  if (!question) {
    emptyHint.value = true;
    input.value?.focus();
    return;
  }
  emptyHint.value = false;
  draft.value = "";
  // Le document joint part avec cette question, puis la zone de saisie se vide (comme le texte).
  const sentDocument = attached.value?.documentId ?? null;
  attached.value = null;
  busy.value = true;
  lines.value.push({ role: "user", content: question });
  lines.value.push({ role: "assistant", content: "" });
  const reply = lines.value[lines.value.length - 1] as Line;
  replying.value = reply;
  found.value = null;
  headFound.value = false;
  controller = new AbortController();
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "text/event-stream" };
  const profile = storedProfile();
  if (profile) headers[PROFILE_HEADER] = profile;
  Object.assign(headers, accountHeaders());
  try {
    const response = await fetch("/api/assistant/messages", {
      method: "POST",
      headers,
      credentials: "same-origin",
      signal: controller.signal,
      body: JSON.stringify({
        conversation_id: conversationId.value,
        text: question,
        page: route.path,
        focus: withDocument(focusBody(focus.value), sentDocument),
      }),
    });
    if (response.status === 401) globalThis.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    if (!response.ok || !response.body) {
      const body = ((await response.json().catch(() => null)) ?? {}) as Record<string, unknown>;
      if (body.detail === "compte_change") globalThis.dispatchEvent(new Event(ACCOUNT_CHANGED_EVENT));
      await failed(reply, body.detail, question, body.attente);
      return;
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const { events, rest } = readEvents(buffer);
      buffer = rest;
      for (const { event, data } of events) {
        if (event === "conversation") conversationId.value = Number(data.id);
        else if (event === "text") {
          reply.content += String(data.text ?? "");
          scrollDown();
        } else if (event === "droits") {
          reply.droits = data as unknown as RightsLink;
          scrollDown();
        } else if (event === "action") {
          (reply.actions ??= []).push(data as unknown as ChatAction);
          scrollDown();
        }
        else if (event === "error") {
          const at = lines.value.push({ role: "assistant", content: "" });
          await failed(lines.value[at - 1] as Line, data.code, question, data.attente);
        }
      }
    }
  } catch (error) {
    if ((error as Error).name !== "AbortError" && !reply.content) {
      await failed(reply, "reseau", question);
    }
  } finally {
    if (!reply.content && !reply.actions?.length) lines.value.splice(lines.value.indexOf(reply), 1);
    else if (!reply.error && lines.value[lines.value.length - 1] === reply) showFound(reply);
    busy.value = false;
    void refreshPlan();
    replying.value = null;
    controller = null;
    scrollDown();
  }
}

// Entrée envoie, Maj + Entrée passe à la ligne : le Composer s'en charge.
const { phone } = usePhone();

const { page, quiet, fabHidden } = useAssistantPlace();
watch(open, (value) => {
  if (!value || !phone.value) return;
  open.value = false;
  void router.push({ name: "assistant" });
});
// Chargé à la demande (AssistantLauncher, allègement du 17.11) : le panneau peut arriver déjà ouvert, sur un clic du
// bouton ou une question posée d'ailleurs. Il fait alors ce que font les observateurs de `open` à l'ouverture.
const emit = defineEmits<{ ready: [] }>();
onMounted(async () => {
  emit("ready");
  if (!open.value) return;
  if (phone.value) {
    open.value = false;
    void router.push({ name: "assistant" });
    return;
  }
  // Le bouton du lanceur, encore affiché à cet instant : le focus y revient à la fermeture.
  layer.show(fab.value ?? document.querySelector<HTMLElement>("[data-test=assistant-open]"));
  panelTop.value = Math.max(0, document.querySelector<HTMLElement>("[data-test=app-header]")?.getBoundingClientRect().bottom ?? 0);
  if (!conversationId.value) await loadRecent();
  await nextTick();
  input.value?.focus();
});

// Le premier message de la page (décision de Kevin du 2026-11-05, AS3) : écrit par l'app, sans IA, avec les
// chiffres de l'Accueil et le prénom des Coordonnées ; puis des réponses selon la situation. « Préparer la
// lettre » ouvre Ma candidature (AS4) ; les autres posent la question à l'Assistant.
type Reply = { label: string; to?: string; aria?: string };
const greeting = ref("");
const replies = ref<Reply[]>([]);
// Le panneau de l'ordinateur s'ouvre comme la page (Q9 du 9.12, planche AssistantOrdinateur du 1.12) quand il y a
// quelque chose à proposer (lettre, relances, rendez-vous ORP) ; sinon l'illustration et les questions générales.
const proposals = ref(false);
const dailyDose = useDailyDose();
// « Mes droits au chômage » (§72r) : toujours proposé ; l'Assistant répond avec les règles de docs/droits.
const RIGHTS_REPLY: Reply = { label: "Mes droits au chômage" };
const fallbackReplies = (): Reply[] => suggestionsFor("today", null).map((label) => ({ label }));
async function loadGreeting(): Promise<void> {
  try {
    const [, current, who] = await Promise.all([
      dailyDose.load(),
      api.GET("/api/offers", { params: { query: { view: "in_progress", sort: "activity", limit: 100 } } }),
      api.GET("/api/identity").catch(() => null),
    ]);
    const today = dailyDose.today.value;
    const name = who?.data?.name?.trim().split(/\s+/)[0] ?? "";
    const offers = dailyDose.triagePending.value ? dailyDose.left.value : 0;
    greeting.value = greetingText(name, offers, today?.to_follow_up ?? 0);
    const list: Reply[] = [];
    const letter = (current.data?.items ?? []).find((offer) => offer.status === "preparing");
    if (letter) {
      list.push({
        label: `Préparer la lettre pour ${shortCompany(companyName(letter.company) ?? "")}`,
        aria: `Préparer la lettre pour ${companyName(letter.company)}`,
        to: `/candidatures/offres/${letter.id}/preparer`,
      });
    }
    if (today?.to_follow_up) list.push({ label: "Préparer les relances" });
    if (today?.orp_meeting_at) list.push({ label: "Préparer mon rendez-vous ORP" });
    proposals.value = list.length > 0;
    replies.value = [...(list.length ? list : fallbackReplies()), RIGHTS_REPLY];
  } catch {
    proposals.value = false;
    greeting.value = greetingText("", 0, 0);
    replies.value = [...fallbackReplies(), RIGHTS_REPLY];
  }
}
watch(
  () => page.value || open.value,
  (value) => {
    if (!value) return;
    if (!lines.value.length) void loadGreeting();
    if (!conversationId.value) void loadRecent();
  },
  { immediate: true },
);

// Une question posée d'ailleurs : envoyée dès que le panneau ou la page Assistant s'affiche.
watch(
  [pending, open, page],
  () => {
    const question = pending.value;
    if (!question || busy.value || !(open.value || page.value)) return;
    pending.value = null;
    void send(question);
  },
  { immediate: true },
);

// Une question à compléter : posée dans le champ, le focus y va ; la personne l'envoie elle-même.
watch(
  [prefill, open, page],
  () => {
    const question = prefill.value;
    if (!question || !(open.value || page.value)) return;
    prefill.value = null;
    draft.value = question;
    void nextTick(() => input.value?.focus());
  },
  { immediate: true },
);

// « Confirmer », « Non merci », « Annuler » : seul un clic change quelque chose (docs/52).
const deciding = ref<number | null>(null);
const celebrated = ref<number | null>(null);
const DECISIONS = {
  confirm: "/api/assistant/actions/{action_id}/confirm",
  decline: "/api/assistant/actions/{action_id}/decline",
  undo: "/api/assistant/actions/{action_id}/undo",
} as const;


async function decide(action: ChatAction, decision: keyof typeof DECISIONS): Promise<void> {
  deciding.value = action.id;
  try {
    const { data } = await api.POST(DECISIONS[decision], { params: { path: { action_id: action.id } } });
    // Une action refusée : la phrase de son code (lib/erreursPhrases.ts, chargé à ce moment), jamais un texte reçu.
    const note = data ? data.note : "action_impossible";
    if (note) {
      const { phrase } = await import("../../lib/erreursPhrases");
      action.note = phrase(note, {}, phrase("action_impossible"));
    }
    if (!data) return;
    Object.assign(action, data, { note: action.note });
    if (!data.note && decision !== "decline") announceDataChanged();
    // Une candidature confirmée en « Poste obtenu » (statut engagement) : le moment de fête (docs/60 §2.1).
    if (decision === "confirm" && data.state === "done" && data.kind === "application_status" && data.label.endsWith("« Poste obtenu »")) {
      celebrated.value = action.id;
    }
  } finally {
    deciding.value = null;
  }
}

const DONE_TEXT: Record<string, string> = {
  done: "Fait.",
  undone: "Annulé : remis comme avant.",
  declined: "Laissé tel quel.",
  stale: "Plus à faire : rien n’a été changé.",
};

// « Nouvelle discussion » visible, l'effacement dans « ⋯ » (docs/74), confirmé sur place.
const headItems: MoreMenuItem[] = [
  { label: "Effacer la discussion", test: "assistant-erase", icon: "trash", danger: true, run: () => (confirmingErase.value = true) },
];
</script>

<template>
  <template v-if="available">
    <button
      v-if="!open && !page && !quiet && !fabHidden"
      ref="fab"
      type="button"
      class="assistant-fab"
      aria-label="Ouvrir l’assistant"
      data-test="assistant-open"
      @click="open = true"
    >
      <AssistantMascot :size="28" />
      <span class="assistant-fab-label">Assistant</span>
    </button>
    <div
      v-if="open || page"
      :class="['assistant-panel', page ? 'assistant-page' : 'side-panel-modeless side-panel-480']"
      :role="page ? 'region' : 'complementary'"
      :aria-label="page ? 'Assistant' : undefined"
      :aria-labelledby="page ? undefined : 'assistant-title'"
      :style="page ? undefined : { top: `${panelTop}px` }"
      data-test="assistant-panel"
      @keydown="onKey"
    >
      <header class="assistant-head">
        <!-- La page : le logo et le titre, comme une page d'onglet (D11) ; le crayon ouvre une nouvelle discussion. -->
        <h1
          v-if="page"
          class="assistant-page-title"
        >
          <BrandMark :size="28" />Assistant
        </h1>
        <h2
          v-else
          id="assistant-title"
          class="assistant-title"
        >
          <AssistantMascot
            :size="32"
            :mood="headMood"
          />Assistant
        </h2>
        <div class="assistant-head-actions">
          <IconButton
            v-if="page"
            icon="pencil"
            label="Nouvelle discussion"
            data-test="assistant-new"
            @click="startOver"
          />
          <!-- Panneau (planche AssistantOrdinateur du 1.12) : « Nouvelle » toujours là, la croix ronde à contour. -->
          <button
            v-else
            type="button"
            class="link side-panel-action"
            aria-label="Nouvelle discussion"
            data-test="assistant-new"
            @click="startOver"
          >
            Nouvelle
          </button>
          <MoreMenu
            v-if="lines.length"
            :items="headItems"
            label="Plus d’actions sur la discussion"
            test-id="assistant-more"
          />
          <IconButton
            v-if="!page"
            icon="close"
            class="assistant-close"
            label="Fermer l’assistant"
            data-test="assistant-close"
            @click="layer.hide(true)"
          />
        </div>
      </header>
      <InlineConfirm
        v-if="confirmingErase && lines.length"
        message="Effacer la discussion ? Elle ne pourra pas être retrouvée."
        confirm-label="Effacer"
        @confirm="erase"
        @cancel="confirmingErase = false"
        @keydown.esc.stop
      />

      <div
        ref="scroller"
        class="assistant-body"
        aria-live="polite"
      >
        <template v-if="!lines.length && (page || (proposals && greeting))">
          <div
            v-if="greeting"
            class="assistant-line assistant"
            data-test="assistant-greeting"
          >
            <AssistantMascot
              :size="page ? 32 : 28"
              class="assistant-line-mascot"
            />
            <div class="assistant-bubble">
              <p>{{ greeting }}</p>
            </div>
          </div>
          <div
            v-if="greeting"
            class="assistant-replies"
          >
            <template
              v-for="reply in replies"
              :key="reply.label"
            >
              <RouterLink
                v-if="reply.to"
                :to="reply.to"
                :aria-label="reply.aria"
                class="assistant-reply"
                data-test="assistant-reply"
              >
                <span class="with-icon">{{ reply.label }}<AppIcon name="arrow-right" /></span>
              </RouterLink>
              <button
                v-else
                type="button"
                class="assistant-reply"
                data-test="assistant-reply"
                @click="send(reply.label)"
              >
                {{ reply.label }}
              </button>
            </template>
          </div>
        </template>
        <template v-else-if="!lines.length">
          <!-- Avant la première question (planche « Illustrations », règle §4). -->
          <SceneIllustration
            name="assistant-vide"
            class="spot assistant-spot"
            sizes="(max-width: 820px) 260px, 424px"
          />
          <p class="muted assistant-intro">
            Pose une question sur tes offres, candidatures ou justificatifs ORP. Il propose, tu confirmes.
          </p>
          <div class="assistant-suggestions">
            <button
              v-for="suggestion in suggestions"
              :key="suggestion"
              type="button"
              class="chip"
              data-test="assistant-suggestion"
              @click="send(suggestion)"
            >
              {{ suggestion }}
            </button>
          </div>
        </template>
        <template v-if="!lines.length">
          <div
            v-if="recent.length"
            class="assistant-recent"
          >
            <p class="assistant-label">
              Discussions récentes
            </p>
            <button
              v-for="conversation in recent.slice(0, 6)"
              :key="conversation.id"
              type="button"
              class="assistant-recent-item"
              data-test="assistant-recent"
              @click="resume(conversation)"
            >
              <span>{{ conversation.title }}</span>
              <span class="muted">{{ dateInList(conversation.updated_at) }}</span>
            </button>
          </div>
        </template>

        <template
          v-for="(line, index) in lines"
          :key="index"
        >
          <!-- Pas de bulle vide (lot 11.3) : une réponse n'apparaît qu'avec son premier texte ou sa première action. -->
          <div
            v-if="line.role === 'user' || line.error || line.content || line.actions?.length"
            class="assistant-line"
            :class="[line.role, { error: line.error }]"
          >
            <!-- La mascotte devant chaque réponse (docs/97), sans cercle, 28 px (LISEZMOI du 8 novembre). -->
            <AssistantMascot
              v-if="line.role === 'assistant' && (line.content || line.actions?.length)"
              :size="page ? 32 : 28"
              :mood="lineMood(line)"
              class="assistant-line-mascot"
            />
            <div
              v-if="line.error"
              class="assistant-bubble"
              data-test="assistant-error"
            >
              <p class="assistant-plain">
                {{ line.content }}
              </p>
            </div>
            <p
              v-else-if="line.role === 'user'"
              class="assistant-plain"
            >
              {{ line.content }}
            </p>
            <div
              v-else
              class="assistant-bubble"
            >
              <template
                v-for="(block, b) in blocks(line.content)"
                :key="b"
              >
                <p v-if="block.kind === 'p'">
                  <template
                    v-for="(row, r) in block.lines"
                    :key="r"
                  >
                    <br v-if="r > 0">
                    <template
                      v-for="(part, p) in row"
                      :key="p"
                    >
                      <RouterLink
                        v-if="part.href && !part.external"
                        :to="part.href"
                        data-test="assistant-link"
                        @click="followLink"
                      >
                        {{ part.text }}
                      </RouterLink>
                      <a
                        v-else-if="part.href"
                        :href="part.href"
                        target="_blank"
                        rel="noopener noreferrer"
                      >{{ part.text }}<span class="visually-hidden"> (nouvel onglet)</span></a>
                      <strong v-else-if="part.bold">{{ part.text }}</strong>
                      <template v-else>
                        {{ part.text }}
                      </template>
                    </template>
                  </template>
                </p>
                <component
                  :is="block.ordered ? 'ol' : 'ul'"
                  v-else-if="block.kind === 'list'"
                >
                  <li
                    v-for="(item, i) in block.items"
                    :key="i"
                  >
                    <template
                      v-for="(part, p) in item"
                      :key="p"
                    >
                      <RouterLink
                        v-if="part.href && !part.external"
                        :to="part.href"
                        data-test="assistant-link"
                        @click="followLink"
                      >
                        {{ part.text }}
                      </RouterLink>
                      <a
                        v-else-if="part.href"
                        :href="part.href"
                        target="_blank"
                        rel="noopener noreferrer"
                      >{{ part.text }}<span class="visually-hidden"> (nouvel onglet)</span></a>
                      <strong v-else-if="part.bold">{{ part.text }}</strong>
                      <template v-else>
                        {{ part.text }}
                      </template>
                    </template>
                  </li>
                </component>
                <div
                  v-else
                  class="assistant-copy"
                >
                  <pre>{{ block.text }}</pre>
                  <CopyButton
                    :value="block.text"
                    test-id="assistant-copy"
                  />
                </div>
              </template>
              <RouterLink
                v-if="line.droits"
                :to="line.droits.to"
                class="assistant-rights-link"
                data-test="assistant-rights-link"
                @click="followLink"
              >
                Voir dans Tes droits<AppIcon name="chevron" />
              </RouterLink>
            </div>
            <RouterLink
              v-if="line.droits?.action"
              :to="{ path: line.droits.to, query: { agir: '1' } }"
              class="assistant-reply assistant-rights-action"
              data-test="assistant-rights-action"
              @click="followLink"
            >
              {{ line.droits.action }}
            </RouterLink>
            <p
              v-if="line.droits"
              class="assistant-rights-source"
            >
              <span data-test="assistant-rights-source">{{ line.droits.source }}</span>
            </p>
            <div
              v-for="action in line.actions ?? []"
              :key="action.id"
              :class="['assistant-action', action.state]"
              data-test="assistant-action"
            >
              <EngagementMoment
                v-if="celebrated === action.id && action.state === 'done'"
                @close="celebrated = null"
              />
              <p class="assistant-action-label">
                {{ action.label }}
              </p>
              <div
                v-if="action.state === 'proposed'"
                class="assistant-action-buttons"
              >
                <button
                  type="button"
                  class="secondary small"
                  :disabled="deciding === action.id"
                  data-test="assistant-action-decline"
                  @click="decide(action, 'decline')"
                >
                  Non merci
                </button>
                <button
                  type="button"
                  class="primary small"
                  :disabled="deciding === action.id"
                  data-test="assistant-action-confirm"
                  @click="decide(action, 'confirm')"
                >
                  Confirmer
                </button>
              </div>
              <p
                v-if="action.state === 'proposed' && action.note"
                class="hint"
                role="status"
              >
                {{ action.note }}
              </p>
              <p
                v-else-if="action.state !== 'proposed'"
                class="assistant-action-state"
                role="status"
              >
                <span>{{ action.note ?? DONE_TEXT[action.state] }}</span>
                <button
                  v-if="action.state === 'done'"
                  type="button"
                  class="link"
                  :disabled="deciding === action.id"
                  data-test="assistant-action-undo"
                  @click="decide(action, 'undo')"
                >
                  Annuler
                </button>
              </p>
            </div>
          </div>
          <!-- « Réessayer » sous la bulle de la panne, aligné sur les bulles (planches AssistantErreur*, 21.12). Pendant le
               décompte : « Réessayer dans N s », inactif mais atteignable au clavier (aria-disabled). -->
          <div
            v-if="line.error && line.retry"
            class="assistant-retry"
          >
            <button
              type="button"
              class="primary small"
              data-test="assistant-retry"
              :aria-disabled="line.wait || busy ? 'true' : undefined"
              @click="retry(line)"
            >
              {{ line.wait ? `Réessayer dans ${line.wait} s` : "Réessayer" }}
            </button>
          </div>
        </template>
        <!-- L'Assistant écrit (maquette du 8 novembre, lot 11.3) : le logo sans cercle et trois points dans une bulle de
             la forme d’une réponse, jusqu’au premier texte ; la bulle de la réponse prend alors sa place. -->
        <div
          v-if="waiting"
          class="assistant-line assistant assistant-waiting"
          role="status"
          aria-live="polite"
          data-test="assistant-waiting"
        >
          <AssistantMascot
            :size="page ? 32 : 28"
            mood="thinking"
            class="assistant-line-mascot"
          />
          <span
            class="assistant-bubble assistant-dots"
            aria-hidden="true"
          ><span /><span /><span /></span>
          <span class="visually-hidden">L’Assistant écrit…</span>
        </div>
      </div>

      <p
        v-if="focus?.label"
        class="assistant-focus"
        data-test="assistant-focus"
      >
        <span>À propos de : {{ focus.label }}</span>
        <IconButton
          icon="close"
          class="chip-remove"
          label="Ne plus parler de cet élément"
          data-test="assistant-focus-clear"
          @click="setFocus(null)"
        />
      </p>
      <p
        v-if="emptyHint && !draft.trim()"
        class="field-error assistant-empty"
        role="status"
      >
        Écris ta question.
      </p>
      <PlanLimit usage="chat" />
      <div
        v-if="picking"
        class="assistant-pick"
        data-test="assistant-pick"
      >
        <div class="assistant-pick-head">
          <p class="assistant-label">
            Joindre une candidature
          </p>
          <IconButton
            icon="close"
            label="Fermer la liste"
            data-test="assistant-pick-close"
            @click="picking = null"
          />
        </div>
        <p
          v-if="!picking.length"
          class="muted"
        >
          Aucune candidature pour l’instant.
        </p>
        <button
          v-for="choice in picking"
          :key="choice.id"
          type="button"
          class="assistant-recent-item"
          data-test="assistant-pick-item"
          @click="pickApplication(choice)"
        >
          <span>{{ choice.label }}</span>
        </button>
      </div>
      <p
        v-if="attachError || uploading"
        :class="attachError ? 'field-error' : 'muted'"
        role="status"
        data-test="assistant-attach-status"
      >
        {{ attachError || "Envoi du fichier…" }}
      </p>
      <input
        ref="fileInput"
        type="file"
        class="visually-hidden"
        :accept="'.pdf,.docx,.txt,.md'"
        tabindex="-1"
        aria-hidden="true"
        data-test="assistant-file"
        @change="onFile"
      >
      <!-- La zone de saisie commune (Composer, D25), en boîte comme celle de Claude (PR 19 du 10 novembre), avec « + »
           (un fichier, le CV ou une candidature) et le micro (dictée du navigateur, accord au premier appui, O-4). -->
      <div class="assistant-form">
        <Composer
          ref="input"
          v-model="draft"
          placeholder="Demander à l’Assistant"
          send-label="Envoyer"
          stacked
          mic
          :plus-items="plusItems"
          :attachments="attached ? [{ id: attached.id, label: attached.label }] : []"
          :accept="ACCEPT"
          :busy="busy || uploading || reached('chat')"
          data-test="assistant-input"
          @send="send"
          @attach="onAttach"
          @remove="attached = null"
        />
      </div>
      <!-- AS7 : sous le champ, sur la page comme dans le panneau. -->
      <p
        class="assistant-disclaimer"
        data-test="assistant-disclaimer"
      >
        L’Assistant peut se tromper. Relis toujours avant d’envoyer.
      </p>
    </div>
  </template>
</template>

<style>
/* Chargé avec le panneau (règle « Assistant chargé à la demande ») : ces règles ne pèsent pas sur les autres pages. */
/* Le panneau, sa tête, ses discussions et sa zone de saisie (venues de style.css le 18.12, pour la confirmation sur place). */
.assistant-panel { position: fixed; right: 1rem; bottom: 1rem; top: 5.2rem; z-index: 45; width: min(26rem, calc(100vw - 2rem)); display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); box-shadow: 0 18px 48px rgba(17, 17, 31, 0.18); overflow: hidden; }
.assistant-head { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); padding: var(--space-3) var(--space-4); border-bottom: 1px solid var(--divider); }
.assistant-body { flex: 1; overflow-y: auto; padding: var(--space-4); display: flex; flex-direction: column; gap: var(--space-3); }
.assistant-suggestions .chip { --reply-48: 48px; --reply-pad: 10px 20px; --reply-lh: 21px; min-height: var(--reply-48); padding: var(--reply-pad); border: var(--action-line) solid var(--primary-graphic); border-radius: var(--radius-pill); background: var(--surface); color: var(--primary-text); font-size: var(--font-label); font-weight: var(--weight-semibold); line-height: var(--reply-lh); text-align: left; }
.assistant-label { margin: var(--space-2) 0 var(--space-1); font-size: var(--font-caption); color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
/* « Joindre une offre de ma liste » (PR 19) : la liste des candidatures au-dessus de la zone de saisie, dans la colonne. */
.assistant-pick { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-1); max-height: 40vh; overflow-y: auto; padding: 0 var(--space-4); }
.assistant-pick-head { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
.assistant-pick-head .assistant-label { margin: 0; }
.assistant-recent { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-1); }
.assistant-recent-item { display: flex; justify-content: space-between; gap: var(--space-3); padding: var(--space-2) var(--space-2); border: 0; border-radius: var(--radius-sm); background: none; text-align: left; font-size: var(--font-small); cursor: pointer; color: var(--text); }
.assistant-recent-item { min-width: 0; max-width: 100%; min-height: var(--target-min); align-items: center; }
/* Discussions récentes (PR 19) : le titre se coupe, la date jamais ; rien ne dépasse la colonne. */
.assistant-recent-item span:first-child { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.assistant-recent-item span:last-child { flex: none; white-space: nowrap; }
.assistant-line { max-width: 92%; font-size: var(--font-small); line-height: var(--leading-normal); }
.assistant-line p { margin: 0 0 var(--space-2); }
.assistant-line p:last-child { margin-bottom: 0; }
.assistant-line ul, .assistant-line ol { margin: 0 0 var(--space-2); padding-left: var(--space-5); }
.assistant-line.user { align-self: flex-end; background: var(--accent-soft); padding: var(--space-2) var(--space-3); border-radius: var(--radius) var(--radius) var(--radius-sm) var(--radius); }
.assistant-line.assistant { align-self: flex-start; }
.assistant-plain { white-space: pre-wrap; }
.assistant-copy { margin: 0 0 var(--space-2); border: 1px solid var(--border); border-radius: var(--radius); background: var(--panel); padding: var(--space-2) var(--space-3); }
.assistant-copy pre { margin: 0 0 var(--space-1); white-space: pre-wrap; font-family: inherit; font-size: var(--font-small); }
.assistant-form { display: flex; gap: var(--space-2); align-items: flex-end; padding: var(--space-3) var(--space-4); border-top: 1px solid var(--divider); }
.assistant-focus { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); margin: 0; padding: var(--space-2) var(--space-4); border-top: 1px solid var(--divider); background: var(--accent-soft); font-size: var(--font-small); }
.assistant-focus span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* Panneau de l'ordinateur (Q9 du 9.12, planche AssistantOrdinateur du 1.12) : les pastilles d'action à la suite, à
   gauche, contour gris et texte foncé ; la croix ronde à contour de 44 px. */
.side-panel-modeless .assistant-replies { flex-direction: row; flex-wrap: wrap; align-items: center; padding-left: 0; }
.side-panel-modeless .assistant-reply { --reply-40: 40px; min-height: var(--reply-40); padding: 0 var(--space-4); border: 1.5px solid var(--line-strong); color: var(--text); font-size: var(--font-small); }
.side-panel-modeless .assistant-close { width: var(--target-min); height: var(--target-min); border: 1.5px solid var(--button-outline); border-radius: var(--radius-pill); background: var(--surface); }
/* Page Assistant du téléphone (planche Assistant du 19.11) : le crayon « Nouvelle discussion » en 20 px. */
.assistant-page .assistant-head-actions .icon-button .icon { width: var(--space-5); height: var(--space-5); }
</style>
