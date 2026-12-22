<script setup lang="ts">
// Candidatures › Envoyées au téléphone, refaite à neuf d'après les 8 planches du 22.12 (docs/maquette/2026-12-22/envoyees ;
// méthode « construire à neuf, puis remplacer », docs/decisions/2026-12-22-methode-nouveau-style.md). Seulement des
// pièces de frontend/src/ui/ ; la logique est celle de l'ordinateur et du Suivi ORP (composables/useEnvoyees.ts),
// inchangée. Les fonctions qu'aucune planche ne dessine (la candidature ouverte, les moments, les formulaires, le
// chargement, l'erreur, « Aucune candidature ne correspond ») gardent leur pièce d'avant, telle quelle : liste dans la
// PR, exceptions de la règle ESLint (eslint.config.js).
import { computed, defineAsyncComponent, inject, nextTick, ref, watch, type Ref } from "vue";
import { useRoute } from "vue-router";

import type { Application } from "../api/client";
import { useAuth } from "../composables/useAuth";
import { useEnvoyees } from "../composables/useEnvoyees";
import { usePhone } from "../composables/usePhone";
import { sceneFile } from "../lib/illustrations/troupe";
import { companyName } from "../lib/format/companyName";
import { ofMonth, plural } from "../lib/format/format";
import { SENT_FILTERS, type SentFilter, type SentSort } from "../lib/applications/sentFilters";
import { sentStatus, sentWhen, type SentSectionKey } from "../lib/applications/sentList";
import BoutonFiltres from "../ui/BoutonFiltres.vue";
import ChampRecherche from "../ui/ChampRecherche.vue";
import EnTete from "../ui/EnTete.vue";
import EtatVide from "../ui/EtatVide.vue";
import FeuilleFiltres, { type RubriqueFiltre } from "../ui/FeuilleFiltres.vue";
import GroupHeader from "../ui/GroupHeader.vue";
import Onglets, { type Onglet } from "../ui/Onglets.vue";
import PileCarteEnvoyee from "../ui/PileCarteEnvoyee.vue";
import type { TonStatut } from "../ui/PileTexte.vue";
import RetourHaut from "../ui/RetourHaut.vue";
// Gardées sans planche, telles quelles.
import AppIcon from "../components/AppIcon.vue";
import ApplicationForm from "../components/ApplicationForm.vue";
import DemoBanner from "../components/DemoBanner.vue";
import EngagementMoment from "../components/EngagementMoment.vue";
import InterviewPreparation from "../components/InterviewPreparation.vue";
import LoadingBlocks from "../components/LoadingBlocks.vue";
import MomentScreen from "../components/MomentScreen.vue";
import NetworkError from "../components/NetworkError.vue";
import SentDetail from "../components/SentDetail.vue";

const InterviewForm = defineAsyncComponent(() => import("../components/InterviewForm.vue"));

const {
  orp,
  editing,
  error,
  loaded,
  noneSent,
  words,
  statusFilter,
  sentSort,
  statusCounts,
  filtering,
  clearFilters,
  resetPhoneSentFilters,
  sections,
  rowsById,
  offline,
  load,
  celebrating,
  interviewWon,
  refused,
  prepareWon,
  save,
  setStatus,
  remove,
  openApplication,
  opened,
  closeScreen,
  shownCount,
  editFromPanel,
  interviewFromPanel,
  prepareFromPanel,
  practiceFromPanel,
  interviewing,
  preparing,
  interviewError,
  interviewDay,
  saveInterview,
  removeInterview,
  LOADING_PHONE,
} = useEnvoyees();
const { me } = useAuth();
const route = useRoute();

// --- L'en-tête : les onglets de Candidatures (leurs nombres viennent de JobsView), replié au défilement. ---
type ParentTab = { value: string; label: string; to: Onglet["to"]; count?: number; tone?: string; hint?: string; test?: string };
const parentTabs = inject<Ref<ParentTab[]>>("candidaturesOnglets", ref([]));
const onglets = computed<Onglet[]>(() => parentTabs.value.map((t) => ({ ...t, tone: t.tone === "orange" ? "orange" : "bleu" })));
// Sous 360 px, l'exemple tient en entier : « Rechercher » (Kevin, 14.12, point 7), gardé sans planche.
const { phone: tiny } = usePhone("(max-width: 359.98px)");

