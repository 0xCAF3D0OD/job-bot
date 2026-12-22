<script setup lang="ts">
// Candidatures › Offres au téléphone, refaite à neuf d'après les 26 planches du 22.12 (docs/maquette/2026-12-22/offres ;
// méthode « construire à neuf, puis remplacer », docs/decisions/2026-12-22-methode-nouveau-style.md). Seulement des
// pièces de frontend/src/ui/ ; la logique est celle de l'ordinateur (composables/useOffresListe.ts), inchangée.
// Les fonctions qu'aucune planche ne dessine (la fiche, les formulaires d'ajout, les erreurs, « Tout est examiné »…)
// gardent leur pièce d'avant, telle quelle : liste dans la PR, exceptions de la règle ESLint (eslint.config.js).
import { computed, defineAsyncComponent, inject, nextTick, onMounted, onUnmounted, ref, watch, type Ref } from "vue";
import { useRoute, useRouter } from "vue-router";

import { api, type GoogleJobs, type Offer } from "../api/client";
import { companyPlace, collectWhen, plural } from "../lib/format/format";
import { companyName } from "../lib/format/companyName";
import { offerNotice } from "../lib/offers/offerNotice";
import { pileHint, pileSwipe } from "../lib/offers/pileSwipe";
import { displayTitle } from "../offerTitle";
import { sceneFile } from "../lib/illustrations/troupe";
import {
  activeCount,
  basisChoices,
  choiceCount,
  CONTRACT_CHOICES,
  contractCount,
  DISTANCE_CHOICES,
  distanceCount,
  rateCount,
  RATE_CHOICES,
  REMOTE_LABEL,
  SCORE_CHOICES,
  scoreCount,
  toggleContract,
  UNKNOWN_PLACE_LABEL,
  viewPatch,
  type OfferFilters,
  type View,
} from "../composables/useOfferFilters";
import { useAuth } from "../composables/useAuth";
import { useProfileEmpty } from "../composables/useProfileEmpty";
import { loadAddForms, loadSent, useOffresListe } from "../composables/useOffresListe";
import Bandeau from "../ui/Bandeau.vue";
import BarreAction from "../ui/BarreAction.vue";
import BoutonContour from "../ui/BoutonContour.vue";
import BoutonFiltres from "../ui/BoutonFiltres.vue";
import BoutonRond from "../ui/BoutonRond.vue";
import ChampRecherche from "../ui/ChampRecherche.vue";
import EnTete from "../ui/EnTete.vue";
import EnTeteSelection from "../ui/EnTeteSelection.vue";
import EtatVide, { type Piste } from "../ui/EtatVide.vue";
import FeuilleFiltres, { type Interrupteur, type RubriqueFiltre } from "../ui/FeuilleFiltres.vue";
import GroupHeader from "../ui/GroupHeader.vue";
import LienTexte from "../ui/LienTexte.vue";
import LignesLiens, { type LigneLien } from "../ui/LignesLiens.vue";
import Onglets, { type Onglet } from "../ui/Onglets.vue";
import PileCarte from "../ui/PileCarte.vue";
import PileCarteChargement from "../ui/PileCarteChargement.vue";
import PileFeuille from "../ui/PileFeuille.vue";
import PuceFiltre from "../ui/PuceFiltre.vue";
import RetourHaut from "../ui/RetourHaut.vue";
import Squelette from "../ui/Squelette.vue";
// Gardées sans planche, telles quelles (la fiche a ses planches Offre* et sera refaite avec son propre paquet).
import ApplicationForm from "../components/ApplicationForm.vue";
import BottomSheet from "../components/BottomSheet.vue";
import BusyButton from "../components/BusyButton.vue";
import DemoBanner from "../components/DemoBanner.vue";
import FaceState from "../components/FaceState.vue";
import FirstOffers from "../components/FirstOffers.vue";
import NetworkError from "../components/NetworkError.vue";
import OfferDetail from "../components/OfferDetail.vue";
import PlanLimit from "../components/PlanLimit.vue";
import SidePanel from "../components/SidePanel.vue";

const ManualOfferForm = defineAsyncComponent(() => loadAddForms().then((m) => m.ManualOfferForm));
const SpontaneousForm = defineAsyncComponent(() => loadAddForms().then((m) => m.SpontaneousForm));
const ApplicationSent = defineAsyncComponent(() => loadSent().then(([m]) => m.default));
const GoalReached = defineAsyncComponent(() => loadSent().then(([, m]) => m.default));

