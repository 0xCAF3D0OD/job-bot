<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useRouter, type RouteLocationRaw } from "vue-router";

import { api } from "../api/client";
import type { components } from "../api/schema";
import { useAuth } from "../composables/useAuth";
import { UNDO_MS } from "../composables/useUndo";
import AppIcon from "./AppIcon.vue";

const GlobalSearchResults = defineAsyncComponent(() => import("./GlobalSearchResults.vue"));

// La recherche globale (série du 27.10, point 2 ; planche « 2. Recherche globale ») : dans tes offres,
// tes candidatures et tes entreprises (NN/g : une recherche visible sur ordinateur, dans ses propres
// données). Ordinateur : un champ dans l'en-tête, les résultats dans un panneau dessous. Téléphone (et
// écran étroit) : la loupe, puis la recherche en plein écran. Clavier : flèches, Entrée, Échap (W3C APG,
// combobox). Maquette du 8 novembre (docs/143, D24) : sur ordinateur, une bulle de 44 px qui s'élargit à 380 px
// au clic (220 ms, sans transition si l'utilisateur réduit les animations), avec Fermer ; Échap la referme. En bas, « Suivre cette recherche » : un clic crée la recherche d'alerte, sans étape avant ;
// la confirmation dit ce qui reste à faire, et ne dit jamais « suivie » tant qu'une alerte reste à créer.
type Results = components["schemas"]["GlobalSearchOut"];
type Follow = components["schemas"]["FollowOut"];

const router = useRouter();
const { me } = useAuth();

// Sous 1 100 px, la place manque dans l'en-tête : la loupe seule, comme sur téléphone.
const COMPACT = "(max-width: 1099px)";
const compact = ref(globalThis.matchMedia?.(COMPACT).matches ?? false);
let media: MediaQueryList | undefined;
const onMedia = (): void => {
  compact.value = media?.matches ?? false;
};

const q = ref("");
const open = ref(false);
const results = ref<Results | null>(null);
const active = ref(-1);
const followed = ref<Follow | null>(null);
const status = ref("");
const busy = ref(false);
const undoLeft = ref(0);
let undoTimer: ReturnType<typeof setInterval> | undefined;
const input = ref<HTMLInputElement | null>(null);
const opener = ref<HTMLButtonElement | null>(null);
// Ordinateur : la bulle ouverte (le champ) ou fermée (la loupe seule).
const expanded = ref(false);
const root = ref<HTMLElement | null>(null);

const terms = computed(() => q.value.trim());

// Une option par résultat, puis « Suivre cette recherche » : la liste que parcourent les flèches.
type Option = { id: string; kind: "offer" | "application" | "company" | "follow"; to?: RouteLocationRaw };
const options = computed<Option[]>(() => {
  const r = results.value;
  const list: Option[] = [];
  if (r) {
    for (const o of r.offers.items) list.push({ id: `gs-offer-${o.id}`, kind: "offer", to: { path: "/candidatures/offres", query: { offre: String(o.id), statut: "all" } } });
    for (const a of r.applications.items) list.push({ id: `gs-app-${a.id}`, kind: "application", to: { path: "/candidatures/suivi", query: { candidature: String(a.id), ...(a.orp_month ? { mois: a.orp_month } : {}) } } });
    for (const c of r.companies.items) list.push({ id: `gs-company-${normalize(c.name)}`, kind: "company", to: { path: "/candidatures/offres", query: { q: c.name, statut: "all" } } });
  }
  if (terms.value.length >= 2 && !followed.value) list.push({ id: "gs-follow", kind: "follow" });
  return list;
});
const activeId = computed(() => options.value[active.value]?.id);

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

let timer: ReturnType<typeof setTimeout> | undefined;
let seq = 0;
watch(q, () => {
  followed.value = null;
  status.value = "";
  active.value = -1;
  clearTimeout(timer);
  if (terms.value.length < 2) {
    results.value = null;
    return;
  }
  timer = setTimeout(() => void load(), 250);
});

async function load(): Promise<void> {
  const current = ++seq;
  const { data } = await api.GET("/api/search", { params: { query: { q: terms.value } } });
  if (current === seq) results.value = data ?? null;
}

function go(to: RouteLocationRaw): void {
  close();
  void router.push(to);
}

function choose(option: Option | undefined): void {
  if (!option) return;
  if (option.kind === "follow") void follow();
  else if (option.to) go(option.to);
}

function onKeydown(event: KeyboardEvent): void {
  const count = options.value.length;
  if (event.key === "ArrowDown" && count) {
    event.preventDefault();
    open.value = true;
    active.value = (active.value + 1) % count;
  } else if (event.key === "ArrowUp" && count) {
    event.preventDefault();
    active.value = active.value <= 0 ? count - 1 : active.value - 1;
  } else if (event.key === "Enter" && active.value >= 0) {
    event.preventDefault();
    choose(options.value[active.value]);
  } else if (event.key === "Escape") {
    event.preventDefault();
    if (compact.value) close();
    else collapse(true);
  }
}