const list = ref<HTMLElement | null>(null);
const scrollTop = ref(0);
function scrolled(): void {
  scrollTop.value = list.value?.scrollTop ?? 0;
}
const folded = computed(() => scrollTop.value > 0);
const backToTop = computed(() => scrollTop.value > 360);
function toTop(): void {
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  list.value?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}

// --- Les groupes repliables (planche EnvoyeesRepliee) : ouverts à l'arrivée, rien n'est enregistré. ---
const closedGroups = ref(new Set<SentSectionKey>());
function toggleGroup(key: SentSectionKey): void {
  const next = new Set(closedGroups.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  closedGroups.value = next;
}

// --- Les cartes : « entreprise · quand » ; la pastille d'état, sauf sous « À relancer » et « Entretiens », dont le titre
// dit déjà l'état (une information une fois par carte). ---
function line(a: Application, key: SentSectionKey): string {
  return [companyName(a.company), sentWhen(a, key)].filter(Boolean).join(" · ");
}
function status(a: Application, key: SentSectionKey): { word: string | null; tone: TonStatut } {
  const s = sentStatus(a, key);
  if (key === "follow" || key === "interviews") return { word: null, tone: "neutre" };
  return { word: s.word, tone: s.tone === "green" ? "vert" : "neutre" };
}
function label(a: Application, key: SentSectionKey): string {
  return [a.job_title, companyName(a.company), sentStatus(a, key).word, sentWhen(a, key)].filter(Boolean).join(", ");
}
function href(a: Application): string {
  const query = new URLSearchParams({ ...(route.query as Record<string, string>), candidature: String(a.id) }).toString();
  return `${route.path}?${query}`;
}
let layer = 0;
function nextLayer(): number {
  layer += 1;
  return layer;
}
const layered = computed(() => {
  layer = 0;
  return sections.value.map((section, index) => ({
    ...section,
    last: index === sections.value.length - 1,
    cards: section.items.map((a) => ({ a, layer: nextLayer() })),
  }));
});

// --- La feuille des filtres (planche FiltresEnvoyees) : le statut et le tri. ---
const filtersOpen = ref(false);
const filtersButton = ref<{ $el: HTMLElement } | null>(null);
function closeFilters(): void {
  filtersOpen.value = false;
  void nextTick(() => (filtersButton.value?.$el as HTMLElement | undefined)?.focus({ preventScroll: true }));
}
const active = computed(() => (statusFilter.value !== "toutes" ? 1 : 0) + (sentSort.value !== "relancer" ? 1 : 0));
const SORTS: { value: SentSort; label: string; test: string }[] = [
  { value: "relancer", label: "À relancer d’abord", test: "sent-sort-relancer" },
  { value: "recentes", label: "Plus récentes d’abord", test: "sent-sort-recentes" },
];
const rubriques = computed<RubriqueFiltre[]>(() => [
  {
    key: "statut",
    title: "Statut",
    columns: 2,
    // Un statut à 0 est masqué, sauf celui qui est choisi (pour pouvoir le quitter) ; toucher le choisi l'enlève.
    choices: SENT_FILTERS.filter((f) => f.value !== "toutes" && (statusCounts.value[f.value] > 0 || f.value === statusFilter.value)).map((f) => ({
      key: f.value,
      label: f.label,
      count: String(statusCounts.value[f.value]),
      checked: statusFilter.value === f.value,
      test: `sent-status-${f.value}`,
    })),
  },
  {
    key: "tri",
    title: "Trier",
    columns: 2,
    choices: SORTS.map((s) => ({ key: s.value, label: s.label, checked: sentSort.value === s.value, test: s.test })),
  },
]);
function pick(rubrique: string, choix: string): void {
  if (rubrique === "statut") statusFilter.value = statusFilter.value === choix ? "toutes" : (choix as SentFilter);
  else sentSort.value = choix as SentSort;
}
const showLabel = computed(() => `Afficher ${plural(shownCount.value, "candidature", "candidatures")}`);

// --- La candidature ouverte : l'écran poussé d'avant, par-dessus la page et la barre d'onglets. ---
// L'image en 322 px (deux fois les 161 px de la planche), claire et sombre.
const imageVide = sceneFile("envoyees-vide", 322, false);
const imageVideSombre = sceneFile("envoyees-vide", 322, true);
watch(opened, (application) => {
  if (!application) void nextTick(() => list.value?.focus?.({ preventScroll: true }));
});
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
  <div
    v-else
    :class="['p-envoyees', { vide: noneSent || !sections.length }]"
    data-test="envoyees-telephone"
  >
    <header :class="['p-envoyees-tete', { replie: folded, vide: noneSent }]">
      <EnTete
        title="Candidatures"
        :folded="folded"
        :basse="noneSent"
      />
      <DemoBanner
        v-if="me?.demo"
        under-head
        class="p-envoyees-demo"
      />
      <ChampRecherche
        v-if="!noneSent"
        :value="words"
        label="Rechercher une candidature"
        :placeholder="tiny ? 'Rechercher' : 'Poste, entreprise, lieu'"
        @search="(q) => (words = q)"
      >
        <BoutonFiltres
          ref="filtersButton"
          :count="active"
          :expanded="filtersOpen"
          data-test="sent-filters-toggle"
          @click="filtersOpen ? closeFilters() : (filtersOpen = true)"
        />
      </ChampRecherche>
      <Onglets
        :tabs="onglets"
        selected="suivi"
        label="Candidatures"
      />
    </header>

    <div class="p-envoyees-zone">
      <div
        ref="list"
        :class="['p-envoyees-liste', { vide: noneSent }]"
        tabindex="-1"
        @scroll.passive="scrolled"
      >
        <EngagementMoment
          v-if="celebrating"
          :company="celebrating"
          @close="celebrating = null"
        />
        <EtatVide
          v-if="noneSent"
          :image="imageVide"
          :image-sombre="imageVideSombre"
          petite
          title="Aucune candidature envoyée"
          action="Voir les offres à préparer"
          action-icon="fleche-droite"
          :action-stroke="2.4"
          action-test="applications-none-action"
          test="applications-none-yet"
          @action="$router.push('/candidatures/offres')"
        >
          <!-- L'objectif ORP du mois en pastille, sans planche, gardé tel quel. -->
          <span
            v-if="orp?.target"
            class="empty-state-pill"
            data-test="empty-pill"
          ><AppIcon name="target" />{{ `Objectif ORP ${ofMonth(orp.month)} : ${plural(orp.target, "candidature", "candidatures")}` }}</span>
        </EtatVide>
        <template v-else-if="loaded">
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
          <template
            v-for="(section, index) in layered"
            :key="section.key"
          >
            <GroupHeader
              :class="['p-envoyees-groupe', index === 0 ? 'premier' : 'suivant']"
              :style="{ zIndex: 30 + index * 10 }"
              :title="section.title"
              :count="plural(section.items.length, 'candidature', 'candidatures')"
              :expanded="!closedGroups.has(section.key)"
              :controls="`envoyees-${section.key}`"
              :data-test="`sent-section-${section.key}`"
              @toggle="toggleGroup(section.key)"
            />
            <div
              :id="`envoyees-${section.key}`"
              :class="['p-envoyees-corps', { replie: closedGroups.has(section.key), dernier: section.last }]"
              :style="{ zIndex: 10 + index * 10 }"
            >
              <ul
                class="p-envoyees-pile"
                data-test="sent-list"
              >
                <PileCarteEnvoyee
                  v-for="(card, at) in section.cards"
                  :key="card.a.id"
                  :href="href(card.a)"
                  :label="label(card.a, section.key)"
                  :title="card.a.job_title"
                  :line="line(card.a, section.key)"
                  :name="card.a.company || card.a.job_title"
                  :status="status(card.a, section.key).word"
                  :tone="status(card.a, section.key).tone"
                  :fin="!section.last && at === section.cards.length - 1"
                  :selected="opened?.id === card.a.id"
                  :layer="card.layer"
                  :etat="card.a.status"
                  @select="openApplication(card.a.id)"
                />
              </ul>
            </div>
          </template>
          <div
            v-if="sections.length"
            class="p-envoyees-fond"
            aria-hidden="true"
          />
        </template>
        <NetworkError
          v-else-if="offline"
          @retry="load()"
        />
        <LoadingBlocks
          v-else
          :rows="LOADING_PHONE"
        />
      </div>
      <RetourHaut
        v-if="backToTop"
        @click="toTop"
      />
    </div>
    <div
      class="p-envoyees-marge"
      aria-hidden="true"
    />

    <FeuilleFiltres
      v-if="filtersOpen"
      titre="Filtres des envoyées"
      ajustee
      :rubriques="rubriques"
      :show="showLabel"
      @pick="pick"
      @reset="resetPhoneSentFilters"
      @close="closeFilters"
    />
  </div>

  <!-- La candidature ouverte (§8.3, EnvoyeeDetail), telle quelle : un écran poussé, par-dessus la page et la barre
       d’onglets ; elle a ses planches sur la toile et sera refaite avec son propre paquet. -->
  <div
    v-if="opened"
    class="sent-screen"
    data-test="sent-screen"
  >
    <SentDetail
      phone
      :application="opened"
      :orp-row="rowsById.get(opened.id) ?? null"
      :remove-application="remove"
      @close="closeScreen"
      @status="setStatus"
      @edit="editFromPanel"
      @interview="interviewFromPanel"
      @prepare="prepareFromPanel"
      @practice="practiceFromPanel"
      @changed="load"
    />
  </div>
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
    :remove-interview="removeInterview"
    @submit="saveInterview"
    @close="interviewing = null"
  />
  <ApplicationForm
    v-if="editing"
    :title="editing.id === null ? 'Ajouter une candidature' : 'Modifier la candidature'"
    :initial="editing.value"
    :with-status="editing.id !== null"
    :focus-address="editing.focusAddress"
    :error="error"
    @submit="save"
    @close="editing = null"
  />
</template>

<style scoped>
/* La page occupe l'écran au-dessus de la barre du bas, comme la planche : l'en-tête, la liste qui défile, la marge
   blanche de 22 px. */
.p-envoyees {
  --page-pad: var(--space-5);
  line-height: normal;
  position: fixed; inset: 0 0 var(--nav-height); z-index: 1; display: flex; flex-direction: column; background: var(--bg); color: var(--text);
}
.p-envoyees-tete { flex: none; display: flex; flex-direction: column; gap: var(--entete-gap); padding: var(--space-4) var(--page-pad) var(--space-3); transition: box-shadow var(--t-fast); }
.p-envoyees-tete.replie { box-shadow: 0 1px 0 var(--line); }
.p-envoyees-demo { margin: 0 calc(-1 * var(--page-pad)); }
.p-envoyees-zone { position: relative; flex: 1; min-height: 0; display: flex; }
.p-envoyees-liste { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; padding: 0 var(--page-pad); overscroll-behavior: contain; outline: none; }
.p-envoyees-liste.vide { padding: 0 0 var(--space-6); }
/* Les titres de groupe posés sur le fond (décision du 22.12) : le premier remonte de 8 px sous l'en-tête ; les suivants
   se posent sur le bas de la dernière carte du groupe d'avant, qui mesure 152 px. */
.p-envoyees-groupe { position: relative; }
.p-envoyees-groupe.premier { margin: calc(-1 * var(--space-2)) 0 calc(-1 * var(--space-1)); }
.p-envoyees-groupe.suivant { margin: calc(-1 * var(--groupe-sur-feuille)) 0 calc(-1 * var(--space-1)); }
.p-envoyees-corps { position: relative; flex: none; display: flex; flex-direction: column; margin: 0 calc(-1 * var(--page-pad)); padding: 0 var(--page-pad); border-top: 1px solid transparent; }
.p-envoyees-corps.replie { box-sizing: content-box; height: var(--corps-replie); overflow: hidden; background: var(--surface); border-top-color: var(--line); border-radius: 0 var(--space-4) 0 0; }
.p-envoyees-corps.dernier.replie { height: var(--corps-replie-dernier); }
.p-envoyees-corps.replie > * { visibility: hidden; }
.p-envoyees-pile { margin: 0; padding: 0; display: flex; flex-direction: column; }
.p-envoyees-fond { position: relative; z-index: 90; flex: 1 0 auto; min-height: var(--fond-min); margin: calc(-1 * var(--pile-over)) calc(-1 * var(--page-pad)) 0; background: var(--surface); }
.p-envoyees-marge { flex: none; height: var(--nav-spacer); background: var(--surface); }
.p-envoyees.vide .p-envoyees-marge { background: var(--bg); }
</style>