const {
  filters,
  update,
  reset,
  items,
  counts,
  applying,
  sentMoment,
  goalMoment,
  applyError,
  notice: pageNotice,
  facets,
  loading,
  failed,
  offline,
  retrying,
  firstLoaded,
  selectedId,
  chunkTitles,
  filtersOpen,
  chips,
  noneYet,
  bare,
  collecting,
  collectBar,
  collectNow,
  collectRetry,
  holdCollectBar,
  unreadableAlerts,
  filterToggle,
  openFilters,
  closeFilters,
  spontaneousOpen,
  manualOpen,
  shared,
  selected,
  showFar,
  hidesFar,
  farCount,
  shownTotal,
  shown,
  remaining,
  moreLabel,
  outside,
  outsideId,
  outsideNote,
  selection,
  selectable,
  expiredIds,
  allExpired,
  canSelect,
  startSelection,
  stopSelection,
  toggleExpired,
  discardSelected,
  openManual,
  allReviewed,
  manualForm,
  manualAdded,
  openExisting,
  showMoreOffers,
  load,
  setStatus,
  setExpiry,
  setAddress,
  openApplication,
  saveApplication,
  detailInstant,
} = useOffresListe();

const selecting = computed(() => selection.selecting.value);

// --- L'en-tête : les onglets de Candidatures (leurs nombres viennent de JobsView), replié au défilement. ---
type ParentTab = { value: string; label: string; to: Onglet["to"]; count?: number; tone?: string; hint?: string; test?: string };
const parentTabs = inject<Ref<ParentTab[]>>("candidaturesOnglets", ref([]));
const onglets = computed<Onglet[]>(() =>
  parentTabs.value.map((t) => ({ ...t, tone: t.tone === "orange" ? "orange" : "bleu" })),
);
// Pendant le premier chargement, les pastilles en gris sans nombre (planche CandidaturesChargement).
const tabsLoading = computed(() => !firstLoaded.value && loading.value);

const list = ref<HTMLElement | null>(null);
const scrollTop = ref(0);
function scrolled(): void {
  scrollTop.value = list.value?.scrollTop ?? 0;
}
// En-tête replié dès que la liste a défilé (planche CandidaturesDefilee) ; « Retour en haut » après 360 px.
const folded = computed(() => scrollTop.value > 0 && !selecting.value && !bare.value);
const backToTop = computed(() => scrollTop.value > 360);
function toTop(): void {
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  list.value?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}

// --- Les groupes repliables : « Les plus proches » et « Autres offres ». ---
const open = ref({ proches: true, autres: true });

// --- Les cartes. ---
const { empty: profileEmpty } = useProfileEmpty();
const { me } = useAuth();
const unscored = (o: Offer) => o.score === null || o.score === undefined;
const setAside = (o: Offer) => unscored(o) && !o.added_by_you && (o.status === "filtered_out" || o.status === "ignored");
const noScore = (o: Offer) => unscored(o) && !setAside(o) && !!o.score_final;
const agency = (o: Offer) => !!o.agency;
function who(o: Offer): string | null {
  const name = companyPlace(o.company ?? (agency(o) ? null : "Entreprise non indiquée"), null);
  if (!agency(o)) return name || null;
  if (!name) return "Agence";
  return name.toLocaleLowerCase("fr-CH").startsWith("agence") ? name : `Agence ${name}`;
}
const place = (o: Offer) => companyPlace(null, o.location, true) || null;
// Une seule information à la place du lieu (offerNotice). En mode sélection, la planche CandidaturesSelection garde le
// lieu des offres expirées : « Toutes les expirées » le dit déjà.
function notice(o: Offer) {
  const doubts = agency(o) ? o.doubts?.filter((d) => d.kind !== "hidden_employer") : o.doubts;
  return offerNotice({
    scam: !!doubts?.some((d) => d.kind === "scam"),
    expired: !selecting.value && !!o.expired_at && o.status !== "applied",
    selecting: selecting.value,
    appliedBefore: !!o.applied_before,
    setAside: setAside(o) || o.status === "ignored",
    doubt: !!doubts?.length,
    outside: o.id === outsideId.value,
    filterReason: o.filter_reasons?.[0] ?? null,
    profileToComplete: profileEmpty.value && unscored(o) && !setAside(o) && !noScore(o),
    spontaneous: !!o.spontaneous,
  });
}
const unratedLabel = (o: Offer) => (noScore(o) ? "Pas de note" : "Pas encore notée");
const route = useRoute();
const router = useRouter();
const offerTo = (o: Offer) => ({ path: `/candidatures/offres/${o.id}`, query: route.query });
function toggle(o: Offer): void {
  if (selectable(o)) selection.toggle(o.id);
}

