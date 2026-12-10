<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onActivated, onDeactivated, onMounted, onUnmounted, ref, watch } from "vue";
import { companyName } from "../lib/format/companyName";
import { useRoute, useRouter } from "vue-router";

import {
  api,
  type Application,
  type ApplicationStatus,
  type Interview,
  type InterviewIn,
  type OrpMonth,
} from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import IconButton from "../components/IconButton.vue";
import LoadingBlocks, { type LoadingRow } from "../components/LoadingBlocks.vue";
import NetworkError from "../components/NetworkError.vue";
import { isNetworkError } from "../network";
import ApplicationCard from "../components/ApplicationCard.vue";
import OfferLine from "../components/OfferLine.vue";
import ApplicationPanel from "../components/ApplicationPanel.vue";
import SidePanel from "../components/SidePanel.vue";
import ApplicationForm, { type ApplicationFormValue } from "../components/ApplicationForm.vue";
import BottomSheet from "../components/BottomSheet.vue";
import DisclosureRow from "../components/DisclosureRow.vue";
// Le formulaire d'entretien ne s'ouvre qu'après un clic : chargé à la demande, comme l'Assistant (poids de Suivi, audit du 17.11).
const InterviewForm = defineAsyncComponent(() => import("../components/InterviewForm.vue"));
import InterviewPreparation from "../components/InterviewPreparation.vue";
import MomentScreen from "../components/MomentScreen.vue";
import OrpBlocks from "../components/OrpBlocks.vue";
import OrpGoalCard from "../components/OrpGoalCard.vue";
import OrpSearchRows from "../components/OrpSearchRows.vue";
import OrpSheet from "../components/OrpSheet.vue";
import SuiviCalendar from "../components/SuiviCalendar.vue";
import CardHead from "../components/CardHead.vue";
import EmptyState from "../components/EmptyState.vue";
import MoreMenu, { type MoreMenuItem } from "../components/MoreMenu.vue";
import EngagementMoment from "../components/EngagementMoment.vue";
import ShowMore from "../components/ShowMore.vue";
import SuccessCard from "../components/SuccessCard.vue";
import { applicationBody, applicationUpdateBody } from "../applicationBody";
import { needsFeedback } from "../lib/applications/applicationState";
import { useAssistant } from "../composables/useAssistant";
import { onReturn } from "../composables/useReturn";
import { dateInList, dateInSentence } from "../lib/dates/dates";
import { formatMonth, ofMonth, orpLeftLine, plural, shiftMonth } from "../lib/format/format";
import { useDataChanged } from "../composables/useDataChanged";
import { usePageReady } from "../composables/usePageTransition";
import { offerUndo } from "../composables/useUndo";
import InlineConfirm from "../components/InlineConfirm.vue";
import SentCard from "../components/SentCard.vue";
import SentDetail from "../components/SentDetail.vue";
import LinkedDetail from "../components/LinkedDetail.vue";
import LinkedPin from "../components/LinkedPin.vue";
import { usePhone } from "../composables/usePhone";
import { sentCounts, sentFiltered, sentFilterOf, sentSorted, sentSortOf, type SentFilter, type SentSort } from "../lib/applications/sentFilters";
import { sentSections, type SentSection } from "../lib/applications/sentList";
import SentFilterPanel from "../components/applications/SentFilterPanel.vue";
import SentFilters from "../components/SentFilters.vue";
import SentPhoneFilters from "../components/applications/SentPhoneFilters.vue";
// Les justificatifs du mois passé (§58 du 17.11) : seulement sur la page Suivi ORP du téléphone, chargés à part pour ne
// pas peser sur les autres vues de Candidatures (limite de poids js-suivi).
const OrpProofCard = defineAsyncComponent(() => import("../components/OrpProofCard.vue"));

// Deux pages sur les mêmes données (docs/139 étape 8b ; B7 et B8, Kevin, 2026-11-04) :
// - Candidatures › Envoyées (maquette Envoyees, 7.11.2026) : l'objectif ORP du mois et sa barre, puis les
//   candidatures en rubriques (À relancer, Entretiens, Cette semaine, Plus tôt), avec la carte d'À traiter ;
// - le Suivi ORP (/bilan/orp, maquette Orp) : le mois, l'objectif, le bandeau de la remise quand il est utile,
//   l'export, les recherches du mois, puis « Ajouter », « À déclarer » et le calendrier.
const TODO_ROWS = 3;
const { phone } = usePhone();
// Ordinateur dès 1 024 px (maquette du 8 novembre, CandidaturesOrdinateurB état « Envoyées ») : deux colonnes, la
// liste et la candidature choisie à droite, jamais vide (la première par défaut).
const { phone: wideQuery } = usePhone("(min-width: 1024px)");
const twoColumns = computed(() => wideQuery.value && !phone.value && !orpPage);
// La colonne liste reliée au détail (§11 du 15 novembre) : la flèche de la carte choisie entre dans l’encoche.
const sentList = ref<HTMLElement | null>(null);

