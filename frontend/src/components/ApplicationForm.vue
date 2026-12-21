<script setup lang="ts">
import { nextTick, onMounted, ref } from "vue";

import type { ApplicationStatus, ApplicationUpdate } from "../api/client";
import { todayDay } from "../lib/dates/dates";
import { applicationStatusLabel, methodLabel } from "../lib/format/format";
import { email, useChecks, type Check } from "../validators";
import FormField from "./FormField.vue";
import DateField from "./DateField.vue";

export type ApplicationFormValue = ApplicationUpdate & { offer_id?: number | null };

const props = defineProps<{
  title: string;
  initial: ApplicationFormValue;
  // Le statut de suivi n'a de sens qu'une fois la candidature enregistrée.
  withStatus: boolean;
  error?: string;
  // Ouvert depuis « Il manque l’adresse de l’entreprise » (écran de fin, §8) : le curseur va dans l’adresse.
  focusAddress?: boolean;
  // « + Ajouter une recherche » depuis le Bilan, sur téléphone (Kevin, 02.12.2026, choix A ; planche
  // AjouterRechercheOrpTel corrigée) : dans la feuille du bas de la page, Entreprise, Poste et « Envoyée le » seulement,
  // l'encart doux, et le bouton de la feuille. Le reste se complète ensuite depuis la fiche (« À compléter pour l’ORP »).
  search?: boolean;
  formId?: string;
}>();
const emit = defineEmits<{ submit: [value: ApplicationFormValue]; close: [] }>();

const form = ref<ApplicationFormValue>({
  ...props.initial,
  company_address: props.initial.company_address ?? "",
  contact_name: props.initial.contact_name ?? "",
  contact_phone: props.initial.contact_phone ?? "",
  contact_email: props.initial.contact_email ?? "",
  location: props.initial.location ?? "",
  rate_text: props.initial.rate_text ?? "",
  application_url: props.initial.application_url ?? "",
  status_reason: props.initial.status_reason ?? "",
  interview_place: props.initial.interview_place ?? "",
});
// Règles §4 (Champ de formulaire, Formulaire) : l'erreur sous le champ, en le quittant puis à l'envoi,
// et dit quoi faire ; à l'envoi, le curseur va au premier champ en erreur.
const filled =
  (message: string): Check =>
  (value) =>
    value.trim() ? null : message;
const { errors, check, clearIfFixed, validate } = useChecks(
  {
    sent_at: filled("Indique la date d’envoi."),
    company: filled("Indique l’entreprise."),
    job_title: filled("Indique le poste."),
    contact_email: email,
  },
  (field) => String(form.value[field] ?? ""),
  "application",
);
const STATUSES = Object.entries(applicationStatusLabel) as [ApplicationStatus, string][];

const formEl = ref<HTMLFormElement | null>(null);
onMounted(async () => {
  if (!props.focusAddress) return;
  await nextTick();
  const field = formEl.value?.querySelector<HTMLInputElement>("[data-test=application-address]");
  field?.scrollIntoView?.({ block: "center" });
  field?.focus({ preventScroll: true });
});
async function submit(): Promise<void> {
  if (validate()) {
    emit("submit", form.value);
    return;
  }
  await nextTick();
  const invalid = formEl.value?.querySelector<HTMLElement>("[aria-invalid='true']");
  // La date est une pilule (DateField) : le curseur va sur son bouton.
  (invalid?.matches(".dt-field") ? invalid.querySelector<HTMLElement>("button") : invalid)?.focus();
}
// « Ajouter une recherche » (planche du lot 4) : Entreprise et Poste, avec leur exemple.
const SEARCH_FIELDS = [
  { key: "company", label: "Entreprise", example: "Ex. Infomaniak", autocomplete: "organization", test: "company" },
  { key: "job_title", label: "Poste", example: "Ex. Ingénieur DevOps", autocomplete: "off", test: "job-title" },
] as const;
// Les dates passées seulement (DateField, lot 10).
const today = todayDay();
</script>