// --- Glisser pour écarter, et l'indice du premier passage (planches CandidaturesGlisser et CandidaturesIndice). ---
const pile = ref<HTMLElement | null>(null);
const swipeable = (id: number) => {
  const offer = items.value.find((o) => o.id === id);
  return !selecting.value && !!offer && selectable(offer);
};
async function discardOne(id: number): Promise<boolean> {
  const offer = items.value.find((o) => o.id === id);
  if (!offer) return true;
  await setStatus("ignored", offer);
  return !items.value.some((o) => o.id === id);
}
let unswipe: (() => void) | null = null;
let swipeList: HTMLElement | null = null;
watch(
  () => [pile.value, shown.value.length > 0] as const,
  async () => {
    await nextTick();
    const el = shown.value.length ? pile.value : null;
    if (el === swipeList) return;
    unswipe?.();
    unswipe = null;
    swipeList = el;
    if (!el) return;
    unswipe = pileSwipe(el, { canSwipe: swipeable, discard: discardOne });
    pileHint(el, swipeable);
  },
  { flush: "post" },
);
onUnmounted(() => unswipe?.());

// « Afficher N offres de plus » : la première nouvelle offre prend le focus (la carte neuve, PileCarte).
async function plus(): Promise<void> {
  const before = new Set(shown.value.map((o) => o.id));
  await showMoreOffers();
  const first = shown.value.find((o) => !before.has(o.id));
  if (!first) return;
  await nextTick();
  document.querySelector<HTMLElement>(`[data-offer-row="${first.id}"] .list-card-offer`)?.focus();
}

// --- « Autres offres » : Loin de ton profil, Expirées, Postuler spontanément. ---
const far = computed(() => (hidesFar.value ? farCount.value : 0));
const expired = computed(() => (filters.value.view === "pending" ? counts.value.expired : 0));
const autres = computed<LigneLien[]>(() => {
  const out: LigneLien[] = [];
  if (far.value)
    out.push({
      key: "far",
      title: "Loin de ton profil",
      sub: `${plural(far.value, "offre", "offres")}${showFar.value ? (far.value > 1 ? " affichées" : " affichée") : ", notées plus bas"}`,
      pressed: showFar.value,
      test: "offers-far",
    });
  if (expired.value)
    out.push({
      key: "expired",
      title: "Expirées",
      sub: `${plural(expired.value, "offre", "offres")}${filters.value.showExpired ? (expired.value > 1 ? " affichées" : " affichée") : ", pour mémoire"}`,
      pressed: filters.value.showExpired,
      test: "offers-expired",
    });
  out.push({ key: "spontaneous", title: "Postuler spontanément", sub: "À une entreprise sans offre publiée", test: "offers-spontaneous" });
  return out;
});
function autre(key: string): void {
  if (key === "far") showFar.value = !showFar.value;
  else if (key === "expired") update({ showExpired: !filters.value.showExpired });
  else spontaneousOpen.value = true;
}

// --- Rien encore (planches CandidaturesVide et CandidaturesVideAlertes). ---
const followedSearches = inject<Ref<number | null>>("followedSearches", ref(null));
const nextCollectAt = inject<Ref<string | null>>("nextCollectAt", ref(null));
const alertsReady = computed(() => (followedSearches.value ?? 0) > 0);
const noneTitle = computed(() =>
  alertsReady.value ? `Tes offres arrivent ${nextCollectAt.value ? collectWhen(nextCollectAt.value) : "bientôt"}` : "Pas encore d’offre",
);
const googleLink = ref<GoogleJobs | null>(null);
watch(
  noneYet,
  async (now) => {
    if (!now || googleLink.value) return;
    try {
      googleLink.value = (await api.GET("/api/google-jobs")).data ?? null;
    } catch {
      googleLink.value = null;
    }
  },
  { immediate: true },
);
const pistes = computed<Piste[]>(() => [
  { key: "add", label: "Ajouter une offre", icon: "plus", tone: "bleu", test: "offers-none-add" },
  ...(googleLink.value
    ? [{ key: "google", label: "Voir les offres sur Google Emplois", icon: "loupe-fine", tone: "vert" as const, href: googleLink.value.url, ariaLabel: "Voir les offres sur Google Emplois (nouvel onglet)", test: "offers-none-google" }]
    : []),
  { key: "spontaneous", label: "Faire une candidature spontanée", icon: "envoi", tone: "ambre", test: "offers-none-spontaneous" },
]);
function noneAction(): void {
  if (alertsReady.value) void collectNow();
  else void router.push("/candidatures/alertes");
}
function piste(key: string): void {
  if (key === "add") openManual();
  else spontaneousOpen.value = true;
}
const imageVide = sceneFile("aucune-offre", 964, false);

