<script setup lang="ts">
import { companySearchUrl } from "../lib/offers/companySearch";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { companyName } from "../lib/format/companyName";

import { api, type Offer } from "../api/client";
import type { ComposerItem } from "../composer";
import { usePhone } from "../composables/usePhone";
import { sourceLabel } from "../lib/format/format";
import AppIcon from "./AppIcon.vue";
import BottomSheet from "./BottomSheet.vue";
import Composer from "./Composer.vue";
import FormField from "./FormField.vue";

// Annonce complète lue automatiquement (prompt du 10 novembre, PR 13 ; maquettes OffreProvisoire et
// CandidaturesOrdinateurB) : l'utilisateur ne va plus chercher le texte lui-même. Une offre venue d'une alerte est lue
// en arrière-plan ; la carte de la note montre où en est la lecture, sans bouton :
// - `reading` : « jobA1 lit l'annonce complète… » avec un petit indicateur (role="status", aria-live="polite") ;
// - `refused` (le site bloque, connexion obligatoire, annonce retirée, pas de lien) : « Annonce illisible · Indeed
//   bloque la lecture. Trouve l'annonce complète, puis donne-la à jobA1. », puis deux liens pour aller la chercher et
//   le bouton teinté « Donner l'annonce » (paquet du 16 novembre, section 33, qui remplace « un seul lien » de la
//   PR 25 pour ce bloc). « Ouvrir sur [site] » : l'annonce là où elle a été trouvée. « Chercher sur le site de
//   [entreprise] » : une recherche web "titre" "entreprise" (jobA1 ne connaît pas la page carrière). Ordinateur :
//   pilules à contour sur une rangée ; téléphone : liens texte empilés. Sur téléphone, le bouton ouvre la fenêtre du
//   bas « Donner l'annonce à jobA1 » ; sur ordinateur, la carte se déplie sur place (`aria-expanded`). On y donne le
//   lien de l'annonce chez l'employeur, que jobA1 lit, ou on colle le texte.
// Plus de « Lire l'annonce » ni de bande « Il manque l'annonce complète ». `done` est montré par la fiche (« Note
// refaite sur l'annonce complète. »). Si la fiche s'ouvre avant la tâche de fond, la lecture est demandée tout de suite
// (une fois par offre) ; si le site est lent, jobA1 réessaie une fois de lui-même et la fiche se recharge un moment.
// `short` (Kevin, 14.12) : l'annonce est lisible mais trop courte pour être notée ; un seul message, « Annonce trop
// courte », et « Donner l'annonce ».
const props = withDefaults(defineProps<{ offer: Offer; short?: boolean }>(), { short: false });
// `changed` : le texte est enregistré, ou la lecture a abouti, et l'offre est renotée (`true`, Kevin 16.11 : la liste
// la garde même hors de ses filtres) ; `refresh` : relire l'offre (la lecture continue).
const emit = defineEmits<{ changed: [rescored: true]; refresh: [] }>();

const MIN_TEXT = 200;

// Le serveur dit l'état ; la réponse d'une lecture demandée d'ici peut le devancer (refus).
const refusedHere = ref(false);
const state = computed(() =>
  props.short ? "short" : refusedHere.value || props.offer.text_reading === "refused" ? "refused" : "reading",
);

// La phrase de l'indicateur entre dans la région vivante après son ouverture : un lecteur d'écran l'annonce.
const announce = ref("");
const READING = "jobA1 lit l’annonce complète…";