const route = useRoute();
const router = useRouter();
const orpPage = route.name === "orp-month";
const orp = ref<OrpMonth | null>(null);
usePageReady(orpPage ? "orp-month" : "applications", () => !!orp.value);
const all = ref<Application[]>([]);
const editing = ref<{ id: number | null; value: ApplicationFormValue; focusAddress?: boolean } | null>(null);
const error = ref("");
const loaded = ref(false);
// Aucune candidature du tout (§13 du 15 novembre) : l’état vide, sans colonnes, sans objectif ni filtres.
const noneSent = computed(() => !orpPage && loaded.value && !all.value.length);
const busy = ref(false);
// ?jour=AAAA-MM-JJ (lien du rappel « fais le point », docs/23 §1) : le jour s'ouvre d'emblée.
const selectedDay = ref<string | null>(typeof route.query.jour === "string" ? route.query.jour : null);
const month = computed(() => orp.value?.month ?? "");
const monthItems = computed(() => all.value.filter((a) => a.orp_month === month.value));
// Le filtre par mots (poste, entreprise ; décision de Kevin, 27.10) : dans tous les mois, sans accents ni
// casse ; ?q= dans l'adresse, où mène « Tout voir (N) » de la recherche globale.
const words = ref(typeof route.query.q === "string" ? route.query.q : "");
function plain(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
const wanted = computed(() => plain(words.value).split(/\s+/).filter(Boolean));
function matches(a: Application): boolean {
  const text = plain(`${a.job_title} ${a.company} ${a.location ?? ""}`);
  return wanted.value.every((w) => text.includes(w));
}
// Le filtre des Envoyées (paquet du 11 novembre, PR 39) : les mots, un statut et le tri, gardés dans l'adresse
// (?q=, ?statut=relancer, ?tri=recentes). Les nombres des statuts comptent ce qui correspond aux mots.
const statusFilter = computed<SentFilter>({
  get: () => sentFilterOf(route.query.statut),
  set: (value) => void router.replace({ query: { ...route.query, statut: value === "toutes" ? undefined : value } }),
});
// Le tri est une préférence du compte, hors de l'historique (Kevin, 17.11, 14 h 07) : le choix vit ici, l'adresse le
// suit par replace. Revenir à une entrée d'avant (retour) ne change pas le tri : l'adresse reprend aussitôt le choix,
// et la liste ne montre jamais un autre tri que l'adresse (filterHistory.ts, « tri » neutre sur Envoyées).
const chosenSort = ref<SentSort>(sentSortOf(route.query.tri));
const sentSort = computed<SentSort>({
  get: () => chosenSort.value,
  set: (value) => {
    saveSort(value);
    chooseSort(value);
  },
});
function chooseSort(value: SentSort): void {
  chosenSort.value = value;
  syncSort();
}
function syncSort(): void {
  // L'adresse dit exactement le tri : une ancienne ?tri=anciennes (retiré le 8.12) disparaît aussi de l'adresse.
  const wanted = chosenSort.value === "relancer" ? undefined : chosenSort.value;
  if (route.name !== "applications" || route.query.tri === wanted) return;
  void router.replace({ query: { ...route.query, tri: wanted } });
}
watch(() => route.query.tri, syncSort);
// Le tri est gardé pour le compte (décision de Kevin du 15.11) : sans ?tri dans l'adresse, le tri enregistré revient ;
// chaque choix (et « Tout effacer ») est enregistré, jamais un simple changement d'adresse.
function saveSort(sort: SentSort): void {
  Promise.resolve(api.PUT("/api/sent-sort", { body: { sort } })).catch(() => undefined);
}
onMounted(async () => {
  if (route.query.tri !== undefined) {
    syncSort();
    return;
  }
  const saved = (await api.GET("/api/sent-sort").catch(() => undefined))?.data?.sort;
  if (saved === "recentes" && route.query.tri === undefined) chooseSort(saved);
});
const worded = computed(() => (wanted.value.length ? all.value.filter(matches) : all.value));
const statusCounts = computed(() => sentCounts(worded.value));
const filtering = computed(() => wanted.value.length > 0 || statusFilter.value !== "toutes");
// « Effacer les filtres » sous la liste : appliqué hors du panneau, il crée son entrée d’historique (Kevin, 17.11).
function clearFilters(): void {
  words.value = "";
  void router.push({ query: { ...route.query, q: undefined, statut: undefined } });
}
// « Tout effacer » de la feuille Filtres (téléphone) : les mots, le statut et le tri.
function resetPhoneSentFilters(): void {
  words.value = "";
  saveSort("relancer");
  chosenSort.value = "relancer";
  void router.replace({ query: { ...route.query, q: undefined, statut: undefined, tri: undefined } });
}
// Les rubriques d'Envoyées (« à relancer d'abord ») ; triées par date, une seule liste sans rubrique.
const sections = computed<SentSection[]>(() => {
  const items = sentFiltered(worded.value, statusFilter.value);
  if (sentSort.value === "relancer") return sentSections(items);
  return items.length ? [{ key: "earlier", title: "", items: sentSorted(items) }] : [];
});
// L'objectif du mois (maquette Envoyees) : « 6 sur 10 », la barre, et ce qui reste d'ici l'échéance ORP (§11).
const goal = computed(() => {
  const data = orp.value;
  if (!data?.target) return null;
  return {
    percent: Math.min(100, Math.round((data.count / data.target) * 100)),
    left: orpLeftLine(data.count, data.target, data.month, data.due_date),
  };
});
let wordsTimer: ReturnType<typeof setTimeout> | undefined;
watch(words, (value) => {
  clearTimeout(wordsTimer);
  wordsTimer = setTimeout(() => {
    const q = value.trim() || undefined;
    if (q !== route.query.q) void router.replace({ query: { ...route.query, q } });
  }, 300);
});
const rowsById = computed(() => new Map((orp.value?.rows ?? []).map((r) => [r.application_id, r])));
const incomplete = computed(() => new Set((orp.value?.rows ?? []).filter((r) => r.missing.length).map((r) => r.application_id)));
// À déclarer dans Job-Room (docs/85) : les candidatures du mois pas encore marquées déclarées,
// date · entreprise · poste ; un clic ouvre le panneau, avec l'offre et les champs à copier.
const toDeclare = computed(() =>
  (orp.value?.rows ?? [])
    .filter((r) => !r.declared_at)
    .map((r) => {
      const application = all.value.find((a) => a.id === r.application_id);
      const day = application ? dateInSentence(`${application.sent_at}T12:00:00`) : `le ${r.date}`;
      return { id: r.application_id, day, company: r.company, title: r.job_title, incomplete: r.missing.length > 0 };
    }),
);
// Le PDF et le CSV du mois, dans le « ⋯ » de la barre du mois (docs/85 §3).
const sheet = ref<InstanceType<typeof OrpSheet> | null>(null);
const monthMenu = computed<MoreMenuItem[]>(() => {
  const data = orp.value;
  if (!data) return [];
  return [
    { label: "Télécharger le PDF", test: "pdf", icon: "download", run: () => void sheet.value?.printPdf() },
    ...(data.searches.length
      ? [{ label: "PDF avec le journal des recherches", test: "pdf-with-searches", icon: "download" as const, count: data.searches.length, run: () => void sheet.value?.printPdf(true) }]
      : []),
    { label: "Télécharger en CSV (Excel)", test: "csv", icon: "download", href: `/api/orp/${data.month}/csv`, download: true },
  ];
});
const firstIncomplete = computed(() => monthItems.value.find((a) => incomplete.value.has(a.id)) ?? null);
const dayTitle = new Intl.DateTimeFormat("fr-CH", { weekday: "long", day: "numeric", month: "long" });
// Le bandeau des preuves (docs/134) : ce qui reste à faire, et pour quand.
const bannerText = computed(() => {
  const d = orp.value;
  if (!d) return "";
  const month = ofMonth(d.month);
  if (d.state === "remis" && d.submitted_at) return `Justificatifs ${month} remis ${dateInSentence(d.submitted_at)}.`;
  const due = dateInSentence(`${d.due_date}T12:00:00`);
  if (d.incomplete) return `Justificatifs ${month} : ${plural(d.incomplete, "ligne", "lignes")} à compléter, remise avant ${due}.`;
  return `Justificatifs ${month} prêts : à remettre avant ${due}.`;
});
// Les repliables du détail, comme ceux du Bilan (règles §3) : une icône, un titre et l'enseignement
// en une phrase, visible replié.
const calendarLine = computed(() => {
  const missing = monthItems.value.filter((a) => incomplete.value.has(a.id)).length;
  if (missing) return `${plural(missing, "candidature", "candidatures")} à compléter pour l’ORP`;
  const days = new Set(monthItems.value.map((a) => a.sent_at)).size;
  return days ? `${plural(days, "jour", "jours")} avec au moins une candidature` : "Aucune candidature ce mois-ci";
});
// Cartes du jour choisi : envoyées ce jour-là ou entretien ce jour-là.
const dayCards = computed(() => {
  const day = selectedDay.value;
  if (!day) return [];
  return all.value.filter(
    (a) =>
      a.sent_at === day ||
      (a.interview_at && new Date(a.interview_at).toISOString().slice(0, 10) === day) ||
      a.interviews?.some((i) => i.next_step_at === day),
  );
});

// À déclarer dans Job-Room (docs/133 §1) : trois lignes, « Afficher plus » pour le reste.
const showAllDeclare = ref(false);
const declareShown = computed(() => (showAllDeclare.value ? toDeclare.value : toDeclare.value.slice(0, TODO_ROWS)));
// Le calendrier replié s'ouvre de lui-même quand un jour est demandé (lien « fais le point »,
// assistant) : la clé le recrée, ouvert.
const calendarKey = ref(0);

// Une panne de réseau au chargement : l'écran « Pas de connexion » (planche « Illustrations »).
const offline = ref(false);
async function load(): Promise<void> {
  const wanted = typeof route.query.mois === "string" ? route.query.mois : undefined;
  try {
    const [sheet, list] = await Promise.all([
      api.GET("/api/orp", { params: { query: { month: wanted } } }),
      api.GET("/api/applications"),
    ]);
    orp.value = sheet.data ?? null;
    all.value = list.data ?? [];
    offline.value = false;
    loaded.value = true;
  } catch (cause) {
    if (!isNetworkError(cause)) throw cause;
    offline.value = true;
  }
}

function go(delta: number): void {
  selectedDay.value = null;
  void router.push({ query: { ...route.query, mois: shiftMonth(month.value, delta) } });
}

function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function edit(application: Application): void {
  error.value = "";
  editing.value = { id: application.id, value: { ...application } };
}

// Ouvert depuis le Bilan sur téléphone : la feuille « Ajouter une recherche » (Kevin, 02.12.2026, choix A).
const searchMode = ref(false);
watch(editing, (value) => {
  if (!value) searchMode.value = false;
});
function addManual(): void {
  error.value = "";
  editing.value = {
    id: null,
    value: {
      sent_at: selectedDay.value ?? today(),
      method: "electronique",
      assigned_by_orp: false,
      company: "",
      job_title: "",
      status: "en_attente",
    },
  };
}

// Une candidature qui passe en Engagement : le moment de fête, par-dessus la page (docs/60).
// Un entretien proposé : « Entretien décroché », en écran plein, et « Préparer l'entretien » (docs/141, 12).
// Un refus : une réponse qui encourage et propose la suite, jamais triste (docs/141, 13 ; règle des émoticônes).
type Moment = { id: number; company: string };
const celebrating = ref<string | null>(null);
const interviewWon = ref<Moment | null>(null);
const refused = ref<Moment | null>(null);
function celebrateIf(id: number, status: string | undefined, company: string): void {
  const before = all.value.find((a) => a.id === id)?.status;
  if (status === "engagement" && before !== "engagement") celebrating.value = company;
  else if (status === "entretien" && before !== "entretien" && before !== "engagement") interviewWon.value = { id, company };
  else if (status === "refus" && before !== "refus") refused.value = { id, company };
  // L'écran plein prend toute la place : le panneau de la candidature se ferme.
  if (interviewWon.value || refused.value) closeScreen();
}
// « Préparer l'entretien » ouvre la préparation de cette candidature.
function prepareWon(): void {
  preparing.value = all.value.find((a) => a.id === interviewWon.value?.id) ?? null;
  interviewWon.value = null;
}

async function save(value: ApplicationFormValue): Promise<void> {
  if (!editing.value) return;
  const result =
    editing.value.id === null
      ? await api.POST("/api/applications", { body: { ...applicationBody(value), offer_id: null } })
      : await api.PUT("/api/applications/{application_id}", {
          params: { path: { application_id: editing.value.id } },
          body: applicationUpdateBody(value),
        });
  // Les champs obligatoires se vérifient sous chaque champ (règles §4, Formulaire) : il ne reste ici
  // que le refus du serveur, dit tel quel.
  if (!result.data) {
    const detail = (result.error as { detail?: unknown } | undefined)?.detail;
    error.value = typeof detail === "string" ? detail : "Enregistrement impossible pour l’instant : réessaie.";
    return;
  }
  celebrateIf(editing.value.id ?? result.data.id, value.status, value.company);
  // Ajoutée depuis le Bilan sur téléphone : retour au Bilan (Kevin, 02.12.2026, PR 1027), au mois qu'on regardait.
  const backToBilan = searchMode.value;
  editing.value = null;
  if (backToBilan) {
    if (window.history.state?.back) router.back();
    else void router.push({ path: "/bilan", query: { vue: "orp" } });
    return;
  }
  await load();
}

async function setStatus(application: Application, status: ApplicationStatus): Promise<void> {
  await api.PUT("/api/applications/{application_id}", {
    params: { path: { application_id: application.id } },
    body: {
      ...applicationBody(application),
      status,
      status_reason: application.status_reason ?? null,
      interview_at: application.interview_at ?? null,
      interview_place: application.interview_place ?? null,
    },
  });
  celebrateIf(application.id, status, application.company);
  await load();
}

// Retirée tout de suite, « Annuler » pendant 6 s (docs/108 §1) ; l'offre revient « en préparation ».
async function remove(application: Application): Promise<void> {
  const before = all.value;
  all.value = before.filter((a) => a.id !== application.id);
  if (openId.value === application.id) openId.value = null;
  await offerUndo({
    message: `Candidature chez ${companyName(application.company)} supprimée`,
    commit: async (keepalive) => {
      const { error } = await api.DELETE("/api/applications/{application_id}", {
        params: { path: { application_id: application.id } },
        keepalive,
      });
      if (error !== undefined) return false;
      await load();
    },
    restore: () => {
      all.value = before;
    },
  });
}

// Panneau d'une candidature (docs/46 §3), depuis une carte ou la liste. Les formulaires
// (Modifier, entretien) s'ouvrent à sa place : ils passeraient sinon dessous.
const openId = ref<number | null>(null);
// Une candidature ouverte depuis Aujourd'hui (docs/95 §3) : `?candidature=ID`, avec son mois.
// Sans deux colonnes (téléphone, tablette), l'adresse porte la candidature ouverte : le retour du téléphone la
// ferme au lieu de quitter la page (audit du 17.11, N25). Quand `?candidature=` disparaît, l'écran se ferme.
watch(
  () => route.query.candidature,
  (id) => {
    if (typeof id === "string" && Number(id)) openId.value = Number(id);
    else if (!twoColumns.value) openId.value = null;
  },
  { immediate: true },
);
// Ouvrir une candidature depuis la liste, les blocs ORP ou « À déclarer » : sur deux colonnes, elle s'affiche à droite
// (pas d'entrée d'historique, on passe de l'une à l'autre) ; sinon, une entrée `?candidature=ID`, comme une offre.
function openApplication(id: number): void {
  openId.value = id;
  if (twoColumns.value || route.query.candidature === String(id)) return;
  void router.push({ query: { ...route.query, candidature: String(id) } });
}
const opened = computed(() => (openId.value === null ? null : (all.value.find((a) => a.id === openId.value) ?? null)));
// Sur téléphone, la candidature remplace la liste : elle s'ouvre en haut, et le retour (navigateur ou app) ramène la
// liste à la même position de défilement (Kevin, 17.11, point 1). Lu avant le rendu, quand la liste est encore là.
let listScroll: number | null = null;
watch(
  openId,
  (now, before) => {
    if (twoColumns.value) return;
    if (now !== null && before === null) {
      listScroll = window.scrollY;
      void nextTick(() => window.scrollTo(0, 0));
    } else if (now === null && before !== null && listScroll !== null) {
      const top = listScroll;
      listScroll = null;
      void nextTick(() => window.scrollTo(0, top));
    }
  },
  { flush: "pre" },
);
// « Ajouter » de « Il manque l’adresse de l’entreprise », sur l’écran de fin (corrections du 13.11 au soir, §8) :
// `?candidature=ID&modifier=adresse` ouvre « Modifier la candidature », le curseur dans l’adresse ; c’est elle que
// lit le suivi ORP. Une seule fois : le paramètre est retiré de l’adresse.
watch(
  () => [route.query.modifier, opened.value] as const,
  ([modifier, application]) => {
    if (modifier !== "adresse" || !application) return;
    error.value = "";
    editing.value = { id: application.id, value: { ...application }, focusAddress: true };
    const query = { ...route.query };
    delete query.modifier;
    void router.replace({ query });
  },
  { immediate: true },
);
// La notification « Comment s'est passé ton entretien ? » (Kevin, 16.11) : `?candidature=ID&retour=1` ouvre la
// candidature et « Faire le point » d'emblée, si le point reste à faire. Une candidature supprimée entre-temps :
// Envoyées s'ouvre normalement, sans erreur. Une seule fois : les paramètres sont retirés de l'adresse.
watch(
  () => [route.query.retour, loaded.value] as const,
  ([retour, ready]) => {
    if (retour !== "1" || !ready) return;
    const query = { ...route.query };
    delete query.retour;
    const application = opened.value;
    if (!application) {
      openId.value = null;
      delete query.candidature;
    } else if (needsFeedback(application)) {
      if (phone.value) {
        void router.replace(debriefPage(application));
        return;
      }
      if (wideQuery.value) {
        void router.replace(pointInRendezVous(application, null));
        return;
      }
      if (!twoColumns.value) openId.value = null;
      openInterview(application, null);
    }
    void router.replace({ query });
  },
  { immediate: true },
);
// À droite sur ordinateur : la candidature ouverte (?candidature=). Rien d'ouvert à l'arrivée (§36 du 16 novembre,
// décision de Kevin du 16.11) : « Choisis une candidature » à côté d'une liste qui en a.
const shown = computed(() => (twoColumns.value ? opened.value : null));
const choosing = computed(() => twoColumns.value && !shown.value && !noneSent.value && sections.value.some((section) => section.items.length > 0));
// Sur téléphone, hors du Suivi ORP, la candidature s'ouvre en écran poussé (§8.3) ; « ‹ Envoyées » revient à la liste.
const sentScreen = computed(() => phone.value && !orpPage);
function closeScreen(): void {
  openId.value = null;
  if (!route.query.candidature) return;
  if (window.history.state?.back) router.back();
  else {
    const query = { ...route.query };
    delete query.candidature;
    void router.replace({ query });
  }
}
// Le volet Filtres des Envoyées sur ordinateur (maquette du 14 novembre, §3) : il remplace la colonne liste.
const sentFiltersOpen = ref(false);
watch(twoColumns, (wide) => {
  if (!wide) sentFiltersOpen.value = false;
});
const shownCount = computed(() => sections.value.reduce((n, section) => n + section.items.length, 0));
function resetSentFilters(): void {
  saveSort("relancer");
  chosenSort.value = "relancer";
  void router.replace({ query: { ...route.query, statut: undefined, tri: undefined } });
}
function fromPanel<T extends unknown[]>(action: (...args: T) => unknown): (...args: T) => void {
  return (...args: T) => {
    openId.value = null;
    void action(...args);
  };
}
const editFromPanel = fromPanel(edit);
const removeFromPanel = fromPanel(remove);
const interviewFromPanel = fromPanel(openInterview);
const prepareFromPanel = fromPanel((application: Application) => {
  preparing.value = application;
});
// S'entraîner (docs/75), depuis le « ⋯ » des entretiens.
const practiceFromPanel = fromPanel((application: Application) => router.push({ name: "practice", params: { candidatureId: application.id } }));

// Retour d'entretien (docs/23) : formulaire ouvert depuis une carte.
const interviewing = ref<{ application: Application; interview: Interview | null } | null>(null);
const preparing = ref<Application | null>(null);
const interviewError = ref("");

// « Faire le point » sur téléphone : une page entière (planche FairePoint, accord de Kevin du 18.11.2026). Rouvrir un
// retour fait (« Voir le retour ») garde la fenêtre sur téléphone.
function debriefPage(application: Application): string {
  return `/entretien/${application.id}/faire-le-point`;
}

// Sur ordinateur (planche FairePointOrdinateur, §72m ; accord de Kevin du 19.11.2026) : « Faire le point » et « Voir le
// retour » ouvrent le panneau de droite de Rendez-vous. « Ajouter un autre entretien » garde la fenêtre complète.
function pointInRendezVous(application: Application, interview: Interview | null): string {
  return `/candidatures/rendez-vous-orp?rdv=${interview ? `retour-${interview.id}` : `point-${application.id}`}`;
}

function openInterview(application: Application, interview: Interview | null): void {
  if (phone.value && !interview && needsFeedback(application)) {
    void router.push(debriefPage(application));
    return;
  }
  if (wideQuery.value && !phone.value && (interview?.held_at || (!interview && needsFeedback(application)))) {
    void router.push(pointInRendezVous(application, interview));
    return;
  }
  interviewError.value = "";
  interviewing.value = { application, interview };
}

function interviewDay(application: Application): string | null {
  return application.interview_at ? new Date(application.interview_at).toISOString().slice(0, 10) : null;
}

async function saveInterview(value: InterviewIn): Promise<void> {
  const current = interviewing.value;
  if (!current) return;
  const result = current.interview
    ? await api.PUT("/api/interviews/{interview_id}", { params: { path: { interview_id: current.interview.id } }, body: value })
    : await api.POST("/api/applications/{application_id}/interviews", {
        params: { path: { application_id: current.application.id } },
        body: value,
      });
  if (!result.data) {
    interviewError.value = "Retour non enregistré : indique au moins ton ressenti global.";
    return;
  }
  interviewing.value = null;
  await load();
}

// Fermé tout de suite, supprimé au bout de 6 s, « Annuler » d'ici là (docs/108 §1).
async function removeInterview(): Promise<void> {
  const id = interviewing.value?.interview?.id;
  if (!id) return;
  interviewing.value = null;
  await offerUndo({
    message: "Retour d’entretien supprimé",
    commit: async (keepalive) => {
      const { error } = await api.DELETE("/api/interviews/{interview_id}", { params: { path: { interview_id: id } }, keepalive });
      if (error !== undefined) return false;
      await load();
    },
    // Rien n'est parti : le retour est toujours là, dans la candidature.
    restore: () => undefined,
  });
}

// Sur téléphone, la carte en tête du Suivi ORP porte la remise du mois précédent (PR 29) : le bandeau du mois ne la
// répète pas, il ne reste que pour « Compléter ».
const proofCovers = computed(
  () => phone.value && !!orp.value && orp.value.month === shiftMonth(today().slice(0, 7), -1) && (orp.value.state === "remis" || !firstIncomplete.value),
);

// Le moment « preuves remises » : la carte qui vient devant (docs/61 §1).
const submitted = ref<{ month: string; nextDue: string | null } | null>(null);
// Annuler la remise se confirme dans la page (docs/108 §1).
const confirmingCancel = ref(false);
async function submit(done: boolean): Promise<void> {
  confirmingCancel.value = false;
  if (!orp.value) return;
  busy.value = true;
  try {
    const month = orp.value.month;
    const params = { params: { path: { month } } };
    if (done) await api.PUT("/api/orp/{month}/submission", params);
    else await api.DELETE("/api/orp/{month}/submission", params);
    submitted.value = null;
    await load();
    if (done) {
      submitted.value = { month, nextDue: null };
      const next = await api.GET("/api/orp", { params: { query: { month: shiftMonth(month, 1) } } }).catch(() => null);
      if (submitted.value?.month === month) submitted.value = { month, nextDue: next?.data?.due_date ?? null };
    }
  } finally {
    busy.value = false;
  }
}

watch(
  () => route.query.mois,
  () => void load(),
);
// « Ajouter une recherche » depuis le Bilan (maquette du 8 novembre) : /bilan/orp?ajouter=1 ouvre le formulaire.
onMounted(() => {
  void load();
  if (route.query.ajouter === "1") {
    addManual();
    searchMode.value = phone.value;
    const query = { ...route.query };
    delete query.ajouter;
    void router.replace({ query });
  }
});
useDataChanged(load);

// Le mois affiché et le jour choisi : ce dont parle l'assistant (docs/24 §2.2).
const assistant = useAssistant();
function focusAssistant(): void {
  const m = month.value;
  const day = selectedDay.value;
  if (!m) return;
  const label = day
    ? dateInList(`${day}T12:00:00`)
    : formatMonth(m);
  assistant.setFocus({ month: m, day: day ?? undefined, label });
}
watch([month, selectedDay], focusAssistant, { immediate: true });
// Lien de l'assistant vers un jour, la page étant déjà ouverte : le calendrier s'ouvre.
watch(
  () => route.query.jour,
  (jour) => {
    if (typeof jour !== "string") return;
    selectedDay.value = jour;
    calendarKey.value += 1;
  },
);
onUnmounted(() => assistant.setFocus(null));
// Onglet gardé (KeptRouterView) : en partant, l'assistant ne parle plus de ce mois ; au retour, si.
onDeactivated(() => assistant.setFocus(null));
onActivated(focusAssistant);
onReturn(load);
// Le squelette d'Envoyées (Kevin, 30.11.2026 : à la taille du contenu final) : la carte de l'objectif ORP (et les filtres
// sur ordinateur), le titre du jour, puis les cartes, mesurés sur la démo à 390 et 1440 px.
const LOADING_PHONE: LoadingRow[] = [
  { h: 100 }, { h: 40, gap: 18, w: "45%", bar: 18 }, { h: 87, gap: 10 }, { h: 87, gap: 10 }, { h: 87, gap: 10 }, { h: 87, gap: 10 },
];
// Ordinateur : l'objectif et les filtres ont leur place grise dans `.sent-tools`, au-dessus de la liste, comme une fois
// chargés (audit A4, lot R6) : la liste ne descend plus quand ils arrivent ; ici, le titre du jour puis les cartes.
const LOADING_DESK: LoadingRow[] = [
  { h: 24, gap: 8, w: "35%" },
  { h: 104, gap: 10 }, { h: 104, gap: 10 }, { h: 104, gap: 10 }, { h: 104, gap: 10 }, { h: 104, gap: 10 },
];
</script>

<template>
  <MomentScreen
    v-if="interviewWon"
    scene="objectif"
    :title="`Entretien décroché chez ${companyName(interviewWon.company)}.`"
    line="Ta candidature a retenu l’attention."
    data-test="interview-moment"
  >
    <template #actions>
      <button
        type="button"
        class="button-link primary-link sent-screen-primary"
        data-test="interview-prepare"
        @click="prepareWon"
      >
        Préparer l’entretien
      </button>
      <button
        type="button"
        class="link sent-screen-next"
        data-test="interview-later"
        @click="interviewWon = null"
      >
        Plus tard
      </button>
    </template>
  </MomentScreen>
  <MomentScreen
    v-else-if="refused"
    icon="mail"
    :title="`Réponse de ${companyName(refused.company)}.`"
    line="Pas pour cette fois. Chaque candidature envoyée te rapproche d’un oui."
    data-test="refusal-moment"
  >
    <template #actions>
      <RouterLink
        to="/candidatures/offres"
        class="button-link primary-link sent-screen-primary"
        data-test="refusal-next"
      >
        Préparer la prochaine
      </RouterLink>
      <button
        type="button"
        class="link sent-screen-next"
        data-test="refusal-close"
        @click="refused = null"
      >
        Voir mes candidatures
      </button>
    </template>
  </MomentScreen>
  <section
    v-else
    :class="['jobs-body', { 'orp-page': orpPage, 'sent-columns': twoColumns && !noneSent, 'jobs-empty': noneSent, 'sent-panel-open': twoColumns && sentFiltersOpen, 'blocks-page orp-page-blocks': orpPage && phone }]"
  >
    <!-- Ordinateur (§3) : le volet Filtres à la place de la colonne liste ; le détail reste à droite. -->
    <SentFilterPanel
      v-if="twoColumns && sentFiltersOpen && !orpPage"
      v-model:filter="statusFilter"
      v-model:sort="sentSort"
      :counts="statusCounts"
      :total="shownCount"
      @reset="resetSentFilters"
      @close="sentFiltersOpen = false"
    />
    <aside
      v-if="shown"
      class="sent-detail"
      :aria-label="companyName(shown.company)"
      data-test="sent-detail"
    >
      <LinkedDetail :list="sentList">
        <SentDetail
          :application="shown"
          :orp-row="rowsById.get(shown.id) ?? null"
          @status="setStatus"
          @edit="editFromPanel"
          @remove="removeFromPanel"
          @interview="interviewFromPanel"
          @prepare="prepareFromPanel"
          @practice="practiceFromPanel"
          @changed="load"
        />
      </LinkedDetail>
    </aside>
    <aside
      v-else-if="choosing"
      class="sent-detail"
      aria-label="Aucune candidature ouverte"
    >
      <LinkedDetail :list="sentList">
        <EmptyState
          class="choose-detail"
          data-test="choose-detail"
          scene="choisis-candidature"
          title="Choisis une candidature"
          :width="340"
          :desktop-width="340"
        />
      </LinkedDetail>
    </aside>
    <!-- Ordinateur (§11 du 15 novembre) : la colonne liste, reliée au détail ; l’objectif et les filtres restent en
         haut, seules les cartes défilent. Ailleurs, la colonne n’existe pas pour la mise en page (display: contents). -->
    <div
      ref="sentList"
      :class="['sent-col', { 'linked-list': twoColumns && !noneSent }]"
    >
      <div
        v-if="orp && !orpPage && !(noneSent && orp.target)"
        class="sent-tools"
        :data-linked-tools="twoColumns || undefined"
      >
        <!-- L’objectif du mois, vers le Suivi ORP (maquette Envoyees) : le nombre, la barre, ce qui reste. Téléphone
             (planche du 14 novembre) : sans chevron ni « voir le bilan », la carte reste un lien. -->
        <RouterLink
          :to="goal ? '/bilan/orp' : { path: '/reglages', query: { rubrique: 'recherche' } }"
          class="sent-goal"
          data-test="goal"
        >
          <span class="sent-goal-head">
            <span>Objectif ORP {{ ofMonth(orp.month) }}</span>
            <span
              class="sent-goal-count"
              data-test="goal-count"
            >{{ goal ? `${orp.count} sur ${orp.target}` : "À indiquer" }}<AppIcon
              v-if="!phone"
              name="chevron"
              class="sent-goal-chevron"
            /></span>
          </span>
          <span
            v-if="goal"
            role="progressbar"
            :aria-valuenow="orp.count"
            aria-valuemin="0"
            :aria-valuemax="orp.target ?? 0"
            aria-label="Objectif ORP"
            class="sent-goal-bar"
          ><span :style="{ width: `${goal.percent}%` }" /></span>
          <span class="sent-goal-left">{{ goal ? (phone ? goal.left : `${goal.left} · voir le bilan`) : "Le nombre de recherches que l’ORP te demande chaque mois" }}</span>
        </RouterLink>
        <SentFilters
          v-if="twoColumns && loaded && all.length"
          v-model:words="words"
          v-model:filter="statusFilter"
          v-model:sort="sentSort"
          :counts="statusCounts"
          :panel="twoColumns"
          :open="sentFiltersOpen"
          @open="sentFiltersOpen = true"
        />
      </div>
      <!-- Le temps du chargement, sur ordinateur : la place de l’objectif et des filtres (une seule annonce, dans la liste). -->
      <div
        v-else-if="twoColumns && !orpPage && !orp && !offline"
        class="sent-tools"
        data-linked-tools
        aria-hidden="true"
      >
        <span
          class="loading-block"
          style="height: 90px"
        />
        <span
          class="loading-block"
          style="height: 44px; margin-top: 14px; margin-bottom: 4px"
        />
      </div>
      <LinkedPin
        v-if="twoColumns && shown"
        side="top"
        :title="shown.job_title"
        :sub="companyName(shown.company) ?? 'Entreprise non indiquée'"
        :name="shown.company ?? shown.job_title"
      />
      <div class="linked-cards">
        <template v-if="orp">
          <template v-if="orpPage">
            <!-- La tête de la sous-page (maquette Orp) : le retour au Bilan et le titre. -->
            <header class="orp-page-head">
              <RouterLink
                :to="{ path: '/bilan', query: { vue: 'orp' } }"
                class="icon-button icon-only"
                aria-label="Retour au Bilan"
                data-test="orp-back"
              >
                <AppIcon name="chevron-left" />
              </RouterLink>
              <h1>Suivi ORP</h1>
            </header>
            <!-- Téléphone : le mois précédent à remettre, ou remis, en tête (récapitulatif du 11 novembre, PR 29). -->
            <OrpProofCard
              v-if="phone"
              @changed="load()"
            />
            <!-- Les chevrons ‹ › de la maquette Orp ; pas de mois suivant après le mois en cours. -->
            <div class="month-nav orp-page-month">
              <IconButton
                icon="chevron"
                label="Mois précédent"
                class="orp-month-prev"
                data-test="prev-month"
                @click="go(-1)"
              />
              <strong data-test="month">{{ formatMonth(orp.month) }}</strong>
              <IconButton
                icon="chevron"
                label="Mois suivant"
                :disabled="orp.month >= today().slice(0, 7)"
                data-test="next-month"
                @click="go(1)"
              />
            </div>
            <!-- Téléphone (lot 18, §10.2 ; maquette Orp) : l'objectif, « À déclarer à l'ORP » et « Recherches du mois » en
                 blocs, l’export dans le dernier bloc. -->
            <OrpBlocks
              v-if="phone"
              :data="orp"
              @open="openApplication($event)"
              @export="sheet?.printPdf()"
            />
            <OrpGoalCard
              v-else
              :data="orp"
            />
            <!-- L'état des preuves du mois, juste sous l'objectif (B8) : une phrase, une action ; seulement s'il y
                 a à faire ou si elles sont remises (docs/134). -->
            <div
              v-if="orp.count && (orp.state !== 'en_cours' || firstIncomplete) && !proofCovers"
              :class="['today-banner', 'applications-banner', { done: orp.state === 'remis' }]"
              data-test="orp-banner"
            >
              <span data-test="state">{{ bannerText }}</span>
              <!-- Une action ORP à la fois (docs/22 §2). -->
              <button
                v-if="orp.state === 'remis'"
                type="button"
                class="link"
                :disabled="busy"
                data-test="cancel-submit"
                @click="confirmingCancel = true"
              >
                Annuler la remise
              </button>
              <button
                v-else-if="firstIncomplete"
                type="button"
                class="link"
                data-test="complete-next"
                @click="edit(firstIncomplete)"
              >
                Compléter
              </button>
              <button
                v-else
                type="button"
                class="link"
                :disabled="busy"
                data-test="submit"
                @click="submit(true)"
              >
                Marquer comme remis
              </button>
            </div>
            <InlineConfirm
              v-if="confirmingCancel && orp.state === 'remis'"
              message="Annuler la remise de ce mois ? Les justificatifs repassent « à remettre »."
              confirm-label="Annuler la remise"
              cancel-label="Garder la remise"
              @confirm="submit(false)"
              @cancel="confirmingCancel = false"
            />
            <!-- L'export du formulaire ; le CSV et le PDF avec le journal restent dans le « ⋯ » (docs/85 §3). -->
            <div class="orp-export-row">
              <button
                v-if="!phone"
                type="button"
                class="secondary orp-export"
                data-test="pdf"
                @click="sheet?.printPdf()"
              >
                <AppIcon name="download" />Exporter le formulaire (PDF)
              </button>
              <MoreMenu
                v-if="orp.count"
                :items="monthMenu.slice(1)"
                label="Plus d’actions sur le mois"
                test-id="orp-more"
              />
            </div>
            <OrpSheet
              ref="sheet"
              :data="orp"
              @reload="load"
            />
            <section
              v-if="!phone"
              class="orp-last orp-month-list"
              aria-labelledby="orp-month-title"
            >
              <h2 id="orp-month-title">
                <span>Recherches du mois</span>
                <span>{{ plural(orp.rows.length, "entrée", "entrées") }}</span>
              </h2>
              <OrpSearchRows
                :rows="orp.rows"
                open
                @open="openApplication($event)"
              />
            </section>
            <button
              type="button"
              class="pill add-application"
              data-test="add-application"
              @click="addManual"
            >
              <span class="with-icon"><AppIcon name="plus" />Ajouter une recherche</span>
            </button>
          </template>

          <EngagementMoment
            v-if="celebrating"
            :company="celebrating"
            @close="celebrating = null"
          />
          <SuccessCard
            v-if="submitted"
            name="preuves-orp"
            :title="`Justificatifs ${ofMonth(submitted.month)} remis`"
            test-id="submitted-moment"
            @close="submitted = null"
          >
            <p v-if="submitted.nextDue">
              Prochaine remise avant {{ dateInSentence(`${submitted.nextDue}T12:00:00`) }}.
            </p>
          </SuccessCard>

          <!-- Aucune candidature du tout (§13 du 15 novembre, EnvoyeesOrdinateurVide / EnvoyeesVide) : l’état vide commun,
               centré sur toute la largeur, sans la carte de l’objectif ni les filtres ; l’objectif devient la pastille. -->
          <EmptyState
            v-if="noneSent"
            scene="envoyees-vide"
            :width="161"
            :desktop-width="248"
            title="Aucune candidature envoyée"
            :pill="orp?.target ? `Objectif ORP ${ofMonth(orp.month)} : ${plural(orp.target, 'candidature', 'candidatures')}` : undefined"
            pill-icon="target"
            data-test="applications-none-yet"
          >
            <template #actions>
              <RouterLink
                to="/candidatures/offres"
                class="button-link primary-link"
              >
                <AppIcon name="arrow-right" />Voir les offres à préparer
              </RouterLink>
            </template>
          </EmptyState>
          <template v-else-if="loaded">
            <!-- Envoyées : les rubriques, la carte de Toutes (maquette Envoyees). -->
            <template v-if="!orpPage">
              <!-- Téléphone (maquette du 14 novembre, Envoyees, §3 et §6) : la recherche au-dessus des onglets, l’icône
                   Filtres dans l’en-tête, statuts et tri dans la feuille Filtres. -->
              <SentPhoneFilters
                v-if="phone"
                v-model:words="words"
                v-model:filter="statusFilter"
                v-model:sort="sentSort"
                :counts="statusCounts"
                :total="shownCount"
                @reset="resetPhoneSentFilters"
              />
              <SentFilters
                v-else-if="!twoColumns"
                v-model:words="words"
                v-model:filter="statusFilter"
                v-model:sort="sentSort"
                :counts="statusCounts"
                :panel="twoColumns"
                :open="sentFiltersOpen"
                @open="sentFiltersOpen = true"
              />
              <div
                v-if="filtering && !sections.length"
                class="sent-none"
                role="status"
                data-test="sent-none"
              >
                <p>Aucune candidature ne correspond</p>
                <button
                  type="button"
                  class="secondary"
                  data-test="sent-clear"
                  @click="clearFilters"
                >
                  Effacer les filtres
                </button>
              </div>
              <ul
                class="offer-cards sent-list"
                data-test="sent-list"
              >
                <template
                  v-for="section in sections"
                  :key="section.key"
                >
                  <li
                    v-if="section.title"
                    class="offer-day"
                    :data-test="`sent-section-${section.key}`"
                  >
                    <h2 class="offer-day-title">
                      <span class="offer-day-name">{{ section.title }}</span>
                      <span class="offer-day-count">{{ twoColumns ? section.items.length : plural(section.items.length, "candidature", "candidatures") }}</span>
                    </h2>
                  </li>
                  <li
                    v-for="application in section.items"
                    :key="application.id"
                  >
                    <SentCard
                      :application="application"
                      :section="section.key"
                      :selected="(shown?.id ?? openId) === application.id"
                      @select="openApplication(application.id)"
                    />
                  </li>
                </template>
              </ul>
            </template>
            <section
              v-if="orpPage && orp.count && !phone"
              class="dash-card suivi-todo suivi-declare"
              aria-label="À déclarer dans Job-Room"
              data-test="declare"
            >
              <CardHead
                title="À déclarer"
                :count="toDeclare.length || undefined"
              />
              <p
                v-if="!toDeclare.length"
                class="hint"
                data-test="declare-done"
              >
                Tout est déclaré.
              </p>
              <ul
                v-else
                class="today-rows"
              >
                <li
                  v-for="item in declareShown"
                  :key="item.id"
                >
                  <!-- La Ligne d'offre compacte (planche « Ligne d'offre ») : « Déclarer » à droite. -->
                  <OfferLine
                    :title="item.title"
                    :company="item.company"
                    :location="all.find((x) => x.id === item.id)?.location ?? null"
                    :state="`Envoyée ${item.day}${item.incomplete ? ' · à compléter' : ''}`"
                    :urgent="item.incomplete"
                    action="Déclarer"
                    :action-test="`declare-${item.id}`"
                    @select="openApplication(item.id)"
                    @action="openApplication(item.id)"
                  />
                </li>
              </ul>
              <ShowMore
                v-if="toDeclare.length > TODO_ROWS"
                v-model="showAllDeclare"
                :hidden="toDeclare.length - TODO_ROWS"
                test-id="declare-all"
              />
            </section>

            <!-- Le calendrier replié (règles §3.4), dans le Suivi ORP ; sur téléphone, le Suivi ORP s'arrête à
                 « À déclarer » (Kevin, 6.11). -->
            <section
              v-if="orpPage && !phone"
              class="bilan-detail suivi-detail"
              data-test="suivi-detail"
            >
              <DisclosureRow
                :key="calendarKey"
                :title="`Calendrier ${ofMonth(orp.month)}`"
                icon="calendar"
                :description="calendarLine"
                :start-open="!!selectedDay"
                data-test="detail-calendar"
              >
                <SuiviCalendar
                  :month="orp.month"
                  :applications="all"
                  :incomplete="incomplete"
                  :selected="selectedDay"
                  @select="selectedDay = selectedDay === $event ? null : $event"
                />
                <!-- Le jour choisi : ses candidatures, sous le calendrier. -->
                <section
                  v-if="selectedDay"
                  class="suivi-day"
                  data-test="day-panel"
                >
                  <h3 class="suivi-panel-title">
                    {{ dayTitle.format(new Date(`${selectedDay}T12:00:00`)) }}
                  </h3>
                  <p
                    v-if="!dayCards.length"
                    class="hint"
                  >
                    Aucune candidature ce jour-là.
                    <button
                      type="button"
                      class="link"
                      @click="addManual"
                    >
                      En ajouter une
                    </button>
                  </p>
                  <ul
                    v-else
                    class="today-rows"
                  >
                    <li
                      v-for="application in dayCards"
                      :key="application.id"
                    >
                      <ApplicationCard
                        :application="application"
                        :orp-row="rowsById.get(application.id) ?? null"
                        @open="openApplication($event.id)"
                        @status="setStatus"
                        @edit="edit"
                        @interview="openInterview"
                        @prepare="preparing = $event"
                        @changed="load"
                      />
                    </li>
                  </ul>
                </section>
              </DisclosureRow>
            </section>
          </template>
        </template>
        <NetworkError
          v-else-if="offline"
          @retry="load()"
        />
        <LoadingBlocks
          v-else-if="orpPage"
          :heights="['3rem', '22rem']"
        />
        <LoadingBlocks
          v-else
          :rows="phone ? LOADING_PHONE : LOADING_DESK"
        />
      </div>
      <LinkedPin
        v-if="twoColumns && shown"
        side="bottom"
        :title="shown.job_title"
        :sub="companyName(shown.company) ?? 'Entreprise non indiquée'"
        :name="shown.company ?? shown.job_title"
      />
    </div>
  </section>

  <!-- Téléphone (§8.3, EnvoyeeDetail) : la candidature est un écran poussé, par-dessus la liste et la barre d'onglets. -->
  <div
    v-if="opened && sentScreen"
    class="sent-screen"
    data-test="sent-screen"
  >
    <SentDetail
      phone
      :application="opened"
      :orp-row="rowsById.get(opened.id) ?? null"
      @close="closeScreen"
      @status="setStatus"
      @edit="editFromPanel"
      @remove="removeFromPanel"
      @interview="interviewFromPanel"
      @prepare="prepareFromPanel"
      @practice="practiceFromPanel"
      @changed="load"
    />
  </div>
  <SidePanel
    v-else-if="opened && !twoColumns"
    open
    :title="companyName(opened.company)"
    @close="closeScreen"
  >
    <ApplicationPanel
      :application="opened"
      :orp-row="rowsById.get(opened.id) ?? null"
      @status="setStatus"
      @edit="editFromPanel"
      @remove="removeFromPanel"
      @interview="interviewFromPanel"
      @prepare="prepareFromPanel"
      @practice="practiceFromPanel"
      @changed="load"
    />
  </SidePanel>
  <InterviewPreparation
    v-if="preparing"
    :application="preparing"
    @close="preparing = null"
  />
  <InterviewForm
    v-if="interviewing"
    :company="interviewing.application.company"
    :initial="interviewing.interview"
    :held-at="interviewing.interview?.held_at ?? interviewDay(interviewing.application)"
    :with-employer-feedback="['refus', 'engagement'].includes(interviewing.application.status ?? '')"
    :error="interviewError"
    @submit="saveInterview"
    @remove="removeInterview"
    @close="interviewing = null"
  />
  <!-- « + Ajouter une recherche » depuis le Bilan, sur téléphone (Kevin, 02.12.2026, choix A ; planche
       AjouterRechercheOrpTel corrigée) : la feuille du bas, trois champs, l’encart doux et « Ajouter la recherche ». -->
  <BottomSheet
    v-if="editing && searchMode"
    open
    title="Ajouter une recherche"
    class="search-sheet"
    data-test="search-sheet"
    @close="editing = null"
  >
    <ApplicationForm
      search
      form-id="add-search-form"
      title="Ajouter une recherche"
      :initial="editing.value"
      :with-status="false"
      :error="error"
      @submit="save"
      @close="editing = null"
    />
    <template #actions>
      <button
        type="submit"
        form="add-search-form"
        class="primary search-sheet-submit"
        data-test="save-search"
      >
        Ajouter la recherche
      </button>
    </template>
  </BottomSheet>
  <ApplicationForm
    v-else-if="editing"
    :title="editing.id === null ? 'Ajouter une candidature' : 'Modifier la candidature'"
    :initial="editing.value"
    :with-status="editing.id !== null"
    :focus-address="editing.focusAddress"
    :error="error"
    @submit="save"
    @close="editing = null"
  />
</template>
