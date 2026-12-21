<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onActivated, onDeactivated, onMounted, onUnmounted, ref, shallowRef, Teleport, watch } from "vue";
import { companyName } from "../lib/format/companyName";
import { useRoute, useRouter } from "vue-router";

import { api, type Offer, type OfferFacets, type OrpMonth } from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import BusyButton from "../components/BusyButton.vue";
import ApplicationForm, { type ApplicationFormValue } from "../components/ApplicationForm.vue";
import { firstGoal } from "../composables/useGoalMoment";
import { onReturn, useHere } from "../composables/useReturn";
import OfferCard from "../components/OfferCard.vue";
import OfferDetail from "../components/OfferDetail.vue";
import LinkedDetail, { Plain } from "../components/LinkedDetail.vue";
import LinkedPin from "../components/LinkedPin.vue";
import ShowMore from "../components/ShowMore.vue";
import SidePanel from "../components/SidePanel.vue";
import SegmentedControl from "../components/SegmentedControl.vue";
import type SpontaneousFormType from "../components/SpontaneousForm.vue";
import type ManualOfferFormType from "../components/ManualOfferForm.vue";
import FirstOffers from "../components/FirstOffers.vue";
import { usePhone } from "../composables/usePhone";
import { displayTitle } from "../offerTitle";
import { loadOfferHero } from "../lib/offers/offerHero";
import type { CollectBar, CollectWatch } from "../composables/useCollectWatch";
import { errorMessage } from "../lib/erreurs";
// Le panneau « Plus de filtres » de l'ordinateur, chargé au premier appui (poids, issue #797).
// La pile du téléphone (onglet, chargement, dernière feuille) : le module gardé une fois chargé, pour que ses pièces se
// dessinent dans la même image que les offres. Un composant asynchrone attendrait une image de plus et la pile
// descendrait sous l'onglet arrivé après elle (contrôle du 20.12, N2).
type OfferHeroModule = Awaited<ReturnType<typeof loadOfferHero>>;
const hero = shallowRef<OfferHeroModule | null>(null);
const OfferFilterPanel = defineAsyncComponent(() => import("../components/OfferFilterPanel.vue"));
import OfferFilterSheet from "../components/OfferFilterSheet.vue";
import BottomSheet from "../components/BottomSheet.vue";
import OfferFilterChips from "../components/OfferFilterChips.vue";
import OfferSearch from "../components/OfferSearch.vue";
import CharacterState from "../components/CharacterState.vue";
import EmptyState from "../components/EmptyState.vue";
import FaceState from "../components/FaceState.vue";
import { applicationBody } from "../applicationBody";
import { useAssistant } from "../composables/useAssistant";
import { activeChips, activeCount, scoreLabel, toQuery, useOfferFilters, viewPatch, type View } from "../composables/useOfferFilters";
import { SCORE_DIG, dayKey, dayName, plural } from "../lib/format/format";
import LoadingBlocks, { type LoadingRow } from "../components/LoadingBlocks.vue";
import NetworkError from "../components/NetworkError.vue";
import { isNetworkError } from "../network";
import { useDataChanged } from "../composables/useDataChanged";
import { offerUndo } from "../composables/useUndo";
import { useProfileEmpty } from "../composables/useProfileEmpty";
import PlanLimit from "../components/PlanLimit.vue";
import CountBadge from "../components/CountBadge.vue";
import { useOfferSelection } from "../composables/useOfferSelection";
import { useFocusMode } from "../composables/useFocusMode";

