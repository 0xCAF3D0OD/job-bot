<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";

import { api } from "../api/client";
import type { components } from "../api/schema";
import ActionBand from "../components/ActionBand.vue";
import AppIcon from "../components/AppIcon.vue";
import BilanCompare from "../components/bilan/BilanCompare.vue";
import BilanFunnel from "../components/bilan/BilanFunnel.vue";
import BilanResultsWide from "../components/bilan/BilanResultsWide.vue";
import BilanInterviews from "../components/bilan/BilanInterviews.vue";
import LoadingBlocks, { type LoadingRow } from "../components/LoadingBlocks.vue";
import NetworkError from "../components/NetworkError.vue";
import { isNetworkError } from "../network";
import { formatMonth } from "../lib/format/format";
import CopyButton from "../components/CopyButton.vue";
import DisclosureRow from "../components/DisclosureRow.vue";
import EmptyState from "../components/EmptyState.vue";
import { usePageReady } from "../composables/usePageTransition";
import { onReturn } from "../composables/useReturn";
import { usePhone } from "../composables/usePhone";
import {
  bestComparison,
  bestSite,
  conclusion,
  interviewsLine,
  monthName,
} from "../lib/orp/bilanText";

// Bilan › Résultats (docs/42 ; maquette Explorer, onglet Bilan, B13 et B14, Kevin, 2026-11-04). De haut en bas :
// la phrase, la carte du site qui répond le plus (sans la bande bleue), la période, trois chiffres, la carte
// Parcours, puis les lignes « Mois par mois » (vers le Suivi ORP), « Ce qui marche » et « Entretiens ».
// Sur ordinateur, les mêmes blocs en deux colonnes.
type Insights = components["schemas"]["SearchReportOut"];
type Period = "recent" | "month" | "all";

const route = useRoute();
const insights = ref<Insights | null>(null);
const { phone } = usePhone();
const error = ref("");
const offline = ref(false);
// Sur ordinateur, la page est prête quand la colonne unique a ses chiffres.
const wideReady = ref(false);
usePageReady("insights", () => (phone.value ? !!insights.value || !!error.value : wideReady.value));

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

// Période et mois dans l'adresse : le mois suit d'un onglet à l'autre (Suivi, Bilan).
const period = computed<Period>(() => {
  if (route.query.periode === "tout") return "all";
  return typeof route.query.mois === "string" ? "month" : "recent";
});
const month = computed(() => (typeof route.query.mois === "string" ? route.query.mois : currentMonth()));

async function load(): Promise<void> {
  if (!phone.value) return;
  error.value = "";
  offline.value = false;
  try {
    const { data } = await api.GET("/api/insights", {
      params: { query: period.value === "month" ? { period: "month", month: month.value } : { period: period.value } },
    });
    if (!data) throw new Error();
    insights.value = data;
  } catch (cause) {
    offline.value = isNetworkError(cause);
    error.value = "Bilan indisponible pour l’instant.";
  }
}

// Les trois chiffres de la maquette.
const figures = computed(() => {
  const f = insights.value?.funnel;
  if (!f) return [];
  return [
    { key: "applications", value: f.applications, label: f.applications <= 1 ? "candidature" : "candidatures" },
    { key: "responses", value: f.responses, label: f.responses <= 1 ? "réponse" : "réponses" },
    { key: "interviews", value: f.interviews, label: f.interviews <= 1 ? "entretien" : "entretiens" },
  ];
});
// « Mois par mois » : l'objectif ORP mensuel, s'il est indiqué.
const goalLine = computed(() => {
  const target = insights.value?.month_target;
  return target ? `Objectif ORP : ${target} par mois` : "Objectif ORP à indiquer";
});

watch([() => route.query, phone], () => void load());
onMounted(() => void load());
onReturn(load);

// La conclusion, la bande et la phrase de chaque repliable (1.6.62, planche « 3 et 4. Bilan »).
const summary = computed(() => (insights.value ? conclusion(insights.value, period.value) : null));
const site = computed(() => (insights.value ? bestSite(insights.value.comparisons) : null));
// « Le résumé d'octobre à copier », « Le résumé de mai à copier ».
const orpDescription = computed(() => {
  const name = monthName(month.value);
  return `Le résumé ${/^[aeiou]/.test(name) ? "d’" : "de "}${name} à copier`;
});
// Sur téléphone, plus de sélecteur : une ligne dit la période des chiffres (Kevin, 6.11).
const periodLine = computed(() => {
  if (period.value === "month") return `En ${formatMonth(month.value).toLowerCase()}`;
  return period.value === "all" ? "Depuis le début" : "Sur les 3 derniers mois";
});
// Le squelette des Résultats sur téléphone (Kevin, 30.11.2026 : à la taille du contenu final ; remplace les trois blocs
// de BilanChargement), mesuré sur la démo à 390 px : la période, la phrase, la carte du site, les chiffres, le parcours.
const LOADING_PHONE: LoadingRow[] = [{ h: 21, w: "70%" }, { h: 47, gap: 8 }, { h: 149, gap: 16 }, { h: 74, gap: 16 }, { h: 271, gap: 16 }];
</script>

