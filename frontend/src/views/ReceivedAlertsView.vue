<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";

import { api, type Search, type SearchDetail as Detail } from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import SearchDetail from "../components/SearchDetail.vue";
import ShowMore from "../components/ShowMore.vue";
import { usePageReady } from "../composables/usePageTransition";
import { usePhone } from "../composables/usePhone";
import { UNDO_MS } from "../composables/useUndo";
import { dayGroup } from "../lib/dates/dates";
import { receivedAt, receivedOn } from "../receivedDates";
import { plural, sourceLabel } from "../lib/format/format";

// Alertes reçues (planches AlertesRecues et AlertesRecuesOrdinateur du lot 6, Kevin 02.12.2026,
// docs/decisions/2026-12-02-1630-alertes-recues.md) : une page ouverte depuis Mes alertes e-mail. Téléphone : les
// alertes par groupe (« Cette semaine », « Plus tôt »), une ligne par e-mail avec ce que jobA1 en a lu. Ordinateur :
// le tableau Site, Reçue le, Offres, Nouvelles, État. Le chevron › ouvre le détail de l'ancien journal (point 5).
// Décisions de Kevin à la relecture (docs/decisions/2026-12-02-2100-relecture-erreurs.md) : ni filtres ni
// « Collecter maintenant » ; « Afficher plus » seulement au bas de la liste (sous « Plus tôt »), s'il reste des alertes.
const PAGE_SIZE = 10;

const { phone } = usePhone();
const items = ref<Search[]>([]);
const total = ref(0);
const loading = ref(false);
const loaded = ref(false);
const failed = ref(false);
const opened = ref<Detail | null>(null);
// L'adresse de chaque site (« Ouvrir jobup ↗ »), lue dans les sites suivis.
const siteUrls = ref<Record<string, string>>({});
usePageReady("alerts", () => loaded.value);

async function load(append = false): Promise<void> {
  loading.value = true;
  failed.value = false;
  try {
    const { data } = await api.GET("/api/searches", {
      params: {
        query: {
          limit: PAGE_SIZE,
          offset: append ? items.value.length : 0,
        },
      },
    });
    if (!data) throw new Error("réponse vide");
    items.value = append ? [...items.value, ...data.items] : data.items;
    total.value = data.total;
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
    loaded.value = true;
  }
}

async function loadSites(): Promise<void> {
  const { data } = await api.GET("/api/sites");
  siteUrls.value = Object.fromEntries((data ?? []).filter((s) => s.url).map((s) => [s.slug, s.url as string]));
}

// « Afficher plus (n) » charge la page suivante sur place ; le focus va sur la première alerte ajoutée (Kevin, 17.11).
const list = ref<HTMLElement | null>(null);
async function more(): Promise<void> {
  if (loading.value) return;
  const from = items.value.length;
  await load(true);
  await nextTick();
  list.value?.querySelectorAll<HTMLElement>("[data-test=received-open]")[from]?.focus();
}

async function toggle(search: Search): Promise<void> {
  if (opened.value?.id === search.id) {
    opened.value = null;
    return;
  }
  const { data } = await api.GET("/api/searches/{search_id}", { params: { path: { search_id: search.id } } });
  opened.value = data ?? null;
}

// « Réessayer » relit cette alerte (Kevin, 02.12.2026 : la relecture de `jobbot reparse`, alertes en erreur comprises).
// Pendant la relecture, « Relecture… », désactivé ; ensuite la ligne prend son nouvel état ; encore illisible, la
// barre noire « Toujours illisible ».
const rereading = ref<number | null>(null);
// La barre noire des bandeaux (undo-toast, comme la fin de « Collecter maintenant » sur Offres) : 6 s, arrêtée sous la
// souris ou le focus.
const toast = ref("");
let toastTimer: ReturnType<typeof setTimeout> | undefined;
function holdToast(hold: boolean): void {
  clearTimeout(toastTimer);
  if (!hold) toastTimer = setTimeout(() => (toast.value = ""), UNDO_MS);
}
function showToast(text: string): void {
  toast.value = text;
  holdToast(false);
}
onUnmounted(() => clearTimeout(toastTimer));
async function reread(search: Search): Promise<void> {
  if (rereading.value !== null) return;
  rereading.value = search.id;
  try {
    const { data } = await api.POST("/api/searches/{search_id}/reread", { params: { path: { search_id: search.id } } });
    if (!data) {
      // Déjà lue ailleurs (409) ou serveur injoignable : la liste montre l'état réel.
      await load();
      return;
    }
    items.value = items.value.map((item) => (item.id === data.id ? data : item));
    if (state(data) === "unreadable") showToast("Toujours illisible");
  } finally {
    rereading.value = null;
  }
}