// Les formulaires du panneau « Ajouter » (une offre, une candidature spontanée) se chargent à part de Candidatures,
// comme la feuille de la compatibilité (décision de Kevin du 18.11, 13 h 37) : la page s'ouvre plus légère. Ils sont
// préchargés dès que la page est affichée, pour que le panneau s'ouvre sans attente.
const loadAddForms = () => import("../lib/addForms");
const ManualOfferForm = defineAsyncComponent(() => loadAddForms().then((m) => m.ManualOfferForm));
const SpontaneousForm = defineAsyncComponent(() => loadAddForms().then((m) => m.SpontaneousForm));
// L'écran qui suit « Marquer comme envoyée » et l'objectif atteint : chargés à part, comme dans Préparer (poids de
// Candidatures, compensation de la sélection multiple du 19.11), préchargés dès l'affichage de la page.
const loadSent = () => Promise.all([import("../components/ApplicationSent.vue"), import("../components/GoalReached.vue")]);
const ApplicationSent = defineAsyncComponent(() => loadSent().then(([m]) => m.default));
const GoalReached = defineAsyncComponent(() => loadSent().then(([, m]) => m.default));
// L'en-tête et la barre de la sélection multiple (§72q) : chargés à part, au premier « Sélectionner ».
const loadSelect = () => import("../lib/offerSelect");
const OfferSelectHead = defineAsyncComponent(() => loadSelect().then((m) => m.OfferSelectHead));
const OfferSelectBar = defineAsyncComponent(() => loadSelect().then((m) => m.OfferSelectBar));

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
// La pile du téléphone attend ses styles (offerPile.css, chargé avec la fiche) : des blocs gardent sa place d'ici là.
const pileReady = computed(() => hero.value !== null);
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
// L'état « Pas encore d'offre » (planches du 2.12) est chargé à part, seulement quand il s'affiche : il ne pèse pas
// sur la page des offres (limite de poids, docs/decisions/2026-11-16-1518-limites-par-page.md).
const OffersNone = defineAsyncComponent(() => import("../components/OffersNone.vue"));
const UnreadableAlerts = defineAsyncComponent(() => loadOfferHero().then((m) => m.UnreadableAlerts));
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
    const discarded = phone.value ? "Offre écartée. Tu la retrouves dans Suivi." : "Offre écartée";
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
  // La zone sombre de la fiche du téléphone, chargée à part : prête avant la première fiche ouverte.
  if (phone.value) void loadOfferHero().then((m) => (hero.value = m));
});
watch(phone, (now) => {
  if (now && !pileReady.value) void loadOfferHero().then((m) => (hero.value = m));
});
// Glisser pour écarter et l'indice du premier passage (planches CandidaturesGlisser et CandidaturesIndice du 18.12) :
// branchés sur la pile « Les plus proches » une fois là ; le mode « Sélectionner » en est l'équivalent permanent.
const swipeable = (id: number) => {
  const offer = items.value.find((o) => o.id === id);
  return !selection.selecting.value && !!offer && selectable(offer);
};
let unswipe: (() => void) | null = null;
let swipeList: HTMLElement | null = null;
watch(
  () => phone.value && pileReady.value && rows.value.length > 0,
  async () => {
    await nextTick();
    const list = phone.value && pileReady.value ? document.getElementById("pile-proches") : null;
    if (list === swipeList) return;
    unswipe?.();
    unswipe = null;
    swipeList = list;
    if (!list) return;
    const m = await loadOfferHero();
    if (swipeList !== list) return;
    unswipe = m.pileSwipe(list, { canSwipe: swipeable, discard: discardOne });
    m.pileHint(list, swipeable);
  },
  { flush: "post" },
);
// Refusé (hors ligne, démo), ou gardé dans la liste (vue « Toutes ») : la feuille revient à sa place.
async function discardOne(id: number): Promise<boolean> {
  const offer = items.value.find((o) => o.id === id);
  if (!offer) return true;
  await setStatus("ignored", offer);
  return !items.value.some((o) => o.id === id);
}
onUnmounted(() => unswipe?.());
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
// Le squelette de la liste (Kevin, 30.11.2026) : le titre du jour, puis les cartes, aux tailles et écarts de la
// liste chargée (mesurés sur la démo, 1440 px ; le téléphone a sa pile, planche CandidaturesChargement).
const LOADING_DESK: LoadingRow[] = [
  { h: 19, gap: 4, w: "35%" }, { h: 104, gap: 10 }, { h: 105, gap: 10 }, { h: 19, gap: 14, w: "35%" },
  { h: 105, gap: 10 }, { h: 19, gap: 14, w: "35%" }, { h: 104, gap: 10 }, { h: 104, gap: 10 },
];
</script>

