<script setup lang="ts">
import FormField from "../components/FormField.vue";
import { onMounted, ref } from "vue";

import { api } from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import AuthSplit from "../components/AuthSplit.vue";

// Demander un compte (docs/102), sur le modèle du lien d'invitation (docs/65 §2) : le compte
// attend la validation de l'équipe jobA1. Chaque envoi compte dans la limite par adresse (3 par
// heure) : tout ce qui peut se vérifier ici l'est avant d'envoyer.
const MIN_PASSWORD = 15;
const MAX_USERNAME = 40;
const MAX_NOTE = 300;

const state = ref<"loading" | "open" | "closed" | "sent">("loading");
const username = ref("");
const password = ref("");
const again = ref("");
const note = ref("");
const consent = ref(false);
// Le consentement (nLPD) : jamais coché d'avance ; sans lui, le message est sous la case, qui reçoit le focus.
const consentError = ref("");
const consentBox = ref<HTMLInputElement | null>(null);
// Le champ piège (docs/102, garde-fous) : invisible, les personnes le laissent vide.
const website = ref("");
const error = ref("");
const busy = ref(false);

function sentence(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1) + ".";
}

function detail(raw: unknown, fallback: string): string {
  const value = (raw as { detail?: unknown } | undefined)?.detail;
  return typeof value === "string" ? value : fallback;
}

onMounted(async () => {
  const { data } = await api.GET("/api/auth/signup");
  state.value = data?.open ? "open" : "closed";
});

function problem(): string {
  const name = username.value.trim();
  if (!name) return "Choisis un identifiant.";
  if (name.length > MAX_USERNAME) return `L’identifiant fait ${MAX_USERNAME} caractères au plus.`;
  if (password.value.length < MIN_PASSWORD) return `Le mot de passe fait ${MIN_PASSWORD} caractères au moins.`;
  if (password.value !== again.value) return "Les deux mots de passe diffèrent.";
  if (note.value.length > MAX_NOTE) return `Le mot pour l’équipe jobA1 fait ${MAX_NOTE} caractères au plus.`;
  return "";
}

async function submit(): Promise<void> {
  error.value = problem();
  if (error.value) return;
  consentError.value = consent.value ? "" : "Coche la case : lis d’abord ce que deviennent tes données.";
  if (consentError.value) {
    consentBox.value?.focus();
    return;
  }
  busy.value = true;
  try {
    const { error: failed, response } = await api.POST("/api/auth/signup", {
      body: {
        username: username.value.trim(),
        password: password.value,
        note: note.value.trim() || null,
        consent: consent.value,
        website: website.value || null,
      },
    });
    if (response.ok) {
      password.value = "";
      again.value = "";
      state.value = "sent";
      return;
    }
    if (response.status === 403) {
      state.value = "closed";
      return;
    }
    error.value = sentence(detail(failed, "demande refusée : vérifie les champs"));
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AuthSplit title="Créer un compte">
    <div
      v-if="state === 'closed'"
      class="auth-setup"
      data-test="signup-closed"
    >
      <p>Les demandes de compte sont fermées pour le moment.</p>
    </div>
    <div
      v-else-if="state === 'sent'"
      class="auth-setup"
      role="status"
      data-test="signup-sent"
    >
      <p>Ta demande est envoyée. Tu pourras te connecter dès que l’équipe jobA1 l’aura acceptée.</p>
    </div>
    <form
      v-else-if="state === 'open'"
      class="login-form"
      data-test="signup-form"
      novalidate
      @submit.prevent="submit"
    >
      <p class="hint">
        Choisis un identifiant et un mot de passe ; l’équipe jobA1 valide ensuite ton compte.
      </p>
      <FormField
        v-slot="f"
        label="Identifiant"
      >
        <input
          :id="f.id"
          v-model="username"
          :aria-describedby="f.describedby"
          type="text"
          autocomplete="username"
          autocapitalize="none"
          spellcheck="false"
          :maxlength="MAX_USERNAME"
          required
          data-test="signup-username"
        >
      </FormField>
      <FormField
        v-slot="f"
        label="Mot de passe (15 caractères au moins)"
      >
        <input
          :id="f.id"
          v-model="password"
          :aria-describedby="f.describedby"
          type="password"
          autocomplete="new-password"
          :minlength="MIN_PASSWORD"
          required
          data-test="signup-password"
        >
      </FormField>
      <FormField
        v-slot="f"
        label="Confirmer le mot de passe"
      >
        <input
          :id="f.id"
          v-model="again"
          :aria-describedby="f.describedby"
          type="password"
          autocomplete="new-password"
          required
          data-test="signup-again"
        >
      </FormField>
      <FormField
        v-slot="f"
        label="Un mot pour l’équipe jobA1"
        optional
        hint="Ex. : Qui tu es, comment tu as connu jobA1."
      >
        <textarea
          :id="f.id"
          v-model="note"
          :aria-describedby="f.describedby"
          rows="3"
          :maxlength="MAX_NOTE"
         
          data-test="signup-note"
        />
      </FormField>
      <div
        class="signup-trap"
        aria-hidden="true"
        data-test="signup-trap"
      >
        <FormField
          v-slot="f"
          label="Site web"
        >
          <input
            :id="f.id"
            v-model="website"
            :aria-describedby="f.describedby"
            type="text"
            name="website"
            tabindex="-1"
            autocomplete="off"
            data-test="signup-website"
          >
        </FormField>
      </div>
      <label class="check signup-consent">
        <input
          ref="consentBox"
          v-model="consent"
          type="checkbox"
          data-test="signup-consent"
          :aria-invalid="consentError ? true : undefined"
          :aria-describedby="consentError ? 'signup-consent-error' : undefined"
          @change="consent && (consentError = '')"
        >
        <span>J’ai lu <RouterLink
          to="/tes-donnees"
          target="_blank"
        >ce que deviennent mes données<span class="visually-hidden"> (nouvel onglet)</span></RouterLink></span>
      </label>
      <p
        v-if="consentError"
        id="signup-consent-error"
        class="field-error"
        data-test="signup-consent-error"
      >
        {{ consentError }}
      </p>
      <p
        v-if="error"
        class="notice"
        role="alert"
        data-test="signup-error"
      >
        {{ error }}
      </p>
      <div class="form-actions">
        <button
          type="submit"
          class="primary"
          :disabled="busy"
          data-test="signup-submit"
        >
          <span class="with-icon"><AppIcon name="send" />Envoyer ma demande</span>
        </button>
      </div>
    </form>
  </AuthSplit>
</template>

<style>
/* Audit du 14.12, n° 51 : « Se connecter » une seule fois, dans l’en-tête ; sur téléphone, « La plateforme » a une zone
   de 44 px de haut. */
@media (max-width: 720px) {
  .topbar .nav a { display: inline-flex; align-items: center; min-height: var(--target-min); }
}
/* Sorti de style.css (allègement du 16.11, issue #797) : ces règles ne servent qu'ici, chargées avec ce composant. */
.signup-trap { position: absolute; left: -10000px; top: auto; width: 1px; height: 1px; overflow: hidden; }
</style>
