<script setup lang="ts">
import { computed, onMounted, ref } from "vue";

import { api, type ScoringStatus } from "../api/client";
import { plural } from "../lib/format/format";
import AppIcon from "./AppIcon.vue";
import SettingCard from "./SettingCard.vue";
import SettingRow from "./SettingRow.vue";
import { useAuth } from "../composables/useAuth";
import { sinceTime } from "../lib/dates/dates";

// La dernière notation a échoué : le détail part dans les journaux, jamais à l’écran (règle du 20.12).
const SCORING_DOWN = "La dernière notation a échoué. Le détail est dans les journaux du serveur.";

// Audit du 14.12, n° 54 : le renvoi au README est pour l'exploitant ; les autres comptes lisent une phrase simple.
const { me } = useAuth();
const status = ref<ScoringStatus | null>(null);
// Offres déjà notées dont le télétravail n'est pas relevé (docs/26 §2).
const remote = ref<{ pending: number; estimate_chf: string; usd_chf_rate: string; rate_on: string | null } | null>(null);
const message = ref("");
const busy = ref(false);

const spendRatio = computed(() => {
  if (!status.value) return 0;
  const budget = Number(status.value.budget_chf);
  return budget > 0 ? Math.min(1, Number(status.value.month_spend_chf) / budget) : 1;
});

// Les montants comme dans la rubrique IA (AiSpend) : virgule et deux décimales, « 12,18 CHF sur 20,00 » au lieu de
// « 12.18 / 20.0 CHF » (audit du 17.11, N16).
const chf = (value: string | number): string => Number(value).toFixed(2).replace(".", ",");

async function load(): Promise<void> {
  try {
    const { data } = await api.GET("/api/scoring");
    status.value = data ?? null;
    const pending = await api.GET("/api/scoring/remote");
    remote.value = pending.data ?? null;
  } catch {
    status.value = null; // API injoignable : les voyants de la page le signalent déjà
  }
}

async function rescore(): Promise<void> {
  busy.value = true;
  try {
    const { data, response } = await api.POST("/api/rescore");
    message.value =
      response.status === 409
        ? "IA non configurée."
        : data?.result === "already_queued"
          ? "Une renotation attend déjà son tour."
          : "Renotation lancée, en lot : les notes arrivent d’ici une heure environ.";
  } finally {
    busy.value = false;
  }
}

async function readRemote(): Promise<void> {
  busy.value = true;
  try {
    const { data, response } = await api.POST("/api/scoring/remote");
    message.value =
      response.status === 409
        ? "IA non configurée."
        : data?.result === "already_queued"
          ? "Une relecture attend déjà son tour."
          : "Relecture lancée : le télétravail apparaît sur les offres d’ici quelques minutes.";
  } finally {
    busy.value = false;
  }
}

// Les compteurs en une phrase (planche « 5. Réglages ») : les notées à droite, le reste dessous.
const counts = computed(() => {
  const s = status.value;
  if (!s) return "";
  return [
    `${s.unscored} à noter`,
    plural(s.pending_batches, "lot en cours", "lots en cours", "aucun lot en cours"),
    plural(s.failed, "échec", "échecs", "aucun échec"),
  ].join(" · ") + ".";
});
// Le coût en CHF, au taux des Réglages comme la notification Budget de l'IA, avec ce taux et sa date à côté
// (Kevin, 21.12, contrôle du 20.12, N22).
const remoteCost = computed(() => {
  const r = remote.value;
  if (!r) return "";
  const cost = Number(r.estimate_chf) >= 0.01 ? `environ ${chf(r.estimate_chf)} CHF` : "moins de 0,01 CHF";
  const [, month, day] = r.rate_on?.split("-") ?? [];
  return `${cost} (1 USD = ${chf(r.usd_chf_rate)} CHF${r.rate_on ? ` au ${day}.${month}` : ""})`;
});
// L'état de l'IA : « En panne depuis 11 h 42 » quand le dernier appel a échoué, « Active » dès qu'un appel réussit,
// dans la même pastille, en couleur d'erreur (Kevin, 21.12, N6).
const state = computed(() => {
  const s = status.value;
  if (!s?.configured) return { text: "Non configurée", tone: "warn" };
  if (s.down_since) return { text: `En panne ${sinceTime(s.down_since)}`, tone: "down" };
  return { text: "Active", tone: "ok" };
});

onMounted(() => void load());
defineExpose({ load });
</script>

<template>
  <!-- L'IA de la plateforme (1.6.67, planche « 5. Réglages ») : une carte de lignes, l'état écrit en
       mots à droite (WCAG 1.4.1), les actions à droite de leur ligne. -->
  <SettingCard
    v-if="status"
    data-test="scoring"
  >
    <SettingRow
      title="Intelligence artificielle"
      :description="status.configured ? 'Elle note les offres.' : me?.is_owner ? 'Réglage d’installation, voir le README.' : 'Elle ne note pas les offres sur cette plateforme.'"
    >
      <span
        :class="['state-word', state.tone]"
        data-test="scoring-state"
      >{{ state.text }}</span>
    </SettingRow>
    <SettingRow
      v-if="status.last_error"
      title="Dernière erreur"
      :description="SCORING_DOWN"
      data-test="scoring-error"
    >
      <span class="state-word down">À corriger</span>
    </SettingRow>
    <SettingRow
      v-if="status.configured && !status.active_chunks"
      title="Profil"
      description="Aucun bloc de profil actif : les offres ne sont pas notées. Ajoute tes blocs dans Profil."
    >
      <span class="state-word warn">Vide</span>
    </SettingRow>
    <template v-if="status.configured">
      <SettingRow
        title="Dépense du mois"
        :description="`${chf(status.month_spend_chf)} CHF sur ${chf(status.budget_chf)}`"
      >
        <div
          class="budget-bar"
          role="progressbar"
          aria-label="Dépense du mois"
          :aria-valuenow="Math.round(spendRatio * 100)"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <span
            :class="{ full: status.budget_reached }"
            :style="{ width: `${spendRatio * 100}%` }"
          />
        </div>
        <span>{{ Math.round(spendRatio * 100) }} %</span>
      </SettingRow>
      <SettingRow
        title="Offres notées"
        :description="counts"
        data-test="scoring-counts"
      >
        <strong>{{ status.scored }}</strong>
      </SettingRow>
      <SettingRow
        v-if="status.stale"
        title="Notes à refaire"
        :description="`${plural(status.stale, 'offre notée', 'offres notées')} avec un ancien profil.`"
      >
        <button
          type="button"
          class="secondary small"
          :disabled="busy"
          data-test="rescore"
          @click="rescore"
        >
          <span class="with-icon"><AppIcon name="ai" />Renoter</span>
        </button>
      </SettingRow>
      <SettingRow
        v-if="remote?.pending"
        title="Télétravail à relever"
        :description="`${plural(remote.pending, 'offre notée', 'offres notées')} avant, dans Nouvelles · ${remoteCost}.`"
        data-test="remote-read"
      >
        <button
          type="button"
          class="secondary small"
          :disabled="busy"
          @click="readRemote"
        >
          <span class="with-icon"><AppIcon name="ai" />Relire</span>
        </button>
      </SettingRow>
    </template>
    <p
      v-if="message"
      role="status"
      class="muted setting-row-message"
      data-test="scoring-message"
    >
      {{ message }}
    </p>
  </SettingCard>
</template>