// La recherche suivie : un clic, puis la confirmation à la place des résultats (WCAG 4.1.3, GlobalSearchResults).
async function follow(): Promise<void> {
  if (busy.value || terms.value.length < 2) return;
  busy.value = true;
  status.value = "";
  try {
    const { data } = await api.POST("/api/alert-searches/follow", { body: { terms: terms.value } });
    if (!data) {
      status.value = me.value?.demo ? "Démo : rien n’est enregistré." : "La recherche n’a pas pu être ajoutée. Réessaie.";
      return;
    }
    followed.value = data;
    active.value = -1;
    // « Annuler » pendant 6 s (§4) : il retire ce qui vient d'être créé.
    undoLeft.value = Math.round(UNDO_MS / 1000);
    clearInterval(undoTimer);
    undoTimer = setInterval(() => {
      undoLeft.value -= 1;
      if (undoLeft.value <= 0) clearInterval(undoTimer);
    }, 1000);
  } finally {
    busy.value = false;
  }
}

async function cancelFollow(): Promise<void> {
  const done = followed.value;
  if (!done) return;
  clearInterval(undoTimer);
  undoLeft.value = 0;
  for (const id of done.created) await api.DELETE("/api/alert-searches/{search_id}", { params: { path: { search_id: id } } });
  followed.value = null;
  status.value = "Recherche retirée.";
}

function show(): void {
  open.value = true;
  if (compact.value) void nextTick(() => input.value?.focus());
}
function close(): void {
  open.value = false;
  active.value = -1;
}
function expand(): void {
  expanded.value = true;
  void nextTick(() => input.value?.focus());
}
// Fermer la bulle : le texte s'efface et le focus revient à la loupe.
function collapse(returnFocus = false): void {
  close();
  q.value = "";
  expanded.value = false;
  if (returnFocus) void nextTick(() => opener.value?.focus());
}

// Un clic hors de la recherche la referme (ordinateur).
function onPointerDown(event: PointerEvent): void {
  if (!open.value || compact.value) return;
  if (event.target instanceof Node && root.value?.contains(event.target)) return;
  close();
  if (!terms.value) expanded.value = false;
}
watch([open, compact], ([isOpen, isCompact]) => {
  document.documentElement.classList.toggle("search-open", isOpen && isCompact);
});

onMounted(() => {
  media = globalThis.matchMedia?.(COMPACT);
  media?.addEventListener("change", onMedia);
  document.addEventListener("pointerdown", onPointerDown);
});
onUnmounted(() => {
  media?.removeEventListener("change", onMedia);
  document.removeEventListener("pointerdown", onPointerDown);
  document.documentElement.classList.remove("search-open");
  clearInterval(undoTimer);
});

const panelVisible = computed(() => open.value && (compact.value || terms.value.length >= 2 || !!status.value));
</script>

<template>
  <div
    ref="root"
    :class="['global-search', { compact }]"
    data-test="global-search"
  >
    <button
      v-if="compact"
      type="button"
      class="header-round"
      aria-label="Ouvrir la recherche"
      data-label="Rechercher"
      data-test="search-open"
      @click="show"
    >
      <AppIcon name="search" />
    </button>
    <Teleport
      to="body"
      :disabled="!compact"
    >
      <div
        v-if="!compact || open"
        :class="['global-search-box', { sheet: compact, expanded: !compact && expanded }]"
        role="search"
        aria-label="Recherche"
      >
        <div class="global-search-field">
          <button
            v-if="!compact && !expanded"
            ref="opener"
            type="button"
            class="header-round gs-open"
            aria-label="Ouvrir la recherche"
            data-label="Rechercher"
            data-test="search-open"
            @click="expand"
          >
            <AppIcon name="search" />
          </button>
          <label
            for="global-search-input"
            class="visually-hidden"
          >Rechercher</label>
          <span class="global-search-input-wrap">
            <AppIcon name="search" />
            <input
              id="global-search-input"
              ref="input"
              v-model="q"
              type="search"
              role="combobox"
              autocomplete="off"
              placeholder="Offres, candidatures, entreprises"
              aria-autocomplete="list"
              aria-controls="global-search-results"
              :aria-expanded="panelVisible"
              :aria-activedescendant="activeId"
              :tabindex="compact || expanded ? undefined : -1"
              data-test="search-input"
              @focus="open = true; expanded = true"
              @keydown="onKeydown"
            >
          </span>
          <button
            v-if="compact"
            type="button"
            class="link"
            data-test="search-close"
            @click="close"
          >
            Fermer
          </button>
          <button
            v-else-if="expanded"
            type="button"
            class="gs-close"
            aria-label="Fermer la recherche"
            data-test="search-close"
            @click="collapse(true)"
          >
            <AppIcon name="close" />
          </button>
        </div>
        <div
          v-if="panelVisible"
          class="global-search-panel"
          data-test="search-panel"
        >
          <!-- Le contenu du panneau, chargé à la première ouverture (allègement du 10.12 : la recherche n'est pas dans le
               code de chaque page). -->
          <GlobalSearchResults
            :results="results"
            :options="options"
            :active-id="activeId"
            :terms="terms"
            :followed="followed"
            :status="status"
            :undo-left="undoLeft"
            @choose="(id) => choose(options.find((x) => x.id === id))"
            @go="go"
            @follow="follow"
            @cancel="cancelFollow"
            @close="close"
          />
        </div>
      </div>
    </Teleport>
  </div>
</template>
