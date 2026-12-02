<script setup lang="ts">
import { computed, inject } from "vue";

import { PLATFORM_ADMIN } from "../../composables/usePlatformAdmin";
import { dateInList, dateWithTime } from "../../dates";

// L'onglet Plateforme (planche AdministrationOrdinateurPlateforme, 02.12.2026) : les sauvegardes, l'IA de la
// plateforme et la page « Protection des données ». Le message « accès à la base » en encart orange, en haut.
const {
  platform, backupLate, backupLast, backupTest, tabsLine, tabsRefused, total, saveTotal, money, savedRow, rowErrors, mentions, saveMentions,
} = inject(PLATFORM_ADMIN)!;

// L'état écrit à droite de la ligne, en couleur et en mots (WCAG 1.4.1) : « À jour · aujourd'hui à 3 h ».
const backupState = computed(() => {
  const backup = platform.value?.backup;
  if (!backup?.configured) return null;
  const when = backup.last_at ? ` · ${dateWithTime(backup.last_at)}` : "";
  if (!backup.late) return { text: `À jour${when}`, tone: "ok" };
  return { text: `${backup.last_error ? "En échec" : "En retard"}${when}`, tone: backup.last_error ? "error" : "todo" };
});
const testState = computed(() => {
  const test = backupTest.value;
  const at = platform.value?.backup?.test_at;
  return { text: at ? `${test.state} · ${dateInList(at)}` : test.state, tone: test.tone === "neutral" ? "" : test.tone };
});
// Le détail sous le titre : taille et dossier de la dernière sauvegarde, ou l'erreur de l'essai.
const backupDetail = computed(() => (backupLate.value ? backupLate.value.text : backupLast.value));
const testDetail = computed(() => (backupTest.value.tone === "ok" ? "" : backupTest.value.text));
</script>

<template>
  <p
    v-if="platform!.database_admin"
    class="adm-warning"
    role="alert"
    data-test="platform-database-admin"
  >
    <span>
      <b>Accès à la base.</b>
      Le serveur se connecte à la base en administrateur : la séparation des comptes ne tient qu’à lui.
      Dans le fichier <code>.env</code>, utilise le rôle <code>jobbot_app</code> pour l’API et
      <code>jobbot_worker</code> pour le worker (voir <code>docs/exploitation.md</code>, « Accès à la base »).
    </span>
  </p>

  <section
    v-if="platform!.backup"
    class="adm-section"
    data-test="platform-backup"
  >
    <h2 class="adm-section-head">
      Sauvegardes
    </h2>
    <div class="adm-card">
      <div
        v-if="!platform!.backup.configured"
        class="adm-row"
        data-test="backup-not-configured"
      >
        <span class="adm-row-text">
          <b>Sauvegardes</b>
          <span>Ajoute JOBBOT_BACKUP_PASSPHRASE dans .env, puis redémarre (docs/82).</span>
        </span>
        <span
          class="adm-value todo"
          data-test="backup-state"
        >Non réglées</span>
      </div>
      <template v-else>
        <div
          class="adm-row"
          data-test="backup-last"
          :role="backupLate ? 'alert' : undefined"
        >
          <span class="adm-row-text">
            <b>Dernière sauvegarde</b>
            <span>{{ backupDetail }}</span>
          </span>
          <span
            class="adm-value"
            :class="backupState?.tone"
            data-test="backup-state"
          >{{ backupState?.text }}</span>
        </div>
        <div
          class="adm-row"
          data-test="backup-test"
        >
          <span class="adm-row-text">
            <b>Essai de restauration</b>
            <span v-if="testDetail">{{ testDetail }}</span>
          </span>
          <span
            class="adm-value"
            :class="testState.tone"
            data-test="backup-state"
          >{{ testState.text }}</span>
        </div>
      </template>
      <!-- Bug 7 (décision du 2.12, point A) : même ligne que « Dépense du mois », sans nouveau tableau. -->
      <div
        class="adm-row"
        data-test="platform-tabs"
      >
        <span class="adm-row-text">
          <b>Onglets désynchronisés</b>
          <span>{{ tabsLine }}</span>
        </span>
        <span class="adm-value strong">{{ tabsRefused }}</span>
      </div>
    </div>
  </section>

  <section
    class="adm-section"
    data-test="platform-ai"
  >
    <h2 class="adm-section-head">
      IA
    </h2>
    <div class="adm-card">
      <div class="adm-row">
        <span class="adm-row-text">
          <b id="adm-total-label">Plafond total par mois, tous comptes</b>
          <span id="adm-total-help">Au-delà, l’IA s’arrête pour tous jusqu’au mois suivant.</span>
        </span>
        <span
          v-if="savedRow === 'total'"
          class="adm-value ok"
          role="status"
        >Enregistré</span>
        <label class="adm-amount large">
          <input
            id="platform-total"
            v-model="total"
            type="number"
            inputmode="decimal"
            min="0"
            max="10000"
            step="1"
            aria-labelledby="adm-total-label"
            aria-describedby="adm-total-help"
            :aria-invalid="Boolean(rowErrors.total)"
            data-test="platform-total"
            @change="saveTotal"
          >
          <span aria-hidden="true">CHF</span>
        </label>
      </div>
      <p
        v-if="rowErrors.total"
        class="adm-row-note error"
        role="alert"
      >
        {{ rowErrors.total }}
      </p>
      <div
        class="adm-row"
        data-test="platform-spend"
      >
        <span class="adm-row-text"><b>Dépense du mois</b></span>
        <span class="adm-value strong">{{ money(platform!.ai_month_spend_chf) }} CHF</span>
      </div>
    </div>
  </section>

  <section
    class="adm-section"
    data-test="platform-mentions"
  >
    <h2 class="adm-section-head">
      Page « Protection des données »
    </h2>
    <div class="adm-card">
      <div class="adm-row adm-mentions">
        <span class="adm-row-text">
          <b id="adm-mentions-label">Responsable du traitement</b>
          <span id="adm-mentions-help">Nom et adresse de contact (nLPD art. 19 al. 2). Publics, même sans compte.</span>
        </span>
        <span
          v-if="savedRow === 'mentions'"
          class="adm-value ok"
          role="status"
        >Enregistré</span>
        <RouterLink
          to="/tes-donnees"
          class="adm-btn"
          data-test="see-privacy"
        >
          Voir la page
        </RouterLink>
      </div>
      <div class="adm-mentions-field">
        <textarea
          id="platform-mentions"
          v-model="mentions"
          rows="4"
          maxlength="4000"
          aria-labelledby="adm-mentions-label"
          aria-describedby="adm-mentions-help"
          :aria-invalid="Boolean(rowErrors.mentions)"
          data-test="mentions"
          @change="saveMentions"
        />
        <p
          v-if="rowErrors.mentions"
          class="adm-row-note error"
          role="alert"
        >
          {{ rowErrors.mentions }}
        </p>
      </div>
    </div>
  </section>
</template>

<style>
.adm-mentions-field { padding: 0 var(--adm-row-x) var(--adm-row-x); }
.adm-page .adm-mentions-field textarea { width: 100%; box-sizing: border-box; }
.adm-mentions-field .adm-row-note { padding: var(--space-2) 0 0; }
</style>