// --- La feuille « Filtres » (planches Filtres et FiltresSombre). ---
// Tant que les offres « Loin » sont cachées, les nombres des choix les retirent aussi (`facets.near`).
const near = computed(() => (far.value > 0 ? facets.value.near ?? null : null));
const shownFacets = computed(() =>
  near.value
    ? { ...facets.value, sure: near.value.sure, provisional: near.value.provisional, rates: near.value.rates, contracts: near.value.contracts, distances: near.value.distances }
    : facets.value,
);
const shownCounts = computed<Record<string, number>>(() => {
  if (!near.value) return counts.value;
  return { ...counts.value, ...Object.fromEntries(near.value.views.map((f) => [f.value, f.count])) };
});
const VIEWS: { label: string; value: View }[] = [
  { label: "Nouvelles", value: "to_review" },
  { label: "Gardées", value: "later" },
  { label: "Préparation", value: "in_progress" },
];
type Pick = Record<string, () => Partial<OfferFilters>>;
const picks: Record<string, Pick> = {};
const rubriques = computed<RubriqueFiltre[]>(() => {
  const f = filters.value;
  const fc = shownFacets.value;
  const out: RubriqueFiltre[] = [];
  const add = (r: RubriqueFiltre, p: Pick) => {
    picks[r.key] = p;
    out.push(r);
  };
  add(
    {
      key: "view",
      title: "Statut",
      choices: VIEWS.map((c) => ({ key: c.value, label: c.label, count: choiceCount(shownCounts.value[c.value] ?? 0), checked: f.view === c.value, empty: !shownCounts.value[c.value], test: `sheet-view-${c.value}` })),
    },
    Object.fromEntries(VIEWS.map((c) => [c.value, () => viewPatch(f.view === c.value ? "pending" : c.value, f.sort)])),
  );
  const scores = SCORE_CHOICES.filter((c) => c.min !== null);
  add(
    {
      key: "score",
      title: "Note minimale",
      note: "sur 100",
      choices: scores.map((c) => {
        const n = scoreCount(facets.value, c.min);
        return { key: String(c.min), label: c.label, count: choiceCount(n), checked: f.maxScore === null && f.minScore === c.min, empty: !n, test: `sheet-score-${c.min}` };
      }),
    },
    Object.fromEntries(scores.map((c) => [String(c.min), () => ({ minScore: f.maxScore === null && f.minScore === c.min ? null : c.min, maxScore: null })])),
  );
  const bases = basisChoices(fc).filter((c) => c.value !== null);
  add(
    {
      key: "basis",
      title: "Type de note",
      choices: bases.map((c) => ({ key: String(c.value), label: c.value === "sure" ? "Définitives" : "Provisoires", count: choiceCount(c.count ?? 0), checked: f.basis === c.value, empty: !c.count, test: `sheet-basis-${c.value}` })),
    },
    Object.fromEntries(bases.map((c) => [String(c.value), () => ({ basis: f.basis === c.value ? null : c.value })])),
  );
  const rates = RATE_CHOICES.filter((c) => c.value !== null);
  add(
    {
      key: "rate",
      title: "Taux d’activité",
      choices: rates.map((c) => {
        const n = rateCount(fc, c.value);
        return { key: String(c.value), label: c.label, count: choiceCount(n), checked: f.minRate === c.value, empty: !n, test: `sheet-rate-${c.value}` };
      }),
    },
    Object.fromEntries(rates.map((c) => [String(c.value), () => ({ minRate: f.minRate === c.value ? null : c.value })])),
  );
  // Contrat : « Non précisé » n'est pas sur la planche ; gardé quand il compte des offres, ou quand il est choisi.
  const contracts = CONTRACT_CHOICES.filter((c) => c.value !== "non_precise" || contractCount(fc, c.value) > 0 || f.contracts.includes(c.value));
  add(
    {
      key: "contract",
      title: "Contrat",
      note: "plusieurs choix",
      multiple: true,
      choices: contracts.map((c) => ({ key: c.value, label: c.label, checked: f.contracts.includes(c.value), empty: !contractCount(fc, c.value), test: `sheet-contract-${c.value}` })),
    },
    Object.fromEntries(contracts.map((c) => [c.value, () => ({ contracts: toggleContract(f.contracts, c.value) })])),
  );
  if (facets.value.distance_from && facets.value.distances?.length) {
    const near = DISTANCE_CHOICES.filter((c) => c.value !== null);
    const unknown = distanceCount(fc, "unknown");
    add(
      {
        key: "distance",
        title: `Distance depuis ${facets.value.distance_from}`,
        choices: [
          ...near.map((c) => ({ key: String(c.value), label: c.label, checked: f.distance === c.value, empty: !distanceCount(fc, c.value), test: `sheet-distance-${c.value}` })),
          { key: "all", label: "Partout", checked: f.distance === null, test: "sheet-distance-all" },
          // « Lieu non précisé » n'est pas sur la planche : gardé quand il compte des offres, ou quand il est choisi.
          ...(unknown > 0 || f.distance === "unknown"
            ? [{ key: "unknown", label: UNKNOWN_PLACE_LABEL, count: choiceCount(unknown), checked: f.distance === "unknown", test: "sheet-distance-unknown" }]
            : []),
        ],
      },
      {
        ...Object.fromEntries(near.map((c) => [String(c.value), () => ({ distance: f.distance === c.value ? null : c.value })])),
        all: () => ({ distance: null }),
        unknown: () => ({ distance: f.distance === "unknown" ? null : "unknown" }),
      },
    );
  }
  return out;
});
const interrupteurs = computed<Interrupteur[]>(() => [
  ...(filters.value.view === "pending"
    ? [{ key: "filtered", title: "Masquer les offres écartées", description: "Éteins ce réglage pour les voir dans la liste.", on: !filters.value.showFilteredOut, test: "sheet-filtered-out" }]
    : []),
  { key: "agencies", title: "Masquer les agences de placement", description: "Seulement les employeurs directs", on: filters.value.hideAgencies, test: "sheet-agencies" },
  // Pas sur la planche : gardé, en dernier.
  { key: "remote", title: REMOTE_LABEL, on: filters.value.remote !== null, test: "sheet-remote" },
]);
function pick(rubrique: string, choix: string): void {
  const patch = picks[rubrique]?.[choix]?.();
  if (patch) update(patch);
}
function toggleSwitch(key: string): void {
  if (key === "filtered") update({ showFilteredOut: !filters.value.showFilteredOut });
  else if (key === "agencies") update({ hideAgencies: !filters.value.hideAgencies });
  else update({ remote: filters.value.remote === null ? "partial" : null });
}
const showLabel = computed(() => `Afficher ${plural(shownTotal.value, "offre", "offres")}`);
const filtersButton = ref<{ $el: HTMLElement } | null>(null);
watch(filtersButton, (c) => (filterToggle.value = (c?.$el as HTMLButtonElement | undefined) ?? null));

