<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";

import { api } from "../api/client";
import type { components } from "../api/schema";
import ActionBand from "../components/ActionBand.vue";
import AppIcon from "../components/AppIcon.vue";
import CalendarDate from "../components/CalendarDate.vue";
import BilanCompare from "../components/bilan/BilanCompare.vue";
import BilanFunnel from "../components/bilan/BilanFunnel.vue";
import BilanResultsWide from "../components/bilan/BilanResultsWide.vue";
import BilanInterviews from "../components/bilan/BilanInterviews.vue";
import LoadingBlocks, { type LoadingRow } from "../components/LoadingBlocks.vue";
import NetworkError from "../components/NetworkError.vue";
import { isNetworkError } from "../network";
import { daysBefore, formatMonth, plural } from "../lib/format/format";
import CopyButton from "../components/CopyButton.vue";
import DisclosureRow from "../components/DisclosureRow.vue";
import EmptyState from "../components/EmptyState.vue";
import { usePageReady } from "../composables/usePageTransition";
import { onReturn } from "../composables/useReturn";
import { usePhone } from "../composables/usePhone";
import {
  bestComparison,
  bestSite,
  interviewsLine,
  monthName,
} from "../lib/orp/bilanText";
import { meetingDate } from "../lib/dates/dates";
import { meetingsToNote } from "../lib/orp/rendezVous";

// Bilan › Résultats sur téléphone, refait d'après la planche BilanResultats (paquet du 16.11 ; décision de Kevin du
// 9.12 ; audit du 14.12, n° 36) : « Le mois en bref », « Ce qui bloque », puis les blocs de l'app que la planche ne
// dessine pas (la carte du site qui répond le plus, les trois chiffres, le parcours, « Mois par mois », « Ce qui
// marche », « Entretiens », « Pour l'ORP »). Aucune phrase hors carte (Kevin, 14.12) : la période des chiffres est dans
// « Ce qui bloque ». Sur ordinateur, la colonne unique de BilanResultsWide.
type Insights = components["schemas"]["SearchReportOut"];
type MonthFacts = components["schemas"]["MonthFactsOut"];
type Today = components["schemas"]["TodayOut"];
type MeetingPage = components["schemas"]["MeetingPage"];
const SOURCES_SHOWN = 4;
type Period = "recent" | "month" | "all";

const route = useRoute();
const insights = ref<Insights | null>(null);
const months = ref<MonthFacts[]>([]);
const today = ref<Today | null>(null);
const meetingPage = ref<MeetingPage | null>(null);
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
    const [{ data }, meeting, day] = await Promise.all([
      api.GET("/api/insights", {
        params: { query: period.value === "month" ? { period: "month", month: month.value } : { period: period.value } },
      }),
      api.GET("/api/orp-meeting").catch(() => null),
      api.GET("/api/today").catch(() => null),
    ]);
    if (!data) throw new Error();
    insights.value = data;
    // Le mois en cours d'abord, comme sur ordinateur.
    months.value = [...(meeting?.data?.preparation?.months ?? [])].sort((a, b) => b.month.localeCompare(a.month));
    today.value = day?.data ?? null;
    meetingPage.value = meeting?.data ?? null;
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

