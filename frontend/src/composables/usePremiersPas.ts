import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

import { api, QUIET, type AlertsPage, type CriteriaIn, type SettingsModel } from "../api/client";
import type { components } from "../api/schema";
import type { CriteriaSources } from "../components/WelcomeCriteria.vue";
import type { Level } from "../components/ProfileCompletionForm.vue";
import { errorMessage } from "../lib/erreurs";
import { useAssistant } from "./useAssistant";
import { useAuth } from "./useAuth";

// Les premiers pas du téléphone en 4 étapes (planches du 29.12, docs/maquette/2026-12-29/premiers-pas-alerte ; Kevin,
// 29.12.2026) : 1 Ton compte (la page d'invitation), 2 Ton CV, 3 Ce que tu cherches (6 questions), 4 Ton alerte jobup,
// puis « C'est prêt ». La logique vient de views/WelcomeView.vue, inchangée ; seul l'enchaînement suit les planches.
// L'étape gardée sur le serveur (welcome.step) : 1 le CV, 2 les questions, 3 l'alerte (inchangée depuis le 5.11, l'heure
// de chaque étape est notée par le serveur, step_times). `ecran` : l'écran montré, « pret » après l'alerte validée.
type Understanding = components["schemas"]["Understanding"];
type EcranPremiersPas = "cv" | "questions" | "alerte" | "pret";
const MAX_ROLES = 3;
const DUE_DAY = 5;
const RETRY_S = 5;
const ALERT_SITE = "jobup";
const UNREADABLE = "C’est une image scannée : le texte n’est pas lisible.";
const CV_QUESTION = "Je n’ai pas de CV à jour. Aide-moi à en créer un.";

function readFailure(status: number, answered: boolean): string {
  if (answered) return "jobA1 n’y a trouvé ni poste ni compétence.";
  if (status === 422) return UNREADABLE;
  if (status === 409) return "La lecture des CV n’est pas disponible pour le moment.";
  return "La lecture a échoué. Tu pourras réessayer depuis Profil.";
}

