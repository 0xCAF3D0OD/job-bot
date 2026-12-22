<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, shallowRef, Teleport, watch } from "vue";
import { companyName } from "../lib/format/companyName";
import AppIcon from "../components/AppIcon.vue";
import BusyButton from "../components/BusyButton.vue";
import ApplicationForm from "../components/ApplicationForm.vue";
import OfferCard from "../components/OfferCard.vue";
import OfferDetail from "../components/OfferDetail.vue";
import LinkedDetail, { Plain } from "../components/LinkedDetail.vue";
import LinkedPin from "../components/LinkedPin.vue";
import ShowMore from "../components/ShowMore.vue";
import SidePanel from "../components/SidePanel.vue";
import SegmentedControl from "../components/SegmentedControl.vue";
import FirstOffers from "../components/FirstOffers.vue";
import { loadOfferHero } from "../lib/offers/offerHero";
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
import { activeCount } from "../composables/useOfferFilters";
import { SCORE_DIG, plural } from "../lib/format/format";
import LoadingBlocks, { type LoadingRow } from "../components/LoadingBlocks.vue";
import NetworkError from "../components/NetworkError.vue";
import PlanLimit from "../components/PlanLimit.vue";
import CountBadge from "../components/CountBadge.vue";
import { loadAddForms, loadSent, useOffresListe } from "../composables/useOffresListe";

// Les formulaires du panneau « Ajouter » (une offre, une candidature spontanée) se chargent à part de Candidatures,
// comme la feuille de la compatibilité (décision de Kevin du 18.11, 13 h 37) : la page s'ouvre plus légère. Ils sont
// préchargés dès que la page est affichée, pour que le panneau s'ouvre sans attente.
const ManualOfferForm = defineAsyncComponent(() => loadAddForms().then((m) => m.ManualOfferForm));
const SpontaneousForm = defineAsyncComponent(() => loadAddForms().then((m) => m.SpontaneousForm));
// L'écran qui suit « Marquer comme envoyée » et l'objectif atteint : chargés à part, comme dans Préparer (poids de
// Candidatures, compensation de la sélection multiple du 19.11), préchargés dès l'affichage de la page.
const ApplicationSent = defineAsyncComponent(() => loadSent().then(([m]) => m.default));
const GoalReached = defineAsyncComponent(() => loadSent().then(([, m]) => m.default));
// L'en-tête et la barre de la sélection multiple (§72q) : chargés à part, au premier « Sélectionner ».
const loadSelect = () => import("../lib/offerSelect");
const OfferSelectHead = defineAsyncComponent(() => loadSelect().then((m) => m.OfferSelectHead));
const OfferSelectBar = defineAsyncComponent(() => loadSelect().then((m) => m.OfferSelectBar));

const {
  filters,
  update,
  reset,
  items,
  total,
  counts,
  applying,
  sentMoment,
  goalMoment,
  applyError,
  notice,
  facets,
  loading,
  sentenceEnd,
  failed,
  offline,
  retrying,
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
  collectNow,
  collectRetry,
  holdCollectBar,
  unreadableAlerts,
  filterLabel,
  filterAnchor,
  filterToggle,
  filterPanel,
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
  remainingLabel,
  pinnedId,
  outside,
  outsideId,
  outsideNote,
  byDay,
  rows,
  grid,
  listEl,
  linked,
  gridTop,
  choosing,
  detailInstant,
  selectOffer,
  selection,
  selectable,
  expiredIds,
  allExpired,
  firstDayKey,
  canSelect,
  startSelection,
  stopSelection,
  toggleExpired,
  discardSelected,
  openManual,
  allReviewed,
  ADD_TABS,
  addTab,
  manualForm,
  spontaneousForm,
  closeAdd,
  manualAdded,
  flashId,
  openExisting,
  loadMore,
  showMoreOffers,
  load,
  setStatus,
  setExpiry,
  setAddress,
  openApplication,
  saveApplication,
  here,
} = useOffresListe();
// Les refs de gabarit (ref="grid", ref="filterAnchor"…) se lient par leur nom à ces variables du composable.
void [grid, filterAnchor, filterToggle, filterPanel];

// Aucune offre avec ces filtres, sur téléphone (AucuneOffre, §13 et §17 du 15 novembre) : les filtres actifs passent en
// pastilles sous le titre, sans la rangée du haut ni le bloc « Autres offres ».
// La pile du téléphone attend ses styles (offerPile.css, chargé avec la fiche) : des blocs gardent sa place d'ici là.
const pileReady = computed(() => hero.value !== null);
// L'état « Pas encore d'offre » (planches du 2.12) est chargé à part, seulement quand il s'affiche : il ne pèse pas
// sur la page des offres (limite de poids, docs/decisions/2026-11-16-1518-limites-par-page.md).
const OffersNone = defineAsyncComponent(() => import("../components/OffersNone.vue"));
const UnreadableAlerts = defineAsyncComponent(() => loadOfferHero().then((m) => m.UnreadableAlerts));
// La zone sombre de la fiche du téléphone, chargée à part : prête avant la première fiche ouverte.
onMounted(() => {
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
