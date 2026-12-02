<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

import "../auth-page.css";
import { api } from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import AuthIllustration from "../components/AuthIllustration.vue";
import BrandMark from "../components/BrandMark.vue";
import PrivacyLink from "../components/PrivacyLink.vue";
import { useAuth } from "../composables/useAuth";
import { usePhone } from "../composables/usePhone";

// « Nouveau mot de passe », ouvert par le lien de « Mot de passe oublié » (planches MotDePasseNouveau et
// MotDePasseExpire du 1.12.2026, téléphone et ordinateur, clair et sombre ; décisions de Kevin du 1.12) : 15
// caractères au moins, un compteur, « Enregistrer » désactivé avant 15. Le serveur ferme ensuite les autres
// sessions et ouvre celle-ci. Un lien expiré, déjà utilisé ou inconnu montre « Ce lien a expiré ».
// Sur téléphone, le lien « Protection des données » ferme la colonne (Kevin, 02.12).
const { phone } = usePhone();
const MIN = 15;
const MAX = 200;

const route = useRoute();
const router = useRouter();
const { load } = useAuth();
const token = computed(() => String(route.params.token ?? ""));
const state = ref<"loading" | "form" | "expired">("loading");
const password = ref("");
const shown = ref(false);
const busy = ref(false);
const error = ref("");

const count = computed(() => [...password.value].length);
const enough = computed(() => count.value >= MIN);
const progress = computed(() => `${Math.min(count.value / MIN, 1) * 100}%`);

function detail(raw: unknown, fallback: string): string {
  const value = (raw as { detail?: unknown } | undefined)?.detail;
  return typeof value === "string" ? value : fallback;
}

// Pendant la saisie, le focus suit le changement d'écran ; à l'ouverture de la page, il reste au début.
async function expire(focus = false): Promise<void> {
  state.value = "expired";
  if (!focus) return;
  await nextTick();
  document.getElementById("new-password-title")?.focus();
}

onMounted(async () => {
  const { data } = await api.GET("/api/auth/links/{token}", { params: { path: { token: token.value } } });
  if (!data) return expire();
  // Une invitation garde sa page ; un lien de nouveau mot de passe de l'exploitant prend celle-ci.
  if (data.kind === "invite") {
    await router.replace(`/acces/${token.value}`);
    return;
  }
  state.value = "form";
});

async function submit(): Promise<void> {
  if (!enough.value || busy.value) return;
  busy.value = true;
  error.value = "";
  try {
    const { error: failed, response } = await api.POST("/api/auth/links/{token}", {
      params: { path: { token: token.value } },
      body: { username: null, password: password.value },
    });
    if (response.ok) {
      await load(true);
      await router.replace("/aujourdhui");
      return;
    }
    if (response.status === 404 || response.status === 410) return expire(true);
    const text = detail(failed, "enregistrement impossible");
    error.value = text.charAt(0).toUpperCase() + text.slice(1) + ".";
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section
    class="login-page"
    data-test="new-password-page"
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
        <RouterLink
          to="/connexion"
          class="forgot-back"
          aria-label="Retour"
          data-test="new-password-back"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <BrandMark :size="30" />
        <span>jobA1</span>
      </header>
      <main
        v-if="state !== 'loading'"
        class="login-main forgot-main"
        :class="{ 'forgot-sent': state === 'expired' }"
      >
        <template v-if="state === 'form'">
          <h1 class="login-title forgot-title">
            Nouveau mot de passe
          </h1>
          <!-- Paquet etats_email_v2 du 1.12 : une pastille sous le titre ; planche MotDePasseNouveauFuite : sans elle pendant l'alerte. -->
          <p
            v-if="!error"
            class="auth-pill-row"
          >
            <span
              class="auth-pill"
              data-test="new-password-note"
            >Tes autres appareils seront déconnectés</span>
          </p>
          <form
            class="forgot-form"
            data-test="new-password-form"
            novalidate
            @submit.prevent="submit"
          >
            <div class="login-field forgot-field">
              <label for="new-password">Nouveau mot de passe</label>
              <span class="login-password">
                <input
                  id="new-password"
                  v-model="password"
                  :type="shown ? 'text' : 'password'"
                  autocomplete="new-password"
                  :maxlength="MAX"
                  :aria-invalid="error ? 'true' : 'false'"
                  aria-describedby="new-password-count"
                  :aria-errormessage="error ? 'new-password-error' : undefined"
                  data-test="new-password"
                >
                <button
                  type="button"
                  class="login-reveal"
                  aria-label="Afficher le mot de passe"
                  :aria-pressed="shown ? 'true' : 'false'"
                  data-test="new-password-toggle"
                  @click="shown = !shown"
                >
                  <AppIcon :name="shown ? 'eye-off' : 'eye'" />
                </button>
              </span>
            </div>
            <p
              id="new-password-count"
              class="new-password-count"
            >
              <span>{{ MIN }} caractères au moins</span>
              <b data-test="new-password-count">{{ Math.min(count, MIN) }} sur {{ MIN }}</b>
            </p>
            <div
              class="new-password-bar"
              aria-hidden="true"
            >
              <div :style="{ width: progress }" />
            </div>
            <p
              v-if="error"
              id="new-password-error"
              class="auth-alert"
              role="alert"
              data-test="new-password-error"
            >
              <AppIcon name="alert-circle" />
              <span>{{ error }}</span>
            </p>
            <button
              type="submit"
              class="primary login-submit forgot-submit new-password-submit"
              :disabled="!enough || busy"
              data-test="new-password-submit"
            >
              Enregistrer
            </button>
          </form>
        </template>
        <template v-else>
          <AppIcon
            name="clock"
            class="forgot-icon forgot-icon-late"
          />
          <h1
            id="new-password-title"
            class="login-title forgot-title"
            tabindex="-1"
            data-test="new-password-expired"
          >
            Ce lien a expiré
          </h1>
          <p class="forgot-sub">
            Un lien marche 30 minutes, une seule fois.
          </p>
          <RouterLink
            to="/mot-de-passe-oublie"
            class="button-link primary-link login-submit forgot-submit forgot-button"
            data-test="new-password-again"
          >
            Recevoir un nouveau lien
          </RouterLink>
          <p class="forgot-link">
            <RouterLink
              to="/connexion"
              data-test="new-password-login"
            >
              Retour à la connexion
            </RouterLink>
          </p>
        </template>
        <PrivacyLink
          v-if="phone"
          :after="state === 'form' ? 'button' : 'link'"
        />
      </main>
    </div>
  </section>
</template>