// Une seule lecture demandée par offre et par visite de l'application ; la fiche se recharge ensuite toutes les
// 20 secondes, 6 fois au plus, le temps que la tâche de fond finisse.
const REFRESH_MS = 20_000;
const REFRESH_MAX = 6;
let refreshes = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
function later(): void {
  if (refreshes >= REFRESH_MAX) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    refreshes += 1;
    emit("refresh");
  }, REFRESH_MS);
}
async function readNow(): Promise<void> {
  const id = props.offer.id;
  if (requested.has(id)) {
    later();
    return;
  }
  requested.add(id);
  try {
    const { data } = await api.POST("/api/offers/{offer_id}/read", { params: { path: { offer_id: id } } });
    if (id !== props.offer.id) return;
    if (data?.saved) {
      emit("changed", true);
      return;
    }
    if (data?.paste) {
      refusedHere.value = true;
      return;
    }
  } catch {
    // API injoignable : la tâche de fond lira l'annonce ; la fiche se recharge.
  }
  later();
}
function start(): void {
  announce.value = "";
  if (state.value !== "reading") return;
  setTimeout(() => {
    announce.value = READING;
  }, 50);
  void readNow();
}
onMounted(start);
onBeforeUnmount(() => {
  clearTimeout(timer);
  clearTimeout(pasteTimer);
  window.removeEventListener("popstate", showPaste);
});

const { phone } = usePhone();

// Le site d'où vient l'offre (« Indeed bloque la lecture. ») ; inconnu : « Ce site », et pas de lien « Ouvrir sur ».
const sourceLink = computed(() => props.offer.links.find((l) => l.source !== "manual" && !l.url.startsWith("https://annonce-collee.invalid/")));
const site = computed(() => (sourceLink.value ? (sourceLabel[sourceLink.value.source] ?? "Ce site") : "Ce site"));
// Un seul message (Kevin, 14.12) : « LinkedIn bloque la lecture : jobA1 ne peut pas la noter. » Une note provisoire
// (calculée sur l'extrait) garde l'ancienne phrase : dire « ne peut pas la noter » à côté d'une note serait faux.
const blocker = computed(() =>
  props.offer.score === null || props.offer.score === undefined
    ? `${site.value} bloque la lecture : jobA1 ne peut pas la noter.`
    : phone.value
      ? `${site.value} bloque la lecture : la note reste provisoire.`
      : `${site.value} bloque la lecture. Trouve l’annonce complète, puis donne-la à jobA1.`,
);
// « Ouvrir sur LinkedIn ↗ », téléphone et ordinateur (Kevin, 14.12).
const openLabel = computed(() => `Ouvrir sur ${site.value}`);
const company = computed(() => props.offer.company?.trim() ?? "");
const searchUrl = computed(() => companySearchUrl(props.offer.title, company.value));

// « Donner l'annonce » : le lien chez l'employeur, lu par le serveur (le lien n'est pas gardé).
const giving = ref(false);
const url = ref("");
const problem = ref("");
const reading = ref(false);
const zoneId = "offer-give-zone";
const problemId = "offer-give-problem";
function toggleGive(): void {
  giving.value = !giving.value;
  problem.value = "";
}
// La tête de la fiche sur ordinateur (« Donner l’annonce pour la noter ») ouvre la zone et y met le curseur.
async function give(): Promise<void> {
  giving.value = true;
  problem.value = "";
  await nextTick();
  document.getElementById(zoneId)?.querySelector("input")?.focus();
}
defineExpose({ give });
async function readLink(): Promise<void> {
  if (reading.value) return;
  const link = url.value.trim();
  if (!/^https:\/\/\S+\.\S+$/.test(link)) {
    problem.value = "Colle un lien complet, qui commence par https://";
    return;
  }
  reading.value = true;
  problem.value = "";
  try {
    const { data, error: refused } = await api.POST("/api/offers/{offer_id}/read-link", {
      params: { path: { offer_id: props.offer.id } },
      body: { url: link },
    });
    if (data?.saved) {
      giving.value = false;
      url.value = "";
      emit("changed", true);
      return;
    }
    const detail = (refused as { detail?: unknown } | undefined)?.detail;
    problem.value = data?.problem ?? (typeof detail === "string" ? detail : "Cette page ne contient pas d’annonce lisible.");
  } catch {
    problem.value = "API injoignable : réessaie dans un moment.";
  } finally {
    reading.value = false;
  }
}