// La bande et la phrase de chaque repliable (1.6.62, planche « 3 et 4. Bilan »).
const site = computed(() => (insights.value ? bestSite(insights.value.comparisons) : null));
// « Le résumé d'octobre à copier », « Le résumé de mai à copier ».
const orpDescription = computed(() => {
  const name = monthName(month.value);
  return `Le résumé ${/^[aeiou]/.test(name) ? "d’" : "de "}${name} à copier`;
});
// Sur téléphone, plus de sélecteur ni de ligne hors carte : « Réponses en 3 mois » (ou « en octobre 2026 ») dans
// « Ce qui bloque » dit la période des chiffres (Kevin, 6.11 et 14.12).
const periodWords = computed(() => {
  if (period.value === "month") return `en ${formatMonth(month.value).toLowerCase()}`;
  return period.value === "all" ? "depuis le début" : "en 3 mois";
});
// « Le mois en bref » et « Ce qui bloque » : les mêmes données que sur ordinateur (BilanResultsWide).
const monthTitle = (m: string) => formatMonth(m).replace(/^./, (c) => c.toUpperCase());
const monthLines = computed(() =>
  months.value.map((m) => ({
    month: m.month,
    title: monthTitle(m.month),
    count: m.target ? `${m.count} sur ${m.target}` : String(m.count),
    part: m.target ? Math.min(100, Math.round((m.count / m.target) * 100)) : null,
    answered: plural(m.answered, "réponse", "réponses"),
    interviews: plural(m.interviews, "entretien", "entretiens"),
  })),
);
const sources = computed(() =>
  [...(insights.value?.comparisons.find((c) => c.key === "source")?.groups ?? [])]
    .filter((g) => g.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, SOURCES_SHOWN),
);
const waiting = computed(() => today.value?.to_follow_up ?? 0);
const oldest = computed(() => Math.max(0, ...(today.value?.follow_ups ?? []).map((f) => daysBefore(f.sent_at))));
// Le squelette des Résultats sur téléphone (Kevin, 30.11.2026 : à la taille du contenu final), à la taille des deux
// premiers blocs de la planche mesurés sur la démo à 390 px.
// « Le carnet » (planche BilanResultats ; Kevin, 14.12, réponse A) : les rendez-vous ORP passés où rien n’est encore
// noté. « Noter ce qui a été convenu » ouvre la feuille du rendez-vous au-dessus de la page Rendez-vous (?convenu=).
const carnet = computed(() =>
  (meetingPage.value?.past ? meetingsToNote(meetingPage.value) : []).map((m) => {
    const d = new Date(m.starts_at);
    const when = meetingDate(m.starts_at).replace(" à ", ", ");
    return {
      id: m.id,
      day: d.getDate(),
      month: d.getMonth() + 1,
      when: when.charAt(0).toUpperCase() + when.slice(1),
      meta: [m.place, "pas encore noté"].filter(Boolean).join(" · "),
    };
  }),
);
const LOADING_PHONE: LoadingRow[] = [{ h: 199 }, { h: 315, gap: 24 }];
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
      <!-- Les deux blocs de la planche BilanResultats, dans son ordre et à ses valeurs. -->
      <template v-if="insights.funnel.applications > 0">
        <section
          v-if="monthLines.length"
          class="res-block"
          aria-labelledby="insights-months-title"
          data-test="bilan-months"
        >
          <div class="res-head">
            <h2 id="insights-months-title">
              Le mois en bref
            </h2>
          </div>
          <ul class="res-card">
            <li
              v-for="m in monthLines"
              :key="m.month"
              class="res-month"
              :data-test="`bilan-month-${m.month}`"
            >
              <div class="res-month-top">
                <span>{{ m.title }}</span><span>{{ m.count }}</span>
              </div>
              <div
                v-if="m.part !== null"
                class="res-bar"
                aria-hidden="true"
              >
                <div :style="{ width: `${m.part}%` }" />
              </div>
              <span class="res-month-line"><span>{{ m.answered }}</span><span>{{ m.interviews }}</span></span>
            </li>
          </ul>
        </section>
        <section
          class="res-block"
          aria-labelledby="insights-blocks-title"
          data-test="bilan-blocks"
        >
          <div class="res-head">
            <h2 id="insights-blocks-title">
              Ce qui bloque
            </h2>
            <span>sur {{ plural(insights.funnel.applications, "candidature", "candidatures") }}</span>
          </div>
          <ul class="res-card">
            <li
              class="res-row"
              data-test="bilan-block-responses"
            >
              <span class="res-what">Réponses {{ periodWords }}</span>
              <strong :class="{ warn: insights.funnel.responses === 0 }">{{ insights.funnel.responses }}</strong>
            </li>
            <li
              v-for="source in sources"
              :key="source.key"
              class="res-row"
              :data-test="`bilan-block-source-${source.key}`"
            >
              <span class="res-what">{{ source.label }}<span>{{ plural(source.total, "candidature", "candidatures") }}</span></span>
              <strong>{{ plural(source.responses, "réponse", "réponses") }}</strong>
            </li>
            <li
              v-if="waiting"
              class="res-row"
              data-test="bilan-block-waiting"
            >
              <span class="res-what">Jamais relancées<span v-if="oldest">{{ waiting === 1 ? "Elle attend" : "La plus ancienne attend" }} depuis {{ plural(oldest, "jour", "jours") }}</span></span>
              <strong class="warn">{{ waiting }}</strong>
            </li>
            <li v-if="waiting">
              <RouterLink
                to="/candidatures/suivi"
                class="res-action"
                data-test="bilan-block-action"
              >
                {{ waiting === 1 ? "Relancer la candidature" : `Relancer les ${waiting} candidatures` }}<AppIcon name="chevron" />
              </RouterLink>
            </li>
          </ul>
        </section>
      </template>
      <section
        v-if="carnet.length"
        class="res-block"
        aria-labelledby="insights-carnet-title"
        data-test="bilan-carnet"
      >
        <div class="res-head">
          <h2 id="insights-carnet-title">
            Le carnet
          </h2>
          <span>{{ plural(carnet.length, "rendez-vous", "rendez-vous") }}</span>
        </div>
        <ul class="res-card">
          <li
            v-for="m in carnet"
            :key="m.id"
            class="res-carnet"
            :data-test="`bilan-carnet-${m.id}`"
          >
            <div class="res-carnet-top">
              <CalendarDate
                :day="m.day"
                :month="m.month"
                tone="orp"
                :size="44"
              />
              <span class="res-carnet-what"><strong>{{ m.when }}</strong><span>{{ m.meta }}</span></span>
            </div>
            <RouterLink
              :to="{ path: '/candidatures/rendez-vous-orp', query: { convenu: String(m.id) } }"
              class="res-carnet-note"
              data-test="bilan-carnet-note"
            >
              Noter ce qui a été convenu
            </RouterLink>
          </li>
        </ul>
      </section>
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
.insights { --ins-13: 0.8125rem; --ins-17: 1.0625rem; --ins-52: 52px; --res-2: 2px; --res-6: 6px; --res-13: 0.8125rem; --res-15: 0.9375rem; --res-52: 52px; --res-56: 56px; --res-lh: 21px; }
/* Bilan › Résultats sur téléphone (maquette Progresser, Kevin 2026-11-06) : la phrase en gras d'un bloc, sans mot
   en bleu ; des tuiles de 72 px (chiffre sans interligne, libellé serré) ; le parcours en lignes de 26 px. */