type State = "read" | "empty" | "unreadable";
function state(search: Search): State {
  if (search.parse_status === "parsed") return "read";
  return search.parse_status === "empty" ? "empty" : "unreadable";
}
// « 2 sur 10 » : l'e-mail annonce plus d'offres que jobA1 n'en a lu ; sans nombre annoncé, rien ne change (point 2).
function announced(search: Search): number | null {
  const count = search.announced_count ?? null;
  return count !== null && count > search.results_count ? count : null;
}
const site = (search: Search) => sourceLabel[search.source];

// Téléphone : ce qui est à droite de la ligne (« 2 sur 10 · 2 nouvelles », « 8 offres · 1 nouvelle »).
function phoneState(search: Search): string {
  const kind = state(search);
  if (kind === "unreadable") return "Pas pu être lu";
  if (kind === "empty") return "Aucune offre lue";
  const of = announced(search);
  const offers = of === null ? plural(search.results_count, "offre", "offres") : `${search.results_count} sur ${of}`;
  return `${offers} · ${plural(search.new_offers_count, "nouvelle", "nouvelles", "aucune nouvelle")}`;
}

const groups = computed(() => {
  const found = new Map<string, Search[]>();
  for (const item of items.value) {
    const name = dayGroup(item.received_at) === "Plus tôt" ? "Plus tôt" : "Cette semaine";
    found.set(name, [...(found.get(name) ?? []), item]);
  }
  return [...found].map(([name, rows]) => ({ name, rows }));
});

onMounted(() => {
  void load();
  void loadSites();
});
</script>

