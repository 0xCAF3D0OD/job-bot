<script setup lang="ts">
import { computed, nextTick, provide, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

import AdminAccounts from "../components/admin/AdminAccounts.vue";
import AdminFollowUp from "../components/admin/AdminFollowUp.vue";
import AdminInvitations from "../components/admin/AdminInvitations.vue";
import AdminPlatform from "../components/admin/AdminPlatform.vue";
import LoadingBlocks from "../components/LoadingBlocks.vue";
import { PLATFORM_ADMIN, usePlatformAdmin } from "../composables/usePlatformAdmin";

// L'administration sur ordinateur (décision de Kevin du 02.12.2026, planches AdministrationOrdinateur*) : une page à
// quatre onglets, réservée à l'exploitant. L'état et les actions sont ceux de la rubrique des Réglages sur téléphone
// (usePlatformAdmin) ; l'onglet ouvert est dans l'adresse (?onglet=).
const admin = usePlatformAdmin();
provide(PLATFORM_ADMIN, admin);
const { platform, failed } = admin;

const TABS = [
  { id: "comptes", label: "Comptes" },
  { id: "invitations", label: "Invitations" },
  { id: "suivi", label: "Suivi" },
  { id: "plateforme", label: "Plateforme" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const route = useRoute();
const router = useRouter();
const active = computed<TabId>(() => TABS.find((tab) => tab.id === route.query.onglet)?.id ?? "comptes");
// Le nombre à côté de Comptes et d'Invitations (planche) : les comptes, les invitations en cours.
function count(id: TabId): number | null {
  if (!platform.value) return null;
  if (id === "comptes") return platform.value.accounts.length;
  if (id === "invitations") return platform.value.invitations.length;
  return null;
}

const tabButtons = ref<HTMLButtonElement[]>([]);
function open(id: TabId): void {
  if (id === active.value) return;
  void router.replace({ query: { ...route.query, onglet: id === "comptes" ? undefined : id } });
}
// Les onglets au clavier (APG « Tabs », activation automatique) : flèches, Début, Fin.
async function onKeydown(event: KeyboardEvent): Promise<void> {
  const at = TABS.findIndex((tab) => tab.id === active.value);
  const keys: Record<string, number> = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: TABS.length - 1 };
  if (!(event.key in keys)) return;
  event.preventDefault();
  const next = (keys[event.key]! + TABS.length) % TABS.length;
  open(TABS[next]!.id);
  await nextTick();
  tabButtons.value[next]?.focus();
}
</script>

<template>
  <div
    class="adm-page"
    data-test="admin-page"
  >
    <div class="adm-head">
      <h1>Administration</h1>
      <!-- AdministrationOrdinateurSansConnexion : entre le titre et les onglets, visible sur chaque onglet. -->
      <p
        v-if="platform && !platform.auth_enabled"
        class="adm-warning"
        role="alert"
        data-test="platform-auth-disabled"
      >
        <b>Connexion désactivée.</b>
        <span>Tout le monde entre sans mot de passe : réactive-la avant d’ouvrir l’accès.</span>
      </p>
      <div
        role="tablist"
        aria-label="Administration"
        class="adm-tabs"
        @keydown="onKeydown"
      >
        <button
          v-for="tab in TABS"
          :id="`adm-tab-${tab.id}`"
          :key="tab.id"
          ref="tabButtons"
          type="button"
          role="tab"
          class="adm-tab"
          :aria-selected="active === tab.id"
          :aria-controls="`adm-panel-${tab.id}`"
          :tabindex="active === tab.id ? 0 : -1"
          :data-test="`admin-tab-${tab.id}`"
          @click="open(tab.id)"
        >
          {{ tab.label }}<span
            v-if="count(tab.id) !== null"
            class="adm-tab-count"
          >{{ count(tab.id) }}</span>
        </button>
      </div>
    </div>
    <p
      v-if="failed"
      class="notice error"
    >
      Impossible de lire les comptes pour l’instant.
    </p>
    <div
      v-else-if="platform"
      :id="`adm-panel-${active}`"
      role="tabpanel"
      class="adm-panel"
      :aria-labelledby="`adm-tab-${active}`"
    >
      <AdminAccounts v-if="active === 'comptes'" />
      <AdminInvitations v-else-if="active === 'invitations'" />
      <AdminFollowUp v-else-if="active === 'suivi'" />
      <AdminPlatform v-else />
    </div>
    <LoadingBlocks
      v-else
      :heights="['7rem', '28rem']"
    />
  </div>
</template>

<style>
/* AdministrationOrdinateur* (02.12.2026) : les valeurs de la planche, en variables locales (garde-fou des échelles). */
.adm-page {
  --adm-page: 1120px;
  --adm-gap: 28px;
  --adm-head-gap: 16px;
  --adm-h1: 34px;
  --adm-h1-leading: 40px;
  --adm-h1-track: -0.4px;
  --adm-row-x: 18px;
  --adm-row-h: 60px;
  --adm-row-h-short: 56px;
  --adm-head-h: 44px;
  --adm-section-gap: 10px;
  --adm-btn-h: 36px;
  --adm-btn-x: 14px;
  --adm-btn-r: 18px;
  --adm-field-r: 10px;
  --adm-tabs-r: 14px;
  --adm-tab-h: 40px;
  --adm-tab-x: 16px;
  --adm-13: 13px;
  --adm-14: 14px;
  --adm-15: 15px;
  --adm-18: 18px;
  --adm-28: 28px;
  --adm-gap-2: 2px;
  --adm-gap-6: 6px;
  --adm-head-bg: #F4F2EC;
  --adm-tab-on: #FFFFFF;
  --adm-tab-shadow: 0 1px 2px rgb(27 31 42 / 12%);
  --adm-field-bg: var(--surface);
  --adm-orange: #B4561A;
  --adm-dot: #A39C90;
  --adm-pill-text: var(--text-lead);
  max-width: var(--adm-page);
  margin: 0 auto;
  padding: var(--space-6) var(--space-6) var(--space-12);
  display: flex;
  flex-direction: column;
  gap: var(--adm-gap);
  box-sizing: content-box;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .adm-page { --adm-head-bg: #26221D; --adm-tab-on: #3A342D; --adm-tab-shadow: 0 1px 2px rgb(0 0 0 / 30%); --adm-field-bg: #1B1814; --adm-orange: #FFB08A; --adm-dot: #6E675E; }
}
:root[data-theme="dark"] .adm-page { --adm-head-bg: #26221D; --adm-tab-on: #3A342D; --adm-tab-shadow: 0 1px 2px rgb(0 0 0 / 30%); --adm-field-bg: #1B1814; --adm-orange: #FFB08A; --adm-dot: #6E675E; }

.adm-head { display: flex; flex-direction: column; gap: var(--adm-head-gap); }
.adm-head h1 { margin: 0; font-size: var(--adm-h1); line-height: var(--adm-h1-leading); font-weight: var(--weight-heavy); letter-spacing: var(--adm-h1-track); }
.adm-warning { display: flex; align-items: center; gap: var(--space-3); margin: 0; padding: var(--space-3) var(--adm-row-x); border-radius: var(--radius-card); background: var(--warning-box-bg); border: 1px solid var(--warning-box-line); color: var(--warning-box-text); font-size: var(--adm-15); line-height: var(--space-6); }
.adm-warning b { font-weight: var(--weight-bold); }
.adm-warning code { font-size: var(--adm-14); }

.adm-tabs { display: inline-flex; gap: var(--adm-gap-2); padding: var(--space-1); background: var(--surface-muted); border-radius: var(--adm-tabs-r); align-self: flex-start; }
.adm-tab { min-height: var(--adm-tab-h); padding: 0 var(--adm-tab-x); border: 0; border-radius: var(--adm-field-r); background: transparent; color: var(--text-tertiary); font: inherit; font-size: var(--adm-15); font-weight: var(--weight-semibold); cursor: pointer; display: inline-flex; align-items: center; gap: var(--space-2); }
.adm-tab[aria-selected="true"] { background: var(--adm-tab-on); box-shadow: var(--adm-tab-shadow); color: var(--text); font-weight: var(--weight-bold); }
.adm-tab-count { font-size: var(--adm-13); font-weight: var(--weight-semibold); color: var(--text-secondary); }
.adm-panel { display: flex; flex-direction: column; gap: var(--adm-gap); }

/* Une section : son titre, puis sa carte. */
.adm-section { display: flex; flex-direction: column; gap: var(--adm-section-gap); }
.adm-section-head { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); margin: 0 var(--space-1); }
.adm-section h2 { margin: 0; font-size: var(--adm-18); font-weight: var(--weight-bold); line-height: var(--leading-tight); }
.adm-section h2.adm-section-head { margin: 0 var(--space-1); }
.adm-section h2 .adm-count { font-size: var(--adm-15); font-weight: var(--weight-semibold); color: var(--text-secondary); }
.adm-card { background: var(--surface); border: 1.5px solid var(--card-line); border-radius: var(--radius-card); overflow: hidden; }
.adm-row { display: flex; align-items: center; gap: var(--space-4); min-height: var(--adm-row-h); padding: var(--space-2) var(--adm-row-x); box-sizing: border-box; }
.adm-row + .adm-row, .adm-card > * + .adm-row { border-top: 1px solid var(--list-card-line); }
.adm-row-text { flex: 1; min-width: 0; }
.adm-row-text b { display: block; font-size: var(--adm-15); font-weight: var(--weight-semibold); }
.adm-row-text span { display: block; font-size: var(--adm-13); color: var(--text-secondary); }
.adm-value { font-size: var(--adm-14); font-weight: var(--weight-semibold); color: var(--text-tertiary); white-space: nowrap; }
.adm-value.ok { color: var(--success); }
.adm-value.todo { color: var(--adm-orange); }
.adm-value.error { color: var(--danger); }
.adm-value.strong { color: var(--text); }

/* Les boutons de la planche : 36 px, arrondis à 18 px ; plein, à contour, à contour orange. */
.adm-btn { height: var(--adm-btn-h); padding: 0 var(--adm-btn-x); border: 1.5px solid var(--action); border-radius: var(--adm-btn-r); background: transparent; color: var(--primary-text); font: inherit; font-size: var(--adm-14); font-weight: var(--weight-bold); white-space: nowrap; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; text-decoration: none; box-sizing: border-box; }
.adm-btn.filled { border-color: transparent; background: var(--action); color: var(--on-action); }
/* « Terminer et effacer » (planche AdministrationOrdinateurSuivi du 17.12) : une action qui détruit, à contour --danger. */
.adm-btn.danger { border-color: var(--danger); color: var(--danger); }
.adm-btn:disabled { border-color: var(--card-line); color: var(--text-disabled); cursor: default; }
.adm-row .copy-button, .adm-link .copy-button { height: var(--adm-btn-h); min-height: 0; padding: 0 var(--adm-btn-x); border: 1.5px solid var(--action); border-radius: var(--adm-btn-r); background: transparent; color: var(--primary-text); font-size: var(--adm-14); font-weight: var(--weight-bold); }

/* Un champ chiffré « 10 CHF » et le choix de la formule (planche : 36 px, rayon 10 px). */
.adm-amount { display: inline-flex; align-items: center; justify-content: space-between; gap: var(--space-1); width: 110px; height: var(--adm-btn-h); padding: 0 var(--space-3); border: 1.5px solid var(--card-line); border-radius: var(--adm-field-r); background: var(--adm-field-bg); font-size: var(--adm-14); box-sizing: border-box; }
.adm-amount.large { width: 120px; height: var(--adm-tab-h); font-size: var(--adm-15); }
.adm-page .adm-amount input { width: 100%; min-width: 0; min-height: 0; height: auto; padding: 0; border: 0; background: transparent; color: var(--text); font: inherit; font-size: inherit; font-weight: var(--weight-semibold); appearance: textfield; }
.adm-amount input::-webkit-inner-spin-button, .adm-amount input::-webkit-outer-spin-button { appearance: none; margin: 0; }
.adm-amount input:focus { outline: none; }
.adm-amount:focus-within { outline: 2px solid var(--action); outline-offset: 1px; }
.adm-amount > span { color: var(--text-secondary); }
.adm-page select.adm-plan { width: 130px; height: var(--adm-btn-h); min-height: 0; padding: 0 var(--space-8) 0 var(--space-3); border: 1.5px solid var(--card-line); border-radius: var(--adm-field-r); background: var(--adm-field-bg) var(--field-chevron) no-repeat right var(--space-2) center / var(--adm-18); color: var(--text); font: inherit; font-size: var(--adm-14); font-weight: var(--weight-semibold); appearance: none; cursor: pointer; }

.adm-pill { display: inline-flex; align-items: center; gap: var(--adm-gap-6); height: var(--adm-28); padding: 0 var(--space-3); border-radius: var(--adm-tabs-r); background: var(--chip-soft); color: var(--adm-pill-text); font-size: var(--adm-13); font-weight: var(--weight-semibold); width: max-content; }
.adm-pill i { width: var(--space-2); height: var(--space-2); border-radius: var(--radius-pill); background: var(--adm-dot); }

/* Un tableau en grille : en-tête de 44 px sur fond doux, lignes de 60 px séparées d'un trait. */
.adm-table-head { background: var(--adm-head-bg); border-bottom: 1px solid var(--list-card-line); height: var(--adm-head-h); }
.adm-th { font-size: var(--adm-13); font-weight: var(--weight-bold); color: var(--text-secondary); text-align: left; }
.adm-num { text-align: right; }
</style>
