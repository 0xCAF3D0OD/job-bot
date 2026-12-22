import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api, type Application } from "../api/client";
import type { components } from "../api/schema";
import { onReturn, useHere } from "./useReturn";
import { dateInSentence, meetingDate } from "../lib/dates/dates";
import { formatMonth, plural } from "../lib/format/format";
import { usePlan } from "./usePlan";
import { useSheetIdentity } from "../sheetIdentity";
import { errorMessage } from "../lib/erreurs";
import { appointmentMatches, interviewsToNote, meetingMatches, meetingsToNote, notedMeetings, searchWords, upcomingAppointments } from "../lib/orp/rendezVous";
import { usePhone } from "./usePhone";
import type { LoadingRow } from "../components/LoadingBlocks.vue";
import type { MoreMenuItem } from "../components/MoreMenu.vue";

// Candidatures › Rendez-vous : la logique de la page (déplacée telle quelle depuis views/OrpMeetingView.vue le 22.12),
// partagée par l'ordinateur (OrpMeetingView) et la page neuve du téléphone (pages/RendezVousTelephone.vue).
export function useRendezVous() {
  // Une case enregistrée tout de suite : « Enregistré », annoncé (WCAG 4.1.3).
  const savedAt = ref(0);

  const { aiNote } = usePlan();

  // Le rendez-vous ORP (docs/83) : la feuille pour le conseiller, tirée de tes données, sans IA.
  // Rien n'est envoyé à l'ORP : tu la télécharges, l'imprimes ou la lis toi-même.
  type Page = components["schemas"]["MeetingPage"];
  type Question = components["schemas"]["QuestionIO"];
  type Meeting = components["schemas"]["MeetingOut"];

  const page = ref<Page | null>(null);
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
      else writeMessage.value = await errorMessage(error, "Impossible de rédiger pour l’instant.");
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
  // `run` : InlineConfirm envoie, reste « occupé » pendant et dit « Suppression impossible » si ça échoue.
  const meetingConfirm = computed(() =>
    confirmingMeeting.value && meeting.value
      ? {
          message: `Supprimer le rendez-vous ORP ${dateInSentence(meeting.value.starts_at).replace(/^le /, "du ")} ?`,
          detail: "Tes questions et tes notes de préparation sont effacées aussi.",
          run: removeMeeting,
        }
      : null,
  );
  async function removeMeeting(): Promise<boolean> {
    message.value = "";
    const data = await api.DELETE("/api/orp-meeting").then(
      (r) => r.data,
      () => null,
    );
    if (!data) return false;
    confirmingMeeting.value = false;
    page.value = data;
    added.value = "Rendez-vous ORP supprimé";
    return true;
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
    message.value = await errorMessage(error, "Impossible d’enregistrer pour l’instant.");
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

  return {
    savedAt,
    aiNote,
    page,
    failed,
    editing,
    custom,
    identity,
    name,
    message,
    noting,
    writing,
    writeMessage,
    meeting,
    prep,
    monthTitle,
    pendingObligations,
    noApplications,
    started,
    todayIso,
    lateObligations,
    lateLine,
    conclusion,
    monthValue,
    blockersLine,
    dutiesValue,
    dayText,
    agreed,
    notingMeeting,
    outcomeSaved,
    writeSheet,
    sheetLink,
    startEditing,
    load,
    meetingSaved,
    adding,
    addingKind,
    openAdd,
    added,
    announce,
    selectAdded,
    orpAdded,
    interviewAdded,
    confirmingMeeting,
    meetingConfirm,
    removeMeeting,
    saveQuestions,
    toggle,
    addQuestion,
    phoneMeetingItems,
    meetingItems,
    route,
    router,
    phone,
    wide,
    sheetPart,
    sheetView,
    compact,
    wideView,
    applications,
    applicationsLoaded,
    preparing,
    loadApplications,
    formOpen,
    noMeetings,
    addFirst,
    query,
    words,
    searchEmpty,
    openSheet,
    nameLine,
    openName,
    viewSheetFromPrep,
    logRow,
    here,
    LOADING_PHONE,
    COLUMN,
    LOADING_DESK,
  };
}
