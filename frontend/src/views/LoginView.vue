<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

import "../auth-page.css";

import { api } from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import AuthIllustration from "../components/AuthIllustration.vue";
import BrandMark from "../components/BrandMark.vue";
import HoverNote from "../components/HoverNote.vue";
import SocialSignIn from "../components/SocialSignIn.vue";
import { useAuth } from "../composables/useAuth";
import { knownProviders, oauthMessage, type Provider } from "../oauthText";

// Page de connexion (maquettes Connexion, Sombre · Connexion et Connexion, ordinateur ; 2026-11-05) : le logo,
// l'illustration (bandeau de 150 px sur téléphone, moitié gauche sur ordinateur), « Content de te revoir. », les
// boutons Apple, Google et Microsoft des fournisseurs configurés sur le serveur (docs/65, complément du
// 2026-11-05), puis l'identifiant et le mot de passe. Les erreurs vont sous le champ concerné.
const route = useRoute();
const router = useRouter();
const { me, load, login } = useAuth();
const username = ref("");
const password = ref("");
const shown = ref(false);
const busy = ref(false);
// L'erreur de chaque champ ; celle du serveur (identifiant ou mot de passe faux) va sous le mot de passe et marque
// les deux champs.
const userError = ref("");
const passwordError = ref("");
const bothInvalid = ref(false);
// Les demandes de compte ouvertes (docs/102) : le lien « Créer un compte » ; sinon, l'invitation.
const signupOpen = ref(false);
const providers = ref<Provider[]>([]);

// Le retour d'un fournisseur : refus (?erreur=), ou demande de compte envoyée (?info=demande).
const oauthError = computed(() =>
  typeof route.query.erreur === "string" ? oauthMessage(route.query.erreur, route.query.fournisseur) : "",
);
// Au revoir (docs/141, 13) : après « Supprimer définitivement », la connexion devient la page d'au revoir, les 4
// personnages du logo déjà là (scène « groupe », §15). Elle dit ce qui est effacé (les mots de la confirmation), sans regret.
const goodbye = computed(() => route.query["au-revoir"] === "1");
const oauthInfo = computed(() => (route.query.info === "demande" ? oauthMessage("demande", route.query.fournisseur) : ""));

function next(): string {
  const wanted = typeof route.query.suite === "string" ? route.query.suite : "";
  // Seulement une page de la plateforme (pas d'adresse externe).
  return wanted.startsWith("/") && !wanted.startsWith("//") ? wanted : "/aujourdhui";
}
const suite = computed(() => (typeof route.query.suite === "string" && next() === route.query.suite ? route.query.suite : undefined));

async function submit(): Promise<void> {
  if (busy.value) return;
  const name = username.value.trim();
  userError.value = name ? "" : "Écris ton identifiant.";
  passwordError.value = password.value ? "" : "Écris ton mot de passe.";
  bothInvalid.value = false;
  if (!name || !password.value) return;
  busy.value = true;
  try {
    const problem = await login(name, password.value);
    password.value = "";
    if (problem) {
      passwordError.value = problem.charAt(0).toUpperCase() + problem.slice(1) + ".";
      bothInvalid.value = true;
      return;
    }
    // Un compte dont l'accueil n'est pas fini le reprend là où il s'était arrêté (docs/66 §4).
    const welcome = me.value?.welcome;
    await router.replace(welcome === "pending" || welcome === "postponed" ? "/bienvenue" : next());
  } finally {
    busy.value = false;
  }
}

onMounted(async () => {
  void load();
  const [signup, offered] = await Promise.all([api.GET("/api/auth/signup"), api.GET("/api/auth/providers")]);
  signupOpen.value = signup.data?.open === true;
  providers.value = knownProviders(offered.data?.providers);
});
</script>

