<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";

import { LOGIN_PATH, leave } from "../composables/useAuth";
import type { TabChange } from "../composables/useTabSignal";

// La barre « Ton compte a changé dans un autre onglet. » (bug 7, planches AccueilCompteChange et
// AujourdhuiOrdinateurCompteChange du lot 3, 2.12 ; décision du 2.12, point C). Noire (claire en sombre), elle reste
// jusqu'à ce qu'on recharge, et jamais avec un autre message (App.vue cache les autres). Téléphone : au-dessus des
// onglets ; ordinateur : centrée en bas. role="alert" sans prendre le focus ; le bouton s'atteint au clavier.
const props = defineProps<{ change: TabChange }>();
const route = useRoute();

const text = computed(() =>
  props.change === "compte" ? "Ton compte a changé dans un autre onglet." : "Tu t’es déconnecté dans un autre onglet.",
);
const action = computed(() => (props.change === "compte" ? "Recharger" : "Se reconnecter"));

function act(): void {
  if (props.change === "compte") window.location.reload();
  else leave.to(`${LOGIN_PATH}?suite=${encodeURIComponent(route.fullPath)}`);
}
</script>

<template>
  <div
    class="account-bar"
    role="alert"
    data-test="account-changed"
  >
    <span class="account-bar-text">{{ text }}</span>
    <button
      type="button"
      class="account-bar-action cible"
      data-test="account-changed-action"
      @click="act"
    >
      {{ action }}
    </button>
  </div>
</template>

<style scoped>
/* Valeurs des planches : 56 px de haut, rayon 16 px, fond --text, bouton en --inverse-link. */
.account-bar {
  --account-bar-round: 16px;
  --account-bar-ink: #FFFFFF;
  --account-bar-pad-y: var(--space-2);
  --account-bar-btn-pad: 14px;
  position: fixed;
  z-index: 90;
  display: flex;
  align-items: center;
  gap: var(--space-4);
  box-sizing: border-box;
  min-height: 56px;
  padding: var(--account-bar-pad-y) var(--space-2) var(--account-bar-pad-y) var(--space-5);
  border-radius: var(--account-bar-round);
  background: var(--text);
  color: var(--account-bar-ink);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
  left: 50%;
  bottom: calc(var(--space-6) + var(--space-1));
  transform: translateX(-50%);
  white-space: nowrap;
}
.account-bar-text { font-size: var(--font-label); font-weight: var(--weight-semibold); }
.account-bar-action {
  flex: none;
  display: inline-flex;
  align-items: center;
  height: 40px;
  padding: 0 var(--account-bar-btn-pad);
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--inverse-link);
  font-family: inherit;
  font-size: var(--font-label);
  font-weight: var(--weight-bold);
  cursor: pointer;
}
.account-bar-action:focus-visible { outline: 2px solid var(--inverse-link); outline-offset: 2px; }
/* Téléphone : sur toute la largeur moins 16 px, au-dessus de la barre du bas et de son bouton central. */
@media (max-width: 820px) {
  .account-bar {
    left: var(--space-4);
    right: var(--space-4);
    bottom: calc(var(--space-4) + env(safe-area-inset-bottom, 0));
    gap: var(--space-3);
    padding-left: var(--space-4);
    transform: none;
    white-space: normal;
  }
  :root:has(.tab-bar) .account-bar { bottom: calc(var(--tabbar-h) + var(--nav-spacer) + var(--space-2) + env(safe-area-inset-bottom, 0)); }
  .account-bar-text { flex: 1; line-height: var(--space-5); }
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .account-bar { --account-bar-ink: #171411; }
}
:root[data-theme="dark"] .account-bar { --account-bar-ink: #171411; }
</style>
