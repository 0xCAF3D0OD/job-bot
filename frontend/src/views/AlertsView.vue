<script setup lang="ts">
import { defineAsyncComponent } from "vue";

import AlertsPhoneList from "../components/AlertsPhoneList.vue";
import AlertsForward from "../components/AlertsForward.vue";
import AlertsPanel from "../components/AlertsPanel.vue";
import AlertsWizard from "../components/AlertsWizard.vue";
import AppIcon from "../components/AppIcon.vue";
import AppToast from "../components/AppToast.vue";
import FirstOffers from "../components/FirstOffers.vue";
import FormField from "../components/FormField.vue";
import LoadingBlocks, { type LoadingRow } from "../components/LoadingBlocks.vue";
import SidePanel from "../components/SidePanel.vue";
import SiteMail from "../components/SiteMail.vue";
import { useAlertes } from "../composables/useAlertes";
import { useJobsMemory } from "../composables/useJobsMemory";

// Onglet Alertes (planche « 6. Alertes », 1.6.70, structure inspirée des pages des CFF) : la
// conclusion, une seule bande d'action (§3), puis « Mes recherches » (une carte par recherche, une
// ligne par site), les messages des sites et les alertes reçues, chacun en trois lignes avec « Tout
// voir » (divulgation progressive). L'assistant reste l'entrée tant que rien n'est en place.
// Ordinateur, rien en place : la carte « Ta recherche » et son volet, chargés seulement quand ils servent.
const AlertsDeskStart = defineAsyncComponent(() => import("../components/AlertsDeskStart.vue"));
const AlertsSearchPanel = defineAsyncComponent(() => import("../components/AlertsSearchPanel.vue"));
const { last: lastJobsPage } = useJobsMemory();
const {
  page,
  focus,
  view,
  deskEmpty,
  deskStart,
  load,
  backToSummary,
  deskFocus,
  create,
  deskDone,
  updating,
  updateCriteria,
  confirmed,
  groups,
  adding,
  editing,
  form,
  addError,
  addFailed,
  add,
  stillWriting,
  searchSaved,
  writingMessage,
  remove,
  highlighted,
} = useAlertes();
// Le squelette de Mes alertes e-mail (Kevin, 30.11.2026 : à la taille du contenu final), mesuré sur la démo à
// 1440 px : le retour, l'en-tête, puis chaque famille, son titre et ses lignes.
const family = (rows: number, row: number, gap = 32): LoadingRow[] => [
  { h: 24, gap, w: "30%" },
  ...Array.from({ length: rows }, () => ({ h: row, gap: 8 })),
];
const LOADING_DESK: LoadingRow[] = [
  { h: 44, gap: -8, w: "140px" }, { h: 74, gap: 4, w: "443px" }, ...family(1, 77), ...family(3, 77), ...family(2, 77),
];
</script>