<template>
  <section
    class="login-page"
    data-test="login-page"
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
      <header class="login-brand">
        <BrandMark :size="30" />
        <span>jobA1</span>
      </header>
      <AuthIllustration class="login-art-phone" />
      <div class="login-main">
        <template v-if="goodbye">
          <h1
            class="login-title"
            data-test="goodbye"
          >
            Ton compte est supprimé.
          </h1>
          <p
            class="login-goodbye"
            role="status"
          >
            Ton CV, tes candidatures et ton suivi ORP sont effacés. Merci d’avoir fait ce bout de chemin avec jobA1, et
            bonne suite.
          </p>
        </template>
        <template v-else>
          <h1 class="login-title">
            Content de <span class="login-hand">te revoir.</span>
          </h1>
          <p class="login-sub">
            Tes offres, tes candidatures et tes justificatifs ORP, au même endroit.
          </p>
        </template>
        <div
          v-if="me?.setup_needed"
          class="auth-setup"
          data-test="setup-needed"
        >
          <p>
            Aucun compte n’existe encore.
            <HoverNote text="15 caractères au moins. Le mot de passe n’est jamais enregistré en clair.">
              Crée-le une fois
            </HoverNote>, dans un terminal, depuis le dossier du projet :
          </p>
          <pre class="command"><code>cd backend && uv run jobbot set-password</code></pre>
        </div>
        <template v-else>
          <p
            v-if="oauthError"
            class="login-alert"
            role="alert"
            data-test="oauth-error"
          >
            <AppIcon name="alert-circle" />
            <span>{{ oauthError }}</span>
          </p>
          <p
            v-else-if="oauthInfo"
            class="login-info"
            role="status"
            data-test="oauth-info"
          >
            {{ oauthInfo }}
          </p>
          <SocialSignIn
            v-if="providers.length"
            :providers="providers"
            :suite="suite"
          />
          <form
            class="signin-form"
            data-test="login-form"
            novalidate
            @submit.prevent="submit"
          >
            <div class="login-field">
              <label for="login-username">Identifiant</label>
              <input
                id="login-username"
                v-model="username"
                type="text"
                autocomplete="username"
                autocapitalize="none"
                spellcheck="false"
                :aria-invalid="userError || bothInvalid ? 'true' : 'false'"
                :aria-describedby="userError ? 'login-username-error' : undefined"
                data-test="username"
              >
              <p
                v-if="userError"
                id="login-username-error"
                class="login-field-error"
                data-test="username-error"
              >
                <AppIcon name="alert-circle" />
                <span>{{ userError }}</span>
              </p>
            </div>
            <div class="login-field">
              <label for="login-password">Mot de passe</label>
              <span class="login-password">
                <input
                  id="login-password"
                  v-model="password"
                  :type="shown ? 'text' : 'password'"
                  autocomplete="current-password"
                  :aria-invalid="passwordError ? 'true' : 'false'"
                  :aria-describedby="passwordError ? 'login-password-error' : undefined"
                  data-test="password"
                >
                <button
                  type="button"
                  class="login-reveal"
                  aria-label="Afficher le mot de passe"
                  :aria-pressed="shown ? 'true' : 'false'"
                  data-test="password-toggle"
                  @click="shown = !shown"
                >
                  <AppIcon :name="shown ? 'eye-off' : 'eye'" />
                </button>
              </span>
              <p
                v-if="passwordError"
                id="login-password-error"
                class="login-field-error"
                role="alert"
                data-test="login-error"
              >
                <AppIcon name="alert-circle" />
                <span>{{ passwordError }}</span>
              </p>
            </div>
            <!-- Planche Connexion du 1.12.2026 : sous le mot de passe, aligné à droite, cible de 44 px. -->
            <RouterLink
              to="/mot-de-passe-oublie"
              class="login-forgot"
              data-test="forgot-link"
            >
              Mot de passe oublié&nbsp;?
            </RouterLink>
            <button
              type="submit"
              class="primary login-submit"
              :disabled="busy"
              data-test="login-submit"
            >
              {{ busy ? "Connexion…" : "Se connecter" }}
            </button>
          </form>
          <!-- Deux lignes : l'inscription, puis les données personnelles (docs/102). -->
          <p class="login-foot">
            <template v-if="signupOpen">
              Pas encore de compte ? <RouterLink
                to="/inscription"
                data-test="signup-link"
              >
                Créer un compte
              </RouterLink>
            </template>
            <template v-else>
              Pas encore de compte ? L’accès se fait sur invitation.
            </template>
          </p>
          <p class="login-foot login-foot-small">
            <RouterLink to="/tes-donnees">
              Protection des données
            </RouterLink>
          </p>
        </template>
      </div>
    </div>
  </section>
</template>

<style>
/* Sorti de style.css (allègement du 16.11, issue #797) : ces règles ne servent qu'ici, chargées avec ce composant. */
pre.command { margin: var(--space-2) 0; padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm); background: var(--band); border: 1px solid var(--border); overflow-x: auto; font-size: var(--font-small); }
</style>