const pasting = ref(false);
const text = ref("");
const error = ref("");
const saving = ref(false);
const length = computed(() => text.value.trim().length);
// « Refaire la note » avec un fichier (Kevin, 17.11, Q1 ; planche OffreProvisoire, menu « Joindre un fichier ») : un
// PDF, lu par le serveur sans IA, ou une capture PNG ou JPG, recopiée par l'IA (elle compte dans la formule). Un
// fichier à la fois, 5 Mo au plus ; il n'est pas gardé. Son texte arrive dans le champ : la personne le relit, puis
// « Refaire la note ». La planche dit « PDF ou Word, 10 Mo » : Kevin a choisi PDF, PNG ou JPG, et la limite reste 5 Mo.
const FILE_ITEMS: ComposerItem[] = [
  { id: "pdf", label: "Importer le PDF de l’annonce", hint: "PDF, 5 Mo maximum", icon: "upload" },
  { id: "image", label: "Importer une capture d’écran", hint: "PNG ou JPG, 5 Mo maximum", icon: "file" },
];
const FILE_ACCEPT = "application/pdf,.pdf,image/png,.png,image/jpeg,.jpg,.jpeg";
const PICKER_ACCEPT: Record<string, string> = { pdf: "application/pdf,.pdf", image: "image/png,.png,image/jpeg,.jpg,.jpeg" };
const picker = ref<HTMLInputElement | null>(null);
const pickerAccept = ref(FILE_ACCEPT);
const importing = ref(false);
const fileDone = ref(false);
async function attach(item: string | File): Promise<void> {
  if (item instanceof File) return importFile(item);
  pickerAccept.value = PICKER_ACCEPT[item] ?? FILE_ACCEPT;
  await nextTick();
  picker.value?.click();
}
function picked(event: Event): void {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (file) void importFile(file);
}
async function importFile(file: File): Promise<void> {
  if (importing.value) return;
  error.value = "";
  fileDone.value = false;
  importing.value = true;
  try {
    // Chargé au premier fichier (poids de Préparer) : l'envoi et les phrases d'erreur.
    const { readOfferFile } = await import("../offerFile");
    const found = await readOfferFile(props.offer.id, file);
    if (found.text) {
      text.value = found.text;
      fileDone.value = true;
    } else error.value = found.error ?? "";
  } catch {
    error.value = "API injoignable : réessaie dans un moment.";
  } finally {
    importing.value = false;
  }
}
// Sur téléphone, la fenêtre « Donner l'annonce » se ferme d'abord : elle rend son entrée d'historique (le bouton
// retour), et la fenêtre de collage ne s'ouvre qu'après, sinon ce retour la refermerait aussitôt. Sur ordinateur, la
// carte reste dépliée derrière le panneau.
let pasteTimer: ReturnType<typeof setTimeout> | undefined;
function showPaste(): void {
  clearTimeout(pasteTimer);
  window.removeEventListener("popstate", showPaste);
  pasting.value = true;
}
// « Coller » (Kevin, 18.11.2026, docs/decisions/2026-11-18-1413-coller-texte-offre.md) : le bouton lit d'abord le
// presse-papiers ; le système demande l'autorisation (bulle « Coller » sur iPhone, menu sur Firefox). Le texte copié
// arrive dans la fenêtre de collage, qu'il ne reste qu'à vérifier avant « Refaire la note ». Accès refusé, presse-papiers
// vide ou simple lien : la fenêtre s'ouvre vide, et on colle à la main comme avant. Rien n'est lu sans ce toucher.
async function fromClipboard(): Promise<string> {
  try {
    const copied = (await navigator.clipboard?.readText?.())?.trim() ?? "";
    return /^https?:\/\/\S+$/.test(copied) ? "" : copied;
  } catch {
    return "";
  }
}
async function openPaste(): Promise<void> {
  error.value = "";
  // Un texte déjà commencé dans la fenêtre n'est jamais remplacé.
  const copied = text.value.trim() ? "" : await fromClipboard();
  if (copied) text.value = copied;
  if (!phone.value || !giving.value) {
    pasting.value = true;
    return;
  }
  giving.value = false;
  window.addEventListener("popstate", showPaste, { once: true });
  pasteTimer = setTimeout(showPaste, 300);
}
async function save(): Promise<void> {
  if (length.value < MIN_TEXT || saving.value) return;
  saving.value = true;
  error.value = "";
  try {
    const { data } = await api.PUT("/api/offers/{offer_id}/description", {
      params: { path: { offer_id: props.offer.id } },
      body: { text: text.value },
    });
    if (!data?.saved) {
      error.value = "Enregistrement impossible : vérifie le texte et réessaie.";
      return;
    }
    pasting.value = false;
    text.value = "";
    fileDone.value = false;
    emit("changed", true);
  } catch {
    error.value = "API injoignable : réessaie dans un moment.";
  } finally {
    saving.value = false;
  }
}
watch(
  () => props.offer.id,
  () => {
    clearTimeout(timer);
    refreshes = 0;
    refusedHere.value = false;
    pasting.value = false;
    giving.value = false;
    url.value = "";
    problem.value = "";
    text.value = "";
    fileDone.value = false;
    start();
  },
);
</script>