// --- La sélection (planche CandidaturesSelection). ---
const selectionTitle = computed(() => `${selection.count.value} ${selection.count.value > 1 ? "sélectionnées" : "sélectionnée"}`);
const discardLabel = computed(() => `Écarter ${plural(selection.count.value, "offre", "offres")}`);

// --- États de la liste. ---
const loadingFirst = computed(() => loading.value && !items.value.length && !failed.value);
const searchValue = computed(() => filters.value.q ?? "");
const showList = computed(() => !noneYet.value && !(failed.value && offline.value) && !(retrying.value && loading.value));
// La liste et son fond blanc ; sans elle (un état vide, une erreur), la marge du bas prend le fond de la page.
const listVisible = computed(() => showList.value && (loadingFirst.value || shown.value.length > 0 || (hidesFar.value && farCount.value > 0)));

onMounted(() => scrolled());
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
  <div
    v-else
    :class="['p-offres', { selection: selecting, vide: noneYet || !listVisible }]"
    data-test="offres-telephone"
  >
    <header :class="['p-offres-tete', { replie: folded }]">
      <template v-if="selecting">
        <EnTeteSelection
          :title="selectionTitle"
          :expired="expiredIds.length"
          :all-expired="allExpired"
          @quit="stopSelection"
          @expired="toggleExpired"
        />
      </template>
      <template v-else>
        <EnTete
          title="Candidatures"
          :folded="folded"
        >
          <LienTexte
            v-if="!bare"
            label="Sélectionner des offres"
            :disabled="!canSelect"
            data-test="select-start"
            @click="startSelection"
          >
            Sélectionner
          </LienTexte>
        </EnTete>
        <!-- Le bandeau « Démo », sans planche, gardé tel quel sous le titre comme avant : la page couvre l'écran, celui de
             l'application, caché sur cette route (barePhone), ne se verrait pas. -->
        <DemoBanner
          v-if="me?.demo"
          under-head
          class="p-offres-demo"
        />
        <div
          v-if="!bare"
          class="p-offres-outils"
        >
          <ChampRecherche
            :value="searchValue"
            label="Rechercher une offre"
            placeholder="Poste, entreprise, lieu"
            @search="(q) => update({ q })"
          >
            <BoutonFiltres
              ref="filtersButton"
              :count="chips.length"
              :expanded="filtersOpen"
              @click="filtersOpen ? closeFilters() : openFilters()"
            />
          </ChampRecherche>
          <BoutonRond
            icon="plus"
            label="Ajouter une offre"
            data-test="manual-open"
            @click="openManual"
          />
        </div>
      </template>
      <Onglets
        :tabs="onglets"
        selected="offres"
        label="Candidatures"
        :loading="tabsLoading"
      />
      <Bandeau
        v-if="unreadableAlerts > 0 && !selecting"
        to="/candidatures/alertes/recues"
        test="unreadable-alerts"
      >
        {{ unreadableAlerts > 1 ? `${unreadableAlerts} alertes e-mail n’ont pas pu être lues` : "1 alerte e-mail n’a pas pu être lue" }}
      </Bandeau>
      <div
        v-if="chips.length && !selecting && !bare"
        class="p-offres-puces"
      >
        <PuceFiltre
          v-for="chip in chips"
          :key="chip.key"
          :label="chip.label"
          @click="update(chip.patch)"
        />
        <PuceFiltre
          v-if="chips.length > 1"
          label="Tout effacer"
          :croix="false"
          data-test="offers-reset"
          @click="reset(true)"
        />
      </div>
    </header>

    <div class="p-offres-zone">
      <main
        ref="list"
        :class="['p-offres-liste', { vide: noneYet }]"
        :aria-busy="loadingFirst || undefined"
        @scroll.passive="scrolled"
      >
        <p
          v-if="pageNotice"
          class="p-offres-note"
          role="status"
        >
          {{ pageNotice }}
        </p>
        <FirstOffers
          where="offers"
          @arrived="load()"
        />
        <PlanLimit usage="score" />
        <FaceState
          v-if="retrying && loading"
          title="Chargement…"
          animation="attente"
          role="status"
          data-test="network-waiting"
        >
          <p>On récupère tes offres.</p>
        </FaceState>
        <NetworkError
          v-else-if="failed && offline"
          title="Connexion perdue"
          line="Impossible de charger les offres. Vérifie ta connexion, puis réessaie."
          @retry="retrying = true; load()"
        />
        <p
          v-else-if="failed"
          class="p-offres-note"
        >
          Impossible de charger les offres.
        </p>
        <EtatVide
          v-else-if="noneYet"
          :image="imageVide"
          :title="noneTitle"
          :action="alertsReady ? (collecting ? 'Collecte en cours…' : 'Collecter maintenant') : 'Créer mes alertes'"
          :action-icon="alertsReady ? 'recharger' : 'cloche'"
          :busy="collecting"
          :pistes="pistes"
          test="offers-none-yet"
          @action="noneAction"
          @piste="piste"
        />
        <FaceState
          v-else-if="!loading && items.length === 0 && allReviewed"
          title="Tout est examiné"
          illustration="reussite"
          data-test="offers-all-reviewed"
        >
          <p>Les nouvelles arrivent chaque matin.</p>
        </FaceState>
        <!-- Sans planche (gardés tels quels, règle 3 du 14.11, liste dans la PR) : « Rien à préparer » sur la vue
             Préparation, et « Modifier les filtres » sous « Aucune offre avec ces filtres » (« Tout effacer » reste la puce du haut). -->
        <FaceState
          v-else-if="!loading && items.length === 0 && filters.view === 'in_progress' && !activeCount(filters)"
          title="Rien à préparer pour l’instant"
          illustration="preparer-vide"
          data-test="offers-nothing-to-prepare"
        >
          <p>Garde une offre dans le tri : sa lettre et son CV se préparent ici.</p>
          <BoutonContour @click="router.push({ name: 'triage' })">
            Commencer le tri
          </BoutonContour>
        </FaceState>
        <FaceState
          v-else-if="!loading && items.length === 0 && chips.length"
          title="Aucune offre avec ces filtres"
          data-test="offers-empty"
        >
          <p>Retire un filtre ou efface-les tous.</p>
          <BoutonContour
            data-test="offers-edit-filters"
            @click="openFilters()"
          >
            Modifier les filtres
          </BoutonContour>
        </FaceState>
        <FaceState
          v-else-if="!loading && shown.length === 0 && !(hidesFar && farCount)"
          title="Aucune offre"
          data-test="offers-empty"
        >
          <p>Rien ne correspond pour l’instant.</p>
        </FaceState>

        <template v-if="listVisible">
          <GroupHeader
            class="p-offres-groupe premier"
            title="Les plus proches"
            :count="loadingFirst ? null : plural(shownTotal, 'offre', 'offres')"
            :expanded="open.proches"
            controls="pile-proches"
            @toggle="open.proches = !open.proches"
          />
          <div
            id="pile-proches"
            :class="['p-offres-corps', { replie: !open.proches }]"
          >
            <ul
              v-if="loadingFirst"
              class="ui-pile"
              aria-hidden="true"
            >
              <PileCarteChargement
                v-for="n in 4"
                :key="n"
                :layer="n"
              />
            </ul>
            <ul
              v-else
              ref="pile"
              class="ui-pile"
            >
              <PileCarte
                v-for="(offer, index) in shown"
                :id="offer.id"
                :key="offer.id"
                :to="offerTo(offer)"
                :title="displayTitle(offer.title, offer)"
                :who="who(offer)"
                :place="place(offer)"
                :notice="notice(offer)"
                :kept="offer.status === 'later'"
                :logo="offer.has_logo ? `/api/offers/${offer.id}/logo` : null"
                :name="companyName(offer.company) ?? offer.title"
                :score="unscored(offer) ? null : offer.score ?? null"
                :provisional="!offer.description && !offer.spontaneous && !unscored(offer)"
                :stale="offer.score_stale"
                :unrated-label="unratedLabel(offer)"
                :hide-score="setAside(offer)"
                :checked="selecting && selectable(offer) ? selection.checked.value.has(offer.id) : null"
                :layer="index + 1"
                @toggle="toggle(offer)"
              />
            </ul>
            <PileFeuille
              v-if="loadingFirst"
              suite
              hauteur="chargement"
              class="p-offres-attente-fin"
            >
              <Squelette class="sq-bouton" />
              <Squelette class="sq-bloc" />
            </PileFeuille>
            <PileFeuille
              v-else-if="remaining > 0 && !failed"
              :suite="shown.length > 0"
              hauteur="plus"
            >
              <BoutonContour
                data-test="offers-more"
                @click="plus"
              >
                {{ moreLabel }}
              </BoutonContour>
            </PileFeuille>
          </div>
          <GroupHeader
            :class="['p-offres-groupe', 'second', { 'apres-cartes': !loadingFirst && !(remaining > 0 && !failed) }]"
            title="Autres offres"
            :expanded="open.autres"
            controls="pile-autres"
            @toggle="open.autres = !open.autres"
          />
          <div
            id="pile-autres"
            :class="['p-offres-corps', 'dernier', { replie: !open.autres }]"
          >
            <PileFeuille liens>
              <Squelette
                v-if="loadingFirst"
                class="sq-lien"
              />
              <LignesLiens
                v-else
                :lignes="autres"
                @pick="autre"
              />
            </PileFeuille>
          </div>
          <div
            class="p-offres-fond"
            aria-hidden="true"
          />
        </template>
      </main>
      <RetourHaut
        v-if="backToTop"
        @click="toTop"
      />
    </div>
    <div
      class="p-offres-marge"
      aria-hidden="true"
    />
    <BarreAction
      v-if="selecting"
      :disabled="selection.count.value === 0"
      test="multi-discard"
      @click="discardSelected"
    >
      {{ discardLabel }}
    </BarreAction>

    <FeuilleFiltres
      v-if="filtersOpen"
      :rubriques="rubriques"
      :interrupteurs="interrupteurs"
      :show="showLabel"
      @pick="pick"
      @toggle="toggleSwitch"
      @reset="reset()"
      @close="closeFilters"
    />
  </div>
  <!-- La fiche d’une offre, telle quelle (planches Offre*, refaite plus tard avec son propre paquet) : hors de la page,
       pour couvrir l’écran et la barre du bas ; son enveloppe garde le nom que ses règles attendent (style.css). -->
  <div
    v-if="!goalMoment && !sentMoment"
    class="offers-grid p-offres-fiche"
  >
    <Transition
      name="detail"
      :css="!detailInstant"
    >
      <div
        v-if="selected"
        class="detail-column"
        @click.self="selectedId = null"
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
      </div>
    </Transition>
  </div>
  <ApplicationForm
    v-if="applying"
    title="Marquer comme envoyée"
    :initial="applying"
    :with-status="false"
    :error="applyError"
    @submit="saveApplication"
    @close="applying = null"
  />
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
  <SidePanel
    v-if="spontaneousOpen"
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
    v-if="manualOpen"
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
</template>