<template>
  <form
    v-if="search"
    :id="formId"
    ref="formEl"
    class="application-search"
    data-test="application-form"
    novalidate
    @submit.prevent="submit"
  >
    <!-- Planche du lot 4 : le libellé au-dessus et un exemple en gris dans le champ (pas le libellé flottant de FormField). -->
    <div
      v-for="f in SEARCH_FIELDS"
      :key="f.key"
      class="search-field"
    >
      <label :for="`search-${f.key}`">{{ f.label }}</label>
      <input
        :id="`search-${f.key}`"
        v-model="form[f.key]"
        type="text"
        required
        :autocomplete="f.autocomplete"
        :placeholder="f.example"
        :aria-describedby="errors[f.key] ? `search-${f.key}-error` : undefined"
        :aria-invalid="errors[f.key] ? true : undefined"
        :data-test="f.test"
        @blur="check(f.key)"
        @input="clearIfFixed(f.key)"
      >
      <p
        v-if="errors[f.key]"
        :id="`search-${f.key}-error`"
        class="field-error"
        data-test="field-error"
      >
        {{ errors[f.key] }}
      </p>
    </div>
    <DateField
      plain
      :model-value="form.sent_at"
      label="Envoyée le"
      :min="null"
      :max="today"
      :error="errors.sent_at"
      data-test="sent-at"
      @update:model-value="form.sent_at = $event ?? ''; clearIfFixed('sent_at')"
    />
    <p
      class="application-search-note"
      data-test="search-note"
    >
      Compte tout de suite pour ton mois ORP. Garde un justificatif : capture de l’annonce ou e-mail de confirmation.
    </p>
    <p
      v-if="error"
      class="notice error"
      role="alert"
    >
      {{ error }}
    </p>
  </form>
  <div
    v-else
    class="overlay"
    @click.self="emit('close')"
  >
    <form
      ref="formEl"
      class="form-card editor application-form"
      data-test="application-form"
      novalidate
      @submit.prevent="submit"
    >
      <h3>
        {{ title }}
      </h3>
      <div class="form-grid">
        <DateField
          :model-value="form.sent_at"
          label="Date d’envoi"
          :min="null"
          :max="today"
          :error="errors.sent_at"
          data-test="sent-at"
          @update:model-value="form.sent_at = $event ?? ''; clearIfFixed('sent_at')"
        />
        <FormField
          v-slot="{ id, describedby, invalid }"
          label="Mode"
        >
          <select
            :id="id"
            v-model="form.method"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
            data-test="method"
          >
            <option
              v-for="(label, value) in methodLabel"
              :key="value"
              :value="value"
            >
              {{ label }}
            </option>
          </select>
        </FormField>
        <FormField
          v-slot="{ id, describedby, invalid }"
          class="wide"
          label="Entreprise"
          :width="20"
          :error="errors.company"
        >
          <input
            :id="id"
            v-model="form.company"
            type="text"
            required
            :aria-describedby="describedby"
            :aria-invalid="invalid"
            data-test="company"
            @blur="check('company')"
            @input="clearIfFixed('company')"
          >
        </FormField>
        <FormField
          v-slot="{ id, describedby, invalid }"
          class="wide"
          label="Poste"
          :error="errors.job_title"
        >
          <input
            :id="id"
            v-model="form.job_title"
            type="text"
            required
            :aria-describedby="describedby"
            :aria-invalid="invalid"
            data-test="job-title"
            @blur="check('job_title')"
            @input="clearIfFixed('job_title')"
          >
        </FormField>
        <FormField
          v-slot="{ id, describedby, invalid }"
          class="wide"
          label="Adresse de l’entreprise"
          optional
          hint="Ex. : Rue, NPA localité"
        >
          <input
            :id="id"
            v-model="form.company_address"
            type="text"
            data-test="application-address"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
          >
        </FormField>
        <FormField
          v-slot="{ id, describedby, invalid }"
          label="Personne de contact"
          optional
          :width="20"
        >
          <input
            :id="id"
            v-model="form.contact_name"
            type="text"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
          >
        </FormField>
        <FormField
          v-slot="{ id, describedby, invalid }"
          label="Téléphone du contact"
          optional
          :width="20"
        >
          <input
            :id="id"
            v-model="form.contact_phone"
            type="text"
            inputmode="tel"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
          >
        </FormField>
        <FormField
          v-slot="{ id, describedby, invalid }"
          label="Courriel du contact"
          optional
          :error="errors.contact_email"
        >
          <input
            :id="id"
            v-model="form.contact_email"
            type="text"
            inputmode="email"
            maxlength="200"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
            data-test="contact-email"
            @blur="check('contact_email')"
            @input="clearIfFixed('contact_email')"
          >
        </FormField>
        <FormField
          v-slot="{ id, describedby, invalid }"
          label="Lieu"
          optional
          :width="30"
        >
          <input
            :id="id"
            v-model="form.location"
            type="text"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
          >
        </FormField>
        <FormField
          v-slot="{ id, describedby, invalid }"
          label="Taux"
          optional
          hint="Ex. : plein temps, temps partiel (80 %)…"
        >
          <input
            :id="id"
            v-model="form.rate_text"
            type="text"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
          >
        </FormField>
        <FormField
          v-slot="{ id, describedby, invalid }"
          class="wide"
          label="Lien de la candidature"
          optional
          hint="Le formulaire de l’employeur, l’annonce ou l’adresse e-mail utilisée."
        >
          <input
            :id="id"
            v-model="form.application_url"
            type="text"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
            data-test="application-url"
          >
        </FormField>
      </div>
      <label class="check">
        <input
          v-model="form.assigned_by_orp"
          type="checkbox"
        >
        Assignée par l’ORP
      </label>
      <div
        v-if="withStatus"
        class="form-grid"
      >
        <FormField
          v-slot="{ id, describedby, invalid }"
          label="Statut"
        >
          <select
            :id="id"
            v-model="form.status"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
            data-test="status"
          >
            <option
              v-for="[value, label] in STATUSES"
              :key="value"
              :value="value"
            >
              {{ label }}
            </option>
          </select>
        </FormField>
        <FormField
          v-slot="{ id, describedby, invalid }"
          label="Motif (refus…)"
          optional
        >
          <input
            :id="id"
            v-model="form.status_reason"
            type="text"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
          >
        </FormField>
        <FormField
          v-slot="{ id, describedby, invalid }"
          class="wide"
          label="Lieu ou lien de l’entretien"
          optional
          hint="Une adresse, « Visio », ou le lien de la visioconférence."
        >
          <input
            :id="id"
            v-model="form.interview_place"
            type="text"
            maxlength="1000"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
            data-test="interview-place"
          >
        </FormField>
      </div>
      <p
        v-if="error"
        class="notice error"
        role="alert"
      >
        {{ error }}
      </p>
      <div class="form-actions">
        <button
          type="submit"
          class="primary"
          data-test="save-application"
        >
          Enregistrer la candidature
        </button>
        <button
          type="button"
          class="secondary"
          @click="emit('close')"
        >
          Annuler
        </button>
      </div>
    </form>
  </div>