<template>
  <!-- L'ordinateur seulement : le téléphone a sa page, pages/AlertesTelephone.vue (views/AlertesSelonEcran.vue). -->
  <section class="jobs-body alerts-page alerts-wide">
    <!-- Ordinateur (lot 11.4) : le retour à la liste de Candidatures, sur l'onglet qui était ouvert. -->
    <RouterLink
      v-if="page"
      :to="lastJobsPage"
      class="alerts-back-wide"
      data-test="alerts-back-wide"
    >
      <AppIcon name="chevron-left" />Candidatures
    </RouterLink>
    <header
      v-if="page"
      :class="['alerts-head-wide', { 'alerts-head-empty': deskEmpty }]"
    >
      <!-- Rien en place (AlertesOrdinateurVide, corrections du 13.11 au soir, §2) : Orange, 112 px de haut, à gauche
           du titre ; la phrase dit qu’il n’y a encore aucune alerte. Plus d’illustration de l’ancienne série. -->
      <img
        v-if="deskEmpty"
        class="alerts-head-orange"
        src="/illustrations/orange-salut-112.webp"
        srcset="/illustrations/orange-salut-112.webp 1x, /illustrations/orange-salut-224.webp 2x"
        width="88"
        height="112"
        alt=""
        aria-hidden="true"
        decoding="async"
        data-test="alerts-orange"
      >
      <div>
        <h1>Mes alertes e-mail</h1>
        <!-- AlertesOrdinateurVide du 17.11 et AlertesOrdinateurSite du 2.12 : sous le titre, la pastille neutre « Aucune alerte pour l’instant ». -->
        <p
          v-if="deskEmpty"
          class="status-pill alerts-empty-pill"
          data-test="alerts-sentence"
        >
          <AppIcon name="bell" />Aucune alerte pour l’instant
        </p>
      </div>
      <button
        v-if="view === 'summary' || deskEmpty"
        type="button"
        class="secondary action-2"
        data-test="add-search"
        @click="adding = true"
      >
        + Ajouter une recherche
      </button>
    </header>
    <template v-if="page">
      <!-- Aucun résumé des recherches, ni pastille ni phrase, téléphone et ordinateur (Kevin, 8.12,
           docs/decisions/2026-12-08-audit-9-questions.md, point 3). -->
      <!-- Bug 9 (planches AlertesTelCriteres et AlertesOrdinateurCriteres du lot 3, 2.12) : une alerte existe et les
           postes ou les lieux ont changé depuis. « Mettre à jour » applique la règle d’avant la première alerte ; une
           alerte déjà créée n’est jamais effacée. L’encart disparaît jusqu’au changement suivant. -->
      <div
        v-if="view === 'summary' && page.criteria_changed"
        class="alerts-criteria"
        role="status"
        data-test="alerts-criteria"
      >
        <span class="alerts-criteria-text">Tes critères ont changé, pas encore tes alertes.</span>
        <button
          type="button"
          class="alerts-criteria-button cible"
          :aria-busy="updating ? 'true' : undefined"
          data-test="alerts-criteria-update"
          @click="updateCriteria"
        >
          Mettre à jour les alertes
        </button>
      </div>
      <template v-if="view === 'wizard'">
        <button
          v-if="focus"
          type="button"
          class="link"
          data-test="close-wizard"
          @click="backToSummary"
        >
          <span class="with-icon"><AppIcon name="arrow-left" />Retour aux alertes</span>
        </button>
        <!-- Ordinateur, rien en place (option A de Kevin, 17.11) : la carte « Ta recherche » et une ligne par site. -->
        <AlertsDeskStart
          v-if="deskStart"
          :page="page"
          @open="create($event, '')"
          @edit="editing = true"
        />
        <AlertsWizard
          v-else
          :page="page"
          :focus="focus"
          desk
          @updated="page = $event"
          @done="backToSummary"
        />
      </template>
      <template v-else-if="view === 'manage'">
        <button
          type="button"
          class="link"
          data-test="close-manage"
          @click="backToSummary"
        >
          <span class="with-icon"><AppIcon name="arrow-left" />Retour aux alertes</span>
        </button>
        <AlertsPanel />
      </template>
      <template v-else>
        <!-- Ordinateur (§2.8, AlertesOrdinateur du 9 novembre) : les recherches par famille, en cartes ; la feuille
             « Alerte » est le panneau de droite. -->
        <AlertsPhoneList
          :page="page"
          :groups="groups"
          :highlighted="highlighted"
          @create="create"
          @remove="remove"
          @confirmed="confirmed"
        />
        <AlertsForward
          v-if="page.personal_address && page.mailbox"
          :address="page.mailbox"
        />
        <SiteMail
          :codes="page.codes ?? []"
          :guest-mailbox="!!(page.personal_address && page.guest_mailbox)"
          @refresh="load()"
        />
        <!-- La ligne « Alertes reçues » (AlertesTelCriteres, AlertesOrdinateurCriteres du lot 6, Kevin 02.12.2026) : elle
             remplace les 3 dernières alertes et leur « Afficher plus » ; pas d’aperçu. -->
        <RouterLink
          to="/candidatures/alertes/recues"
          class="alerts-received-link"
          data-test="received-alerts-link"
        >
          <span class="alerts-received-text">
            <span class="alerts-received-title">Alertes reçues</span>
            <span class="alerts-received-sub">Les e-mails d’alerte lus par jobA1</span>
          </span>
          <AppIcon name="chevron" />
        </RouterLink>
        <FirstOffers where="alerts" />
      </template>
      <AlertsWizard
        v-if="deskFocus"
        :key="`${deskFocus.terms}-${deskFocus.site}`"
        :page="page"
        :focus="deskFocus"
        desk
        @updated="page = $event"
        @done="deskDone"
      />
    </template>
    <!-- Des blocs de chargement gardent la place (règles §6, 1.6.22). -->
    <LoadingBlocks
      v-else
      :rows="LOADING_DESK"
    />
    <AlertsSearchPanel
      v-if="editing && page"
      open
      :page="page"
      @close="editing = false"
      @saved="searchSaved"
    />
    <AppToast
      v-if="writingMessage"
      :message="writingMessage"
      @close="stillWriting = []"
    >
      <a
        v-for="site in stillWriting.filter((s) => s.url)"
        :key="site.site"
        :href="site.url!"
        target="_blank"
        rel="noopener noreferrer"
        class="toast-link"
        :data-test="`still-writing-${site.site}`"
      >Ouvrir {{ site.name }}<span class="visually-hidden"> (nouvel onglet)</span></a>
    </AppToast>
    <SidePanel
      v-if="adding"
      open
      title="Ajouter une recherche"
      @close="adding = false"
    >
      <form
        class="add-search-form"
        data-test="add-search-form"
        novalidate
        @submit.prevent="add"
      >
        <FormField
          v-slot="{ id, describedby, invalid }"
          label="Les mots"
          :width="30"
          :error="addError"
        >
          <input
            :id="id"
            v-model="form.terms"
            type="text"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
            data-test="add-search-terms"
            @blur="addError = form.terms.trim() ? '' : 'Indique au moins un mot.'"
            @input="addError && form.terms.trim() && (addError = '')"
          >
        </FormField>
        <FormField
          v-slot="{ id, describedby, invalid }"
          label="Le lieu"
          optional
          :width="30"
        >
          <input
            :id="id"
            v-model="form.location"
            type="text"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
            data-test="add-search-location"
          >
        </FormField>
        <p
          v-if="addFailed"
          class="notice error"
          role="alert"
        >
          Ajout refusé : réessaie.
        </p>
        <div class="form-actions">
          <button
            type="submit"
            class="primary"
            data-test="add-search-submit"
          >
            Ajouter la recherche
          </button>
          <button
            type="button"
            class="secondary"
            data-test="add-search-cancel"
            @click="adding = false"
          >
            Annuler
          </button>
        </div>
      </form>
    </SidePanel>
  </section>