<template>
  <section :class="['jobs-body', 'received-page', phone ? 'received-phone' : 'alerts-wide']">
    <RouterLink
      v-if="!phone"
      to="/candidatures/alertes"
      class="alerts-back-wide"
      data-test="received-back"
    >
      <AppIcon name="chevron-left" />Mes alertes e-mail
    </RouterLink>
    <header
      v-if="!phone"
      class="alerts-head-wide"
    >
      <h1>Alertes reçues</h1>
    </header>
    <header
      v-else
      class="alerts-head-phone received-head-phone"
    >
      <RouterLink
        to="/candidatures/alertes"
        class="icon-button icon-only"
        aria-label="Retour"
        data-test="received-back"
      >
        <AppIcon name="arrow-left" />
      </RouterLink>
      <h1>Alertes reçues</h1>
    </header>

    <p
      v-if="failed"
      class="notice error"
    >
      Impossible de charger le journal.
    </p>
    <p
      v-else-if="loaded && !loading && items.length === 0"
      class="muted"
      data-test="received-none"
    >
      Aucune alerte reçue pour l’instant.
    </p>

    <!-- Téléphone (AlertesRecues) : un titre par groupe, une carte, une ligne de 64 px par e-mail. -->
    <div
      v-if="phone && items.length"
      ref="list"
      class="received-groups"
    >
      <template
        v-for="group in groups"
        :key="group.name"
      >
        <h2 class="received-group">
          {{ group.name }}
        </h2>
        <div class="received-list">
          <template
            v-for="item in group.rows"
            :key="item.id"
          >
            <button
              type="button"
              class="received-row"
              :aria-expanded="opened?.id === item.id"
              data-test="received-open"
              @click="toggle(item)"
            >
              <span class="received-row-main">
                <b>{{ site(item) }}</b>
                <span class="received-row-sub">{{ receivedOn(item.received_at) }}</span>
              </span>
              <span
                :class="['received-row-state', { danger: state(item) === 'unreadable' }]"
                data-test="received-state"
              >{{ phoneState(item) }}</span>
              <AppIcon
                name="chevron"
                class="received-chevron"
              />
            </button>
            <div
              v-if="opened?.id === item.id"
              class="received-detail"
              data-test="received-detail"
            >
              <SearchDetail :detail="opened" />
            </div>
          </template>
        </div>
      </template>
    </div>

    <!-- Ordinateur (AlertesRecuesOrdinateur) : le tableau dans une carte, lignes de 56 px. -->
    <div
      v-else-if="items.length"
      ref="list"
      class="received-table-frame"
    >
      <table class="received-table">
        <caption class="visually-hidden">
          Alertes reçues, les plus récentes d’abord
        </caption>
        <thead>
          <tr>
            <th scope="col">
              Site
            </th>
            <th scope="col">
              Reçue le
            </th>
            <th
              scope="col"
              class="num"
            >
              Offres
            </th>
            <th
              scope="col"
              class="num"
            >
              Nouvelles
            </th>
            <th scope="col">
              État
            </th>
            <th scope="col">
              <span class="visually-hidden">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <template
            v-for="item in items"
            :key="item.id"
          >
            <tr data-test="received-row">
              <td class="site">
                {{ site(item) }}
              </td>
              <td class="date">
                {{ receivedAt(item.received_at) }}
              </td>
              <td
                class="num"
                data-test="received-offers"
              >
                <span
                  v-if="state(item) === 'unreadable'"
                  aria-label="inconnu"
                >·</span>
                <template v-else>
                  {{ item.results_count }}<span
                    v-if="announced(item) !== null"
                    class="received-of"
                  > sur {{ announced(item) }}</span>
                  <span
                    v-if="item.off_topic_count"
                    class="hint"
                    data-test="off-topic"
                  > (+ {{ item.off_topic_count }} hors métier, écartées)</span>
                </template>
              </td>
              <td :class="['num', { strong: state(item) !== 'unreadable' && item.new_offers_count > 0 }]">
                <span
                  v-if="state(item) === 'unreadable'"
                  aria-label="inconnu"
                >·</span>
                <template v-else>
                  {{ item.new_offers_count }}
                </template>
              </td>
              <td data-test="received-state">
                <span
                  v-if="state(item) === 'read'"
                  class="received-read"
                >Lu</span>
                <span
                  v-else-if="state(item) === 'empty'"
                  class="received-pill"
                >Aucune offre lue</span>
                <span
                  v-else
                  class="received-pill danger"
                >Pas pu être lu</span>
              </td>
              <td class="action">
                <button
                  v-if="state(item) === 'unreadable'"
                  type="button"
                  class="received-action"
                  :disabled="rereading === item.id"
                  data-test="received-retry"
                  @click="reread(item)"
                >
                  {{ rereading === item.id ? "Relecture…" : "Réessayer" }}
                </button>
                <a
                  v-else-if="state(item) === 'empty' && siteUrls[item.source]"
                  :href="siteUrls[item.source]"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="received-action"
                  data-test="received-site"
                >Ouvrir {{ site(item) }}<AppIcon name="external" /><span class="visually-hidden"> (nouvel onglet)</span></a>
                <button
                  v-else
                  type="button"
                  class="received-open"
                  :aria-label="`Voir l’alerte ${site(item)} du ${receivedAt(item.received_at)}`"
                  :aria-expanded="opened?.id === item.id"
                  data-test="received-open"
                  @click="toggle(item)"
                >
                  <AppIcon name="chevron" />
                </button>
              </td>
            </tr>
            <tr
              v-if="opened?.id === item.id"
              class="received-detail-row"
            >
              <td
                colspan="6"
                class="received-detail"
                data-test="received-detail"
              >
                <SearchDetail :detail="opened" />
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <ShowMore
      v-if="loaded && items.length < total"
      :model-value="false"
      :hidden="total - items.length"
      test-id="received-more"
      @update:model-value="more"
    />
    <div
      v-if="toast"
      class="toast undo-toast"
      role="status"
      data-test="received-toast"
      @mouseenter="holdToast(true)"
      @mouseleave="holdToast(false)"
      @focusin="holdToast(true)"
      @focusout="holdToast(false)"
    >
      <span>{{ toast }}</span>
    </div>
  </section>
</template>

<style>
/* Alertes reçues : valeurs du HTML des planches AlertesRecues et AlertesRecuesOrdinateur (lot 6, 02.12.2026). */
.received-page { --rec-2: 2px; --rec-3: 3px; --rec-10: 10px; --rec-13: 0.8125rem; --rec-14: 14px; --rec-15: 0.9375rem; --rec-18: 18px; --rec-19: 19px; --rec-20: 20px; --rec-22: 22px; --rec-56: 56px; --rec-64: 64px; --rec-24: 24px; --rec-28: 28px; --rec-pill: 13px; }

/* Téléphone : retour de 44 px et titre de 22 ; titres de groupe de 18 ; cartes à 20 px des bords, 20 px entre deux
   groupes, 12 px sous un titre de groupe (Kevin, 17.12, point 4). */
