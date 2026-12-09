<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

import "../auth-page.css";
import { api } from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import AuthIllustration from "../components/AuthIllustration.vue";
import BrandMark from "../components/BrandMark.vue";
import { useAuth } from "../composables/useAuth";
import { untilDay } from "../lib/format/format";

// Lien d'invitation reçu de l'exploitant (docs/65 §2) : choisir son identifiant et son mot de passe, puis la
// plateforme. Planche Acces du 1.12.2026 (téléphone et ordinateur, clair et sombre ; accord de Kevin du 1.12) : un
// seul champ de mot de passe avec l'œil et le compteur, « Créer mon compte » désactivé avant 15 caractères. Un lien
// de nouveau mot de passe (exploitant ou « Mot de passe oublié ») a sa page, « Nouveau mot de passe ».
const MIN = 15;
const MAX = 200;

const route = useRoute();
const router = useRouter();
const { load } = useAuth();
const token = computed(() => String(route.params.token ?? ""));
const expires = ref<string | null>(null);
const problem = ref("");
const username = ref("");
const password = ref("");
const shown = ref(false);
const error = ref("");
const busy = ref(false);

const count = computed(() => [...password.value].length);
const enough = computed(() => count.value >= MIN);
// Le champ que l'erreur concerne : le mot de passe (trop court, déjà fuité) ou l'identifiant.
const passwordError = computed(() => error.value.includes("mot de passe"));
const progress = computed(() => `${Math.min(count.value / MIN, 1) * 100}%`);

function sentence(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1) + ".";
}

function detail(raw: unknown, fallback: string): string {
  const value = (raw as { detail?: unknown } | undefined)?.detail;
  return typeof value === "string" ? value : fallback;
}

onMounted(async () => {
  const { data, error: failed } = await api.GET("/api/auth/links/{token}", {
    params: { path: { token: token.value } },
  });
  if (data && data.kind !== "invite") {
    await router.replace(`/nouveau-mot-de-passe/${token.value}`);
    return;
  }
  if (data) expires.value = data.expires_at;
  else problem.value = sentence(detail(failed, "lien inconnu : demande-en un nouveau"));
});

async function submit(): Promise<void> {
  if (busy.value || !enough.value) return;
  error.value = "";
  busy.value = true;
  try {
    const { error: failed, response } = await api.POST("/api/auth/links/{token}", {
      params: { path: { token: token.value } },
      body: { username: username.value.trim(), password: password.value },
    });
    if (response.ok) {
      await load(true);
      await router.replace("/aujourdhui");
      return;
    }
    error.value = sentence(detail(failed, "enregistrement impossible"));
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section
    class="login-page"
    data-test="access-page"
  >
    <div
      class="login-art"
      aria-hidden="true"
    >
      <AuthIllustration large />
      <p class="login-pitch">
        Tes alertes triées, tes candidatures préparées, tes justificatifs ORP prêts.
      </p>
    </div>
    <div class="login-panel">
      <header class="login-brand forgot-brand">
        <BrandMark :size="30" />
        <span>jobA1</span>
      </header>
      <main
        v-if="problem || expires"
        class="login-main forgot-main"
      >
        <h1 class="login-title forgot-title">
          Ton compte jobA1
        </h1>
        <div
          v-if="problem"
          data-test="access-problem"
        >
          <p class="forgot-sub">
            {{ problem }}
          </p>
          <p class="forgot-sub">
            Demande un nouveau lien à la personne qui t’a invité.
          </p>
        </div>
        <template v-else-if="expires">
          <p class="forgot-sub">
            Choisis un identifiant et un mot de passe.
          </p>
          <!-- Paquet etats_email_v2 du 1.12 : la date du lien en pastille sous la phrase. -->
          <p class="auth-pill-row">
            <span
              class="auth-pill"
              data-test="access-until"
            >Lien valable {{ untilDay(expires) }}</span>
          </p>
          <form
            class="forgot-form"
            data-test="access-form"
            novalidate
            @submit.prevent="submit"
          >
            <div class="login-field forgot-field">
              <label for="access-username">Identifiant</label>
              <input
                id="access-username"
                v-model="username"
                type="text"
                autocomplete="username"
                autocapitalize="none"
                spellcheck="false"
                maxlength="40"
                :aria-invalid="error && !passwordError ? 'true' : 'false'"
                :aria-errormessage="error && !passwordError ? 'access-error' : undefined"
                data-test="access-username"
              >
            </div>
            <div class="login-field forgot-field access-password">
              <label for="access-password">Mot de passe</label>
              <span class="login-password">
                <input
                  id="access-password"
                  v-model="password"
                  :type="shown ? 'text' : 'password'"
                  autocomplete="new-password"
                  :maxlength="MAX"
                  :aria-invalid="passwordError ? 'true' : 'false'"
                  aria-describedby="access-count"
                  :aria-errormessage="passwordError ? 'access-error' : undefined"
                  data-test="access-password"
                >
                <button
                  type="button"
                  class="login-reveal"
                  aria-label="Afficher le mot de passe"
                  :aria-pressed="shown ? 'true' : 'false'"
                  data-test="access-toggle"
                  @click="shown = !shown"
                >
                  <AppIcon :name="shown ? 'eye-off' : 'eye'" />
                </button>
              </span>
            </div>
            <p
              id="access-count"
              class="new-password-count"
            >
              <span>{{ MIN }} caractères au moins</span>
              <b data-test="access-count">{{ Math.min(count, MIN) }} sur {{ MIN }}</b>
            </p>
            <div
              class="new-password-bar"
              aria-hidden="true"
            >
              <div :style="{ width: progress }" />
            </div>
            <p
              v-if="error"
              id="access-error"
              class="auth-alert"
              role="alert"
              data-test="access-error"
            >
              <AppIcon name="alert-circle" />
              <span>{{ error }}</span>
            </p>
            <button
              type="submit"
              class="primary login-submit forgot-submit new-password-submit"
              :disabled="!enough || busy"
              data-test="access-submit"
            >
              Créer mon compte
            </button>
          </form>
          <p class="forgot-link">
            <RouterLink
              to="/tes-donnees"
              target="_blank"
              data-test="access-privacy"
            >
              Ce que jobA1 garde sur toi<span class="visually-hidden"> (nouvel onglet)</span>
            </RouterLink>
          </p>
        </template>
      </main>
    </div>
  </section>
</template>
