<script setup lang="ts">
import { computed, ref, watch } from "vue";

import { api, type Identity } from "../api/client";
import { useAuth } from "../composables/useAuth";
import type { LetterKey } from "../lib/letters/letterIdentity";
import { postcode as checkPostcode } from "../validators";
import FormField from "./FormField.vue";
import SidePanel from "./SidePanel.vue";

// « Tes coordonnées » avant une lettre (planche PreparerOrdinateurCoordonnees, §72o ; Kevin, 30.11) : seulement les
// champs encore vides, plus l'e-mail du compte. Champs posés sur le fond, pas de carte, pas de pastille « Du CV ».
// « Enregistrer » garde le reste des coordonnées tel quel ; « Annuler » ferme, et la lettre s'écrit quand même.
const props = defineProps<{ open: boolean; identity: Identity; missing: LetterKey[] }>();
const emit = defineEmits<{ close: []; saved: [] }>();

const { me } = useAuth();
type Fields = Record<LetterKey | "email", string>;
const empty = (): Fields => ({ name: "", street: "", postcode: "", city: "", phone: "", email: "" });
const fields = ref<Fields>(empty());
const errors = ref<{ name?: string; postcode?: string }>({});
const message = ref("");
const saving = ref(false);

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    const next = empty();
    for (const key of Object.keys(next) as (keyof Fields)[]) next[key] = props.identity[key]?.trim() ?? "";
    if (!next.email && me.value?.username?.includes("@")) next.email = me.value.username;
    fields.value = next;
    errors.value = {};
    message.value = "";
  },
  { immediate: true },
);

const shows = (key: LetterKey): boolean => props.missing.includes(key);
const address = computed(() => shows("postcode") || shows("city"));

async function save(): Promise<void> {
  if (saving.value) return;
  const next: typeof errors.value = {};
  if (shows("name") && !fields.value.name.trim()) next.name = "Indique ton prénom et ton nom.";
  if (shows("postcode")) {
    const error = checkPostcode(fields.value.postcode);
    if (error) next.postcode = error;
  }
  errors.value = next;
  if (next.name || next.postcode) {
    message.value = next.name ?? next.postcode ?? "";
    return;
  }
  saving.value = true;
  message.value = "";
  try {
    const body: Identity = { ...props.identity };
    for (const key of Object.keys(fields.value) as (keyof Fields)[]) body[key] = fields.value[key].trim() || null;
    const { response } = await api.PUT("/api/identity", { body });
    if (!response.ok) {
      message.value = "Tes coordonnées n’ont pas pu être enregistrées. Vérifie les champs et réessaie.";
      return;
    }
    emit("saved");
  } catch {
    message.value = "jobA1 est injoignable. Réessaie dans un instant.";
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <SidePanel
    :open="open"
    title="Tes coordonnées"
    subtitle="Pour l’en-tête de ta lettre."
    panel-class="lip-panel"
    @close="emit('close')"
  >
    <div class="lip">
      <div
        class="lip-fields"
        data-test="letter-identity"
      >
        <FormField
          v-if="shows('name')"
          v-slot="f"
          field-id="lip-name"
          label="Prénom et nom · obligatoire"
          :error="errors.name"
        >
          <input
            :id="f.id"
            v-model="fields.name"
            :aria-describedby="f.describedby"
            :aria-invalid="f.invalid"
            type="text"
            autocomplete="name"
            maxlength="80"
            required
            data-test="letter-identity-name"
          >
        </FormField>
        <FormField
          v-if="shows('street')"
          v-slot="f"
          field-id="lip-street"
          label="Rue et numéro"
        >
          <input
            :id="f.id"
            v-model="fields.street"
            :aria-describedby="f.describedby"
            type="text"
            autocomplete="street-address"
            maxlength="80"
            data-test="letter-identity-street"
          >
        </FormField>
        <div
          v-if="address"
          :class="{ 'lip-npa': shows('postcode') && shows('city') }"
        >
          <FormField
            v-if="shows('postcode')"
            v-slot="f"
            field-id="lip-postcode"
            label="NPA"
            :error="errors.postcode"
          >
            <input
              :id="f.id"
              v-model="fields.postcode"
              :aria-describedby="f.describedby"
              :aria-invalid="f.invalid"
              type="text"
              inputmode="numeric"
              autocomplete="postal-code"
              maxlength="4"
              data-test="letter-identity-postcode"
            >
          </FormField>
          <FormField
            v-if="shows('city')"
            v-slot="f"
            field-id="lip-city"
            label="Localité"
          >
            <input
              :id="f.id"
              v-model="fields.city"
              :aria-describedby="f.describedby"
              type="text"
              autocomplete="address-level2"
              maxlength="80"
              data-test="letter-identity-city"
            >
          </FormField>
        </div>
        <FormField
          v-if="shows('phone')"
          v-slot="f"
          field-id="lip-phone"
          label="Téléphone"
        >
          <input
            :id="f.id"
            v-model="fields.phone"
            :aria-describedby="f.describedby"
            type="tel"
            autocomplete="tel"
            maxlength="80"
            data-test="letter-identity-phone"
          >
        </FormField>
        <FormField
          v-slot="f"
          field-id="lip-email"
          label="E-mail"
          hint="Celui de ton compte"
        >
          <input
            :id="f.id"
            v-model="fields.email"
            :aria-describedby="f.describedby"
            type="email"
            autocomplete="email"
            maxlength="80"
            data-test="letter-identity-email"
          >
        </FormField>
      </div>
      <p
        v-if="message"
        class="notice lip-message"
        role="alert"
        data-test="letter-identity-message"
      >
        {{ message }}
      </p>
    </div>
    <template #footer>
      <div class="lip-actions">
        <button
          type="button"
          class="primary"
          :aria-disabled="saving ? 'true' : undefined"
          data-test="letter-identity-save"
          @click="save"
        >
          Enregistrer
        </button>
        <button
          type="button"
          class="secondary"
          data-test="letter-identity-cancel"
          @click="emit('close')"
        >
          Annuler
        </button>
      </div>
    </template>
  </SidePanel>
</template>

<style>
/* Planche PreparerOrdinateurCoordonnees (§72o) : phrase 15 px sous le titre, champs de 56 px espacés de 16 px, NPA
   96 px à côté de la localité, boutons en bas du panneau. */
.lip { --lip-npa: 96px; }
/* Planche : les boutons en bas du panneau, sans trait au-dessus. */
.lip-panel .side-panel-foot { border-top: 0; }
.lip-fields { display: flex; flex-direction: column; gap: var(--space-4); margin-top: var(--space-2); }
.lip-npa { display: grid; grid-template-columns: var(--lip-npa) minmax(0, 1fr); gap: var(--space-4); }
.lip-message { margin-top: var(--space-4); }
.lip-actions { display: flex; gap: var(--space-3); }
</style>
