<script setup lang="ts">
import { inject } from "vue";

import { PLATFORM_ADMIN } from "../../composables/usePlatformAdmin";
import { dayMonthShort, todayDay } from "../../lib/dates/dates";
import { plural } from "../../lib/format/format";
import InlineConfirm from "../InlineConfirm.vue";
import ProfilesPanel from "../ProfilesPanel.vue";

// L'onglet Suivi (planche AdministrationOrdinateurSuivi, 02.12.2026) : les premiers pas des comptes, en nombres
// seulement, puis le test utilisateurs ; les profils d'essai suivent (accord de Kevin du 02.12.2026, point 2).
const { platform, stoppedAt, MILESTONES, steps, endingTest, setUserTest } = inject(PLATFORM_ADMIN)!;

const day = (value: string) => dayMonthShort(todayDay(new Date(value))).replace(/^1 /, "1er ");
</script>

<template>
  <section
    v-if="platform!.first_steps"
    class="adm-section"
    data-test="platform-first-steps"
  >
    <h2 class="adm-section-head">
      Premiers pas
    </h2>
    <div class="adm-card">
      <template v-if="platform!.first_steps.accounts">
        <p
          class="adm-figure"
          data-test="first-steps-rate"
        >
          <b>{{ platform!.first_steps.sent_within_week }} sur {{ platform!.first_steps.accounts }}</b>
          <span>ont envoyé une première candidature dans les 7 jours</span>
        </p>
        <template v-if="stoppedAt.length">
          <p class="adm-caption">
            Arrêtés à
          </p>
          <div
            v-for="row in stoppedAt"
            :key="row.label"
            class="adm-row"
            data-test="first-steps-stopped"
          >
            <span class="adm-row-text"><b>{{ row.label }}</b></span>
            <span class="adm-value">{{ plural(row.count, "compte", "comptes") }}</span>
          </div>
        </template>
      </template>
      <div
        v-else
        class="adm-row"
      >
        <span class="adm-row-text"><b>Aucun compte créé depuis 30 jours.</b></span>
      </div>
    </div>
  </section>

  <section
    class="adm-section"
    data-test="platform-milestones"
  >
    <div class="adm-section-head">
      <h2>Test utilisateurs</h2>
      <button
        v-if="platform!.user_test_open"
        type="button"
        class="adm-btn danger"
        data-test="user-test-end"
        @click="endingTest = true"
      >
        Terminer et effacer
      </button>
      <button
        v-else
        type="button"
        class="adm-btn"
        data-test="user-test-start"
        @click="setUserTest(true)"
      >
        Commencer un test
      </button>
    </div>
    <InlineConfirm
      v-if="endingTest"
      message="Les dates de tous les comptes sont effacées, et plus rien n’est enregistré."
      confirm-label="Terminer et effacer"
      @confirm="setUserTest(false)"
      @cancel="endingTest = false"
    />
    <div
      v-if="platform!.user_test_open && platform!.milestones?.length"
      role="table"
      aria-label="Test utilisateurs"
      class="adm-card"
      data-test="milestones-table"
    >
      <div
        role="row"
        class="adm-milestones adm-table-head"
      >
        <span
          role="columnheader"
          class="adm-th"
        >Profil d’essai</span>
        <span
          v-for="column in MILESTONES"
          :key="column.key"
          role="columnheader"
          class="adm-th"
        >{{ column.label }}</span>
      </div>
      <div
        v-for="row in platform!.milestones"
        :key="row.account"
        role="row"
        class="adm-milestones adm-milestone"
        data-test="milestones-row"
      >
        <span role="rowheader"><b>n° {{ row.account }}</b> <span>créé le {{ day(row.created_at) }}</span></span>
        <span
          v-for="cell in steps(row)"
          :key="cell.key"
          role="cell"
          :class="cell.state"
        ><template v-if="cell.state === 'none'"><span aria-hidden="true">{{ cell.text }}</span><span class="visually-hidden">pas encore</span></template><template v-else>{{ cell.text }}</template></span>
      </div>
    </div>
    <div
      v-else
      class="adm-card"
    >
      <div class="adm-row">
        <span class="adm-row-text"><b>{{ platform!.user_test_open ? "Aucun compte invité pour l’instant." : "Aucun test en cours : rien n’est enregistré." }}</b></span>
      </div>
    </div>
  </section>

  <section class="adm-section adm-profiles">
    <ProfilesPanel />
  </section>
</template>

<style>
.adm-figure { display: flex; align-items: baseline; gap: var(--adm-section-gap); margin: 0; padding: var(--adm-row-x); }
.adm-figure b { font-size: var(--adm-28); font-weight: var(--weight-heavy); line-height: var(--leading-tight); }
.adm-figure span { font-size: var(--adm-15); color: var(--text-tertiary); }
.adm-caption { margin: 0; padding: 0 var(--adm-row-x) var(--adm-gap-6); font-size: var(--adm-13); font-weight: var(--weight-bold); color: var(--text-secondary); }
.adm-caption + .adm-row { border-top: 1px solid var(--list-card-line); }
.adm-milestones { display: grid; grid-template-columns: minmax(0, 1fr) repeat(4, 130px); gap: var(--space-4); align-items: center; padding: 0 var(--adm-row-x); }
.adm-milestone { height: var(--adm-row-h-short); border-top: 1px solid var(--list-card-line); font-size: var(--adm-14); }
.adm-table-head + .adm-milestone { border-top: 0; }
.adm-milestone b { font-size: var(--adm-15); font-weight: var(--weight-semibold); }
.adm-milestone [role="rowheader"] span { font-size: var(--adm-13); color: var(--text-secondary); }
.adm-milestone .none, .adm-milestone .current { color: var(--text-secondary); }
</style>
