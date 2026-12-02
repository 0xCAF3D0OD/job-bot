<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";

import "../auth-page.css";
import { api } from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import AuthIllustration from "../components/AuthIllustration.vue";
import BrandMark from "../components/BrandMark.vue";
import PrivacyLink from "../components/PrivacyLink.vue";
import { usePhone } from "../composables/usePhone";

// Page ouverte depuis l'e-mail « Confirme ton adresse » (planches AdresseConfirmee et AdresseLienExpire du 1.12.2026,
// téléphone et ordinateur, clair et sombre ; décisions de Kevin du 1.12) : le lien confirme l'adresse dès l'ouverture.
// Un lien expiré, déjà utilisé, inconnu, ou dont l'adresse a changé depuis, montre « Ce lien a expiré » ; un nouveau
// lien se demande depuis Coordonnées (« Envoyer le lien »), qui demande la connexion.
// Sur téléphone, le lien « Protection des données » ferme la colonne (Kevin, 02.12).
const { phone } = usePhone();
const COORDINATES = "/profil?onglet=coordonnees";

const route = useRoute();
const token = computed(() => String(route.params.token ?? ""));
const state = ref<"loading" | "confirmed" | "expired">("loading");

onMounted(async () => {
  const { response } = await api.POST("/api/auth/email/confirm/{token}", { params: { path: { token: token.value } } });
  state.value = response.ok ? "confirmed" : "expired";
});
</script>

<template>
  <section
    class="login-page"
    data-test="address-page"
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
          to="/"
          class="forgot-back"
          aria-label="Retour"
          data-test="address-back"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <BrandMark :size="30" />
        <span>jobA1</span>
      </header>
      <main
        v-if="state !== 'loading'"
        class="login-main forgot-main forgot-sent"
      >
        <template v-if="state === 'confirmed'">
          <AppIcon
            name="check-circle"
            class="forgot-icon forgot-icon-done"
          />
          <h1
            class="login-title forgot-title"
            data-test="address-confirmed"
          >
            Adresse confirmée
          </h1>
          <p
            class="forgot-sub"
            role="status"
          >
            Tu pourras récupérer ton mot de passe avec cette adresse.
          </p>
          <RouterLink
            to="/aujourdhui"
            class="button-link primary-link login-submit forgot-submit forgot-button"
            data-test="address-open"
          >
            Ouvrir jobA1
          </RouterLink>
        </template>
        <template v-else>
          <AppIcon
            name="clock"
            class="forgot-icon forgot-icon-late"
          />
          <h1
            class="login-title forgot-title"
            data-test="address-expired"
          >
            Ce lien a expiré
          </h1>
          <p class="forgot-sub">
            Un lien de confirmation marche 24 heures, une seule fois.
          </p>
          <RouterLink
            :to="COORDINATES"
            class="button-link primary-link login-submit forgot-submit forgot-button"
            data-test="address-again"
          >
            Recevoir un nouveau lien
          </RouterLink>
          <p class="forgot-link">
            <RouterLink
              to="/aujourdhui"
              data-test="address-open-link"
            >
              Ouvrir jobA1
            </RouterLink>
          </p>
        </template>
        <PrivacyLink
          v-if="phone"
          :after="state === 'confirmed' ? 'button' : 'link'"
        />
      </main>
    </div>
  </section>
</template>
