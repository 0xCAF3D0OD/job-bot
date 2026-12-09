<script setup lang="ts">
import { computed, inject, ref, watch } from "vue";

import type { AccountOut } from "../../api/client";
import { PLATFORM_ADMIN } from "../../composables/usePlatformAdmin";
import { dateInList, dayMonthShort, todayDay } from "../../lib/dates/dates";
import { onDay } from "../../lib/format/format";
import AppIcon from "../AppIcon.vue";
import CopyButton from "../CopyButton.vue";
import InlineConfirm from "../InlineConfirm.vue";
import MoreMenu, { type MoreMenuItem } from "../MoreMenu.vue";

// L'onglet Comptes (planche AdministrationOrdinateur, 02.12.2026) : les demandes en attente en haut, puis la recherche,
// les filtres, le tri et le tableau des comptes, 25 par page. Tout se calcule ici, avec ce que renvoie /api/platform.
const admin = inject(PLATFORM_ADMIN)!;
const {
  platform, money, caps, savePlan, saveCap, accountItems, approve, refuse, confirming, confirmMessage, confirmPending,
  typedName, savedRow, rowErrors, link,
} = admin;

type Account = AccountOut;
const PAGE = 25;

const query = ref("");
type Filter = "tous" | "essentiel" | "plus" | "suspendus";
const filter = ref<Filter>("tous");
type Sort = "login" | "spend" | "created";
const sort = ref<Sort>("login");
const page = ref(0);

const accounts = computed<Account[]>(() => platform.value?.accounts ?? []);
// Les filtres de la planche : Essentiel et Plus comptent les comptes actifs, Suspendus les autres.
const FILTERS: { id: Filter; label: string; keep: (a: Account) => boolean }[] = [
  { id: "tous", label: "Tous", keep: () => true },
  { id: "essentiel", label: "Essentiel", keep: (a) => !a.suspended && a.plan === "essentiel" },
  { id: "plus", label: "Plus", keep: (a) => !a.suspended && a.plan === "plus" },
  { id: "suspendus", label: "Suspendus", keep: (a) => a.suspended },
];
const counts = computed(() => Object.fromEntries(FILTERS.map((f) => [f.id, accounts.value.filter(f.keep).length])));

const SORTS: { id: Sort; label: string }[] = [
  { id: "login", label: "dernière connexion" },
  { id: "spend", label: "IA ce mois" },
  { id: "created", label: "date de création" },
];
const sortLabel = computed(() => SORTS.find((s) => s.id === sort.value)!.label);
const sortItems = computed<MoreMenuItem[]>(() =>
  SORTS.map((s) => ({ label: s.label.charAt(0).toUpperCase() + s.label.slice(1), test: `admin-sort-${s.id}`, icon: s.id === sort.value ? "check" : undefined, run: () => (sort.value = s.id) })),
);
function time(value: string | null | undefined): number {
  return value ? Date.parse(value) : 0;
}
const shown = computed<Account[]>(() => {
  const keep = FILTERS.find((f) => f.id === filter.value)!.keep;
  const words = query.value.trim().toLowerCase();
  const list = accounts.value.filter((a) => keep(a) && (!words || a.username.toLowerCase().includes(words)));
  const key: Record<Sort, (a: Account) => number> = {
    login: (a) => time(a.last_login_at),
    spend: (a) => Number(a.month_spend_chf),
    created: (a) => time(a.created_at),
  };
  return [...list].sort((a, b) => key[sort.value](b) - key[sort.value](a) || a.username.localeCompare(b.username));
});
const pages = computed(() => Math.max(1, Math.ceil(shown.value.length / PAGE)));
const pageRows = computed(() => shown.value.slice(page.value * PAGE, (page.value + 1) * PAGE));
const range = computed(() => {
  if (!shown.value.length) return "Aucun compte";
  const first = page.value * PAGE + 1;
  return `${first} à ${first + pageRows.value.length - 1} sur ${shown.value.length}`;
});
watch([query, filter, sort], () => (page.value = 0));
watch(pages, (total) => {
  if (page.value > total - 1) page.value = total - 1;
});