</template>

<style>
/* « Ajouter une recherche » sur téléphone (Kevin, 02.12.2026, choix A ; planche AjouterRechercheOrpTel du lot 4) : libellés
   au-dessus des champs (14 px, 600, 6 px), champs de 52 px, rayon 16, filet --card-line, exemple en gris ; la date
   « 2 décembre 2026 » avec le calendrier à droite ; puis l'encart doux 12/16, rayon 16, texte 14/20 (--info-soft). */
.application-search { --ff-h: 52px; --ff-radius: var(--space-4); --ff-pad-x: var(--space-4); display: grid; gap: calc(var(--space-3) + var(--space-1) / 2); }
.search-field { display: grid; gap: calc(var(--space-1) * 1.5); }
.search-field > label { margin-left: calc(var(--space-1) / 2); font-size: var(--font-small); line-height: var(--space-5); font-weight: var(--weight-semibold); color: var(--text); }
.search-field > input { box-sizing: border-box; width: 100%; height: var(--ff-h); padding: 0 var(--ff-pad-x); border: 1.5px solid var(--card-line); border-radius: var(--ff-radius); background: var(--surface); font-size: var(--font-body); }
.search-field > input::placeholder { color: var(--text-secondary); }
.search-field > input[aria-invalid="true"] { border-color: var(--down-text); }
.application-search .dt-field-label { margin-left: calc(var(--space-1) / 2); font-weight: var(--weight-semibold); }
.application-search .dt-pill { width: 100%; border-color: var(--card-line); border-radius: var(--space-4); }
.application-search .dt-pill > .icon:last-child { width: 20px; height: 20px; color: var(--text-secondary); }
.application-search-note { margin: calc(var(--space-1) / 2) 0 0; padding: var(--space-3) var(--space-4); border-radius: var(--space-4); background: var(--info-soft-bg); color: var(--info-soft-text); font-size: var(--font-small); line-height: var(--space-5); }
/* Le bouton de la feuille (même planche) : 56 px, rayon 28, sur toute la largeur, encre (#1B1F2A, sombre #F3EEE6). */
.search-sheet .search-sheet-submit, .search-sheet .search-sheet-submit:hover:not(:disabled) { --submit-h: 56px; --submit-font: 1.0625rem; width: 100%; height: var(--submit-h); min-height: var(--submit-h); border: 0; border-radius: var(--radius-pill); background: var(--text); color: var(--on-action); font-size: var(--submit-font); font-weight: var(--weight-bold); }
</style>