/* Planche BilanResultats (paquet du 16.11), valeurs du HTML posées sur la grille de 4 : blocs espacés de 22 → 24 px ;
   titre 17/700 à 4 px du bord, 8 px au-dessus de la carte ; carte à filet --line, rayon 18 ; mois 12/20, barre de 6 ;
   lignes de 52 px au moins (10 → 12/20, écart 12) ; action de 48 px. Les classes res-* viennent de BilanResultsWide. */
.insights .bilan { gap: var(--space-6); }
.insights .res-block { display: flex; flex-direction: column; gap: var(--space-2); }
.insights .res-head { display: flex; align-items: baseline; justify-content: space-between; margin: 0 var(--space-1); }
.insights .res-head h2 { margin: 0; font-size: var(--ins-17); font-weight: var(--weight-bold); }
.insights .res-head span { font-size: var(--ins-13); color: var(--text-secondary); }
.insights .res-card { border: 1px solid var(--line); }
.insights .res-card > li + li { border-top-color: var(--line-soft); }
.insights .res-month { padding: var(--space-3) var(--space-5); }
.insights .res-month-line { display: flex; gap: var(--space-4); }
.insights .res-row { gap: var(--space-3); min-height: var(--ins-52); padding: var(--space-3) var(--space-5); }
.insights .res-what { line-height: var(--space-5); }
.insights .res-action { min-height: var(--space-12); }
/* « Le carnet » : la date dans le calendrier de 44 px, à 16 px du texte (14 → 16, grille de 4) ; « Noter ce qui a été
   convenu » en pilule bleu pâle de 48 px sur toute la largeur, sous un filet (12/20/16 de la planche). */
.insights .res-carnet { padding: 0; }
.insights .res-carnet-top { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-4) var(--space-5); border-bottom: 1px solid var(--line-soft); }
.insights .res-carnet-what { display: flex; flex-direction: column; min-width: 0; }
.insights .res-carnet-what strong { font-size: var(--res-15); font-weight: var(--weight-bold); }
.insights .res-carnet-what span { font-size: calc(var(--font-small) + 1px); color: var(--text-secondary); }
.insights .res-carnet-note {
  display: flex; align-items: center; justify-content: center; min-height: var(--space-12); margin: var(--space-3) var(--space-5) var(--space-4);
  border-radius: var(--radius-pill); background: var(--primary-soft); color: var(--primary-text); font-size: var(--res-15);
  font-weight: var(--weight-bold); text-decoration: none;
}
@media (max-width: 820px) {
  .bilan-sentence strong { color: inherit; }
  .insights :deep(.bilan-figures strong) { line-height: var(--leading-none); }
  .insights :deep(.bilan-figures span) { line-height: var(--leading-tight); }
  .insights :deep(.bilan-funnel ul) { gap: var(--space-2); }
  .insights :deep(.bilan-funnel li) { line-height: var(--leading-tight); }
}
</style>
