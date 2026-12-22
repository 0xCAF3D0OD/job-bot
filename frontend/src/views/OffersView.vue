<script setup lang="ts">
import { defineAsyncComponent, Teleport } from "vue";
import { companyName } from "../lib/format/companyName";
import AppIcon from "../components/AppIcon.vue";
import BusyButton from "../components/BusyButton.vue";
import ApplicationForm from "../components/ApplicationForm.vue";
import OfferCard from "../components/OfferCard.vue";
import OfferDetail from "../components/OfferDetail.vue";
import LinkedDetail, { Plain } from "../components/LinkedDetail.vue";
import LinkedPin from "../components/LinkedPin.vue";
import ShowMore from "../components/ShowMore.vue";
import SegmentedControl from "../components/SegmentedControl.vue";
import FirstOffers from "../components/FirstOffers.vue";
// Le panneau « Plus de filtres » de l'ordinateur, chargé au premier appui (poids, issue #797).
const OfferFilterPanel = defineAsyncComponent(() => import("../components/OfferFilterPanel.vue"));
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
  wide,
  tiny,
  chips,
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
  hidesFar,
  farCount,
  shownTotal,
  shown,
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

// L'état « Pas encore d'offre » (planches du 2.12) est chargé à part, seulement quand il s'affiche : il ne pèse pas
// sur la page des offres (limite de poids, docs/decisions/2026-11-16-1518-limites-par-page.md).
const OffersNone = defineAsyncComponent(() => import("../components/OffersNone.vue"));
// Le squelette de la liste (Kevin, 30.11.2026) : le titre du jour, puis les cartes, aux tailles et écarts de la
// liste chargée (mesurés sur la démo, 1440 px).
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
    <!-- La conclusion en une phrase (règles §3.2), le compte en accent comme sur Aujourd'hui. -->
    <p
      v-if="!wide && !failed && (!loading || items.length)"
      class="offers-sentence"
      data-test="offers-sentence"
    >
      <strong v-if="shownTotal">{{ plural(shownTotal, "offre", "offres") }}</strong><span v-else>{{ "Aucune offre" }}</span>{{ sentenceEnd }}{{ "." }}
    </p>
    <!-- La barre d'outils (1.6.55, planche « Barre d'outils Offres ») : la recherche qui prend la ligne
         (ordinateur), « Filtrer » et « + Ajouter » ; les filtres actifs en pastilles dessous. La liste a
         toute la largeur, sans colonne de filtres. -->
    <component
      :is="wide ? Teleport : 'div'"
      v-if="!bare"
      v-bind="wide ? { to: '#offers-list-tools', defer: true, disabled: !here } : { class: 'in-place' }"
    >
      <OfferSelectHead
        v-if="selection.selecting.value"
        :count="selection.count.value"
        :expired="expiredIds.length"
        :all-expired="allExpired"
        :actions="true"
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
          :placeholder="tiny ? 'Rechercher' : wide ? 'Filtrer par titre ou entreprise' : undefined"
          :label="tiny ? 'Rechercher un poste, une entreprise, un lieu' : undefined"
          :icon="wide ? 'filter' : undefined"
          @search="(q) => update({ q })"
        />
        <div
          ref="filterAnchor"
          class="offers-filter"
        >
          <div class="in-place">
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
        </div>
        <!-- Ordinateur : un seul « + Ajouter » et son menu (1.6.47). -->
        <button
          v-if="!wide"
          type="button"
          class="secondary offers-add"
          data-test="add-open"
          @click="openManual"
        >
          <span class="with-icon"><AppIcon name="plus" />Ajouter</span>
        </button>
      </div>
    </component>
    <OfferFilterChips
      v-if="!chipsInEmpty && !selection.selecting.value"
      :chips="chips"
      @update="(patch) => update(patch, true)"
      @reset="reset(true)"
    />

    <div
      ref="grid"
      :class="['offers-grid', { 'has-selection': selected, 'offers-grid-empty': (emptyWithFilters || bare) && wide }]"
      :style="wide ? { '--offers-top': `${gridTop}px` } : undefined"
    >
      <!-- Ordinateur : « Plus de filtres » remplace la colonne liste ; la liste reste montée, ses choix gardés. -->
      <div
        v-if="filtersOpen"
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
        v-show="!filtersOpen"
        ref="listEl"
        :class="['offers-list', { 'linked-list': linked && !bare, 'offers-list-bare': bare }]"
      >
        <div
          v-if="wide && !bare"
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
            @retry="retrying = true; load()"
          />
          <p
            v-else-if="failed"
            class="notice error"
          >
            Impossible de charger les offres.
          </p>
          <!-- La liste charge : des blocs gardent sa place (comme Aujourd'hui). -->
          <LoadingBlocks
            v-else-if="loading && !items.length"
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
          <!-- Ordinateur (maquette AucuneOffreOrdinateur) : le même écran, la scène à 482 px,
               « Tout effacer » puis « Modifier les filtres ». -->
          <CharacterState
            v-else-if="!loading && items.length === 0 && activeCount(filters) && wide"
            scene="aucune-offre"
            title="Aucune offre avec ces filtres"
            full
            class="character-state-wide"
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
              v-if="digCount"
              type="button"
              class="link offers-empty-dig"
              data-test="offers-empty-dig"
              @click="update({ minScore: SCORE_DIG }, true)"
            >
              Voir aussi les offres à creuser ({{ digCount }})<AppIcon name="chevron" />
            </button>
            <!-- Sous un trait de 420 px (§2.7, AucuneOffreOrdinateur) : la candidature spontanée, qui ouvre « Ajouter ». -->
            <div class="offers-empty-spontaneous">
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
          <TransitionGroup
            v-if="!(failed && offline) && !(retrying && loading)"
            tag="ul"
            name="card"
            class="offer-cards"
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
          </TransitionGroup>
          <!-- Ordinateur : la suite de la liste, sur place (règles §4, « Afficher plus (N) ») : chargée par pages. -->
          <ShowMore
            v-if="items.length < total"
            :model-value="false"
            :hidden="total - items.length"
            test-id="offers-more"
            @update:model-value="loadMore"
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
    v-if="manualOpen || spontaneousOpen"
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
</template>

<style>
/* Sorti de style.css (allègement du 16.11, issue #797) : ces règles ne servent qu'ici, chargées avec ce composant. */
/* Ordinateur : le titre du jour collé en haut de la colonne qui défile, sur le fond de la page, au-dessus des cartes
   (Kevin, 17.12 ; le téléphone le fait déjà, style.css). */
@media (min-width: 821px) {
  .linked-cards .offer-day { position: sticky; top: 0; z-index: 2; background: var(--bg); box-shadow: 0 2px 0 var(--space-1) var(--bg); }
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
</style>

<style scoped>
/* Aucune offre avec ces filtres : pastilles de 36 px bleu clair, 14/600, croix de 14 px, 8 px entre elles, centrées. */
.offers-empty-chips { --chip-36: 36px; --chip-14: 14px; display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-2); margin-top: var(--space-2); }
.offers-empty-chip { gap: var(--space-1); height: var(--chip-36); min-height: 0; padding: 0 var(--space-2) 0 var(--space-3); border: 0; border-radius: var(--radius-pill); background: var(--primary-soft); color: var(--primary-text); font: inherit; font-size: var(--font-small); font-weight: var(--weight-semibold); }
.offers-empty-chip .icon { width: var(--chip-14); height: var(--chip-14); stroke-width: 2.6; }
.offers-empty-chips + .face-state-actions .primary { --empty-52: 52px; min-height: var(--empty-52); padding: 0 var(--space-6); border-radius: var(--radius-pill); font-size: var(--font-body); }
/* Rien encore (§13) : l'état vide occupe la hauteur sous l'en-tête. */
.offers-list-bare { display: flex; flex-direction: column; }
/* Maquette ErreurConnexion : l'attente après « Réessayer », centrée,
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
