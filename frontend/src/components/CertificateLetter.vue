<script setup lang="ts">
import { onMounted, ref } from "vue";

import { api, QUIET } from "../api/client";
import type { components } from "../api/schema";
import AppIcon from "./AppIcon.vue";
import BusyButton from "./BusyButton.vue";
import CopyButton from "./CopyButton.vue";
import FormField from "./FormField.vue";
import HoverNote from "./HoverNote.vue";
import SidePanel from "./SidePanel.vue";
import { usePlan } from "../composables/usePlan";

const { aiNote } = usePlan();

// Les lettres autour des certificats (docs/87 §4, 0.69.1) : demander une correction, ou un
// certificat intermédiaire. Tu les relis, puis tu les envoies toi-même.
type Letter = components["schemas"]["CertificateLetterOut"];

const props = defineProps<{ documentId?: number; language?: "fr" | "de" }>();
const emit = defineEmits<{ close: [] }>();
const letter = ref<Letter | null>(null);
const text = ref("");
const busy = ref(false);
const failed = ref("");
// Une lettre est signée du nom du profil, jamais de « [ton prénom et nom] » (Kevin, 16.12 ;
// docs/regles-lettre.md, règle 19) : sans nom, « Ton nom » s'affiche ici avant de rédiger, et le
// nom saisi est enregistré dans le profil.
const askName = ref(false);
const name = ref("");
const nameError = ref("");
const NAME_MISSING = "ton nom manque";

async function start(): Promise<void> {
  busy.value = true;
  const { data } = await api.GET("/api/identity", QUIET);
  busy.value = false;
  if (data?.name?.trim()) await load();
  else askName.value = true;
}

async function saveName(): Promise<void> {
  const value = name.value.trim();
  if (!value) {
    nameError.value = "Écris ton nom pour signer la lettre.";
    return;
  }
  nameError.value = "";
  busy.value = true;
  const { response } = await api.PUT("/api/identity", { body: { name: value } });
  busy.value = false;
  if (!response.ok) {
    nameError.value = "Ton nom n’a pas pu être enregistré. Réessaie.";
    return;
  }
  askName.value = false;
  await load();
}

async function load(ai = false): Promise<void> {
  busy.value = true;
  failed.value = "";
  try {
    const path = { params: { path: { document_id: props.documentId ?? 0 } } };
    const result = !props.documentId
      ? await api.GET("/api/certificates/intermediaire", { params: { query: { langue: props.language ?? "fr" } } })
      : ai
        ? await api.POST("/api/certificates/{document_id}/correction", path)
        : await api.GET("/api/certificates/{document_id}/correction", path);
    if (result.data) {
      letter.value = result.data;
      text.value = result.data.text;
    } else {
      const detail = (result.error as { detail?: string } | undefined)?.detail;
      if (detail?.startsWith(NAME_MISSING)) askName.value = true;
      else failed.value = detail ?? "Lettre impossible pour l’instant.";
    }
  } finally {
    busy.value = false;
  }
}

onMounted(() => void start());
</script>

<template>
  <SidePanel
    open
    :title="documentId ? 'Demander une correction' : 'Certificat intermédiaire'"
    @close="emit('close')"
  >
    <div
      class="calm-panel certificate-letter"
      data-test="certificate-letter"
    >
      <p
        v-if="failed"
        role="status"
        class="notice error"
      >
        {{ failed }}
      </p>
      <form
        v-if="askName"
        class="certificate-letter-name"
        novalidate
        data-test="certificate-letter-ask-name"
        @submit.prevent="saveName"
      >
        <p>La lettre est signée de ton nom. Il sera aussi enregistré dans ton profil.</p>
        <FormField
          v-slot="{ id, describedby, invalid }"
          label="Ton nom"
          :error="nameError"
        >
          <input
            :id="id"
            v-model="name"
            type="text"
            autocomplete="name"
            required
            :aria-describedby="describedby"
            :aria-invalid="invalid"
            data-test="certificate-letter-name"
          >
        </FormField>
        <div class="form-actions">
          <BusyButton
            type="submit"
            class="primary"
            :busy="busy"
            busy-label="Rédaction…"
            data-test="certificate-letter-sign"
          >
            Rédiger la lettre
          </BusyButton>
        </div>
      </form>
      <template v-if="letter && !askName">
        <p>
          <strong>Objet :</strong> {{ letter.subject }}
        </p>
        <textarea
          v-model="text"
          rows="14"
          aria-label="Texte de la lettre"
          data-test="certificate-letter-text"
        />
        <p
          v-if="letter.reason"
          class="hint"
          data-test="certificate-letter-reason"
        >
          Modèle simple : {{ letter.reason }}.
        </p>
        <div class="form-actions">
          <CopyButton
            :value="`${letter.subject}\n\n${text}`"
            label="Copier la lettre"
            test-id="certificate-letter-copy"
          />
          <BusyButton
            v-if="documentId && !letter.ai"
            class="link"
            :busy="busy"
            busy-label="L’IA rédige…"
            data-test="certificate-letter-ai"
            @click="load(true)"
          >
            <HoverNote :text="aiNote('Environ 0,02 CHF.', undefined, 'Le certificat part sans ton nom ni les personnes citées.')">
              <span class="with-icon"><AppIcon name="ai" />Rédiger avec l’IA</span>
            </HoverNote>
          </BusyButton>
        </div>
        <p class="hint">
          Pour un désaccord, parle-en à ton conseiller ORP ou à un service juridique.
        </p>
      </template>
    </div>
  </SidePanel>
</template>