<template>
  <GoalReached
    v-if="goalMoment"
    :data="goalMoment"
    :cancellable="false"
  />
  <ApplicationSent
    v-else-if="sentMoment"
    v-bind="sentMoment"
    @leave="sentMoment = null"
  />
  <section
    v-else
    class="offers-page"
  >
    <!-- La conclusion en une phrase (règles §3.2), le compte en accent comme sur Aujourd'hui. Pas sur téléphone :
         le nombre est sur la pastille de « Toutes » (maquette Candidatures, Kevin, 2026-11-05). -->
    <p
      v-if="!phone && !wide && !failed && (!loading || items.length)"
      class="offers-sentence"
      data-test="offers-sentence"
    >
      <strong v-if="shownTotal">{{ plural(shownTotal, "offre", "offres") }}</strong><span v-else>{{ "Aucune offre" }}</span>{{ sentenceEnd }}{{ "." }}
    </p>
    <!-- La barre d'outils (1.6.55, planche « Barre d'outils Offres ») : la recherche qui prend la ligne
         (ordinateur), « Filtrer » et « + Ajouter » ; les filtres actifs en pastilles dessous. La liste a
         toute la largeur, sans colonne de filtres. -->
    <!-- Téléphone (docs/139 étape 5a, maquette Candidatures) : la recherche et « Ajouter » montent au-dessus
         des vues (#jobs-tools), le bouton des filtres dans l’en-tête, à côté d'« Alertes ». -->
    <component
      :is="phone || wide ? Teleport : 'div'"
      v-if="!bare"
      v-bind="phone || wide ? { to: phone ? '#jobs-tools' : '#offers-list-tools', defer: true, disabled: !here } : { class: 'in-place' }"
    >
      <OfferSelectHead
        v-if="selection.selecting.value"
        :count="selection.count.value"
        :expired="expiredIds.length"
        :all-expired="allExpired"
        :actions="!phone"
        @quit="stopSelection"
        @expired="toggleExpired"
        @discard="discardSelected"
      />
      <div
        v-else
        class="offers-toolbar"
        data-test="offers-toolbar"
      >
        <OfferSearch
          class="offers-toolbar-search"
          :value="filters.q"
          :placeholder="tiny ? 'Rechercher' : phone ? 'Poste, entreprise, lieu' : wide ? 'Filtrer par titre ou entreprise' : undefined"
          :label="tiny ? 'Rechercher un poste, une entreprise, un lieu' : undefined"
          :icon="wide && !phone ? 'filter' : undefined"
          @search="(q) => update({ q })"
        >
          <!-- Téléphone (planche Candidatures du 18.12) : le bouton des filtres dans le champ de recherche. -->
          <button
            v-if="phone"
            ref="filterToggle"
            type="button"
            class="search-filters"
            :aria-label="filterLabel"
            :aria-expanded="filtersOpen"
            aria-controls="offers-filters"
            data-test="filters-toggle"
            @click="filtersOpen ? closeFilters() : openFilters()"
          >
            <AppIcon name="settings" />
            <CountBadge
              v-if="chips.length"
              aria-hidden="true"
              data-test="filters-count"
              :count="chips.length"
            />
          </button>
        </OfferSearch>
        <div
          ref="filterAnchor"
          class="offers-filter"
        >
          <div
            v-if="!phone"
            class="in-place"
          >
            <!-- L'entonnoir et le mot (1.6.26), le nombre de filtres actifs en pastille. -->
            <button
              ref="filterToggle"
              type="button"
              class="secondary offers-toolbar-button"
              :aria-label="filterLabel"
              :aria-expanded="filtersOpen"
              aria-controls="offers-filters"
              data-test="filters-toggle"
              @click="filtersOpen ? closeFilters() : openFilters()"
            >
              <span class="with-icon"><AppIcon :name="wide ? 'settings' : 'filter'" /><template v-if="wide">Plus de filtres</template><template v-else>Filtrer</template></span>
              <CountBadge
                v-if="chips.length"
                aria-hidden="true"
                data-test="filters-count"
                :count="chips.length"
              />
            </button>
          </div>
          <!-- Téléphone (sous 820 px, seuil unique D8) : la feuille « Filtres » de la maquette ; ordinateur : le
               panneau sous le bouton, sans Teleport, pour ne pas être recréé à chaque filtre. -->
          <OfferFilterSheet
            v-if="phone"
            :open="filtersOpen"
            :filters="filters"
            :facets="facets"
            :total="shownTotal"
            :counts="counts"
            :far="hidesFar && !showFar ? farCount : 0"
            @update="update"
            @reset="reset"
            @close="closeFilters"
          />
        </div>
        <!-- Téléphone (décision de Kevin du 15.11, place définitive) : « + » rond de 48 px à 8 px du champ, nommé
             « Ajouter une offre » ; il suit la recherche (masqué avec elle sur un écran vide). « Postuler spontanément »
             est un lien au bas de la liste. Ordinateur : un seul « + Ajouter » et son menu (1.6.47). -->
        <button
          v-if="phone"
          type="button"
          class="offers-add-compact"
          aria-label="Ajouter une offre"
          data-test="manual-open"
          @click="openManual"
        >
          <AppIcon name="plus" />
        </button>
        <button
          v-else-if="!wide"
          type="button"
          class="secondary offers-add"
          data-test="add-open"
          @click="openManual"
        >
          <span class="with-icon"><AppIcon name="plus" />Ajouter</span>
        </button>
      </div>
    </component>
    <!-- Téléphone (paquet listes-80 du 18.12) : « Sélectionner » en haut à droite, à la place d’« Alertes » ; en mode
         sélection, la croix de l’en-tête de la sélection est au même endroit. -->
    <!-- Déjà là pendant le chargement, comme sur la planche CandidaturesChargement : l'en-tête garde sa hauteur quand
         les offres arrivent (contrôle du 20.12, N2) ; sans offre à cocher, il ne fait rien. -->
    <Teleport
      v-if="phone && (canSelect || (loading && !items.length))"
      to="#topbar-page-tools"
      :disabled="!here"
      defer
    >
      <button
        type="button"
        class="offers-select-top"
        aria-label="Sélectionner des offres"
        data-test="select-start"
        :aria-disabled="canSelect ? undefined : 'true'"
        @click="canSelect && startSelection()"
      >
        Sélectionner
      </button>
    </Teleport>
    <UnreadableAlerts
      v-if="phone && unreadableAlerts > 0 && !selection.selecting.value"
      :count="unreadableAlerts"
    />
    <OfferFilterChips
      v-if="!chipsInEmpty && !selection.selecting.value"
      :chips="chips"
      @update="(patch) => update(patch, true)"
      @reset="reset(true)"
    />

    <div
      ref="grid"
      :class="['offers-grid', { 'has-selection': selected, 'offers-grid-empty': (emptyWithFilters || bare) && wide && !phone }]"
      :style="wide ? { '--offers-top': `${gridTop}px` } : undefined"
    >
      <!-- Ordinateur : « Plus de filtres » remplace la colonne liste ; la liste reste montée, ses choix gardés. -->
      <div
        v-if="!phone && filtersOpen"
        ref="filterPanel"
        class="offers-filter-column"
      >
        <OfferFilterPanel
          :filters="filters"
          :counts="counts"
          :facets="facets"
          :total="shownTotal"
          @update="update"
          @reset="reset"
          @close="closeFilters"
        />
      </div>
      <div
        v-show="!(!phone && filtersOpen)"
        ref="listEl"
        :inert="phone && !!selected"
        :class="['offers-list', { 'linked-list': linked && !bare, 'offers-list-bare': bare }]"
      >
        <div
          v-if="wide && !phone && !bare"
          id="offers-list-tools"
          class="offers-list-tools"
          data-linked-tools
        />
        <LinkedPin
          v-if="linked && selected"
          side="top"
          :title="selected.title"
          :sub="companyName(selected.company) ?? 'Entreprise non indiquée'"
          :name="selected.company ?? selected.title"
          :logo="selected.has_logo ? `/api/offers/${selected.id}/logo` : null"
        />
        <div class="linked-cards">
          <!-- Pas de compteur au-dessus de la liste (Kevin, 18.11, point 6) : les nombres restent sur les groupes et dans
               « Afficher n offres ». -->
          <p
            v-if="notice"
            class="notice"
            role="status"
          >
            {{ notice }}
          </p>
          <!-- Les premières offres (docs/104, 0.80.0) : la recherche publique de jobup. -->
          <FirstOffers
            where="offers"
            @arrived="load()"
          />
          <PlanLimit usage="score" />
          <!-- Téléphone (maquette ErreurConnexion, C9) : le visage, la phrase des offres, « Réessayer ». -->
          <FaceState
            v-if="retrying && loading"
            title="Chargement…"
            animation="attente"
            role="status"
            class="network-waiting"
            data-test="network-waiting"
          >
            <p>On récupère tes offres.</p>
          </FaceState>
          <NetworkError
            v-else-if="failed && offline"
            :class="{ 'network-waiting': phone }"
            :title="phone ? 'Connexion perdue' : undefined"
            :line="phone ? 'Impossible de charger les offres. Vérifie ta connexion, puis réessaie.' : undefined"
            @retry="retrying = true; load()"
          />
          <p
            v-else-if="failed"
            class="notice error"
          >
            Impossible de charger les offres.
          </p>
          <!-- La liste charge : des blocs gardent sa place (comme Aujourd'hui). -->
          <!-- Au téléphone, la pile charge : planche CandidaturesChargement du 18.12. -->
          <component
            :is="hero.OfferPileLoading"
            v-else-if="phone && hero && loading && !items.length"
          />
          <!-- Téléphone, avant la pile : rien plutôt que des blocs d'une autre forme, un seul état de chargement
               (contrôle du 20.12, T4). -->
          <div
            v-else-if="phone && !hero && (loading || items.length)"
            aria-hidden="true"
          />
          <LoadingBlocks
            v-else-if="!phone && loading && !items.length"
            :rows="LOADING_DESK"
          />
          <!-- Un compte neuf, sans offre ni filtre : OffersNone (planches CandidaturesVide, CandidaturesVideAlertes et
               CandidaturesOrdinateurVide du 2.12). -->
          <OffersNone
            v-else-if="noneYet"
            :wide="wide"
            :collecting="collecting"
            @collect="collectNow()"
            @add="manualOpen = true"
            @spontaneous="spontaneousOpen = true"
          />
          <!-- Tout est examiné (1.6.50) : pas de bande, pas de bouton ; les nouvelles viennent seules. -->
          <FaceState
            v-else-if="!loading && items.length === 0 && allReviewed"
            title="Tout est examiné"
            illustration="reussite"
            data-test="offers-all-reviewed"
          >
            <p>Les nouvelles arrivent chaque matin.</p>
          </FaceState>
          <!-- Rien en préparation (planche « Illustrations ») : garder une offre dans le tri. -->
          <FaceState
            v-else-if="!loading && items.length === 0 && filters.view === 'in_progress' && !activeCount(filters)"
            title="Rien à préparer pour l’instant"
            illustration="preparer-vide"
            data-test="offers-nothing-to-prepare"
          >
            <p>Garde une offre dans le tri : sa lettre et son CV se préparent ici.</p>
            <div class="face-state-actions">
              <RouterLink
                :to="{ name: 'triage' }"
                class="button-link primary-link"
              >
                Commencer le tri
              </RouterLink>
            </div>
          </FaceState>
          <!-- Téléphone (maquette AucuneOffre, §15 du 9 novembre) : la scène « aucune-offre » (330 px), ce qui filtre,
               en mots, et « Modifier les filtres ». -->
          <!-- Ordinateur (maquette AucuneOffreOrdinateur) : le même écran, la scène à 482 px,
               « Tout effacer » puis « Modifier les filtres ». -->
          <CharacterState
            v-else-if="!loading && items.length === 0 && activeCount(filters) && (phone || wide)"
            scene="aucune-offre"
            title="Aucune offre avec ces filtres"
            :full="wide && !phone"
            :class="{ 'character-state-wide': wide && !phone }"
            data-test="offers-empty"
          >
            <div
              class="offers-empty-chips"
              role="group"
              aria-label="Filtres actifs"
            >
              <button
                v-for="chip in chips"
                :key="chip.key"
                type="button"
                class="offers-empty-chip"
                :aria-label="`Retirer le filtre ${chip.label}`"
                @click="update(chip.patch)"
              >
                {{ chip.label }}<AppIcon name="close" />
              </button>
            </div>
            <div class="face-state-actions">
              <button
                v-if="wide && !phone"
                type="button"
                class="secondary offers-empty-reset"
                data-test="offers-reset"
                @click="reset(true)"
              >
                Tout effacer
              </button>
              <button
                type="button"
                class="primary"
                data-test="offers-edit-filters"
                @click="openFilters()"
              >
                Modifier les filtres
              </button>
            </div>
            <button
              v-if="phone"
              type="button"
              class="link offers-empty-clear"
              data-test="offers-reset"
              @click="reset(true)"
            >
              Tout effacer
            </button>
            <button
              v-if="wide && !phone && digCount"
              type="button"
              class="link offers-empty-dig"
              data-test="offers-empty-dig"
              @click="update({ minScore: SCORE_DIG }, true)"
            >
              Voir aussi les offres à creuser ({{ digCount }})<AppIcon name="chevron" />
            </button>
            <!-- Sous un trait de 420 px (§2.7, AucuneOffreOrdinateur) : la candidature spontanée, qui ouvre « Ajouter ». -->
            <div
              v-if="wide && !phone"
              class="offers-empty-spontaneous"
            >
              <p>Tu vises une entreprise précise, même sans offre ?</p>
              <button
                type="button"
                class="link"
                data-test="empty-spontaneous"
                @click="spontaneousOpen = true"
              >
                Faire une candidature spontanée<AppIcon name="chevron" />
              </button>
            </div>
          </CharacterState>
          <!-- Aucun résultat avec des filtres (règles §4) : une ligne grise et « Effacer les filtres ». -->
          <p
            v-else-if="!loading && items.length === 0 && activeCount(filters)"
            class="muted empty"
            data-test="offers-empty"
          >
            Aucune offre avec ces filtres.
            <button
              type="button"
              class="link"
              data-test="offers-reset"
              @click="reset(true)"
            >
              Effacer les filtres
            </button>
          </p>
          <FaceState
            v-else-if="!loading && shown.length === 0 && !(hidesFar && farCount)"
            title="Aucune offre"
            data-test="offers-empty"
          >
            <p>Rien ne correspond pour l’instant.</p>
          </FaceState>
          <!-- Connexion perdue ou nouvel essai : l'écran d'erreur seul, sans l'ancienne liste dessous. -->
          <!-- Téléphone : l'onglet de la section (paquet listes-onglets du 18.12) ; toucher replie ou rouvre la pile. -->
          <component
            :is="hero.PileTab"
            v-if="phone && hero && rows.length && !(failed && offline) && !(retrying && loading)"
            target="pile-proches"
            title="Les plus proches"
            :count="plural(shownTotal, 'offre', 'offres')"
          />
          <!-- Pas de liste vide sous le chargement de la pile : elle remonterait d'un coup à l'arrivée des offres
               (contrôle du 20.12, N2). -->
          <TransitionGroup
            v-if="!(failed && offline) && !(retrying && loading) && (pileReady || !phone) && !(phone && loading && !items.length)"
            :id="phone ? 'pile-proches' : undefined"
            tag="ul"
            name="card"
            :class="['offer-cards', { 'offer-pile': phone, 'pile-body': phone }]"
          >
            <li
              v-for="row in rows"
              :key="row.key"
              :class="{ 'offer-day': row.day, 'offer-flash': !!row.offer && row.offer.id === flashId }"
              :data-test="row.day ? 'offer-day' : undefined"
              :data-offer-row="row.offer?.id"
            >
              <!-- Le titre du jour, son nombre en gris (maquette Candidatures, C8) ; « En préparation » d'abord. -->
              <h2
                v-if="row.day"
                class="offer-day-title"
              >
                <span class="offer-day-name">{{ row.day.name }}</span>
                <!-- Ordinateur (CandidaturesOrdinateurB du 13.11) : le nombre seul ; « offres » reste pour le lecteur d’écran. -->
                <span
                  v-if="row.day.n"
                  class="offer-day-count"
                >{{ row.day.n }}<span class="offer-day-unit">{{ row.day.count.slice(String(row.day.n).length) }}</span></span>
                <button
                  v-if="row.key === firstDayKey && canSelect"
                  type="button"
                  class="offers-select-link"
                  data-test="select-start"
                  @click="startSelection"
                >
                  Sélectionner
                </button>
              </h2>
              <OfferCard
                v-else-if="row.offer"
                :offer="row.offer"
                :selected="row.offer.id === selectedId"
                :show-date="!byDay || row.offer.id === pinnedId"
                :outside="row.offer.id === outsideId"
                :checked="selection.selecting.value && selectable(row.offer) ? selection.checked.value.has(row.offer.id) : null"
                @select="selection.selecting.value ? selectable(row.offer) && selection.toggle(row.offer.id) : selectOffer(row.offer.id)"
              />
            </li>
            <!-- La dernière feuille de la section : « Afficher N offres de plus » (PR 35). -->
            <li
              v-if="phone && pileReady && remaining > 0 && !loading && !failed"
              key="more"
              class="offer-pile-more"
            >
              <button
                type="button"
                class="offers-more-phone"
                data-test="offers-more"
                @click="showMoreOffers"
              >
                <strong>{{ moreLabel }}</strong><span>{{ remainingLabel }}</span>
              </button>
            </li>
          </TransitionGroup>
          <!-- Ordinateur : la suite de la liste, sur place (règles §4, « Afficher plus (N) ») : chargée par pages. -->
          <ShowMore
            v-if="!phone && items.length < total"
            :model-value="false"
            :hidden="total - items.length"
            test-id="offers-more"
            @update:model-value="loadMore"
          />
          <!-- Téléphone, bas de la liste (prompt du 10 novembre, fin de soirée, PR 35 ; maquettes Candidatures et
               CandidaturesSombre, état bas-de-liste) : un bouton contour pleine largeur, puis le groupe « Autres offres ». -->
          <!-- La dernière feuille de la pile (planche Candidatures du 18.12) : « Afficher N offres de plus », puis « Autres
               offres » (Loin de ton profil, Expirées, Postuler spontanément ; PR 35, Kevin le 10.11). Chargée avec la fiche. -->
          <component
            :is="hero.OfferPileEnd"
            v-if="phone && hero && !loading && !failed && !phoneEmptyFiltered && !bare"
            :far="hidesFar ? farCount : 0"
            :far-open="showFar"
            :expired="filters.view === 'pending' ? counts.expired : 0"
            :expired-open="filters.showExpired"
            @far="showFar = !showFar"
            @expired="update({ showExpired: !filters.showExpired })"
            @spontaneous="spontaneousOpen = true"
          />
        </div>
        <LinkedPin
          v-if="linked && selected"
          side="bottom"
          :title="selected.title"
          :sub="companyName(selected.company) ?? 'Entreprise non indiquée'"
          :name="selected.company ?? selected.title"
          :logo="selected.has_logo ? `/api/offers/${selected.id}/logo` : null"
        />
      </div>

      <Transition
        name="detail"
        :css="!detailInstant"
      >
        <div
          v-if="selected"
          class="detail-column"
          @click.self="selectedId = null"
        >
          <component
            :is="linked ? LinkedDetail : Plain"
            :list="listEl"
          >
            <OfferDetail
              :offer="selected"
              :chunk-titles="chunkTitles"
              :outside-note="outsideNote"
              @close="selectedId = null"
              @status="setStatus"
              @applied="openApplication"
              @expiry="setExpiry"
              @address="setAddress"
              @changed="(rescored) => { if (rescored) outside = selected; load(); }"
            />
          </component>
        </div>
        <div
          v-else-if="choosing"
          class="detail-column"
        >
          <LinkedDetail :list="listEl">
            <EmptyState
              class="choose-detail"
              data-test="choose-detail"
              scene="choisis-offre"
              title="Choisis une offre"
              :width="340"
              :desktop-width="340"
            />
          </LinkedDetail>
        </div>
      </Transition>
    </div>
  </section>
  <ApplicationForm
    v-if="applying"
    title="Marquer comme envoyée"
    :initial="applying"
    :with-status="false"
    :error="applyError"
    @submit="saveApplication"
    @close="applying = null"
  />
  <!-- La fin de « Collecter maintenant » (réponse de Kevin du 2.12) : la barre noire des bandeaux (undo-toast), 6 s,
       arrêtée sous la souris ou le focus ; « Réessayer » relance la collecte après un échec. -->
  <div
    v-if="collectBar"
    class="toast undo-toast"
    role="status"
    data-test="offers-collect-bar"
    @mouseenter="holdCollectBar(true)"
    @mouseleave="holdCollectBar(false)"
    @focusin="holdCollectBar(true)"
    @focusout="holdCollectBar(false)"
  >
    <span>{{ collectBar.text }}</span>
    <button
      v-if="collectBar.retry"
      type="button"
      class="link"
      data-test="offers-collect-retry"
      @click="collectRetry"
    >
      Réessayer
    </button>
  </div>
  <BottomSheet
    v-if="!phone && (manualOpen || spontaneousOpen)"
    open
    title="Ajouter"
    subtitle="Une offre ou une candidature spontanée"
    icon="plus"
    class="add-sheet"
    data-test="add-sheet"
    @close="closeAdd"
  >
    <SegmentedControl
      v-model="addTab"
      :options="ADD_TABS"
      label="Ce que tu ajoutes"
      class="add-tabs"
      full
    />
    <ManualOfferForm
      v-if="manualOpen"
      ref="manualForm"
      form-id="add-offer-form"
      :initial-url="shared.url"
      :initial-text="shared.text"
      @added="manualAdded"
    />
    <SpontaneousForm
      v-else
      ref="spontaneousForm"
      form-id="add-spontaneous-form"
      @created="load()"
      @open="openExisting"
    />
    <!-- Le seul bouton d'action du panneau, dans le pied (D30, PR 38). -->
    <template #actions>
      <!-- Offre déjà là : ses boutons remplacent « Ajouter l'offre », sous le champ (retour de Kevin sur la #818). -->
      <BusyButton
        v-if="manualOpen && !manualForm?.duplicate"
        type="submit"
        form="add-offer-form"
        class="primary"
        :busy="manualForm?.busy ?? false"
        :busy-label="manualForm?.busyLabel ?? 'Ajout…'"
        :disabled="manualForm?.full"
        data-test="manual-add"
      >
        {{ manualForm?.label ?? "Ajouter l’offre" }}
      </BusyButton>
      <button
        v-else-if="!manualOpen && spontaneousForm?.created"
        type="button"
        class="primary"
        data-test="spontaneous-prepare"
        @click="spontaneousForm?.prepare()"
      >
        Préparer la candidature
      </button>
      <BusyButton
        v-else-if="!manualOpen"
        type="submit"
        form="add-spontaneous-form"
        class="primary"
        :busy="spontaneousForm?.busy ?? false"
        busy-label="Création…"
        data-test="spontaneous-create"
      >
        {{ spontaneousForm?.label ?? "Créer la candidature" }}
      </BusyButton>
    </template>
  </BottomSheet>
  <SidePanel
    v-if="phone && spontaneousOpen"
    open
    title="Candidature spontanée"
    @close="spontaneousOpen = false"
  >
    <SpontaneousForm
      @created="load()"
      @open="openExisting"
    />
  </SidePanel>
  <BottomSheet
    v-if="phone && manualOpen"
    open
    title="Ajouter une offre"
    class="manual-sheet"
    @close="manualOpen = false"
  >
    <ManualOfferForm
      ref="manualForm"
      form-id="add-offer-form"
      :initial-url="shared.url"
      :initial-text="shared.text"
      @added="manualAdded"
    />
    <template
      v-if="manualForm?.shown && !manualForm?.duplicate"
      #actions
    >
      <BusyButton
        type="submit"
        form="add-offer-form"
        class="primary"
        :busy="manualForm?.busy ?? false"
        :busy-label="manualForm?.busyLabel ?? 'Ajout…'"
        data-test="manual-add"
      >
        {{ manualForm?.label ?? "Ajouter l’offre" }}
      </BusyButton>
    </template>
  </BottomSheet>
  <OfferSelectBar
    v-if="phone && selection.selecting.value"
    :count="selection.count.value"
    @discard="discardSelected"
  />
</template>

<style>
/* Sorti de style.css (allègement du 16.11, issue #797) : ces règles ne servent qu'ici, chargées avec ce composant. */
/* Ordinateur : le titre du jour collé en haut de la colonne qui défile, sur le fond de la page, au-dessus des cartes
   (Kevin, 17.12 ; le téléphone le fait déjà, style.css). */
@media (min-width: 821px) {
  .linked-cards .offer-day { position: sticky; top: 0; z-index: 2; background: var(--bg); box-shadow: 0 2px 0 var(--space-1) var(--bg); }
}
@media (max-width: 1200px) {
.detail-enter-active .detail-panel { transition: transform var(--motion-enter); }
.detail-leave-active .detail-panel { transition: transform var(--motion-exit); }
}
@media (prefers-reduced-motion: reduce) {
.panel-section .full-text { transition: none; }
}
.offer-reading-track { stroke: var(--line); }
.offer-reading-arc { stroke: var(--primary); }
.offer-company { --block-cap: 13px; --block-cap-lh: 18px; --field-pad: 16px; --field-label-lh: 18px; --field-value-lh: 22px; }
.gap-fill { display: grid; gap: var(--space-3); margin: var(--space-3) 0 var(--space-4); line-height: var(--leading-normal); }
@media (max-width: 820px) {
.offer-save[aria-pressed="true"] svg { fill: currentColor; }
}
.offers-chip {
  display: inline-flex; align-items: center; gap: var(--space-2); min-height: var(--control-h); box-sizing: border-box;
  padding: 0 var(--space-2) 0 var(--space-4); border: 1px solid var(--accent); border-radius: var(--radius-pill);
  background: var(--accent-soft); color: var(--accent); font-size: var(--font-small); font-weight: var(--weight-semibold);
}
.offers-chip-remove {
  display: inline-grid; place-items: center; width: 1.75rem; height: 1.75rem; padding: 0; border: 0;
  border-radius: 50%; background: none; color: inherit; cursor: pointer;
}
.offers-chip-remove:hover { background: color-mix(in srgb, var(--accent) 12%, transparent); }
/* « Sélectionner » (§72q, planches Candidatures et CandidaturesOrdinateurAucuneOuverte du 19.11) : à droite du premier
   titre de section, 14 px gras bleu, zone de 44 px centrée sur le titre ; ses marges de -22 px ne grandissent pas la ligne. */
.offers-select-link {
  --sl-out: calc(var(--target-min) / -2); align-self: center; display: inline-flex; align-items: center; min-height: var(--target-min);
  margin: var(--sl-out) 0 var(--sl-out) auto; padding: 0; border: 0; background: none; color: var(--primary-text);
  font-size: var(--font-small); font-weight: var(--weight-bold);
}
/* Téléphone (planche Candidatures du paquet listes-80) : « Sélectionner » dans la ligne du titre, 44 px, 8 px de côté,
   15 px gras bleu. */
.offers-select-top { min-height: var(--control-h); padding: 0 var(--space-2); border: 0; background: none; color: var(--primary-text); font-size: var(--font-body); font-weight: var(--weight-bold); }
/* Téléphone : la barre de la sélection est fixe en bas ; la liste garde sa hauteur dessous pour la dernière carte. */
.offers-page:has(~ .multi-bar) .offer-cards { --multi-room: 96px; padding-bottom: var(--multi-room); }
</style>

<style scoped>
/* AucuneOffre (téléphone) : pastilles de 36 px bleu clair, 14/600, croix de 14 px, 8 px entre elles, centrées ; puis le
   bouton et le lien « Tout effacer » de 44 px. */
.offers-empty-chips { --chip-36: 36px; --chip-14: 14px; display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-2); margin-top: var(--space-2); }
.offers-empty-chip { gap: var(--space-1); height: var(--chip-36); min-height: 0; padding: 0 var(--space-2) 0 var(--space-3); border: 0; border-radius: var(--radius-pill); background: var(--primary-soft); color: var(--primary-text); font: inherit; font-size: var(--font-small); font-weight: var(--weight-semibold); }
.offers-empty-chip .icon { width: var(--chip-14); height: var(--chip-14); stroke-width: 2.6; }
.offers-empty-clear { min-height: var(--target-min); font-size: var(--font-label); font-weight: var(--weight-bold); }
.offers-empty-chips + .face-state-actions .primary { --empty-52: 52px; min-height: var(--empty-52); padding: 0 var(--space-6); border-radius: var(--radius-pill); font-size: var(--font-body); }
/* Rien encore (§13) : l'état vide occupe la hauteur sous l'en-tête. Téléphone (CandidaturesVide) : du haut de la liste
   (144 px sans le bandeau Démo) à 130 px du bas de l'écran, la marge basse de la page au-dessus de la barre d'onglets. */
.offers-list-bare { display: flex; flex-direction: column; }
@media (max-width: 820px) {
  .offers-list-bare { --bare-chrome: 274px; min-height: calc(100dvh - var(--bare-chrome)); }
}
/* Maquette ErreurConnexion (téléphone) : « Connexion perdue » puis l'attente après « Réessayer », centrés,
   titre 22 px gras, phrase 16 px, « Réessayer » en pilule de 52 px. Valeurs de l’échelle les plus proches
   (gap 14, 800, marge 10 de la maquette n’y sont pas). Ici plutôt que dans NetworkError, pour ne pas
   peser sur le CSS du premier écran. */
.network-waiting { gap: var(--space-3); min-height: 60vh; align-content: center; padding: 0 var(--space-4) var(--space-8); }
.network-waiting :deep(.face-state-title) { font-size: var(--font-section); line-height: var(--leading-tight); font-weight: var(--weight-bold); }
.network-waiting :deep(.face-state-line) { font-size: var(--font-body); line-height: var(--leading-normal); color: var(--text-tertiary); }
.network-waiting :deep(.face-state-actions) { margin-top: var(--space-2); }
.network-waiting :deep(button.primary) { min-height: 3.25rem; padding: 0 var(--space-6); border-radius: var(--radius-pill); font-size: var(--font-body); font-weight: var(--weight-bold); }
/* Aucune offre (§2.7, AucuneOffreOrdinateur) : trait de 420 px à 32 px sous les boutons, phrase 15 grise à 32 dessous,
   lien 15/700 de 44 px. Le panneau « Ajouter » (§2.6) : les onglets, puis la phrase 15 à 24 dessous. */
/* Sur ordinateur, sans offre avec ces filtres : pas de colonne de fiche, l'écran est centré sur toute la largeur ;
   « Tout effacer » en contour gris, texte foncé (planche : trait #C9C5BA, --button-outline). */
@media (min-width: 1024px) {
.offers-grid.offers-grid-empty .offers-list { --empty-tools: 472px; flex: 1; width: auto; }
  /* K19 : sans offre, la grille ne garde pas la hauteur de l'écran et sa colonne ne défile pas seule ; la page défile. */
  .offers-grid.offers-grid-empty { height: auto; }
  .offers-grid-empty :deep(.linked-list > .linked-cards) { overflow-y: visible; }
  .offers-grid-empty .offers-list-tools { max-width: var(--empty-tools); }
  .offers-grid-empty .offers-list :deep(.character-state-wide) { --troupe-max: 400px; margin-inline: auto; }
  .offers-empty-reset { border-color: var(--button-outline); background: var(--surface); color: var(--text); }
}
.offers-empty-dig { --empty-15: 15px; display: inline-flex; align-items: center; gap: var(--space-1); min-height: var(--target-min); margin-top: var(--space-5); font-size: var(--empty-15); font-weight: var(--weight-bold); color: var(--primary-text); }
.offers-empty-spontaneous { --empty-420: 420px; --empty-15: 15px; display: grid; justify-items: center; gap: var(--space-1); width: min(var(--empty-420), 100%); margin: var(--space-8) auto 0; padding-top: var(--space-8); border-top: 1px solid var(--line); }
.offers-empty-spontaneous p { margin: 0; font-size: var(--empty-15); color: var(--text-secondary); }
.offers-empty-spontaneous .link { display: inline-flex; align-items: center; gap: var(--space-1); min-height: var(--target-min); font-size: var(--empty-15); font-weight: var(--weight-bold); color: var(--primary-text); }

.add-sheet :deep(.sheet-actions > .primary) { --add-52: 52px; flex: 1 1 auto; justify-content: center; min-height: var(--add-52); border-radius: var(--radius-pill); font-weight: var(--weight-bold); }
.offer-flash :deep(.list-card) { outline: 3px solid var(--accent); outline-offset: 2px; }
</style>
