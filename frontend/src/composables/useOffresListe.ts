// La logique de la liste des offres (Candidatures › Offres), sortie telle quelle de views/OffersView.vue le 22.12.2026
// (méthode « construire à neuf, puis remplacer », docs/decisions/2026-12-22-methode-nouveau-style.md) : la page de
// l'ordinateur (OffersView) et la page neuve du téléphone (pages/OffresTelephone) la partagent, sans la recopier.
// Aucun comportement n'a changé au déplacement : les commentaires d'origine suivent le code.
import { computed, nextTick, onActivated, onDeactivated, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import { api, type Offer, type OfferFacets, type OrpMonth } from "../api/client";
import type { ApplicationFormValue } from "../components/ApplicationForm.vue";
import type SpontaneousFormType from "../components/SpontaneousForm.vue";
import type ManualOfferFormType from "../components/ManualOfferForm.vue";
import { applicationBody } from "../applicationBody";
import { companyName } from "../lib/format/companyName";
import { SCORE_DIG, dayKey, dayName, plural } from "../lib/format/format";
import { errorMessage } from "../lib/erreurs";
import { isNetworkError } from "../network";
import { displayTitle } from "../offerTitle";
import { firstGoal } from "./useGoalMoment";
import { onReturn, useHere } from "./useReturn";
import { usePhone } from "./usePhone";
import type { CollectBar, CollectWatch } from "./useCollectWatch";
import { useAssistant } from "./useAssistant";
import { activeChips, activeCount, scoreLabel, toQuery, useOfferFilters, viewPatch, type View } from "./useOfferFilters";
import { useDataChanged } from "./useDataChanged";
import { offerUndo } from "./useUndo";
import { useProfileEmpty } from "./useProfileEmpty";
import { useOfferSelection } from "./useOfferSelection";
import { useFocusMode } from "./useFocusMode";

// Les formulaires du panneau « Ajouter » (une offre, une candidature spontanée) se chargent à part de Candidatures,
// comme la feuille de la compatibilité (décision de Kevin du 18.11, 13 h 37) : la page s'ouvre plus légère. Ils sont
// préchargés dès que la page est affichée, pour que le panneau s'ouvre sans attente.
export const loadAddForms = () => import("../lib/addForms");
// L'écran qui suit « Marquer comme envoyée » et l'objectif atteint : chargés à part, comme dans Préparer (poids de
// Candidatures, compensation de la sélection multiple du 19.11), préchargés dès l'affichage de la page.
export const loadSent = () => Promise.all([import("../components/ApplicationSent.vue"), import("../components/GoalReached.vue")]);

export function useOffresListe() {
  const PAGE_SIZE = 50;
  // Sur téléphone, « Afficher n offres de plus » charge 20 offres par appui (prompt du 10 novembre, fin de soirée, PR 35 ;
  // Kevin : 50 au premier chargement, puis + 20).
  const MORE_SIZE = 20;

  const { filters, update, reset } = useOfferFilters();
  const items = ref<Offer[]>([]);
  const total = ref(0);
  const counts = ref<Record<View | "pending_all", number>>({
    to_review: 0,
    pending: 0,
    pending_all: 0,
    filtered_out: 0,
    later: 0,
    in_progress: 0,
    expired: 0,
    all: 0,
  });
  // Aucune offre du tout, ni filtre : un compte neuf (docs/128 §3).
  const noOffersYet = computed(() => counts.value.all === 0 && counts.value.expired === 0 && !activeCount(filters.value));
  const applying = ref<ApplicationFormValue | null>(null);
  // L'écran qui suit « Marquer comme envoyée » (docs/141, 8 et 9), à la place de la page.
  const sentMoment = ref<{ title: string; company: string; count: number | null; target: number | null; month: string; dueDate: string | null; followUpOn: string | null; applicationId: number; addressMissing: boolean } | null>(null);
  const goalMoment = ref<OrpMonth | null>(null);
  const applyError = ref("");
  const notice = ref("");
  const facets = ref<OfferFacets>({ sources: [], cantons: [], scores: [], unscored: 0, sure: 0, provisional: 0, rates: [], contracts: [], distances: [] });
  const loading = ref(false);
  // La fin de la phrase selon le statut regardé : « 4 offres nouvelles. », « 1 offre écartée. » (section 38 du 16.11).
  const VIEW_END: Record<string, [string, string]> = {
    pending: ["", ""],
    to_review: [" nouvelle", " nouvelles"],
    in_progress: [" en préparation", " en préparation"],
    later: [" pour plus tard", " pour plus tard"],
    filtered_out: [" écartée", " écartées"],
    expired: [" expirée", " expirées"],
    all: ["", ""],
  };
  // La phrase décrit la liste affichée, rien d'autre (Kevin, 2026-11-03) : « 35 offres en préparation. »,
  // « 12 offres avec ces filtres. » dans « Toutes ». Le nombre de « Toutes » sans filtre est counts.pending_all.
  // Avec les écartées ou les expirées en plus, la liste n'est plus seulement « Toutes » : « affichées ».
  const sentenceEnd = computed(() => {
    const f = filters.value;
    const mixed = f.view === "pending" && (f.showFilteredOut || f.showExpired);
    const [one, many] = mixed ? [" affichée", " affichées"] : (VIEW_END[f.view] ?? ["", ""]);
    return `${shownTotal.value > 1 ? many : one}${activeCount(f) ? " avec ces filtres" : ""}`;
  });
  const failed = ref(false);
  // Une panne de réseau (planche « Illustrations ») : l'écran « Pas de connexion », qui réessaie seul.
  const offline = ref(false);
  // « Réessayer » après une connexion perdue : le feston d'attente jusqu'à la réponse (maquette ErreurConnexion).
  const retrying = ref(false);
  const firstLoaded = ref(false);
  const selectedId = ref<number | null>(null);
  const chunkTitles = ref<Record<number, string>>({});
  const filtersOpen = ref(false);
  const { phone } = usePhone();
  // Ordinateur à partir de 1 024 px (maquette CandidaturesOrdinateur, 7.11.2026) : la barre d'outils monte dans
  // l'en-tête, à côté des vues ; la liste (560 px) et la fiche défilent chacune dans sa colonne.
  const { phone: wide } = usePhone("(min-width: 1024px)");
  // Sous 360 px, l’exemple tient en entier : « Rechercher », le détail passe dans le nom lu (Kevin, 14.12, point 7).
  const { phone: tiny } = usePhone("(max-width: 359.98px)");
  // Barre d'outils (1.6.55) : « Filtrer » ouvre un panneau sous le bouton (ordinateur) ou une feuille en
  // bas de l'écran (téléphone) ; les filtres actifs restent visibles en pastilles sous la barre.
  const chips = computed(() => activeChips(filters.value));
  // Aucune offre avec ces filtres, sur téléphone (AucuneOffre, §13 et §17 du 15 novembre) : les filtres actifs passent en
  // pastilles sous le titre, sans la rangée du haut ni le bloc « Autres offres ».
  const phoneEmptyFiltered = computed(() => phone.value && !loading.value && items.value.length === 0 && activeCount(filters.value) > 0);
  // Ordinateur aussi (AucuneOffreOrdinateur du 2.12) : les pastilles sous le titre de l'état vide, pas au-dessus de la recherche.
  const chipsInEmpty = computed(() => (phone.value || wide.value) && !loading.value && items.value.length === 0 && activeCount(filters.value) > 0);
  // « Voir aussi les offres à creuser (N) » (point 9, Kevin, 11.12) : avec un plancher de note au-dessus de 50, le nombre
  // d'offres notées de 50 au plancher, avec les autres filtres ; lu dans facets.scores (tranches de 5 points, calculées
  // sans le filtre de note), rien de plus demandé au serveur. Le lien abaisse le plancher à 50.
  const digCount = computed(() => {
    const min = filters.value.minScore;
    if (min === null || min <= SCORE_DIG || filters.value.maxScore !== null) return 0;
    return facets.value.scores.slice(SCORE_DIG / 5, Math.ceil(min / 5)).reduce((sum, n) => sum + n, 0);
  });
  // Aucune offre avec des filtres : sur ordinateur, l'écran prend toute la largeur (AucuneOffreOrdinateur).
  const emptyWithFilters = computed(() => !loading.value && items.value.length === 0 && activeCount(filters.value) > 0);
  // Aucune offre du tout (§13 du 15 novembre) : l'état vide commun, centré sur toute la largeur, sans colonne de fiche.
  const noneYet = computed(() => !loading.value && !failed.value && items.value.length === 0 && noOffersYet.value);
  // Rien encore (décision de Kevin du 15.11, b) : ni recherche, ni filtres, ni « + » tant qu'aucune offre n'est arrivée.
  // Pendant le premier chargement, les outils restent (Kevin, 30.11.2026 : le squelette à la taille de la page finale).
  const bare = computed(() => firstLoaded.value && noOffersYet.value && !failed.value && items.value.length === 0);
  // « Collecter maintenant » (CandidaturesVideAlertes ; réponse de Kevin du 2.12) : le même lancement que dans les
  // Réglages, suivi jusqu'à la fin ; la liste se relit, ou la barre noire dit ce qui s'est passé. Le suivi reste ici : la
  // liste qui se relit remplace un instant l'état vide par les blocs de chargement.
  // Le suivi est chargé au premier appui (limite de poids de la page) ; une seule promesse, même après deux appuis.
  const collecting = ref(false);
  const collectBar = ref<CollectBar>(null);
  let collectWatcher: CollectWatch | undefined;
  let collectLoad: Promise<CollectWatch> | undefined;
  const watcher = () =>
    (collectLoad ??= import("../composables/useCollectWatch").then(({ collectWatch }) =>
      (collectWatcher = collectWatch(async () => {
        await load();
        return items.value.length > 0;
      }, collecting, collectBar)),
    ));
  onUnmounted(() => collectWatcher?.stop());
  const collectNow = async () => (await watcher()).collect();
  const collectRetry = () => collectWatcher?.retry();
  const holdCollectBar = (held: boolean) => collectWatcher?.holdBar(held);
  // L'encart « alerte illisible » du téléphone (paquet listes-80 du 18.12 ; Kevin, 18.12, 22 h 31) : seul le nombre
  // d'alertes dont le dernier e-mail, de moins de 7 jours, n'a pas pu être lu. Rien si la demande échoue.
  const unreadableAlerts = ref(0);
  async function loadUnreadableAlerts(): Promise<void> {
    if (!phone.value) return;
    const { data } = await api.GET("/api/searches/unreadable").catch(() => ({ data: undefined }));
    unreadableAlerts.value = data?.count ?? 0;
  }
  const filterLabel = computed(() => {
    const active = chips.value.length ? `, ${plural(chips.value.length, "filtre actif", "filtres actifs")}` : "";
    // Téléphone (planche CandidaturesFiltre du paquet listes-80) : « Filtres, 1 actif ».
    if (phone.value) return chips.value.length ? `Filtres, ${plural(chips.value.length, "actif", "actifs")}` : "Filtres";
    return active ? `Filtrer${active}` : undefined;
  });
  const filterAnchor = ref<HTMLElement | null>(null);
  const filterToggle = ref<HTMLButtonElement | null>(null);
  const filterPanel = ref<HTMLElement | null>(null);
  // Ordinateur (maquette du 8 novembre, D24) : le panneau des filtres remplace la colonne liste ; le titre prend le focus.
  function openFilters(): void {
    filtersOpen.value = true;
    void nextTick(() => document.getElementById("offers-filters-title")?.focus({ preventScroll: true }));
  }
  function closeFilters(): void {
    filtersOpen.value = false;
    void nextTick(() => filterToggle.value?.focus({ preventScroll: true }));
  }
  // Un clic hors du panneau le referme (ordinateur) ; sur téléphone, c'est le voile.
  function onPointerDown(event: PointerEvent): void {
    if (!filtersOpen.value || phone.value) return;
    if (event.target instanceof Node && (filterAnchor.value?.contains(event.target) || filterPanel.value?.contains(event.target))) return;
    filtersOpen.value = false;
  }
  // Candidature spontanée (docs/39) : sans annonce, préparée comme une offre.
  const spontaneousOpen = ref(false);
  // Ajouter une offre trouvée ailleurs (docs/111), aussi par « Partager vers jobA1 » sur Android :
  // /candidatures/offres?ajouter=1&url=…&text=… ouvre le formulaire, lien ou texte déjà là.
  const manualOpen = ref(false);
  const shared = ref<{ url: string | null; text: string | null }>({ url: null, text: null });

  const selected = computed(() => items.value.find((o) => o.id === selectedId.value) ?? null);

  // Les offres « Loin » (note sous 50) cachées sur téléphone (maquette Candidatures, Kevin 2026-11-06) : un lien en
  // bas de liste les montre, avec leur nombre (les tranches de note du serveur, toute la liste). Pas quand un
  // filtre de note est posé : il dit déjà quoi montrer. Une offre sans note reste visible.
  const FAR_BELOW = SCORE_DIG;
  const showFar = ref(false);
  const hidesFar = computed(() => phone.value && filters.value.minScore === null && filters.value.maxScore === null);
  const farCount = computed(() => facets.value.scores.slice(0, FAR_BELOW / 5).reduce((sum, n) => sum + n, 0));
  // Le nombre que disent la phrase et « Afficher n offres » : la liste montrée, sans les offres « Loin » cachées.
  const shownTotal = computed(() => (hidesFar.value && !showFar.value ? Math.max(0, total.value - farCount.value) : total.value));
  const shown = computed(() =>
    hidesFar.value && !showFar.value
      ? items.value.filter((o) => o.score === null || o.score === undefined || o.score >= FAR_BELOW || o.id === pinnedId.value)
      : items.value,
  );
  // Bas de liste sur téléphone (PR 35) : les offres qui restent à charger dans la liste montrée, et combien le prochain
  // appui en ajoute (« Afficher 12 offres de plus · 12 restantes »).
  const remaining = computed(() => (items.value.length < total.value ? Math.max(0, shownTotal.value - shown.value.length) : 0));
  const nextCount = computed(() => Math.min(MORE_SIZE, remaining.value));
  const moreLabel = computed(() => `Afficher ${plural(nextCount.value, "offre", "offres")} de plus`);
  const remainingLabel = computed(() => ` · ${remaining.value} ${remaining.value > 1 ? "restantes" : "restante"}`);

  // Tri « Par date » (docs/73 §3) : une ligne par jour (« Aujourd'hui », « Hier », « Jeudi
  // 15 octobre ») et les offres du jour dessous, sans leur date ; heure suisse.
  // Offre ouverte par un lien (?offre=) hors de la vue : posée en tête, sans ligne de jour, et
  // comptée dans aucun jour.
  const pinnedId = ref<number | null>(null);
  // Offre renotée depuis sa fiche (Kevin, 16.11) : si sa nouvelle note la sort des filtres, elle reste en tête,
  // ouverte, avec la pastille « Hors de tes filtres », jusqu'au prochain changement de filtre ou au départ de la page. Si
  // son statut change ensuite (écartée, gardée…), elle suit la règle commune.
  const outside = ref<Offer | null>(null);
  const outsideId = computed(() => (pinnedId.value === outside.value?.id ? pinnedId.value : null));
  // Une offre dont l'état change (gardée, écartée, remise dans Nouvelles) reste à sa place, avec son nouvel état,
  // jusqu'à ce qu'on quitte la liste : filtre changé ou page quittée (K5, réponse de Kevin à Q4 du 17.11). La liste
  // rechargée ne la rend plus : on la remet à sa position.
  const moved = new Map<number, { offer: Offer; index: number }>();
  function withMoved(listed: Offer[]): Offer[] {
    const out = [...listed];
    for (const [id, { offer, index }] of [...moved].sort((a, b) => a[1].index - b[1].index)) {
      if (!out.some((o) => o.id === id)) out.splice(Math.min(index, out.length), 0, offer);
    }
    return out;
  }
  // Sortir une offre de la liste, et l'y remettre à sa place exacte (« Écarter » puis « Annuler », K5 amendée le 19.11).
  function withoutOffer(id: number): Offer[] {
    return items.value.filter((o) => o.id !== id);
  }
  function withOffer(offer: Offer, index: number): Offer[] {
    const out = withoutOffer(offer.id);
    out.splice(Math.min(index, out.length), 0, offer);
    return out;
  }
  // « Nouvelle note : 38. Elle sort de ton filtre « 50 et + ». », sous la note de la fiche.
  const outsideNote = computed(() => {
    const offer = selected.value;
    const f = filters.value;
    if (!offer || offer.id !== outsideId.value || offer.score === null || offer.score === undefined) return null;
    const out = (f.minScore !== null && offer.score < f.minScore) || (f.maxScore !== null && offer.score > f.maxScore);
    return out ? `Nouvelle note : ${offer.score}. Elle sort de ton filtre « ${scoreLabel(f)} ».` : null;
  });
  const byDay = computed(() => !phone.value && filters.value.sort === "day");
  // À traiter (C2, C8) : les offres en préparation viennent d'abord (le serveur les met en tête) ; triées
  // par jour, elles ont leur propre titre, « En préparation », avant les jours.
  function groupKey(offer: Offer): string {
    return filters.value.view === "pending" && offer.status === "preparing" ? "preparing" : dayKey(offer.first_seen_at);
  }
  const dayCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const offer of shown.value) {
      if (offer.id === pinnedId.value) continue;
      const key = groupKey(offer);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  });
  type Day = { name: string; count: string; n: number };
  function dayHeader(index: number): Day | null {
    const offer = shown.value[index];
    if (!offer || offer.id === pinnedId.value) return null;
    const key = groupKey(offer);
    // « En préparation » a toujours son titre de section (Kevin, 2026-11-05, et maquette CandidaturesOrdinateur) :
    // les cartes n'ont pas d'étiquette.
    const previous = shown.value.slice(0, index).filter((o) => o.id !== pinnedId.value).at(-1);
    // Téléphone : pas de titre dans la liste, l'onglet « Les plus proches » est au-dessus (paquet listes-onglets du 18.12).
    if (phone.value) return null;
    if (!byDay.value && key !== "preparing") return null;
    if (previous && groupKey(previous) === key) return null;
    const n = dayCounts.value.get(key) ?? 0;
    return { name: key === "preparing" ? "En préparation" : dayName(offer.first_seen_at), count: plural(n, "offre", "offres"), n };
  }
  // Une liste à plat (lignes de jour et offres) pour que chaque offre s'anime seule (docs/60 §3).
  const rows = computed(() =>
    shown.value.flatMap((offer, index) => {
      const day = dayHeader(index);
      const card = { key: `offer-${offer.id}`, day: null as Day | null, offer };
      return day ? [{ key: `day-${offer.id}`, day, offer: null }, card] : [card];
    }),
  );
  const route = useRoute();
  const router = useRouter();
  const assistant = useAssistant();

  // Ordinateur (≥ 1 024 px) : les deux colonnes tiennent dans la fenêtre, sous l'en-tête ; la hauteur part du haut
  // de la grille, relu au chargement et au redimensionnement (bandeau de démo, pastilles de filtres).
  const grid = ref<HTMLElement | null>(null);
  // Liste reliée au détail (§11 du 15 novembre) : la flèche de la carte choisie entre dans l'encoche de la zone de détail.
  const listEl = ref<HTMLElement | null>(null);
  const linked = computed(() => wide.value && !phone.value);
  const gridTop = ref(0);
  function measureGrid(): void {
    if (grid.value) gridTop.value = Math.round(grid.value.getBoundingClientRect().top + window.scrollY);
  }
  // Sur ordinateur, rien n'est ouvert à l'arrivée ni après « Écarter » (§36 du 16 novembre, décision de Kevin du
  // 16.11) : sans ?offre=, la colonne de droite montre « Choisis une offre ».
  watch(wide, () => void nextTick(measureGrid));
  // La colonne de droite sans offre ouverte (§36) : seulement à côté d'une liste qui a des offres.
  const choosing = computed(() => linked.value && !selected.value && !failed.value && firstLoaded.value && !emptyWithFilters.value && !bare.value && items.value.length > 0);

  // L'offre ouverte est l'élément dont parle l'assistant (docs/24 §2.2).
  function focusAssistant(offer: Offer | null): void {
    assistant.setFocus(offer ? { offerId: offer.id, label: `offre ${offer.title}${companyName(offer.company) ? ` chez ${companyName(offer.company)}` : ""}` } : null);
  }
  watch(selected, (offer) => {
    focusAssistant(offer);
    // Après la navigation d'ouverture encore en cours, sinon l'offre se rouvrirait.
    if (!offer) void opening.then(() => leaveOffer());
  });

  // L'offre ouverte dans l'adresse : sur téléphone, la sous-page /candidatures/offres/12 (O1) ; sur ordinateur,
  // ?offre=12 à côté de la liste. Les filtres de la liste restent dans l'adresse.
  // Sur ordinateur, ?offre= passe avant le chemin : sinon /offres/384?offre=675 rouvrait toujours la 384 (Kevin, 6.11).
  const routeOfferId = (): number => Number(phone.value ? route.params.id || route.query.offre : route.query.offre || route.params.id);
  // Fermer la sous-page revient à la liste par l'historique : même défilement, mêmes filtres, et le geste de
  // retour d'iOS fait la même chose. Arrivé directement sur la sous-page, on remplace l'adresse.
  function leaveOffer(): void {
    if (route.params.id) {
      const back = (window.history.state as { back?: string } | null)?.back;
      if (back?.startsWith("/candidatures/offres") && !/\/offres\/\d/.test(back)) router.back();
      else void router.replace({ name: "offers", params: {}, query: route.query });
    } else if (route.query.offre) void router.replace({ query: { ...route.query, offre: undefined } });
  }

  // Lien de l'assistant : /candidatures/offres?offre=12 ouvre l'offre, même hors de la liste.
  async function openFromQuery(): Promise<void> {
    const id = routeOfferId();
    if (!Number.isInteger(id) || id <= 0) return;
    // Sur téléphone, un lien ?offre= devient la sous-page.
    if (phone.value && route.query.offre) {
      void router.replace({ name: "offers", params: { id: String(id) }, query: { ...route.query, offre: undefined } });
      return;
    }
    // Sur ordinateur, la sous-page (« Retour à l'offre » de la préparation, ou l'écran élargi) devient ?offre=.
    if (!phone.value && route.params.id) {
      void router.replace({ name: "offers", params: {}, query: { ...route.query, offre: String(id) } });
      return;
    }
    if (!items.value.some((o) => o.id === id)) {
      const { data } = await api.GET("/api/offers/{offer_id}", { params: { path: { offer_id: id } } });
      if (!data) return;
      // Deux ouvertures en même temps (l'ajout et l'adresse) : l'offre n'est posée qu'une fois.
      if (!items.value.some((o) => o.id === id)) items.value = [data, ...items.value];
      pinnedId.value = id;
    }
    // Arrivée directe sur une fiche (lien, rechargement, retour) : elle s'affiche tout de suite, sans le fondu qui la
    // mêlait à la liste (audit A1, 3.12.2026). Le fondu reste pour une offre ouverte depuis la liste.
    if (selectedId.value !== id) instantDetail();
    selectedId.value = id;
  }
  const detailInstant = ref(false);
  function instantDetail(): void {
    detailInstant.value = true;
    void nextTick(() => requestAnimationFrame(() => (detailInstant.value = false)));
  }
  // L'adresse suit l'offre ouverte : « Retour » du navigateur la referme (Nielsen 3, audit du
  // 22.10.2026).
  watch(
    () => [route.params.id, route.query.offre, phone.value],
    () => {
      if (routeOfferId()) void openFromQuery();
      else selectedId.value = null;
    },
  );

  // Ouvrir une offre de la liste : l'adresse change, et le focus passe à son titre (le lecteur
  // d'écran et le clavier suivent, audit du 22.10.2026).
  let opening: Promise<unknown> = Promise.resolve();
  function selectOffer(id: number): void {
    selectedId.value = id;
    if (phone.value) {
      if (route.params.id !== String(id)) opening = router.push({ name: "offers", params: { id: String(id) }, query: route.query });
    } else if (route.query.offre !== String(id)) opening = router.push({ query: { ...route.query, offre: String(id) } });
    void nextTick(() => focusDetailTitle());
  }
  // Téléphone, fiche refermée : le focus revient sur la carte de l'offre dans la liste, qui n'est plus inerte.
  watch(selectedId, (now, before) => {
    if (!phone.value || now !== null || before === null) return;
    void nextTick(() => document.querySelector<HTMLElement>(`[data-offer-row="${before}"] .list-card`)?.focus({ preventScroll: true }));
  });
  // La fiche du téléphone arrive une ou deux images après (sa zone sombre est chargée à part) : le titre prend le focus
  // dès qu'il est là, sinon le focus resterait sur la carte de la liste cachée dessous (contrôle du 20.12, N3).
  function focusDetailTitle(tries = 30): void {
    const title = document.querySelector<HTMLElement>("[data-test=offer-detail-title]");
    if (title) title.focus({ preventScroll: true });
    else if (tries > 0) requestAnimationFrame(() => focusDetailTitle(tries - 1));
  }

  // Sélection multiple (§72q, Kevin le 19.11) : « Sélectionner » à droite du premier titre de section ; chaque carte devient
  // une case à cocher ; « Toutes les expirées · N » coche d'un coup les offres expirées ou retirées ; « Écarter N offres »
  // retire les cartes tout de suite et les écarte en un seul appel à la fin du bandeau « N offres écartées · Annuler »
  // (durée commune des bandeaux) ; « Annuler » les remet à leur place. Échap, la croix ou « Annuler » quittent sans rien écarter. Sur téléphone,
  // l'en-tête et la barre du bas laissent la place à ceux de la sélection (mode concentration).
  const selection = useOfferSelection();
  const { focus } = useFocusMode();
  const selectable = (o: Offer) => o.status !== "applied" && o.status !== "ignored";
  const isExpired = (o: Offer) => !!o.expired_at && o.status !== "applied";
  const expiredIds = computed(() => shown.value.filter((o) => selectable(o) && isExpired(o)).map((o) => o.id));
  const allExpired = computed(() => expiredIds.value.length > 0 && expiredIds.value.every((id) => selection.checked.value.has(id)));
  // Le lien n'apparaît qu'à côté du premier titre de section (planches Candidatures et CandidaturesOrdinateurAucuneOuverte).
  const firstDayKey = computed(() => rows.value.find((row) => row.day)?.key ?? null);
  const canSelect = computed(() => !selection.selecting.value && shown.value.some(selectable));

  // Toute la liste est chargée avant de cocher : le nombre de « Toutes les expirées » dit vrai, pas seulement la page vue.
  async function startSelection(): Promise<void> {
    selectedId.value = null;
    if (filtersOpen.value) closeFilters();
    selection.start();
    if (phone.value) focus.value = true;
    let guard = 20;
    while (selection.selecting.value && items.value.length < total.value && !failed.value && guard-- > 0) await load(true, 200);
  }

  function stopSelection(): void {
    selection.stop();
    focus.value = false;
  }

  function toggleExpired(): void {
    selection.setMany(expiredIds.value, !allExpired.value);
  }

  function discardSelected(): void {
    const ids = shown.value.filter((o) => selection.checked.value.has(o.id) && selectable(o)).map((o) => o.id);
    if (!ids.length) return;
    const taken = ids
      .map((id) => ({ offer: items.value.find((o) => o.id === id)!, index: items.value.findIndex((o) => o.id === id) }))
      .sort((a, b) => a.index - b.index);
    const gone = new Set(ids);
    items.value = items.value.filter((o) => !gone.has(o.id));
    total.value = Math.max(0, total.value - ids.length);
    stopSelection();
    void offerUndo({
      message: ids.length > 1 ? `${ids.length} offres écartées` : "1 offre écartée",
      commit: async (keepalive) => {
        const { error } = await api.POST("/api/offers/discard", { body: { ids }, keepalive });
        if (error) {
          notice.value = "Les offres n’ont pas pu être écartées.";
          return false;
        }
        await load();
        return true;
      },
      // Rien n'est parti au serveur : les cartes reviennent à leur place exacte.
      restore: () => {
        for (const { offer, index } of taken) items.value = withOffer(offer, index);
        total.value += ids.length;
      },
    });
  }

  // Quitter Offres (autre onglet, autre page) éteint la sélection et rend la barre du bas.
  onUnmounted(stopSelection);

  // Android partage souvent le lien dans le texte (« Titre https://… ») : on l'en sort.
  // L'adresse est nettoyée avant d'ouvrir : le panneau ajoute une entrée d'historique pour le bouton retour, et la
  // retire en se fermant. Ouvert avant le nettoyage, ce retour ramenait sur « ?ajouter=1 » et le panneau se rouvrait
  // (Échap, la croix et le clic à l'extérieur ne le fermaient plus).
  async function openShared(): Promise<void> {
    if (!route.query.ajouter) return;
    const pick = (key: string) => (typeof route.query[key] === "string" ? String(route.query[key]).trim() : "");
    const sharedText = [pick("title"), pick("text")].filter(Boolean).join("\n");
    const found = pick("url") || sharedText.match(/https:\/\/\S+/)?.[0] || "";
    const rest = sharedText.replace(found, "").trim();
    shared.value = { url: found || null, text: found ? null : rest || null };
    await router.replace({ query: { ...route.query, ajouter: undefined, url: undefined, text: undefined, title: undefined } });
    manualOpen.value = true;
  }
  watch(() => route.query.ajouter, () => void openShared());

  function openManual(): void {
    shared.value = { url: null, text: null };
    manualOpen.value = true;
  }

  // Tout est examiné (1.6.50) : la vue « À examiner » est vide alors que le compte a des offres.
  const allReviewed = computed(
    () => !noOffersYet.value && filters.value.view === "pending" && counts.value.pending_all === 0 && !activeCount(filters.value),
  );

  // « + Ajouter » sur ordinateur (MODIFICATIONS du 9 novembre, §2.6 ; maquettes CandidaturesOrdinateurAjouter et
  // CandidaturesOrdinateurSpontanee) : un seul panneau, deux onglets, « Une offre » et « Candidature spontanée ».
  const ADD_TABS = [
    { value: "offer", label: "Une offre", test: "add-tab-offer" },
    { value: "spontaneous", label: "Candidature spontanée", test: "add-tab-spontaneous" },
  ];
  const addTab = computed<string>({
    get: () => (spontaneousOpen.value ? "spontaneous" : "offer"),
    set: (value) => {
      spontaneousOpen.value = value === "spontaneous";
      manualOpen.value = value !== "spontaneous";
    },
  });
  // Le bouton du pied du panneau parle pour le formulaire affiché (libellé, attente).
  const manualForm = ref<InstanceType<typeof ManualOfferFormType> | null>(null);
  const spontaneousForm = ref<InstanceType<typeof SpontaneousFormType> | null>(null);
  function closeAdd(): void {
    manualOpen.value = false;
    spontaneousOpen.value = false;
  }

  // L'offre ajoutée (ou déjà là) s'ouvre ; écartée par les critères, elle est gardée avec la raison.
  async function manualAdded(result: {
    id: number;
    existing: boolean;
    status: string;
    reasons: string[];
    filled?: string[];
    filled_values?: Record<string, string>;
  }): Promise<void> {
    manualOpen.value = false;
    // Complétée (Kevin, 17.11) : « {n} information(s) ajoutée(s) à l'offre » avec « Annuler », comme Écarter (6 s) ;
    // « Annuler » remet vides les champs remplis.
    const values = result.filled_values ?? {};
    const added = Object.keys(values).length;
    if (added) {
      void offerUndo({
        message: added > 1 ? `${added} informations ajoutées à l’offre` : "1 information ajoutée à l’offre",
        commit: () => true,
        restore: async () => {
          await api.POST("/api/offers/manual/{offer_id}/unfill", { params: { path: { offer_id: result.id } }, body: values });
          await load();
        },
      });
    }
    notice.value = added
      ? ""
      : result.existing
        ? "Elle était déjà dans ta liste"
        : result.status === "filtered_out"
          ? `Offre ajoutée. Tes critères l’écartent (${result.reasons.join(" ; ")}) : elle est dans « Écartées ». Sa note arrive dans un instant.`
          : "Offre ajoutée : sa note arrive dans un instant.";
    await load();
    await router.replace({ query: { ...route.query, offre: String(result.id) } });
    await openFromQuery();
    if (result.existing && !result.filled?.length) void flash(result.id);
    else if (!result.existing) awaitScore(result.id);
  }
  // Ajoutée, l'offre est notée tout de suite, même écartée (Kevin, 15.11) : « Pas encore notée », puis la carte et la
  // fiche prennent la note, relue toutes les 5 s pendant 2 min au plus.
  let scoreTimer: ReturnType<typeof setTimeout> | undefined;
  function awaitScore(id: number, tries = 24): void {
    clearTimeout(scoreTimer);
    scoreTimer = setTimeout(async () => {
      const { data } = await api.GET("/api/offers/{offer_id}", { params: { path: { offer_id: id } } });
      if (data) items.value = items.value.map((o) => (o.id === id ? data : o));
      if (tries > 1 && data?.score == null && !data?.score_error) awaitScore(id, tries - 1);
    }, 5000);
  }
  // L'offre déjà là (PR 38) : la liste défile jusqu'à sa carte, mise en avant 2 secondes.
  const flashId = ref<number | null>(null);
  let flashTimer: ReturnType<typeof setTimeout> | undefined;
  async function flash(id: number): Promise<void> {
    await nextTick();
    const row = document.querySelector<HTMLElement>(`[data-offer-row="${id}"]`);
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    row?.scrollIntoView?.({ block: "center", behavior: calm ? "auto" : "smooth" });
    flashId.value = id;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (flashId.value = null), 2000);
  }
  // « L'ouvrir » dans l'avis d'une offre déjà là (candidature spontanée) : le panneau se ferme, l'offre s'ouvre.
  async function openExisting(id: number): Promise<void> {
    spontaneousOpen.value = false;
    await router.replace({ query: { ...route.query, offre: String(id) } });
    await openFromQuery();
  }
  let requestId = 0;

  function loadMore(): void {
    if (!loading.value) void load(true);
  }

  // Téléphone : charge la suite, puis met le focus sur la première nouvelle carte (PR 35).
  async function showMoreOffers(): Promise<void> {
    if (loading.value) return;
    const before = new Set(shown.value.map((offer) => offer.id));
    await load(true);
    const first = shown.value.find((offer) => !before.has(offer.id));
    if (!first) return;
    await nextTick();
    document.querySelector<HTMLElement>(`[data-offer-row="${first.id}"] .list-card`)?.focus();
  }

  async function load(append = false, size?: number): Promise<void> {
    const current = ++requestId;
    loading.value = true;
    failed.value = false;
    const f = filters.value;
    try {
      const { data } = await api.GET("/api/offers", {
        params: {
          query: {
            limit: size ?? (append && phone.value ? MORE_SIZE : PAGE_SIZE),
            offset: append ? items.value.length : 0,
            // Téléphone (listes-pile du 18.12, Kevin) : un seul bloc, trié par note, les offres pas notées à la fin.
            sort: phone.value ? "score" : f.sort,
            view: f.view,
            q: f.q || undefined,
            sources: f.sources.length ? f.sources : undefined,
            cantons: f.cantons.length ? f.cantons : undefined,
            min_rate: f.minRate ?? undefined,
            min_score: f.minScore ?? undefined,
            max_score: f.maxScore ?? undefined,
            external_only: f.externalOnly || undefined,
            remote: f.remote ?? undefined,
            hide_doubtful: f.hideDoubtful || undefined,
            hide_agencies: f.hideAgencies || undefined,
            with_filtered_out: (f.view === "pending" && f.showFilteredOut) || undefined,
            with_expired: (f.view === "pending" && f.showExpired) || undefined,
            basis: f.basis ?? undefined,
            contracts: f.contracts.length ? f.contracts : undefined,
            distance: f.distance ?? undefined,
            // Téléphone : les nombres des choix sans les offres « Loin » cachées (Kevin, 18.11, choix a).
            hide_far: hidesFar.value || undefined,
          },
        },
      });
      if (current !== requestId) return; // une requête plus récente est partie entre-temps
      if (!data) throw new Error("réponse vide");
      const kept = append ? null : await keptOutside(data.items);
      if (current !== requestId) return;
      items.value = append ? [...items.value, ...data.items] : withMoved(kept ? [kept, ...data.items] : data.items);
      if (!append) pinnedId.value = kept ? kept.id : null;
      total.value = data.total;
      counts.value = data.counts;
      facets.value = data.facets;
    } catch (cause) {
      if (current === requestId) {
        failed.value = true;
        offline.value = isNetworkError(cause);
      }
    } finally {
      if (current === requestId) {
        loading.value = false;
        retrying.value = false;
        firstLoaded.value = true;
        void nextTick(measureGrid);
      }
    }
  }

  // L'offre renotée, relue si la liste ne la rend plus ; null si elle y est, a changé de statut, ou n'existe plus.
  async function keptOutside(listed: Offer[]): Promise<Offer | null> {
    const keep = outside.value;
    outside.value = null;
    if (!keep || listed.some((o) => o.id === keep.id)) return null;
    const data = (await api.GET("/api/offers/{offer_id}", { params: { path: { offer_id: keep.id } } }).catch(() => null))?.data;
    if (data?.status !== keep.status) return null;
    outside.value = data;
    return data;
  }

  async function setStatus(status: "to_review" | "later" | "ignored" | "preparing", target: Offer | null = selected.value): Promise<void> {
    const offer = target;
    if (!offer) return;
    const { error } = await api.PATCH("/api/offers/{offer_id}/status", {
      params: { path: { offer_id: offer.id } },
      body: { status },
    });
    if (error) {
      notice.value = "Changement refusé.";
      return;
    }
    // L'offre reste à sa place dans la liste, avec son nouvel état, jusqu'à ce qu'on la quitte (K5, Kevin le 17.11) ;
    // « Voir » et « Annuler » dans le message. Le détail se referme comme avant (§36 du 16.11 sur ordinateur) ; le
    // signet de la sous-page (« Plus tard » et retour) laisse la fiche ouverte.
    const stays = status === "preparing" || (phone.value && (status === "later" || status === "to_review"));
    if (!stays && selectedId.value === offer.id) selectedId.value = null;
    notice.value = "";
    const previous = offer.status;
    const index = items.value.findIndex((o) => o.id === offer.id);
    // K5 amendée le 19.11 (Kevin) : « Écarter » fait exception. L'offre sort tout de suite de la liste (Nouvelles,
    // Gardées, En préparation, Toutes), les cartes du dessous remontent ; « Annuler » la remet à sa place exacte.
    // Seule la vue « all », qui liste aussi les écartées, la garde à sa place avec sa pastille.
    const leaves = status === "ignored" && filters.value.view !== "all";
    if (index >= 0 && leaves) {
      moved.delete(offer.id);
      items.value = withoutOffer(offer.id);
    } else if (index >= 0 && status !== "preparing") {
      const changed = { ...offer, status };
      moved.set(offer.id, { offer: changed, index });
      items.value = items.value.map((o) => (o.id === offer.id ? changed : o));
    }
    // « Annuler » dans le bandeau commun à trait (§23 du 15.11, Kevin le 15.11 18 h 49) : le statut est déjà parti au
    // serveur, « Annuler » remet celui d'avant (docs/60 §3, 6 secondes, docs/108).
    // « Écarter » depuis « En préparation » a aussi son « Annuler » (§36 du 16.11 : la planche écarte une offre en préparation).
    const undoable = previous === "to_review" || previous === "later" || previous === "ignored" || (status === "ignored" && previous === "preparing");
    if (status in STATUS_TEXT && previous !== status && undoable) {
      const discarded = "Offre écartée";
      void offerUndo({
        message: status === "ignored" ? discarded : status === "later" ? "Déplacée dans Gardées" : status === "to_review" ? "Remise dans Nouvelles" : `Passée en ${STATUS_TEXT[status]}.`,
        commit: () => true,
        // « Voir » : la liste où l'offre est partie (Gardées, Nouvelles) ; une offre écartée n'a pas de liste ici.
        see: status === "later" || status === "to_review" ? () => update(viewPatch(status, filters.value.sort), true) : undefined,
        restore: async () => {
          moved.delete(offer.id);
          // Une offre sortie de la liste y revient tout de suite, à son index d'avant (K5 amendée le 19.11).
          if (leaves && index >= 0) items.value = withOffer({ ...offer, status: previous }, index);
          await api.PATCH("/api/offers/{offer_id}/status", { params: { path: { offer_id: offer.id } }, body: { status: previous } });
          await load();
          // Sur ordinateur, l'offre revient à sa place, choisie, son détail ouvert (§36, décision de Kevin du 16.11).
          if (linked.value && items.value.some((o) => o.id === offer.id)) selectOffer(offer.id);
        },
      });
    }
    await load();
  }

  const STATUS_TEXT: Record<string, string> = { later: "Gardée", ignored: "Ignorées", to_review: "Nouvelles" };

  // « Signaler comme expirée » / « Pas expirée » (docs/11 §1) : prioritaire sur la détection.
  async function setExpiry(expired: boolean): Promise<void> {
    const offer = selected.value;
    if (!offer) return;
    const { error } = await api.PATCH("/api/offers/{offer_id}/expiry", {
      params: { path: { offer_id: offer.id } },
      body: { expired },
    });
    if (error) {
      notice.value = "Changement refusé.";
      return;
    }
    // En préparation, l'offre reste affichée (avec ou sans bandeau) ; ailleurs elle change d'onglet.
    if (offer.status !== "preparing") selectedId.value = null;
    notice.value = expired ? "Offre signalée comme expirée." : "Offre remise dans sa liste.";
    await load();
  }

  async function setAddress(address: string): Promise<void> {
    const offer = selected.value;
    if (!offer) return;
    const { error } = await api.PATCH("/api/offers/{offer_id}/address", {
      params: { path: { offer_id: offer.id } },
      body: { address: address.trim() || null },
    });
    notice.value = error ? "Adresse refusée (300 caractères au plus)." : "Adresse enregistrée.";
    await load();
  }

  async function openApplication(target: Offer | null = selected.value): Promise<void> {
    const offer = target;
    if (!offer) return;
    applyError.value = "";
    const { data } = await api.GET("/api/offers/{offer_id}/application-prefill", {
      params: { path: { offer_id: offer.id } },
    });
    if (data) applying.value = { ...data, status: "en_attente" };
  }

  async function saveApplication(value: ApplicationFormValue): Promise<void> {
    const { data, error } = await api.POST("/api/applications", {
      body: { ...applicationBody(value), offer_id: value.offer_id ?? null },
    });
    if (!data) {
      applyError.value = await errorMessage(error, "Enregistrement impossible pour l’instant : réessaie.");
      return;
    }
    applying.value = null;
    // « Candidature envoyée. » ou, si elle atteint l'objectif ORP du mois, « C'est fait ! » (docs/141, 8 et 9).
    const orp = (await api.GET("/api/orp", { params: { query: { month: data.orp_month } } }).catch(() => null))?.data;
    if (orp && firstGoal(data.orp_month, orp.count, orp.target)) goalMoment.value = { ...orp, month: data.orp_month };
    else sentMoment.value = { title: data.job_title, company: data.company, count: orp?.count ?? null, target: orp?.target ?? null, month: data.orp_month, dueDate: orp?.due_date ?? null, followUpOn: data.follow_up_on ?? null, applicationId: data.id, addressMissing: !data.company_address?.trim() };
    window.scrollTo?.({ top: 0 });
    await load();
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key !== "Escape") return;
    // Échap ferme la couche du dessus seulement : bulle d'aide ou panneau latéral d'abord.
    if (event.defaultPrevented || document.documentElement.classList.contains("side-open")) return;
    // Une feuille du bas ouverte (<dialog>) se ferme seule : la fiche dessous reste ouverte.
    if (document.querySelector("dialog[open]")) return;
    if (selection.selecting.value) stopSelection();
    else if (applying.value) applying.value = null;
    else if (filtersOpen.value) closeFilters();
    else selectedId.value = null;
  }

  // La liste se recharge quand un filtre change, pas pour ?offre= : l'offre ouverte hors de la liste
  // (ajoutée à la main, ou par un lien) en serait effacée et sa fiche refermée aussitôt.
  watch(
    () => JSON.stringify(toQuery(filters.value)),
    () => {
      outside.value = null;
      moved.clear();
      void load();
    },
  );

  async function loadChunkTitles(): Promise<void> {
    try {
      const { data } = await api.GET("/api/profile-chunks");
      chunkTitles.value = Object.fromEntries((data ?? []).map((c) => [c.id, c.title]));
    } catch {
      chunkTitles.value = {};
    }
  }

  // Sans profil, les cartes le disent par une puce (useProfileEmpty).
  const { refresh: refreshProfile } = useProfileEmpty();
  function listen(on: boolean): void {
    if (on) {
      window.addEventListener("keydown", onKeydown);
      window.addEventListener("resize", measureGrid);
      document.addEventListener("pointerdown", onPointerDown);
    } else {
      window.removeEventListener("keydown", onKeydown);
      window.removeEventListener("resize", measureGrid);
      document.removeEventListener("pointerdown", onPointerDown);
    }
  }
  onMounted(() => {
    void refreshProfile();
    listen(true);
    void load().then(openFromQuery);
    void openShared();
    void loadChunkTitles();
    void loadAddForms();
    void loadSent();
    void loadUnreadableAlerts();
  });
  useDataChanged(() => {
    void load();
  });
  onUnmounted(() => {
    clearTimeout(scoreTimer);
    listen(false);
    assistant.setFocus(null);
  });
  // Onglet gardé (KeptRouterView, Kevin 30.11.2026) : partie, la page n'écoute plus le clavier ni les clics, la sélection
  // s'éteint et l'assistant ne parle plus de l'offre. Au retour, tout revient, et la liste se met à jour sans raccourcir.
  let away = false;
  onDeactivated(() => {
    away = true;
    listen(false);
    stopSelection();
    assistant.setFocus(null);
  });
  // Le titre de l'onglet suit l'offre ouverte, « <titre> · Offres · jobA1 », et revient à « Offres · jobA1 » sans offre
  // (contrôle du 20.12, N23).
  function offerTitle(): void {
    if (!here.value) return;
    document.title = selected.value ? `${displayTitle(selected.value.title, selected.value)} · Offres · jobA1` : "Offres · jobA1";
  }
  watch([selected, () => route.fullPath], () => void nextTick(offerTitle));
  onActivated(() => {
    void nextTick(offerTitle);
    if (!away) return;
    away = false;
    listen(true);
    focusAssistant(selected.value);
  });
  onReturn(() => load(false, Math.max(items.value.length, PAGE_SIZE)));
  // Partie (onglet gardé), ses outils quittent l’en-tête et #jobs-tools.
  const here = useHere();
  return {
    PAGE_SIZE,
    MORE_SIZE,
    filters,
    update,
    reset,
    items,
    total,
    counts,
    noOffersYet,
    applying,
    sentMoment,
    goalMoment,
    applyError,
    notice,
    facets,
    loading,
    VIEW_END,
    sentenceEnd,
    failed,
    offline,
    retrying,
    firstLoaded,
    selectedId,
    chunkTitles,
    filtersOpen,
    phone,
    wide,
    tiny,
    chips,
    phoneEmptyFiltered,
    chipsInEmpty,
    digCount,
    emptyWithFilters,
    noneYet,
    bare,
    collecting,
    collectBar,
    watcher,
    collectNow,
    collectRetry,
    holdCollectBar,
    unreadableAlerts,
    loadUnreadableAlerts,
    filterLabel,
    filterAnchor,
    filterToggle,
    filterPanel,
    openFilters,
    closeFilters,
    onPointerDown,
    spontaneousOpen,
    manualOpen,
    shared,
    selected,
    FAR_BELOW,
    showFar,
    hidesFar,
    farCount,
    shownTotal,
    shown,
    remaining,
    nextCount,
    moreLabel,
    remainingLabel,
    pinnedId,
    outside,
    outsideId,
    moved,
    withMoved,
    withoutOffer,
    withOffer,
    outsideNote,
    byDay,
    groupKey,
    dayCounts,
    dayHeader,
    rows,
    route,
    router,
    assistant,
    grid,
    listEl,
    linked,
    gridTop,
    measureGrid,
    choosing,
    focusAssistant,
    routeOfferId,
    leaveOffer,
    openFromQuery,
    detailInstant,
    instantDetail,
    selectOffer,
    focusDetailTitle,
    selection,
    focus,
    selectable,
    isExpired,
    expiredIds,
    allExpired,
    firstDayKey,
    canSelect,
    startSelection,
    stopSelection,
    toggleExpired,
    discardSelected,
    openShared,
    openManual,
    allReviewed,
    ADD_TABS,
    addTab,
    manualForm,
    spontaneousForm,
    closeAdd,
    manualAdded,
    awaitScore,
    flashId,
    flash,
    openExisting,
    loadMore,
    showMoreOffers,
    load,
    keptOutside,
    setStatus,
    STATUS_TEXT,
    setExpiry,
    setAddress,
    openApplication,
    saveApplication,
    onKeydown,
    loadChunkTitles,
    refreshProfile,
    listen,
    offerTitle,
    here,
  };
}