<style scoped>
/* La page occupe l'écran au-dessus de la barre du bas, comme la planche : l'en-tête, la liste qui défile, la marge
   blanche de 22 px ; en mode sélection, la barre « Écarter » prend la place de la navigation. */
.p-offres {
  --page-pad: var(--space-5);
  /* L'interligne des planches : celui du navigateur, sauf où une pièce donne le sien. */
  line-height: normal;
  position: fixed; inset: 0 0 var(--nav-height); z-index: 1; display: flex; flex-direction: column; background: var(--bg); color: var(--text);
}
.p-offres.selection { bottom: 0; }
.p-offres-tete { flex: none; display: flex; flex-direction: column; gap: var(--entete-gap); padding: var(--space-4) var(--page-pad) var(--space-3); transition: box-shadow var(--t-fast); }
.p-offres-tete.replie { box-shadow: 0 1px 0 var(--line); }
.p-offres-outils { display: flex; gap: var(--space-2); }
.p-offres-puces { display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; }
.p-offres-zone { position: relative; flex: 1; min-height: 0; display: flex; }
.p-offres-liste { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; padding: 0 var(--page-pad); overscroll-behavior: contain; }
.p-offres-liste.vide { padding: 0 0 var(--space-6); }
.p-offres-note { margin: var(--space-2) 0; font-size: var(--font-small); color: var(--text-secondary); }
/* Les titres de groupe posés sur le fond (décision du 22.12) : le premier remonte de 8 px sous l'en-tête ; le second se
   pose sur le bas de la feuille « Afficher N offres de plus », au-dessus d'elle. */