<template>
  <!-- Ordinateur : une seule colonne (récapitulatif du 11 novembre, PR 33). -->
  <BilanResultsWide
    v-if="!phone"
    @ready="wideReady = true"
  />
  <section
    v-else
    class="jobs-body insights"
  >
    <p
      v-if="insights && insights.funnel.applications > 0"
      class="insights-period-line"
      data-test="insights-period-line"
    >
      {{ periodLine }}
    </p>
    <!-- La phrase (règles §3.2) : l'état général, comparé à la période d'avant. -->
    <p
      v-if="insights && summary && insights.funnel.applications > 0"
      class="bilan-sentence"
      data-test="headline"
    >
      {{ summary.before }}<strong>{{ summary.accent }}</strong>{{ summary.after }}
    </p>

    <NetworkError
      v-if="error && offline"
      @retry="load()"
    />
    <!-- Erreur, chargement, trop tôt (§37 du 16.11, planches BilanErreur, BilanChargement, BilanTropTot) : comme -->
    <!-- l’ordinateur (§29), avec les pastilles raccourcies du téléphone. Hors ligne, NetworkError reste. -->
    <EmptyState
      v-else-if="error"
      title="Bilan indisponible"
      scene="erreur"
      :width="290"
      pill="Tes candidatures ne sont pas touchées"
      pill-icon="done"
      role="alert"
      data-test="insights-error"
    >
      <template #actions>
        <button
          type="button"
          class="primary"
          data-test="insights-retry"
          @click="load()"
        >
          <AppIcon name="refresh" />Réessayer
        </button>
      </template>
    </EmptyState>

    <LoadingBlocks
      v-if="!insights && !error"
      :rows="LOADING_PHONE"
    />
    <div
      v-if="insights"
      class="bilan"
    >
      <div class="bilan-main">
        <!-- Le site qui répond le plus, et le cibler dans les alertes ; sans site qui se détache, rien. -->
        <ActionBand
          v-if="site && insights.funnel.applications > 0"
          class="bilan-site"
          :title="site.title"
          :summary="site.summary"
          :action="`Cibler ${site.label} dans mes alertes`"
          to="/candidatures/alertes"
        />
        <!-- La période en contrôle segmenté (D4, 2026-11-03), au-dessus des chiffres. Sur téléphone, plus de
             période (maquette Progresser, Kevin 2026-11-06) : les chiffres des 3 derniers mois, sauf adresse avec un mois. -->
        <EmptyState
          v-if="insights.funnel.applications === 0"
          title="Trop tôt pour conclure"
          scene="groupe"
          :width="270"
          pill="Il se remplit avec tes candidatures"
          pill-icon="stats"
          data-test="insights-empty"
        >
          <template #actions>
            <RouterLink
              to="/candidatures/offres"
              class="button-link primary-link"
            >
              <AppIcon name="briefcase" />Voir les offres
            </RouterLink>
          </template>
        </EmptyState>
        <template v-else>
          <ul
            class="bilan-figures"
            data-test="bilan-figures"
          >
            <li
              v-for="figure in figures"
              :key="figure.key"
              :data-test="`figure-${figure.key}`"
            >
              <strong>{{ figure.value }}</strong>
              <span>{{ figure.label }}</span>
            </li>
          </ul>
          <BilanFunnel :funnel="insights.funnel" />
        </template>
      </div>
      <!-- Le détail en lignes (B13) : « Mois par mois » mène au Suivi ORP ; les autres se déplient. -->
      <section
        v-if="insights.funnel.applications > 0"
        class="bilan-detail"
        aria-label="Le détail"
        data-test="bilan-detail"
      >
        <RouterLink
          to="/bilan/orp"
          class="bilan-link"
          data-test="detail-months"
        >
          <span><strong>Mois par mois</strong><span>{{ goalLine }}</span></span>
          <span
            class="list-chevron"
            aria-hidden="true"
          ><AppIcon name="chevron" /></span>
        </RouterLink>
        <DisclosureRow
          title="Ce qui marche"
          :description="bestComparison(insights.comparisons, !!site)"
          data-test="detail-compare"
        >
          <BilanCompare :comparisons="insights.comparisons" />
        </DisclosureRow>
        <DisclosureRow
          title="Entretiens"
          :description="interviewsLine(insights.interviews)"
          data-test="detail-interviews"
        >
          <BilanInterviews :lines="insights.interviews" />
        </DisclosureRow>
        <!-- « Pour l'ORP » (période « Un mois ») : le résumé du mois à copier pour le rendez-vous. -->
        <DisclosureRow
          v-if="period === 'month' && insights.orp_summary"
          title="Pour l’ORP"
          :description="orpDescription"
          data-test="detail-orp"
        >
          <div
            class="bilan-summary"
            data-test="orp-summary"
          >
            <p>{{ insights.orp_summary }}</p>
            <CopyButton
              :value="insights.orp_summary"
              label="Copier le résumé"
              test-id="orp-summary-copy"
            />
          </div>
        </DisclosureRow>
      </section>
    </div>
  </section>