.jobs-band > .jobs-body.received-phone { display: flex; flex-direction: column; gap: var(--space-3); padding: 0 var(--space-5) var(--space-6); }
.received-head-phone { min-height: 52px; margin-left: calc(-1 * var(--rec-10)); }
.received-head-phone h1 { font-size: var(--rec-22); line-height: var(--rec-28); }
.received-groups { display: flex; flex-direction: column; }
.received-group { margin: var(--space-5) var(--space-1) var(--space-3); font-size: var(--font-title); line-height: var(--rec-24); font-weight: var(--weight-heavy); }
.received-group:first-child { margin-top: var(--space-2); }
.received-list { overflow: hidden; background: var(--surface); border: 1px solid var(--line); border-radius: var(--rec-20); }
.received-row { display: flex; align-items: center; gap: var(--space-3); width: 100%; min-height: var(--rec-64); padding: var(--rec-10) var(--space-4); border: 0; background: transparent; color: var(--text); font: inherit; text-align: left; cursor: pointer; }
.received-list > * + .received-row, .received-list > .received-detail { border-top: 1px solid var(--line-soft); }
.received-row-main { flex: 1; min-width: 0; }
.received-row-main b { font-size: var(--font-body); font-weight: var(--weight-semibold); }
.received-row-sub { display: block; margin-top: var(--rec-2); font-size: var(--font-small); line-height: var(--rec-19); color: var(--text-secondary); }
.received-row-state { flex: none; font-size: var(--font-small); color: var(--text-lead); }
.received-row-state.danger { color: var(--danger); font-weight: var(--weight-bold); }
.received-chevron { flex: none; width: var(--rec-18); height: var(--rec-18); color: var(--text-secondary); }
.received-phone .received-detail { padding: var(--space-3) var(--space-4); background: var(--panel); }

/* Ordinateur : la carte du tableau (1,5 px, rayon 18) ; en-têtes de 13, cellules de 15, lignes de 56 px. */
.received-table-frame { overflow: hidden; background: var(--surface); border: 1.5px solid var(--card-line); border-radius: var(--rec-18); }
.received-table { width: 100%; border-collapse: collapse; font-size: var(--rec-15); }
.received-table th { padding: var(--space-3) var(--rec-18); border-bottom: 1px solid var(--line); text-align: left; font-size: var(--rec-13); font-weight: var(--weight-semibold); color: var(--text-secondary); }
.received-table td { height: var(--rec-56); box-sizing: border-box; padding: var(--rec-14) var(--rec-18); border-bottom: 1px solid var(--line-soft); vertical-align: middle; }
.received-table tbody tr:last-child > td { border-bottom: 0; }
.received-table .num { text-align: right; }
.received-table td.site { font-weight: var(--weight-semibold); }
.received-table td.date { color: var(--text-lead); }
.received-table td.strong { font-weight: var(--weight-bold); }
.received-table td.action { padding-top: 0; padding-bottom: 0; text-align: right; }
.received-of, .received-read { color: var(--text-secondary); }
.received-pill { display: inline-flex; padding: var(--rec-3) var(--rec-10); border-radius: var(--rec-pill); background: var(--neutral-soft); color: var(--text-secondary); font-size: var(--rec-13); font-weight: var(--weight-bold); white-space: nowrap; }
.received-pill.danger { background: var(--danger-soft); color: var(--danger); }
.received-action { display: inline-flex; align-items: center; gap: var(--space-1); min-height: var(--target-min); padding: 0 var(--space-1); border: 0; background: transparent; color: var(--primary-text); font: inherit; font-size: var(--rec-15); font-weight: var(--weight-bold); text-decoration: none; white-space: nowrap; cursor: pointer; }
.received-action:disabled { cursor: default; color: var(--text-secondary); }
.received-action .icon { width: var(--rec-14); height: var(--rec-14); }
.received-open { display: inline-flex; align-items: center; justify-content: center; width: var(--target-min); height: var(--target-min); border: 0; background: transparent; color: var(--text-secondary); cursor: pointer; }
.received-open .icon { width: var(--rec-18); height: var(--rec-18); }
.received-table td.received-detail { height: auto; background: var(--panel); }
/* « Afficher plus (n) » : une cible de 44 px (règle f). */
.received-page .show-more { justify-self: center; align-self: center; min-height: var(--target-min); }
</style>
