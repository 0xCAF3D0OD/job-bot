<script setup lang="ts">
import { computed } from "vue";

import type { AlertsPage } from "../api/client";
import { searchSummary, START_SITES } from "../lib/alerts/alertsState";
import AppIcon from "./AppIcon.vue";
import BlockRow from "./BlockRow.vue";
import "../blocks.css";

// Mes alertes e-mail sur ordinateur, rien en place (planche AlertesOrdinateurVide du 17.11, option A de Kevin) : la
// carte « Ta recherche » (postes · lieux, « Modifier »), puis « À créer » avec une ligne par site, qui ouvre le volet
// du site (AlertesOrdinateurSite). La liste des sites suit la planche AlertesOrdinateurSite du 2.12 : une seule carte,
// lignes séparées par un trait, et la pastille « Environ 2 minutes par site ».
const props = defineProps<{ page: AlertsPage }>();
const emit = defineEmits<{ edit: []; open: [site: string] }>();

const summary = computed(() => searchSummary(props.page.searches));
const lineOf = (slug: string): string[] => (START_SITES[slug] ? [START_SITES[slug].line] : []);
// Les sites où une recherche active a une adresse, dans l'ordre de la planche.
const sites = computed(() =>
  props.page.sites
    .filter((site) => props.page.searches.some((s) => s.active && s.cells.find((c) => c.site === site.slug)?.url))
    .sort((a, b) => (START_SITES[a.slug]?.order ?? 9) - (START_SITES[b.slug]?.order ?? 9)),
);
</script>

<template>
  <div
    class="blocks-page alerts-families desk"
    data-test="alerts-start"
  >
    <section
      class="alerts-search-card"
      aria-labelledby="alerts-search-title"
      data-test="alerts-search-card"
    >
      <h2
        id="alerts-search-title"
        class="alerts-family-title"
      >
        Ta recherche
      </h2>
      <div class="alerts-search-row">
        <span class="block-row-text">
          <b class="block-row-title">
            <span
              :aria-hidden="summary.text !== summary.full ? 'true' : undefined"
              data-test="alerts-search-summary"
            >{{ summary.text }}</span><span
              v-if="summary.text !== summary.full"
              class="visually-hidden"
            >{{ summary.full }}</span>
          </b>
          <span class="block-row-line">Reprise de tes critères.</span>
        </span>
        <button
          type="button"
          class="alerts-search-edit"
          aria-haspopup="dialog"
          data-test="alerts-search-edit"
          @click="emit('edit')"
        >
          Modifier<span
            class="list-chevron"
            aria-hidden="true"
          ><AppIcon name="chevron" /></span>
        </button>
      </div>
    </section>
    <section
      class="alerts-family"
      aria-labelledby="alerts-start-sites"
    >
      <h2
        id="alerts-start-sites"
        class="alerts-family-title"
      >
        À créer · {{ sites.length }} {{ sites.length > 1 ? "sites" : "site" }}
      </h2>
      <span class="alerts-start-time">Environ 2 minutes par site</span>
      <div class="alerts-start-card">
        <BlockRow
          v-for="site in sites"
          :key="site.slug"
          :title="site.name"
          :lines="lineOf(site.slug)"
          :aside="{ text: 'À créer', tone: 'muted' }"
          aria-haspopup="dialog"
          :data-test="`alerts-start-${site.slug}`"
          @click="emit('open', site.slug)"
        />
      </div>
    </section>
  </div>
</template>

<style>
/* La carte « Ta recherche » (AlertesOrdinateurVide) : bordée comme les lignes, 18,5 px de marge, 24 px dessous ;
   « Modifier » et le cercle bleu de 36 px à droite, comme l'action des lignes (LISEZMOI du 17.11, §6). */
.alerts-search-card { padding: var(--alerts-pad-x); background: var(--surface); border: 1.5px solid var(--card-line); border-radius: var(--radius-card); }
.alerts-families.desk .alerts-search-card .alerts-family-title { margin: 0; }
.alerts-search-row { display: flex; align-items: center; gap: var(--space-4); margin-top: var(--space-2); }
.alerts-search-edit { flex: none; display: flex; align-items: center; gap: var(--space-3); min-height: var(--target-min); padding: 0; border: 0; background: none; color: var(--primary-text); font: inherit; font-size: var(--font-label); font-weight: var(--weight-bold); cursor: pointer; }
/* « À créer » (AlertesOrdinateurSite du 2.12, derrière le volet) : pastille 13/18 600 sur --line-soft, 4 px dessous ;
   une carte bordée de 18 px, lignes séparées par un trait de 1 px (--list-card-line), sans arrondi ni bord propre. */
.alerts-start-time { --alerts-13: 13px; --alerts-18: 18px; --alerts-pill-y: 4px; --alerts-pill-x: 10px; align-self: flex-start; display: inline-flex; margin: 0 var(--space-1) var(--space-1); padding: var(--alerts-pill-y) var(--alerts-pill-x); border-radius: var(--radius-pill); background: var(--line-soft); color: var(--text-lead); font-size: var(--alerts-13); line-height: var(--alerts-18); font-weight: var(--weight-semibold); }
.alerts-start-card { overflow: hidden; background: var(--surface); border: 1.5px solid var(--card-line); border-radius: var(--radius-card); }
.alerts-families.desk .alerts-start-card .block-row { border: 0; border-radius: 0; }
.alerts-families.desk .alerts-start-card .block-row + .block-row { border-top: 1px solid var(--list-card-line); }
.alerts-families.desk .alerts-start-card .block-row:hover { background: var(--row-blocks); }
</style>
