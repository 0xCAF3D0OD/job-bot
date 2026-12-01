<script setup lang="ts">
import { nextTick, ref } from "vue";

import "../auth-page.css";
import { api } from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import AuthIllustration from "../components/AuthIllustration.vue";
import BrandMark from "../components/BrandMark.vue";

// « Mot de passe oublié » (planches MotDePasseOublie et MotDePasseEnvoye du 1.12.2026, téléphone et ordinateur, clair et
// sombre ; décision de Kevin du 1.12) : l'identifiant ou l'adresse e-mail, puis « Regarde tes e-mails ». Le serveur
// répond pareil que le compte existe ou non : l'écran suivant ne dit donc jamais si un lien est parti. Sur
// ordinateur, la page reprend celle de la connexion (l'illustration à gauche).
const login = ref("");
const sent = ref(false);
const busy = ref(false);
const field = ref<HTMLInputElement | null>(null);

async function request(): Promise<void> {
  const value = login.value.trim();
  if (!value) {
    field.value?.focus();
    return;
  }
  if (busy.value) return;
  busy.value = true;
  try {
    // La réponse ne dit rien du compte ; au-delà de la limite de demandes, rien ne part, et l'écran ne change pas.
    await api.POST("/api/auth/password/forgot", { body: { login: value } });
  } finally {
    busy.value = false;
  }
  if (!sent.value) {
    sent.value = true;
    await nextTick();
    document.getElementById("forgot-title")?.focus();
  }
}
</script>

<template>
  <section
    class="login-page"
    data-test="forgot-page"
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
          data-test="forgot-back"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <BrandMark :size="30" />
        <span>jobA1</span>
      </header>
      <main
        class="login-main forgot-main"
        :class="{ 'forgot-sent': sent }"
      >
        <template v-if="!sent">
          <h1 class="login-title forgot-title">
            Mot de passe oublié
          </h1>
          <p class="forgot-sub">
            On envoie un lien à ton adresse e-mail confirmée.
          </p>
          <form
            class="forgot-form"
            data-test="forgot-form"
            novalidate
            @submit.prevent="request"
          >
            <div class="login-field forgot-field">
              <label for="forgot-login">Identifiant ou e-mail</label>
              <input
                id="forgot-login"
                ref="field"
                v-model="login"
                type="text"
                autocomplete="username"
                autocapitalize="none"
                spellcheck="false"
                maxlength="200"
                data-test="forgot-login"
              >
            </div>
            <button
              type="submit"
              class="primary login-submit forgot-submit"
              :disabled="busy"
              data-test="forgot-submit"
            >
              Recevoir le lien
            </button>
          </form>
          <p class="forgot-link">
            <RouterLink
              to="/connexion"
              data-test="forgot-login-link"
            >
              Retour à la connexion
            </RouterLink>
          </p>
        </template>
        <template v-else>
          <AppIcon
            name="mail"
            class="forgot-icon"
          />
          <h1
            id="forgot-title"
            class="login-title forgot-title"
            tabindex="-1"
            data-test="forgot-sent"
          >
            Regarde tes e-mails
          </h1>
          <p
            class="forgot-sub"
            role="status"
          >
            Si ce compte a une adresse confirmée, le lien vient de partir. Il marche 30 minutes.
          </p>
          <RouterLink
            to="/connexion"
            class="button-link primary-link login-submit forgot-submit forgot-button"
            data-test="forgot-done"
          >
            Retour à la connexion
          </RouterLink>
          <p class="forgot-link">
            <button
              type="button"
              class="forgot-again"
              :disabled="busy"
              data-test="forgot-again"
              @click="request"
            >
              Renvoyer le lien
            </button>
          </p>
        </template>
      </main>
    </div>
  </section>
</template>

<style>
/* Planches MotDePasseOublie et MotDePasseEnvoye (390 px) et leurs versions Ordinateur (1440 px) : valeurs du HTML des
   planches, couleurs des jetons ; le reste vient de la connexion (auth-page.css). */
.forgot-brand { padding-top: var(--space-3); }
.forgot-back { display: flex; align-items: center; justify-content: center; width: var(--target-min); height: var(--target-min); margin-left: calc(var(--space-1) * -2.5); color: var(--text); }
.forgot-back .icon { width: 24px; height: 24px; }
.forgot-main { flex: 1; padding: calc(var(--space-6) + var(--space-1)) var(--space-5) var(--space-6); }
.forgot-main.forgot-sent { justify-content: center; padding-top: 0; text-align: center; }
.forgot-title { line-height: calc(var(--leading-tight) - 0.15); }
.forgot-sub { margin: var(--space-2) 0 0; font-size: var(--font-body); line-height: calc(var(--leading-normal) * 1em - 1px); color: var(--text-tertiary); }
.forgot-form { display: flex; flex-direction: column; margin: var(--space-6) 0 0; }
.forgot-field { gap: calc(var(--space-1) * 1.5); }
.forgot-field label { font-size: var(--font-label); line-height: normal; }
.forgot-field input { height: var(--btn-secondary); border-radius: var(--radius-sm); }
.forgot-submit { margin-top: var(--space-5); font-size: calc(var(--font-body) + 1px); }
.forgot-button { display: flex; align-items: center; margin-top: calc(var(--space-6) + var(--space-1)); text-decoration: none; }
.forgot-icon { display: block; width: 56px; height: 56px; margin: 0 auto calc(var(--space-1) * 4.5); color: var(--primary-graphic); stroke-width: 1.8; }
.forgot-link { margin: calc(var(--space-1) * 2.5) 0 0; text-align: center; }
.forgot-link a, .forgot-again { display: inline-flex; align-items: center; min-height: var(--target-min); padding: 0 var(--space-2); border: 0; background: transparent; font: inherit; font-size: var(--font-label); font-weight: var(--weight-bold); color: var(--primary-text); text-decoration: none; cursor: pointer; }
@media (min-width: 821px) {
  .forgot-back { display: none; }
  .forgot-brand { padding-top: 0; }
  .forgot-main, .forgot-main.forgot-sent { padding: 0 calc(var(--space-12) * 2); }
}
@media (min-width: 821px) and (max-width: 1200px) {
  .forgot-main, .forgot-main.forgot-sent { padding: 0 var(--space-12); }
}
</style>
