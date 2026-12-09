<script setup lang="ts">
import { inject } from "vue";

import { PLATFORM_ADMIN } from "../../composables/usePlatformAdmin";
import { dayMonthShort, todayDay } from "../../lib/dates/dates";
import CopyButton from "../CopyButton.vue";

// L'onglet Invitations (planche AdministrationOrdinateurInvitations, 02.12.2026) : les demandes de compte ouvertes ou
// fermées, un lien d'invitation à créer, les invitations en cours.
const { platform, signupOpen, saveSignup, savedRow, rowErrors, invite, link, withdraw } = inject(PLATFORM_ADMIN)!;

// « 2 déc. », toujours une date (planche), « 1er » le premier du mois.
const day = (value: string) => dayMonthShort(todayDay(new Date(value))).replace(/^1 /, "1er ");
</script>

<template>
  <section class="adm-section">
    <h2 class="adm-section-head">
      Demandes de compte
    </h2>
    <div
      class="adm-card"
      data-test="platform-invite"
    >
      <div class="adm-row">
        <span class="adm-row-text">
          <b id="adm-signup-label">Accepter les demandes de compte</b>
          <span id="adm-signup-help">{{ signupOpen
            ? "Les visiteurs peuvent demander un accès depuis la page de connexion"
            : "Fermées : seules tes invitations ouvrent un compte" }}</span>
        </span>
        <span
          v-if="savedRow === 'signup'"
          class="adm-value ok"
          role="status"
        >Enregistré</span>
        <input
          type="checkbox"
          role="switch"
          class="adm-switch"
          :checked="signupOpen"
          aria-labelledby="adm-signup-label"
          aria-describedby="adm-signup-help"
          data-test="signup-open"
          @change="saveSignup"
        >
      </div>
      <p
        v-if="rowErrors.signup"
        class="adm-row-note error"
        role="alert"
      >
        {{ rowErrors.signup }}
      </p>
    </div>
  </section>

  <section class="adm-section">
    <h2 class="adm-section-head">
      Inviter quelqu’un
    </h2>
    <div class="adm-card adm-invite">
      <div class="adm-invite-line">
        <span>Un lien personnel, valable 7 jours, pour créer un compte.</span>
        <button
          type="button"
          class="adm-btn filled"
          data-test="invite"
          @click="invite"
        >
          Créer un lien
        </button>
      </div>
      <div
        v-if="link"
        class="adm-link"
        data-test="platform-link"
      >
        <span class="adm-link-text">
          <b v-if="link.kind === 'reset'">Lien de nouveau mot de passe pour {{ link.username }}</b>
          <span>{{ link.url.replace(/^https?:\/\//, "") }}</span>
        </span>
        <CopyButton
          :value="link.url"
          label="Copier le lien"
          test-id="platform-link-copy"
        />
      </div>
    </div>
  </section>

  <section
    v-if="platform!.invitations.length"
    class="adm-section"
  >
    <h2 class="adm-section-head">
      <span>Invitations en cours <span class="adm-count">{{ platform!.invitations.length }}</span></span>
    </h2>
    <div class="adm-card">
      <div
        v-for="invitation in platform!.invitations"
        :key="invitation.id"
        class="adm-row"
        data-test="platform-invitation"
      >
        <span class="adm-row-text">
          <b>Invitation du {{ day(invitation.created_at) }}</b>
          <span>Valable jusqu’au {{ day(invitation.expires_at) }}</span>
        </span>
        <button
          type="button"
          class="adm-btn"
          :aria-label="`Retirer l’invitation du ${day(invitation.created_at)}`"
          data-test="invitation-withdraw"
          @click="withdraw(invitation.id)"
        >
          Retirer
        </button>
      </div>
    </div>
  </section>
</template>

<style>
.adm-invite { display: flex; flex-direction: column; gap: var(--space-3); padding: var(--space-4) var(--adm-row-x); }
.adm-invite-line { display: flex; align-items: center; gap: var(--space-4); }
.adm-invite-line > span { flex: 1; font-size: var(--adm-15); color: var(--text-tertiary); }
.adm-switch { flex: none; }
</style>