.p-offres-groupe { position: relative; z-index: 30; }
.p-offres-groupe.premier { margin: calc(-1 * var(--space-2)) 0 calc(-1 * var(--space-1)); }
.p-offres-groupe.second { z-index: 40; margin: calc(-1 * var(--groupe-sur-feuille)) 0 calc(-1 * var(--space-1)); }
/* Sans « Afficher n offres de plus » (toute la liste est montrée, aucune planche) : le groupe suivant commence 24 px sous
   la dernière carte (décision du 22.12). */
.p-offres-groupe.second.apres-cartes { margin-top: var(--space-6); }
.p-offres-corps { position: relative; z-index: 10; flex: none; display: flex; flex-direction: column; margin: 0 calc(-1 * var(--page-pad)); padding: 0 var(--page-pad); border-top: 1px solid transparent; }
.p-offres-corps.dernier { z-index: 20; }
.p-offres-corps.replie { box-sizing: content-box; height: var(--corps-replie); overflow: hidden; background: var(--surface); border-top-color: var(--line); border-radius: 0 var(--space-4) 0 0; }
.p-offres-corps.dernier.replie { height: var(--corps-replie-dernier); }
.p-offres-corps.replie > * { visibility: hidden; }
.p-offres-fond { position: relative; z-index: 30; flex: 1 0 auto; min-height: var(--fond-min); margin: calc(-1 * var(--pile-over)) calc(-1 * var(--page-pad)) 0; background: var(--surface); }
.p-offres-marge { flex: none; height: var(--nav-spacer); background: var(--surface); }
.p-offres.vide .p-offres-marge { background: var(--bg); }
.p-offres-demo { margin: 0 calc(-1 * var(--page-pad)); }
.sq-bouton { width: 100%; height: var(--btn-tertiary); border-radius: var(--target-half-l); }
.sq-bloc { width: 100%; height: var(--sq-bloc); border-radius: var(--tile-r); }
.sq-lien { width: var(--sq-lien); height: var(--space-4); border-radius: var(--radius-sm); }
</style>
