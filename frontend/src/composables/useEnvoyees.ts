// La logique des candidatures envoyées et du Suivi ORP, sortie telle quelle de views/ApplicationsView.vue le 22.12.2026
// (méthode « construire à neuf, puis remplacer », docs/decisions/2026-12-22-methode-nouveau-style.md) : la page de
// l'ordinateur et du Suivi ORP (ApplicationsView) et la page neuve des Envoyées du téléphone (pages/EnvoyeesTelephone)
// la partagent, sans la recopier. Aucun comportement n'a changé au déplacement : les commentaires d'origine suivent le code.
import { computed, nextTick, onActivated, onDeactivated, onMounted, onUnmounted, ref, watch } from "vue";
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
import type { LoadingRow } from "../components/LoadingBlocks.vue";
import { isNetworkError } from "../network";
import type { ApplicationFormValue } from "../components/ApplicationForm.vue";
import { errorMessage } from "../lib/erreurs";
import type { MoreMenuItem } from "../components/MoreMenu.vue";
import { applicationBody, applicationUpdateBody } from "../applicationBody";
import { needsFeedback } from "../lib/applications/applicationState";
import { useAssistant } from "../composables/useAssistant";
import { onReturn } from "../composables/useReturn";
import { dateInList, dateInSentence } from "../lib/dates/dates";
import { formatMonth, ofMonth, plural, shiftMonth } from "../lib/format/format";
import { useDataChanged } from "../composables/useDataChanged";
import { pageToast } from "../composables/useToast";
import { usePhone } from "../composables/usePhone";
import { sentCounts, sentFiltered, sentFilterOf, sentSorted, sentSortOf, type SentFilter, type SentSort } from "../lib/applications/sentFilters";
import { sentSections, type SentSection } from "../lib/applications/sentList";
import type OrpSheet from "../components/OrpSheet.vue";

export function useEnvoyees() {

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
    // que le refus du serveur, dit par la phrase de son code (lib/erreurs.ts).
    if (!result.data) {
      error.value = await errorMessage(result.error, "Enregistrement impossible pour l’instant : réessaie.");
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

  // « Supprimer » (décision du 18.12, planche CandidatureConfirmer) : le panneau a déjà demandé sur place ; supprimée
  // tout de suite, puis un toast, sans bandeau « Annuler » ; l'offre revient « en préparation ».
  // Vrai si c'est fait ; sinon InlineConfirm dit « Suppression impossible » sous ses boutons.
  async function remove(application: Application): Promise<boolean> {
    const { error } = await api.DELETE("/api/applications/{application_id}", { params: { path: { application_id: application.id } } }).catch(() => ({ error: true }));
    if (error !== undefined) return false;
    if (openId.value === application.id) openId.value = null;
    pageToast.value = `Candidature chez ${companyName(application.company)} supprimée`;
    await load();
    return true;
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
  // et l'adresse la garde sans entrée d'historique (on passe de l'une à l'autre ; un rechargement la retrouve, contrôle
  // du 20.12, N13) ; sinon, une entrée `?candidature=ID`, comme une offre.
  function openApplication(id: number): void {
    openId.value = id;
    if (route.query.candidature === String(id)) return;
    const to = { query: { ...route.query, candidature: String(id) } };
    void (twoColumns.value ? router.replace(to) : router.push(to));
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

  // Le retour d'entretien : le formulaire a déjà demandé sur place (décision du 18.12, planche RetourEntretienConfirmer) ;
  // supprimé tout de suite, puis un toast, sans bandeau « Annuler ».
  async function removeInterview(): Promise<boolean> {
    const id = interviewing.value?.interview?.id;
    if (!id) return false;
    const { error } = await api.DELETE("/api/interviews/{interview_id}", { params: { path: { interview_id: id } } }).catch(() => ({ error: true }));
    if (error !== undefined) return false;
    interviewing.value = null;
    pageToast.value = "Retour d’entretien supprimé";
    await load();
    return true;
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
  // Le squelette d'Envoyées (Kevin, 30.11.2026 : à la taille du contenu final) : le titre de la rubrique, puis les cartes
  // (et les filtres sur ordinateur), mesurés sur la démo à 390 et 1440 px. Plus de carte de l'objectif ORP (14.12).
  const LOADING_PHONE: LoadingRow[] = [
    { h: 40, w: "45%", bar: 18 }, { h: 87, gap: 10 }, { h: 87, gap: 10 }, { h: 87, gap: 10 }, { h: 87, gap: 10 },
  ];
  // Ordinateur : les filtres ont leur place grise dans `.sent-tools`, au-dessus de la liste, comme une fois
  // chargés (audit A4, lot R6) : la liste ne descend plus quand ils arrivent ; ici, le titre du jour puis les cartes.
  const LOADING_DESK: LoadingRow[] = [
    { h: 24, gap: 8, w: "35%" },
    { h: 104, gap: 10 }, { h: 104, gap: 10 }, { h: 104, gap: 10 }, { h: 104, gap: 10 }, { h: 104, gap: 10 },
  ];

  return {
    TODO_ROWS,
    phone,
    wideQuery,
    twoColumns,
    sentList,
    route,
    router,
    orpPage,
    orp,
    all,
    editing,
    error,
    loaded,
    noneSent,
    busy,
    selectedDay,
    month,
    monthItems,
    words,
    plain,
    wanted,
    matches,
    statusFilter,
    chosenSort,
    sentSort,
    chooseSort,
    syncSort,
    saveSort,
    worded,
    statusCounts,
    filtering,
    clearFilters,
    resetPhoneSentFilters,
    sections,
    rowsById,
    incomplete,
    toDeclare,
    sheet,
    monthMenu,
    firstIncomplete,
    dayTitle,
    bannerText,
    calendarLine,
    dayCards,
    showAllDeclare,
    declareShown,
    calendarKey,
    offline,
    load,
    go,
    today,
    edit,
    searchMode,
    addManual,
    celebrating,
    interviewWon,
    refused,
    celebrateIf,
    prepareWon,
    save,
    setStatus,
    remove,
    openId,
    openApplication,
    opened,
    shown,
    choosing,
    sentScreen,
    closeScreen,
    sentFiltersOpen,
    shownCount,
    resetSentFilters,
    fromPanel,
    editFromPanel,
    interviewFromPanel,
    prepareFromPanel,
    practiceFromPanel,
    interviewing,
    preparing,
    interviewError,
    debriefPage,
    pointInRendezVous,
    openInterview,
    interviewDay,
    saveInterview,
    removeInterview,
    proofCovers,
    submitted,
    confirmingCancel,
    submit,
    assistant,
    focusAssistant,
    LOADING_PHONE,
    LOADING_DESK,
  };
}