</template>

<style>
/* Sorti de style.css (allègement du 16.11, issue #797) : ces règles ne servent qu'ici, chargées avec ce composant. */
/* Un bloc qui n'a pas besoin de toute la largeur (docs/62 §1) : une largeur de lecture. */
.reading-width { max-width: 40rem; }
.action-band {
  margin-inline: calc(50% - 50vw); padding: var(--space-8) max(var(--space-4), calc(50vw - 50%));
  background: var(--accent-band);
}
.action-band-card {
  display: flex; align-items: center; gap: var(--space-8);
  padding: var(--space-8); border-radius: var(--radius); background: var(--surface); box-shadow: var(--lift);
}
.action-band-body { display: grid; gap: var(--space-3); flex: 1; min-width: 0; }
.action-band-title { margin: 0; font-size: var(--font-page); font-weight: var(--weight-bold); line-height: var(--leading-tight); color: var(--text); }
.action-band-summary { margin: 0; color: var(--muted); max-width: var(--measure); }
.action-band-action { flex: none; }
@media (max-width: 820px) {
.action-band { padding-block: var(--space-5); }
.action-band-card { flex-direction: column; align-items: flex-start; gap: var(--space-4); padding: var(--space-5); }
.action-band-title { font-size: var(--font-figure); }
}
.insights > .bilan-sentence { max-width: var(--measure); margin: 0 0 var(--space-4); font-size: var(--font-title); font-weight: var(--weight-bold); line-height: var(--leading-tight); }
.bilan-sentence strong { color: var(--accent); }
.action-band.bilan-site { margin: 0; padding: 0; background: none; }
.bilan-site .action-band-card { flex-direction: column; align-items: flex-start; gap: var(--space-3); padding: var(--space-4); border: 1px solid var(--line); border-radius: var(--radius-card); box-shadow: none; }
.bilan-funnel ul { display: grid; gap: var(--space-3); margin: 0; padding: 0; list-style: none; }
.bilan-funnel li > span:first-child { color: var(--text-tertiary); }
.bilan-funnel li strong { text-align: right; font-variant-numeric: tabular-nums; }
.bilan-funnel-track { display: block; height: 0.75rem; border-radius: var(--radius-pill); background: var(--surface-muted); overflow: hidden; }
.bilan-funnel-loss { margin: 0; padding: var(--space-3); border-radius: var(--radius-sm); background: var(--warning-soft); font-size: var(--font-small); line-height: var(--leading-normal); }
.bilan-funnel-loss strong { color: var(--warning); }
.bilan-compare-part .bilan-subtitle, .bilan-interviews .bilan-subtitle { margin: 0; font-size: var(--font-small); font-weight: var(--weight-semibold); color: var(--muted); }
/* Ce qui marche : une barre par groupe, le compte à droite ; trop peu de données, une ligne en gris. */
.bilan-compare { grid-template-columns: minmax(0, 1fr); gap: var(--space-6); }
.bilan-rate { display: grid; grid-template-columns: minmax(6rem, 12rem) minmax(0, 1fr) 5rem; align-items: center; column-gap: var(--space-6); }
.bilan-interview-list { list-style: none; margin: 0 0 var(--space-3); padding: 0; }
.bilan-interview-main { display: grid; gap: var(--space-1); min-width: 0; }
.bilan-interview-state { font-size: var(--font-small); color: var(--muted); text-align: right; }
@media (max-width: 820px) {
.bilan-rate { grid-template-columns: minmax(5rem, 7rem) minmax(0, 1fr) auto; column-gap: var(--space-3); }
.bilan-interview-list li { grid-template-columns: 3.5rem minmax(0, 1fr) auto; gap: var(--space-3); }
}
.alerts-page > .action-band { margin-bottom: var(--space-6); }
</style>

<style scoped>
/* Bilan › Résultats sur téléphone (maquette Progresser, Kevin 2026-11-06) : la phrase en gras d'un bloc, sans mot
   en bleu ; des tuiles de 72 px (chiffre sans interligne, libellé serré) ; le parcours en lignes de 26 px. */
.insights-period-line { margin: 0 0 var(--space-2); color: var(--text-secondary); font-size: var(--font-small); }
@media (max-width: 820px) {
  .bilan-sentence strong { color: inherit; }
  .insights :deep(.bilan-figures strong) { line-height: var(--leading-none); }
  .insights :deep(.bilan-figures span) { line-height: var(--leading-tight); }
  .insights :deep(.bilan-funnel ul) { gap: var(--space-2); }
  .insights :deep(.bilan-funnel li) { line-height: var(--leading-tight); }
}
</style>