<script lang="ts">
// Les offres dont la lecture a déjà été demandée depuis une fiche (le serveur limite à une toutes les 5 minutes).
const requested = new Set<number>();
export function resetRequested(): void {
  requested.clear();
}
</script>

<template>
  <p
    v-if="state === 'reading'"
    class="offer-reading"
    role="status"
    aria-live="polite"
    data-test="text-reading"
  >
    <svg
      class="offer-reading-spinner"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke-width="2.6"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        class="offer-reading-track"
      />
      <path
        d="M12 3a9 9 0 0 1 9 9"
        class="offer-reading-arc"
      />
    </svg>
    <span>{{ announce }}</span>
  </p>
  <div
    v-else
    class="offer-text-refused"
    role="group"
    aria-labelledby="offer-text-title"
    data-test="text-refused"
  >
    <h4
      id="offer-text-title"
      data-test="refused-title"
    >
      {{ state === "short" ? "Annonce trop courte" : "Annonce illisible" }}
    </h4>
    <p
      v-if="state === 'refused'"
      data-test="refused-text"
    >
      {{ blocker }}
    </p>
    <div
      class="offer-text-acts"
      :class="{ 'is-phone': phone }"
    >
      <button
        v-if="phone"
        type="button"
        class="offer-give"
        aria-haspopup="dialog"
        data-test="give-offer"
        @click="toggleGive"
      >
        Donner l’annonce
      </button>
      <button
        v-else
        type="button"
        class="offer-give"
        :aria-expanded="giving"
        :aria-controls="zoneId"
        data-test="give-offer"
        @click="toggleGive"
      >
        Donner l’annonce
      </button>
      <a
        v-if="sourceLink && state === 'refused'"
        :href="sourceLink.url"
        target="_blank"
        rel="noopener noreferrer"
        class="offer-text-link"
        data-test="open-source"
      >{{ openLabel }}<AppIcon name="external" /><span class="visually-hidden"> (nouvel onglet)</span></a>
      <a
        v-if="company && state === 'refused' && !phone"
        :href="searchUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="offer-text-link"
        data-test="search-company"
      >Chercher sur le site de {{ companyName(company) }}<AppIcon name="external" /><span class="visually-hidden"> (nouvel onglet)</span></a>
    </div>
    <div
      v-if="!phone"
      v-show="giving"
      :id="zoneId"
      class="offer-give-zone"
      data-test="give-zone"
    >
      <form
        class="offer-give-row"
        novalidate
        @submit.prevent="readLink"
      >
        <FormField
          v-slot="{ id, describedby }"
          label="Lien de l’annonce chez l’employeur"
          hint="Astuce : cherche le titre du poste sur le site carrière de l’entreprise."
        >
          <input
            :id="id"
            v-model="url"
            type="url"
            autocomplete="url"
            :aria-describedby="`${describedby} ${problemId}`"
            :aria-invalid="problem ? true : undefined"
            data-test="give-url"
          >
        </FormField>
        <button
          type="submit"
          class="offer-give-read"
          :aria-disabled="reading ? 'true' : undefined"
          data-test="give-read"
        >
          {{ reading ? "Lecture…" : "Lire" }}
        </button>
      </form>
      <p
        :id="problemId"
        class="offer-give-problem"
        aria-live="polite"
        data-test="give-problem"
      >
        <span
          v-if="problem"
          class="field-error"
        >{{ problem }}</span>
      </p>
      <button
        type="button"
        class="offer-give-paste"
        data-test="paste-offer-text"
        @click="openPaste"
      >
        Pas de lien ? Colle le texte
      </button>
    </div>
  </div>
  <BottomSheet
    v-if="phone"
    :open="giving"
    title="Donner l’annonce à jobA1"
    data-test="give-sheet"
    @close="giving = false"
  >
    <form
      class="offer-give-form"
      novalidate
      @submit.prevent="readLink"
    >
      <p class="offer-give-lead">
        Colle le lien de l’annonce chez l’employeur : jobA1 la lira directement.
      </p>
      <FormField
        v-slot="{ id, describedby }"
        label="Lien chez l’employeur"
        hint="Astuce : cherche le titre du poste sur le site carrière de l’entreprise."
      >
        <input
          :id="id"
          v-model="url"
          type="url"
          autocomplete="url"
          :aria-describedby="`${describedby} ${problemId}`"
          :aria-invalid="problem ? true : undefined"
          data-test="give-url"
        >
      </FormField>
      <p
        :id="problemId"
        class="offer-give-problem"
        aria-live="polite"
        data-test="give-problem"
      >
        <span
          v-if="problem"
          class="field-error"
        >{{ problem }}</span>
      </p>
      <button
        type="submit"
        class="primary offer-give-submit"
        :aria-disabled="reading ? 'true' : undefined"
        data-test="give-read"
      >
        {{ reading ? "Lecture de l’annonce…" : "Lire l’annonce" }}
      </button>
      <div
        class="offer-give-or"
        aria-hidden="true"
      >
        <span />ou<span />
      </div>
      <button
        type="button"
        class="offer-give-paste"
        data-test="paste-offer-text"
        @click="openPaste"
      >
        Coller le texte de l’annonce
      </button>
    </form>
  </BottomSheet>
  <BottomSheet
    :open="pasting"
    title="Coller le texte de l’annonce"
    data-test="paste-sheet"
    @close="pasting = false"
  >
    <p class="hint">
      Copie tout le texte de l’annonce et colle-le ici.
    </p>
    <Composer
      v-model="text"
      class="offer-paste"
      placeholder="Colle ici le texte de l’annonce"
      :rows="5"
      :min-chars="MIN_TEXT"
      send-text="Refaire la note"
      enough="assez pour noter"
      :busy="saving || importing"
      :plus-items="FILE_ITEMS"
      plus-direction="down"
      :accept="FILE_ACCEPT"
      data-test="paste-text"
      @attach="attach"
      @send="save"
    />
    <input
      ref="picker"
      type="file"
      :accept="pickerAccept"
      class="visually-hidden"
      tabindex="-1"
      aria-hidden="true"
      data-test="paste-file"
      @change="picked"
    >
    <p
      v-if="importing"
      class="hint"
      role="status"
      data-test="paste-file-busy"
    >
      Lecture du fichier…
    </p>
    <p
      v-else-if="fileDone"
      class="hint"
      role="status"
      data-test="paste-file-done"
    >
      Texte du fichier repris. Relis-le, puis refais la note.
    </p>
    <p
      v-if="error"
      class="field-error"
      role="alert"
      data-test="paste-error"
    >
      {{ error }}
    </p>
  </BottomSheet>
</template>