function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
function lastLogin(account: Account): string {
  return account.last_login_at ? capitalized(dateInList(account.last_login_at)) : "Jamais";
}
// « Créé le 4 nov. », et « sans mot de passe » pour un compte créé d'office (jobbot set-password).
function created(account: Account): string {
  const line = `Créé ${onDay(account.created_at)}`;
  return account.has_password ? line : `${line} · sans mot de passe`;
}
// L'IA du mois passe en orange au-delà de 80 % du plafond (LISEZMOI du 02.12.2026, §4).
function nearCap(account: Account): boolean {
  const cap = Number(account.ai_budget_chf);
  return !account.is_owner && cap > 0 && Number(account.month_spend_chf) > 0.8 * cap;
}
function requestLine(request: { created_at: string; note?: string | null }): string {
  const day = dayMonthShort(todayDay(new Date(request.created_at))).replace(/^1 /, "1er ");
  return request.note?.trim() ? `${day} · « ${request.note.trim()} »` : day;
}
</script>

<template>
  <section
    v-if="platform!.signup_requests.length"
    class="adm-section"
    data-test="platform-requests"
  >
    <h2 class="adm-section-head">
      <span>Demandes en attente <span class="adm-count">{{ platform!.signup_requests.length }}</span></span>
    </h2>
    <div class="adm-card">
      <template
        v-for="request in platform!.signup_requests"
        :key="request.id"
      >
        <div
          class="adm-row adm-request"
          :data-test="`request-${request.username}`"
        >
          <b class="adm-request-name">{{ request.username }}</b>
          <span class="adm-request-line">{{ requestLine(request) }}</span>
          <button
            type="button"
            class="adm-btn"
            :aria-label="`Refuser ${request.username}`"
            :data-test="`refuse-${request.username}`"
            @click="refuse(request.id, request.username)"
          >
            Refuser
          </button>
          <button
            type="button"
            class="adm-btn filled"
            :aria-label="`Accepter ${request.username}`"
            :data-test="`approve-${request.username}`"
            @click="approve(request.id)"
          >
            Accepter
          </button>
        </div>
        <InlineConfirm
          v-if="confirming?.kind === 'refuse' && confirming.id === request.id"
          class="adm-confirm"
          :message="confirmMessage"
          confirm-label="Refuser"
          @confirm="confirmPending"
          @cancel="confirming = null"
        />
      </template>
    </div>
  </section>

  <section
    class="adm-section adm-accounts"
    aria-label="Comptes"
  >
    <!-- Le lien de nouveau mot de passe, créé depuis le « ⋯ » d'un compte : montré une seule fois. -->
    <div
      v-if="link?.kind === 'reset'"
      class="adm-link"
      data-test="platform-link"
    >
      <span class="adm-link-text">
        <b>Lien de nouveau mot de passe pour {{ link.username }}</b>
        <span>{{ link.url.replace(/^https?:\/\//, "") }}</span>
      </span>
      <CopyButton
        :value="link.url"
        label="Copier le lien"
        test-id="platform-link-copy"
      />
    </div>
    <div class="adm-tools">
      <label class="adm-search">
        <AppIcon name="search" />
        <input
          v-model="query"
          type="search"
          placeholder="Chercher un compte"
          aria-label="Chercher un compte"
          data-test="admin-search"
        >
      </label>
      <div
        class="adm-filters"
        role="group"
        aria-label="Filtrer les comptes"
      >
        <button
          v-for="f in FILTERS"
          :key="f.id"
          type="button"
          class="adm-filter"
          :aria-pressed="filter === f.id"
          :data-test="`admin-filter-${f.id}`"
          @click="filter = f.id"
        >
          {{ f.label }}<span>{{ counts[f.id] }}</span>
        </button>
      </div>
      <MoreMenu
        class="adm-sort"
        :items="sortItems"
        :inline="false"
        :trigger="`Trier : ${sortLabel}`"
        chevron
        label="Trier les comptes"
        test-id="admin-sort"
      />
    </div>

    <div
      role="table"
      aria-label="Comptes"
      class="adm-card adm-table"
      data-test="platform-accounts"
    >
      <div
        role="row"
        class="adm-grid adm-table-head"
      >
        <span
          role="columnheader"
          class="adm-th"
        >Compte</span>
        <span
          role="columnheader"
          class="adm-th"
        >Dernière connexion</span>
        <span
          role="columnheader"
          class="adm-th adm-num"
        >IA ce mois</span>
        <span
          role="columnheader"
          class="adm-th adm-num"
        >Offres</span>
        <span
          role="columnheader"
          class="adm-th"
        >Formule</span>
        <span
          role="columnheader"
          class="adm-th"
        >Plafond IA</span>
        <span
          role="columnheader"
          class="visually-hidden"
        >Actions</span>
      </div>
      <template
        v-for="account in pageRows"
        :key="account.id"
      >
        <div
          role="row"
          class="adm-grid adm-account"
          :class="{ suspended: account.suspended }"
          :data-test="`account-${account.username}`"
        >
          <span
            role="cell"
            class="adm-who"
          >
            <b>{{ account.username }}<span
              v-if="account.is_owner"
              class="adm-me"
            > (toi)</span></b>
            <span>{{ created(account) }}</span>
          </span>
          <span
            role="cell"
            class="adm-login"
          >{{ lastLogin(account) }}</span>
          <span
            role="cell"
            class="adm-num adm-spend"
            :class="{ near: nearCap(account) }"
          >{{ money(account.month_spend_chf) }} CHF</span>
          <span
            role="cell"
            class="adm-num adm-offers"
          >{{ account.month_offers }}</span>
          <span role="cell">
            <span
              v-if="account.is_owner"
              class="adm-muted"
            >Propriétaire</span>
            <span
              v-else-if="account.suspended"
              class="adm-pill"
              :data-test="`suspended-${account.username}`"
            ><i aria-hidden="true" />Suspendu</span>
            <select
              v-else
              class="adm-plan"
              :value="account.plan"
              :aria-label="`Formule de ${account.username}`"
              :data-test="`plan-${account.username}`"
              @change="savePlan(account, ($event.target as HTMLSelectElement).value as 'essentiel' | 'plus')"
            >
              <option value="essentiel">
                Essentiel
              </option>
              <option value="plus">
                Plus
              </option>
            </select>
          </span>
          <span role="cell">
            <span
              v-if="account.is_owner"
              class="adm-muted"
            >Sans plafond</span>
            <label
              v-else
              class="adm-amount"
            >
              <input
                v-model="caps[account.id]"
                type="number"
                inputmode="decimal"
                min="0"
                max="1000"
                step="0.5"
                :aria-label="`Plafond IA de ${account.username}, en CHF par mois`"
                :aria-invalid="Boolean(rowErrors[`account-${account.id}`])"
                :data-test="`cap-${account.username}`"
                @change="saveCap(account)"
              >
              <span aria-hidden="true">CHF</span>
            </label>
          </span>
          <span
            role="cell"
            class="adm-more"
          >
            <MoreMenu
              v-if="!account.is_owner"
              :items="accountItems(account)"
              :label="`Plus d’actions sur le compte ${account.username}`"
              :test-id="`account-more-${account.username}`"
            />
          </span>
        </div>
        <div
          v-if="rowErrors[`account-${account.id}`]"
          role="row"
          class="adm-row-note error"
        >
          <span
            :id="`account-error-${account.id}`"
            role="cell"
          >{{ rowErrors[`account-${account.id}`] }}</span>
        </div>
        <div
          v-if="confirming && confirming.kind !== 'refuse' && confirming.id === account.id"
          role="row"
          class="adm-row-note"
        >
          <span role="cell">
            <InlineConfirm
              :message="confirmMessage"
              :confirm-label="confirming.kind === 'suspend' ? 'Suspendre' : 'Supprimer'"
              :busy="confirming.kind === 'delete' && typedName.trim() !== account.username"
              @confirm="confirmPending"
              @cancel="confirming = null"
            >
              <input
                v-if="confirming.kind === 'delete'"
                v-model="typedName"
                type="text"
                autocomplete="off"
                :aria-label="`Identifiant de ${account.username}`"
                :placeholder="account.username"
                data-test="delete-account-name"
              >
            </InlineConfirm>
          </span>
        </div>
      </template>
      <div class="adm-pages">
        <span>{{ range }}</span>
        <button
          type="button"
          class="adm-btn"
          :disabled="page === 0"
          data-test="admin-previous"
          @click="page--"
        >
          Précédent
        </button>
        <button
          type="button"
          class="adm-btn"
          :disabled="page >= pages - 1"
          data-test="admin-next"
          @click="page++"
        >
          Suivant
        </button>
      </div>
    </div>
    <span
      class="visually-hidden"
      role="status"
    >{{ savedRow?.startsWith("account-") ? "Enregistré" : "" }}</span>
  </section>
</template>

<style>
.adm-row.adm-request { min-height: var(--adm-row-h-short); padding-block: 0; }
.adm-request-name { min-width: 180px; font-size: var(--adm-15); font-weight: var(--weight-semibold); }
.adm-request-line { flex: 1; min-width: 0; font-size: var(--adm-14); color: var(--text-secondary); }
.adm-confirm { margin: 0 var(--adm-row-x) var(--space-3); }

.adm-accounts { gap: var(--space-3); }
.adm-tools { display: flex; align-items: center; gap: var(--space-2); }
.adm-search { display: flex; align-items: center; gap: var(--adm-section-gap); width: 320px; height: var(--adm-head-h); margin-right: var(--space-2); padding: 0 var(--adm-btn-x); border: 1.5px solid var(--card-line); border-radius: var(--adm-tabs-r); background: var(--adm-field-bg); box-sizing: border-box; color: var(--text-secondary); }
.adm-page .adm-search input { flex: 1; min-width: 0; min-height: 0; height: 100%; padding: 0; border: 0; background: transparent; color: var(--text); font: inherit; font-size: var(--adm-15); }
.adm-search input::placeholder { color: var(--text-secondary); }
.adm-search input:focus { outline: none; }
.adm-search:focus-within { outline: 2px solid var(--action); outline-offset: 1px; }
.adm-filters { display: flex; gap: var(--space-2); }
.adm-filter { height: var(--adm-btn-h); padding: 0 var(--adm-btn-x); border-radius: var(--adm-btn-r); border: 1.5px solid var(--card-line); background: transparent; color: var(--text-tertiary); font: inherit; font-size: var(--adm-14); font-weight: var(--weight-semibold); cursor: pointer; display: inline-flex; align-items: center; gap: var(--adm-gap-6); white-space: nowrap; }
.adm-filter span { font-weight: var(--weight-semibold); color: var(--text-secondary); }
.adm-filter[aria-pressed="true"] { border-color: var(--action); background: var(--adm-tab-on); color: var(--primary-text); font-weight: var(--weight-bold); }
.adm-sort { margin-left: auto; }
.adm-sort > button { height: var(--adm-btn-h); min-height: 0; padding: 0 var(--space-3); border: 0; background: transparent; color: var(--text-tertiary); font-size: var(--adm-14); font-weight: var(--weight-semibold); }

.adm-grid { display: grid; grid-template-columns: minmax(0, 1.6fr) 130px 110px 70px 130px 110px 40px; align-items: center; column-gap: var(--space-6); padding: 0 var(--adm-row-x); }
.adm-account { height: var(--adm-row-h); border-top: 1px solid var(--list-card-line); }
.adm-table-head + .adm-account { border-top: 0; }
.adm-who { min-width: 0; }
.adm-who b { display: block; font-size: var(--adm-15); font-weight: var(--weight-semibold); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.adm-who > span, .adm-me { font-size: var(--adm-13); color: var(--text-secondary); white-space: nowrap; }
.adm-who > span { display: block; }
.adm-me { font-size: inherit; font-weight: var(--weight-medium); }
.adm-login, .adm-offers { font-size: var(--adm-14); color: var(--text-tertiary); white-space: nowrap; }
.adm-spend { font-size: var(--adm-14); font-weight: var(--weight-medium); white-space: nowrap; }
.adm-spend.near { color: var(--adm-orange); font-weight: var(--weight-bold); }
.adm-account.suspended .adm-who b, .adm-account.suspended .adm-spend { color: var(--text-secondary); }
.adm-muted { font-size: var(--adm-14); color: var(--text-secondary); }
.adm-more { display: flex; justify-content: center; }
.adm-more .more-toggle { width: var(--adm-tab-h); height: var(--adm-tab-h); min-width: 0; min-height: 0; }
.adm-row-note { padding: 0 var(--adm-row-x) var(--space-3); }
.adm-row-note > span { display: block; }
.adm-row-note.error { color: var(--danger); font-size: var(--adm-14); }
.adm-pages { display: flex; align-items: center; gap: var(--space-3); height: var(--adm-row-h-short); padding: 0 var(--adm-row-x); border-top: 1px solid var(--list-card-line); }
.adm-pages > span { margin-right: auto; font-size: var(--adm-14); color: var(--text-secondary); }

.adm-link { display: flex; align-items: center; gap: var(--space-3); min-height: var(--adm-row-h-short); padding: 0 var(--space-2) 0 var(--space-4); border-radius: var(--adm-tabs-r); background: var(--chip-soft); }
.adm-link-text { flex: 1; min-width: 0; font-size: var(--adm-15); }
.adm-link-text > b { display: block; font-size: var(--adm-13); font-weight: var(--weight-semibold); color: var(--text-secondary); }
.adm-link-text > span { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
