<script setup lang="ts">
import { onMounted, ref } from "vue";

import { api } from "../api/client";
import type { components } from "../api/schema";
import { dateInSentence } from "../lib/dates/dates";
import AppIcon from "./AppIcon.vue";
import AppToast from "./AppToast.vue";
import InlineConfirm from "./InlineConfirm.vue";
import BusyButton from "./BusyButton.vue";
import IconButton from "./IconButton.vue";
import MoreInfo from "./MoreInfo.vue";
import CopyButton from "./CopyButton.vue";
import SettingCard from "./SettingCard.vue";
import SettingRow from "./SettingRow.vue";

// Tes dates dans ton agenda (docs/40 §2) : une adresse d'abonnement à jeton secret,
// révocable ; ton agenda la relit tout seul.
type Token = components["schemas"]["CalendarTokenOut"];
const tokens = ref<Token[]>([]);
const created = ref<string | null>(null);
const creating = ref(false);
const createError = ref("");

async function load(): Promise<void> {
  const { data } = await api.GET("/api/agenda/tokens");
  tokens.value = Array.isArray(data) ? data : [];
}

// Chaque adresse porte sa date de création (« Agenda du 15 octobre », la date de phrase sans « le ») : on sait laquelle révoquer.
async function create(): Promise<void> {
  if (creating.value) return;
  creating.value = true;
  createError.value = "";
  try {
    const name = `Agenda du ${dateInSentence(new Date()).replace(/^le /, "")}`;
    const { data } = await api.POST("/api/agenda/tokens", {
      body: { name, origin: globalThis.location?.origin ?? null },
    });
    if (!data) {
      createError.value = "Création impossible : réessaie dans un instant.";
      return;
    }
    created.value = data.url;
    await load();
  } catch {
    createError.value = "Création impossible : réessaie dans un instant.";
  } finally {
    creating.value = false;
  }
}

// « Révoquer » demande d'abord sur place (décision du 18.12, planche ReglagesAgendaConfirmer), puis révoque tout de
// suite, sans bandeau « Annuler » ; « Créer l'abonnement » reste l'équivalent permanent.
const confirming = ref<number | null>(null);
const revoking = ref(false);
const revokeError = ref("");
const toast = ref("");
async function revoke(token: Token): Promise<void> {
  revoking.value = true;
  revokeError.value = "";
  try {
    const { error } = await api.DELETE("/api/agenda/tokens/{token_id}", { params: { path: { token_id: token.id } } });
    if (error !== undefined) throw new Error("refus");
    confirming.value = null;
    tokens.value = tokens.value.filter((t) => t.id !== token.id);
    toast.value = "Lien de l’agenda révoqué";
    await load();
  } catch {
    revokeError.value = "Révocation impossible : réessaie dans un instant.";
  } finally {
    revoking.value = false;
  }
}

// « Relue le 15 octobre » : la dernière fois que l'agenda a lu l'adresse (texte seul, sans icône).
function lastRead(token: Token): string {
  if (!token.last_used_at) return "Pas encore relue par ton agenda.";
  return `Relue ${dateInSentence(token.last_used_at)}.`;
}

onMounted(load);
</script>

<template>
  <!-- L'abonnement d'agenda (1.6.67, planche « 5. Réglages ») : une ligne d'en-tête avec l'action,
       puis l’adresse à copier et une ligne par adresse, dans la même carte (loi de proximité). -->
  <SettingCard
    class="sites-card"
    data-test="agenda-panel"
  >
    <SettingRow
      title="Abonnement d’agenda"
      description="Une adresse secrète que ton agenda relit tout seul pour y montrer tes dates."
    >
      <BusyButton
        class="secondary small"
        :busy="creating"
        busy-label="Création…"
        data-test="agenda-create"
        @click="create"
      >
        <span class="with-icon"><AppIcon name="plus" />Créer l’abonnement</span>
      </BusyButton>
    </SettingRow>
    <p
      v-if="createError"
      class="field-error setting-row-message"
      role="alert"
      data-test="agenda-error"
    >
      {{ createError }}
    </p>
    <SettingRow
      v-if="created"
      title="Nouvelle adresse"
      description="Montrée une seule fois : colle-la maintenant dans ton agenda."
      wide
    >
      <div
        class="extension-token"
        data-test="agenda-url"
      >
        <code>{{ created }}</code>
        <CopyButton
          :value="created"
          label="Copier l’adresse"
          test-id="agenda-url-copy"
        />
      </div>
    </SettingRow>
    <template
      v-for="token in tokens"
      :key="token.id"
    >
      <InlineConfirm
        v-if="confirming === token.id"
        message="Révoquer le lien de l’agenda ?"
        detail="Ton agenda ne recevra plus tes rendez-vous. Il faudra créer un nouveau lien."
        confirm-label="Révoquer"
        :busy="revoking"
        @confirm="revoke(token)"
        @cancel="confirming = null; revokeError = ''"
      />
      <SettingRow
        v-else
        :title="token.name"
        :description="lastRead(token)"
      >
        <IconButton
          icon="trash"
          :label="`Révoquer ${token.name}`"
          danger
          data-test="agenda-revoke"
          @click="confirming = token.id; revokeError = ''"
        />
      </SettingRow>
    </template>
    <p
      v-if="revokeError"
      class="field-error setting-row-message"
      role="alert"
      data-test="agenda-revoke-error"
    >
      {{ revokeError }}
    </p>
  </SettingCard>
  <!-- Les étapes par agenda restent repliées sous la carte (trop longues pour une phrase). -->
  <MoreInfo label="Comment l’ajouter">
    <ul class="extension-steps">
      <li><strong>iPhone</strong> : Réglages › Calendrier › Comptes › Ajouter un compte › Autre › Ajouter un calendrier avec abonnement, puis colle l’adresse.</li>
      <li><strong>Google Agenda</strong> (ordinateur) : « Autres agendas » › + › « À partir de l’URL ».</li>
      <li><strong>Outlook</strong> : Ajouter un calendrier › « S’abonner à partir du web ».</li>
      <li>Google et Outlook lisent l’adresse depuis Internet : la plateforme doit y être joignable.</li>
    </ul>
  </MoreInfo>
  <AppToast
    v-if="toast"
    :message="toast"
    @close="toast = ''"
  />
</template>
