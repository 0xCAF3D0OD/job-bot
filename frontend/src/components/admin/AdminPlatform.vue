<script setup lang="ts">
import { computed, inject, nextTick, ref } from "vue";

import { useRouter } from "vue-router";

import AppIcon from "../AppIcon.vue";
import { PLATFORM_ADMIN } from "../../composables/usePlatformAdmin";
import { dateInList, dateWithTime } from "../../lib/dates/dates";

// L'onglet Plateforme (planche AdministrationOrdinateurPlateforme, 02.12.2026) : les sauvegardes, l'IA de la
// plateforme et la page « Protection des données ». Le message « accès à la base » en encart orange, en haut.
const {
  platform, backupLate, backupLast, backupTest, tabsLine, tabsRefused, total, saveTotal, money, savedRow, rowErrors, responsable, contactAffiche,
  savePrivacy,
} = inject(PLATFORM_ADMIN)!;

// Les deux mentions de la page « Protection des données » (planche AdministrationOrdinateurPlateformeModifier, lot 6
// du 02.12.2026) : « Modifier » ouvre un champ de 440 px dans la ligne, un seul à la fois. Échap annule, Entrée
// enregistre, puis le focus revient sur « Modifier ». Le responsable vide ne part pas : « Obligatoire » dans le champ.
// « Voir la page » s'ouvre dans un nouvel onglet (Kevin, 02.12.2026, 12 h 46).
const privacyHref = useRouter().resolve("/tes-donnees").href;
type Field = "contact" | "responsable";
const FIELDS: { key: Field; label: string }[] = [
  { key: "contact", label: "Contact affiché" },
  { key: "responsable", label: "Responsable du traitement" },
];
const editing = ref<Field | null>(null);
const draft = ref("");
const required = ref(false);
const saving = ref(false);
const input = ref<HTMLInputElement | null>(null);
const modifyButtons: Partial<Record<Field, HTMLButtonElement>> = {};

function value(field: Field): string {
  return field === "contact" ? contactAffiche.value : responsable.value;
}

async function focusModify(field: Field): Promise<void> {
  await nextTick();
  modifyButtons[field]?.focus();
}

async function open(field: Field): Promise<void> {
  if (editing.value) delete rowErrors.value[`privacy-${editing.value}`];
  editing.value = field;
  draft.value = value(field);
  required.value = false;
  await nextTick();
  input.value?.focus();
}

function cancel(): void {
  const field = editing.value;
  if (!field) return;
  delete rowErrors.value[`privacy-${field}`];
  editing.value = null;
  void focusModify(field);
}

async function save(): Promise<void> {
  const field = editing.value;
  if (!field || saving.value) return;
  if (field === "responsable" && !draft.value.trim()) {
    required.value = true;
    input.value?.focus();
    return;
  }
  if (draft.value.trim() === value(field).trim()) return cancel();
  saving.value = true;
  const ok = await savePrivacy(`privacy-${field}`, field, draft.value);
  saving.value = false;
  if (!ok || editing.value !== field) return;
  editing.value = null;
  void focusModify(field);
}

function typed(): void {
  if (draft.value.trim()) required.value = false;
}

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
    <div class="adm-section-head">
      <h2>Page « Protection des données »</h2>
      <a
        :href="privacyHref"
        target="_blank"
        rel="noopener"
        class="adm-head-link"
        aria-label="Voir la page « Protection des données » (nouvel onglet)"
        data-test="see-privacy"
      >Voir la page<AppIcon name="external" /></a>
    </div>
    <div class="adm-card">
      <template
        v-for="field in FIELDS"
        :key="field.key"
      >
        <div
          class="adm-row adm-mention"
          :data-test="`privacy-${field.key}`"
        >
          <span class="adm-row-text"><b :id="`adm-${field.key}-label`">{{ field.label }}</b></span>
          <template v-if="editing === field.key">
            <label
              class="adm-mention-field"
              :class="{ required }"
            >
              <input
                :ref="(el) => (input = el as HTMLInputElement | null)"
                v-model="draft"
                type="text"
                maxlength="4000"
                :aria-labelledby="`adm-${field.key}-label`"
                :aria-invalid="required || Boolean(rowErrors[`privacy-${field.key}`])"
                :aria-describedby="required ? 'adm-mention-required' : undefined"
                data-test="mention-input"
                @input="typed"
                @keydown.enter.prevent="save"
                @keydown.esc.prevent="cancel"
              >
              <span
                v-if="required"
                id="adm-mention-required"
                class="adm-mention-required"
                data-test="mention-required"
              >Obligatoire</span>
            </label>
            <button
              type="button"
              class="adm-btn"
              data-test="mention-cancel"
              @click="cancel"
            >
              Annuler
            </button>
            <button
              type="button"
              class="adm-btn filled"
              data-test="mention-save"
              :aria-disabled="saving || undefined"
              @click="save"
            >
              Enregistrer
            </button>
          </template>
          <template v-else>
            <span
              class="adm-value adm-mention-value"
              :title="value(field.key) || undefined"
              data-test="mention-value"
            >{{ value(field.key) || (field.key === "contact" ? "Non renseigné" : "") }}</span>
            <span
              v-if="savedRow === `privacy-${field.key}`"
              class="visually-hidden"
              role="status"
            >Enregistré</span>
            <button
              :ref="(el) => { if (el) modifyButtons[field.key] = el as HTMLButtonElement; }"
              type="button"
              class="adm-btn"
              :aria-label="`Modifier : ${field.label}`"
              data-test="mention-modify"
              @click="open(field.key)"
            >
              Modifier
            </button>
          </template>
        </div>
        <p
          v-if="rowErrors[`privacy-${field.key}`]"
          class="adm-row-note error"
          role="alert"
        >
          {{ rowErrors[`privacy-${field.key}`] }}
        </p>
      </template>
    </div>
  </section>
</template>

<style>
/* « Voir la page » ↗ : nouvel onglet. Contact vide : « Non renseigné » en gris (--text-secondary, Kevin 02.12.2026,
   12 h 46). */
.adm-head-link .icon { width: var(--adm-14); height: var(--adm-14); }
/* Planche AdministrationOrdinateurPlateformeModifier : valeur à 14 px, champ de 440 × 40 px à bord de 2 px, rayon 10 px,
   puis « Annuler » et « Enregistrer » ; la ligne garde ses 60 px. */
.adm-page { --adm-mention-w: 440px; --adm-mention-max: 520px; }
.adm-mention-value { min-width: 0; max-width: var(--adm-mention-max); overflow: hidden; text-overflow: ellipsis; color: var(--text-secondary); margin-right: var(--space-1); }
.adm-mention-field { display: inline-flex; align-items: center; gap: var(--space-2); flex: none; width: var(--adm-mention-w); height: var(--adm-tab-h); padding: 0 var(--space-3); border: 2px solid var(--action); border-radius: var(--adm-field-r); background: var(--adm-field-bg); box-sizing: border-box; }
.adm-page .adm-mention-field input { flex: 1; width: 100%; min-width: 0; min-height: 0; height: auto; padding: 0; border: 0; background: transparent; color: var(--text); font: inherit; font-size: var(--adm-15); }
.adm-page .adm-mention-field input:focus { outline: none; box-shadow: none; }
.adm-mention-required { flex: none; font-size: var(--adm-14); font-weight: var(--weight-semibold); color: var(--danger); }
.adm-head-link { min-height: var(--space-6); display: inline-flex; align-items: center; gap: var(--space-1); text-decoration: none; color: var(--primary-text); font-size: var(--adm-14); font-weight: var(--weight-bold); }
</style>