</template>

<style>
/* Sorti de style.css (allègement du 16.11, issue #797) : ces règles ne servent qu'ici, chargées avec ce composant. */
.alerts-head-wide p { margin: var(--space-2) 0 0; font-size: var(--alerts-17); line-height: var(--alerts-26); color: var(--text-secondary); }
.alerts-head-wide button { flex: none; white-space: nowrap; }
/* La pastille « Aucune alerte pour l’instant » (AlertesOrdinateurVide du 17.11) : 14/20 600, cloche de 16 px ; neutre,
   --line-soft et --text-lead (AlertesOrdinateurSite du 2.12, la plus récente). */
.alerts-head-wide .alerts-empty-pill { gap: calc(var(--space-1) * 1.5); margin-top: calc(var(--space-5) / 2); padding: calc(var(--space-1) * 1.5) var(--space-3); background: var(--line-soft); font-size: var(--font-small); line-height: var(--space-5); color: var(--text-lead); }
.alerts-empty-pill .icon { width: 16px; height: 16px; }
.alerts-head-empty > button { margin-left: auto; }
/* L'encart des critères (bug 9) : valeurs du HTML des planches AlertesOrdinateurCriteres et AlertesTelCriteres. */
.alerts-criteria { --crit-14: 14px; --crit-15: 0.9375rem; --crit-18: 18px; --crit-22: 22px; display: flex; align-items: center; gap: var(--space-4); padding: var(--crit-14) var(--space-4) var(--crit-14) var(--space-5); border-radius: var(--crit-18); background: var(--warning-box-bg); border: 1px solid var(--warning-box-line); color: var(--warning-box-text); font-size: var(--crit-15); line-height: var(--crit-22); }
.alerts-criteria-text { flex: 1; min-width: 0; }
.alerts-criteria-button { flex: none; display: inline-flex; align-items: center; height: 40px; padding: 0 var(--space-4); border-radius: var(--radius-pill); border: 1.5px solid currentColor; background: transparent; color: inherit; font: inherit; font-weight: var(--weight-bold); white-space: nowrap; cursor: pointer; }
.alerts-criteria-button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
/* La ligne « Alertes reçues » (lot 6) : 64 px, titre de 16, phrase de 13, chevron de 18 ; filet de 1,5 px (#CFCBC1) et
   18 px de côté. */
.alerts-received-link { --rec-13: 0.8125rem; --rec-18: 18px; --rec-64: 64px; display: flex; align-items: center; gap: var(--space-3); min-height: var(--rec-64); padding: var(--space-2) var(--rec-18); background: var(--surface); border: 1.5px solid var(--card-line); border-radius: var(--rec-18); color: var(--text); text-decoration: none; }
/* Le pas de la page (32 px) au-dessus de la ligne, comme sur les planches. */
.alerts-section:has(+ .alerts-received-link) { margin-bottom: 0; }
.alerts-received-text { flex: 1; min-width: 0; }
.alerts-received-title { display: block; font-size: var(--font-body); font-weight: var(--weight-semibold); }
.alerts-received-sub { display: block; margin-top: var(--space-1); font-size: var(--rec-13); color: var(--text-secondary); }
.alerts-received-link .icon { flex: none; width: var(--rec-18); height: var(--rec-18); color: var(--text-secondary); }
</style>