export function usePremiersPas() {
  const router = useRouter();
  const route = useRoute();
  const { me } = useAuth();
  const assistant = useAssistant();

  const ecran = ref<EcranPremiersPas>("cv");
  const loaded = ref(false);
  const criteria = ref<CriteriaIn | null>(null);
  const settings = ref<SettingsModel | null>(null);

  // Étape 2, le CV.
  const cvName = ref("");
  const cvId = ref<number | null>(null);
  const paused = ref(false);
  const retryIn = ref(0);
  let retryTimer: ReturnType<typeof setInterval> | undefined;
  const uploading = ref(false);
  // Le nom du fichier en cours d'import (planche OnboardingCVEnCours : le nom et « Import en cours »).
  const uploadName = ref("");
  const reading = ref(false);
  const readDone = ref(false);
  const cvError = ref("");
  // « Complétons ton profil » (WelcomeProfileStep) : CV absent ou pas lu, avant les questions.
  const completing = ref(false);
  const cvReason = ref("");
  const languageLevels = ref<Record<string, Level> | null>(null);
  const understanding = ref<Understanding | null>(null);
  const competences = computed(() => understanding.value?.chunks.filter((c) => c.kind === "competence").length ?? 0);
  const cvSkipped = ref(false);

  // Étape 3, les 6 questions (WelcomeQuestions) : 1 Postes, 2 Lieu, 3 Taux, 4 ORP, 5 Objectif (inscrit à l'ORP), 6 Langues.
  const roles = ref<string[]>([]);
  const picked = ref<string[]>([]);
  const places = ref<string[]>([]);
  const orp = ref<boolean | null>(null);
  const target = ref(10);
  const rate = ref<number | null>(null);
  const question = ref(1);
  const questionsBlock = ref<{ flush: () => void } | null>(null);
  const sources = ref<CriteriaSources>({ roles: "default", places: "default", rate: "default" });
  const cvUnread = computed(() => !!cvName.value && !reading.value && !paused.value && !understanding.value);
  const cvLanguages = computed(() => understanding.value?.languages ?? []);

  // Étape 4, l'alerte jobup : la première recherche active et l'adresse jobA1.
  const alerts = ref<AlertsPage | null>(null);
  const alertBusy = ref(false);
  // Rouverte depuis Aujourd'hui (`?etape=alerte`) ou les Alertes (`&retour=alertes`) : ses boutons y ramènent.
  const fromToday = route?.query.etape === "alerte";
  const backTo = route?.query.retour === "alertes" ? "/candidatures/alertes" : "/aujourdhui";
  const alertSearch = computed(() => alerts.value?.searches.find((s) => s.active) ?? null);
  const alertUrl = computed(() => alertSearch.value?.cells.find((c) => c.site === ALERT_SITE)?.url ?? null);
  // La partie la plus avancée de l'alerte (1 à 3), gardée sur le serveur ; elle ne baisse jamais, la validation l'efface.
  const alertStep = ref<number | null>(null);

  async function remember(changes: Record<string, unknown>): Promise<void> {
    await api.PUT("/api/welcome", { body: changes });
  }
  function setSources(changes: Partial<CriteriaSources>): void {
    const next = { ...sources.value, ...changes };
    if (JSON.stringify(next) === JSON.stringify(sources.value)) return;
    sources.value = next;
    void remember({ sources: next });
  }
  async function loadAlerts(): Promise<void> {
    const { data } = await api.GET("/api/alert-searches");
    if (data) alerts.value = data;
  }
  function alertReached(n: number): void {
    if (alertStep.value !== null && n <= alertStep.value) return;
    alertStep.value = n;
    void remember({ alert_step: n });
  }

  const ECRANS: EcranPremiersPas[] = ["cv", "questions", "alerte"];
  function go(next: EcranPremiersPas): void {
    if (next === "questions" && ecran.value === "cv") question.value = 1;
    ecran.value = next;
    const index = ECRANS.indexOf(next);
    if (index >= 0) void remember({ step: index + 2 });
    if (next === "alerte" && !alerts.value) void loadAlerts();
  }

  onMounted(async () => {
    const [state, found, saved] = await Promise.all([api.GET("/api/welcome"), api.GET("/api/criteria"), api.GET("/api/settings")]);
    if (found.data) {
      criteria.value = found.data.criteria;
      places.value = [...(found.data.criteria.locations ?? [])];
      rate.value = found.data.criteria.min_rate ?? null;
    }
    if (saved.data) {
      settings.value = saved.data;
      if (saved.data.orp_monthly_target) target.value = saved.data.orp_monthly_target;
    }
    if (state.data) {
      roles.value = [...(state.data.roles ?? [])];
      picked.value = [...roles.value];
      sources.value = { ...sources.value, ...(state.data.sources ?? {}), places: state.data.sources?.places === "user" ? "user" : "default" };
      alertStep.value = state.data.alert_step ?? null;
      if (state.data.goal === "job") orp.value = false;
      else if (state.data.goal === "orp") orp.value = true;
      // Reprendre là où on s'était arrêté : l'étape 1 (la page bleue d'avant) et 2 mènent au CV, 3 aux questions, 4 et
      // plus à l'alerte.
      if (state.data.status !== "done") ecran.value = state.data.step >= 4 ? "alerte" : state.data.step === 3 ? "questions" : "cv";
    }
    if (fromToday) ecran.value = "alerte";
    if (ecran.value === "alerte") await loadAlerts();
    loaded.value = true;
  });

  async function onCv(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (file) await upload(file);
  }

  async function upload(file: File): Promise<void> {
    uploading.value = true;
    uploadName.value = file.name;
    cvError.value = "";
    try {
      const { data, error } = await api.POST("/api/documents", {
        body: { file: "" },
        bodySerializer: () => {
          const form = new FormData();
          form.append("file", file);
          return form;
        },
      });
      if (data) {
        cvName.value = data.filename;
        cvId.value = data.id;
        understanding.value = null;
        cvReason.value = data.text_status === "empty" || data.text_status === "unreadable" ? UNREADABLE : "";
        void understand(data.id);
      } else {
        cvError.value = await errorMessage(error, "Ce fichier n’a pas pu être importé.");
      }
    } finally {
      uploading.value = false;
    }
  }

  // Le CV lu par l'IA (docs/121 §A), sans les coordonnées ; une coupure : la lecture reprend seule après 5 s.
  async function understand(documentId: number): Promise<void> {
    reading.value = true;
    stopRetry();
    try {
      const { data, response } = await api.POST("/api/documents/{document_id}/understand", { params: { path: { document_id: documentId } }, ...QUIET });
      if (!data || (!data.chunks.length && !data.roles.length)) {
        if (!cvReason.value) cvReason.value = readFailure(response.status, !!data);
        return;
      }
      understanding.value = data;
      const known = new Set(roles.value.map((r) => r.toLowerCase()));
      const foundRoles = data.roles.filter((r) => !known.has(r.toLowerCase()));
      roles.value = [...roles.value, ...foundRoles];
      picked.value = [...picked.value, ...foundRoles].slice(0, MAX_ROLES);
      const rateFound = !!data.min_rate && (rate.value === null || rate.value === data.min_rate);
      if (rateFound) rate.value = data.min_rate;
      setSources({
        ...(foundRoles.length && sources.value.roles !== "user" ? { roles: "cv" as const } : {}),
        ...(rateFound && sources.value.rate !== "user" ? { rate: "cv" as const } : {}),
      });
      saveChunks();
      // La barre et les étapes de la lecture finissent sous les yeux (0,4 s) avant de laisser la place (§53).
      readDone.value = true;
      await new Promise((done) => setTimeout(done, 400));
      readDone.value = false;
    } catch {
      understanding.value = null;
      if (cvId.value === documentId) pause(documentId);
    } finally {
      reading.value = false;
    }
  }
  function stopRetry(): void {
    clearInterval(retryTimer);
    retryTimer = undefined;
    paused.value = false;
    retryIn.value = 0;
  }
  function pause(documentId: number): void {
    paused.value = true;
    retryIn.value = RETRY_S;
    clearInterval(retryTimer);
    retryTimer = setInterval(() => {
      retryIn.value -= 1;
      if (retryIn.value <= 0) void understand(documentId);
    }, 1000);
  }
  onBeforeUnmount(() => clearInterval(retryTimer));

  // « Continuer » : les blocs lus rejoignent le profil, rattachés au CV. CV absent ou pas lu : « Complétons ton profil ».
  const cvConfirmed = ref(false);
  function confirmCv(): void {
    if (!understanding.value && !reading.value && !paused.value) {
      cvSkipped.value = !cvName.value;
      completing.value = true;
      return;
    }
    cvConfirmed.value = true;
    go("questions");
    saveChunks();
  }
  function saveChunks(): void {
    const found = understanding.value;
    if (!found || !cvConfirmed.value) return;
    for (const chunk of found.chunks.filter((c) => c.duplicate_of == null)) {
      void api.POST("/api/profile-chunks", {
        body: { kind: chunk.kind, title: chunk.title, content: chunk.content, tags: chunk.tags, active: true, document_id: cvId.value },
      });
    }
  }
  function profileDone(levels: Record<string, Level>): void {
    languageLevels.value = levels;
    completing.value = false;
    go("questions");
  }
  function profileLater(): void {
    completing.value = false;
    go("questions");
  }
  function profileFile(file: File): void {
    completing.value = false;
    cvSkipped.value = false;
    void upload(file);
  }

  function nextQuestion(): void {
    questionsBlock.value?.flush();
    if (question.value === 4 && orp.value === null) return;
    if (question.value >= 6) {
      void confirmCriteria();
      return;
    }
    question.value = question.value === 4 && !orp.value ? 6 : question.value + 1;
  }
  function back(): void {
    if (fromToday && ecran.value === "alerte") {
      void router.replace(backTo);
      return;
    }
    if (ecran.value === "questions" && question.value > 1) {
      question.value = question.value === 6 && !orp.value ? 4 : question.value - 1;
      return;
    }
    if (ecran.value === "alerte") {
      question.value = 6;
      go("questions");
      return;
    }
    if (ecran.value === "questions") go("cv");
  }

  // Les critères, les réglages et les postes partent ensemble, puis l'alerte (les recherches proposées en découlent).
  async function confirmCriteria(): Promise<void> {
    if (criteria.value) {
      criteria.value = {
        ...criteria.value,
        locations: places.value,
        min_rate: rate.value,
        remote_policy: "from_switzerland",
        language_levels: languageLevels.value ?? criteria.value.language_levels ?? {},
      };
    }
    const saving: Promise<unknown>[] = [];
    if (criteria.value) saving.push(api.PUT("/api/criteria", { body: criteria.value }));
    if (settings.value) {
      settings.value = { ...settings.value, orp_monthly_target: orp.value ? target.value : null, orp_due_day: DUE_DAY };
      saving.push(api.PUT("/api/settings", { body: settings.value }));
    }
    saving.push(remember({ step: 4, goal: orp.value ? "orp" : "job", roles: picked.value, ...(picked.value[0] ? { trade: picked.value[0] } : {}) }));
    if (me.value) me.value = { ...me.value, orp_followed: !!orp.value };
    ecran.value = "alerte";
    await Promise.all(saving);
    await loadAlerts();
  }

  // « C'est validé sur jobup » : jobup noté validé pour la première recherche (preuve en trois états, Kevin, 29.12),
  // l'étape gardée de l'alerte effacée, puis « C'est prêt ». Rouverte depuis Aujourd'hui ou les Alertes : on y retourne.
  async function alertDone(): Promise<void> {
    const search = alertSearch.value;
    if (alertBusy.value) return;
    alertBusy.value = true;
    try {
      if (search) await api.PUT("/api/alert-searches/{search_id}/sites/{site}", { params: { path: { search_id: search.id, site: ALERT_SITE } } });
    } finally {
      alertBusy.value = false;
    }
    alertStep.value = null;
    await remember({ alert_step: null, done: true, postponed: false });
    if (me.value) me.value = { ...me.value, welcome: "done" };
    if (fromToday) {
      await router.replace(backTo);
      return;
    }
    ecran.value = "pret";
  }
  // « Passer pour l'instant » : les premiers pas finis, l'alerte gardée où elle en est (la carte « Ton alerte jobup »
  // d'Aujourd'hui la reprend).
  async function alertLater(): Promise<void> {
    if (fromToday) {
      await router.replace(backTo);
      return;
    }
    await finish("/aujourdhui");
  }
  async function later(): Promise<void> {
    await remember({ postponed: true });
    if (me.value) me.value = { ...me.value, welcome: "postponed" };
    await router.replace("/aujourdhui");
  }
  async function askForCv(): Promise<void> {
    await remember({ postponed: true });
    if (me.value) me.value = { ...me.value, welcome: "postponed" };
    assistant.ask(CV_QUESTION);
    await router.replace({ name: "assistant" });
  }
  async function finish(to: string): Promise<void> {
    await remember({ done: true, postponed: false });
    if (me.value) me.value = { ...me.value, welcome: "done" };
    await router.replace(to);
  }

  return {
    ecran, loaded, completing, criteria,
    cvName, cvId, cvReason, cvError, cvSkipped, uploading, uploadName, reading, readDone, paused, understanding, competences,
    roles, picked, places, rate, orp, target, question, questionsBlock, sources, cvUnread, cvLanguages, languageLevels,
    alerts, alertBusy, alertUrl, alertStep, fromToday, assistantAvailable: assistant.available,
    MAX_ROLES, setSources, onCv, confirmCv, profileDone, profileLater, profileFile, nextQuestion, back,
    alertReached, alertDone, alertLater, later, askForCv, finish, loadAlerts,
  };
}
